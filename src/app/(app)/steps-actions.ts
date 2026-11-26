"use server";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

type Result = { error?: string; id?: string };

export type StepKind = "video" | "theory" | "quiz";
export type QuizType = "single" | "multiple" | "text";
export type StepOption = { id: string; text: string };

export type StepInput = {
  id?: string;
  lessonId: string;
  kind: StepKind;
  title: string;
  body: string;
  videoPath?: string | null;
  videoUrl?: string | null;
  quizType?: QuizType | null;
  options?: StepOption[];
  /** single/multiple: id правильных вариантов; text: допустимые ответы */
  correct?: string[];
  explanation?: string;
};

// ---------- Редактирование (учитель / админ) ----------

export async function saveStep(input: StepInput): Promise<Result> {
  const { supabase } = await getSession();
  const row: Record<string, unknown> = {
    lesson_id: input.lessonId,
    kind: input.kind,
    title: input.title.trim(),
    body: input.body,
    video_path: input.kind === "video" ? (input.videoPath ?? null) : null,
    video_url: input.kind === "video" ? (input.videoUrl?.trim() || null) : null,
    quiz_type: input.kind === "quiz" ? (input.quizType ?? "single") : null,
    options: input.kind === "quiz" && input.quizType !== "text" ? (input.options ?? []).filter((o) => o.text.trim()) : [],
  };

  if (input.kind === "quiz") {
    if (!input.body.trim()) return { error: "Напишите вопрос" };
    const correct = (input.correct ?? []).map((c) => c.trim()).filter(Boolean);
    if (input.quizType === "text") {
      if (!correct.length) return { error: "Укажите хотя бы один правильный ответ" };
    } else {
      const opts = row.options as StepOption[];
      if (opts.length < 2) return { error: "Нужно минимум 2 варианта ответа" };
      const valid = correct.filter((c) => opts.some((o) => o.id === c));
      if (!valid.length) return { error: "Отметьте правильный вариант" };
      if (input.quizType === "single" && valid.length > 1) return { error: "В вопросе с одним ответом отметьте только один вариант" };
    }
  }
  if (input.kind === "video" && !row.video_path && !row.video_url) return { error: "Загрузите видео или вставьте ссылку" };
  if (input.kind === "theory" && !input.body.trim()) return { error: "Напишите текст теории" };

  let stepId = input.id;
  if (stepId) {
    const { error } = await supabase.from("lesson_steps").update(row).eq("id", stepId);
    if (error) return { error: error.message };
  } else {
    const { data: last } = await supabase
      .from("lesson_steps")
      .select("position")
      .eq("lesson_id", input.lessonId)
      .order("position", { ascending: false })
      .limit(1)
      .maybeSingle();
    const { data, error } = await supabase
      .from("lesson_steps")
      .insert({ ...row, position: (last?.position ?? 0) + 1 })
      .select("id")
      .single();
    if (error) return { error: "Нет доступа или ошибка: " + error.message };
    stepId = data.id;
  }

  if (input.kind === "quiz") {
    const correct =
      input.quizType === "text"
        ? (input.correct ?? []).map((c) => c.trim()).filter(Boolean)
        : (input.correct ?? []).filter((c) => (row.options as StepOption[]).some((o) => o.id === c));
    const { error } = await supabase
      .from("step_answers")
      .upsert({ step_id: stepId, correct, explanation: input.explanation ?? "" });
    if (error) return { error: error.message };
  } else {
    await supabase.from("step_answers").delete().eq("step_id", stepId);
  }

  revalidatePath(`/lessons/${input.lessonId}`);
  return { id: stepId };
}

export async function deleteStep(stepId: string, lessonId: string): Promise<Result> {
  const { supabase } = await getSession();
  const { data: step } = await supabase.from("lesson_steps").select("video_path").eq("id", stepId).maybeSingle();
  const { error } = await supabase.from("lesson_steps").delete().eq("id", stepId);
  if (error) return { error: error.message };
  if (step?.video_path) await supabase.storage.from("materials").remove([step.video_path]);
  revalidatePath(`/lessons/${lessonId}`);
  return {};
}

export async function moveStep(stepId: string, lessonId: string, dir: -1 | 1): Promise<Result> {
  const { supabase } = await getSession();
  const { data } = await supabase
    .from("lesson_steps")
    .select("id, position")
    .eq("lesson_id", lessonId)
    .order("position")
    .order("created_at");
  const steps = data ?? [];
  const i = steps.findIndex((s) => s.id === stepId);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= steps.length) return {};
  [steps[i], steps[j]] = [steps[j], steps[i]];
  for (let k = 0; k < steps.length; k++) {
    const { error } = await supabase.from("lesson_steps").update({ position: k + 1 }).eq("id", steps[k].id);
    if (error) return { error: error.message };
  }
  revalidatePath(`/lessons/${lessonId}`);
  return {};
}

// ---------- Прохождение (ученик) ----------

function normalize(s: string) {
  return s
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/,/g, ".")
    .replace(/\s+/g, " ")
    .trim();
}

/** Ученик может видеть шаг (RLS) — значит может его проходить. */
async function visibleStep(stepId: string) {
  const { supabase, profile } = await getSession();
  const { data: step } = await supabase
    .from("lesson_steps")
    .select("id, lesson_id, kind, quiz_type")
    .eq("id", stepId)
    .maybeSingle();
  return { step, profile };
}

async function markDone(stepId: string, studentId: string) {
  const admin = createAdminClient();
  await admin.from("step_progress").upsert({ step_id: stepId, student_id: studentId }, { ignoreDuplicates: true });
}

export async function completeStep(stepId: string): Promise<Result> {
  const { step, profile } = await visibleStep(stepId);
  if (!step) return { error: "Нет доступа" };
  if (step.kind === "quiz") return { error: "На вопрос нужно ответить" };
  if (profile.role === "student") await markDone(stepId, profile.id);
  return {};
}

export async function checkAnswer(
  stepId: string,
  answer: string[],
): Promise<{ error?: string; correct?: boolean; explanation?: string }> {
  const { step, profile } = await visibleStep(stepId);
  if (!step || step.kind !== "quiz") return { error: "Нет доступа" };
  const admin = createAdminClient();
  const { data: key } = await admin.from("step_answers").select("correct, explanation").eq("step_id", stepId).maybeSingle();
  const correctList: string[] = Array.isArray(key?.correct) ? key!.correct : [];

  let ok: boolean;
  if (step.quiz_type === "text") {
    const given = normalize(answer[0] ?? "");
    ok = !!given && correctList.some((c) => normalize(String(c)) === given);
  } else {
    const a = new Set(answer);
    ok = a.size === correctList.length && correctList.every((c) => a.has(String(c)));
  }

  if (ok && profile.role === "student") await markDone(stepId, profile.id);
  return { correct: ok, explanation: ok ? key?.explanation ?? "" : "" };
}
