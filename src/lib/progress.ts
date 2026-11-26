import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

export type LessonProgress = {
  id: string;
  title: string;
  position: number;
  steps: number;
  done: number;
  completed: boolean;
  locked: boolean;
  materials: number;
};

/** Уроки курса с прогрессом ученика. Урок открывается, когда пройдены все предыдущие уроки с шагами. */
export async function courseProgress(
  supabase: SupabaseClient,
  courseId: string,
  studentId: string,
  isEditor: boolean,
): Promise<LessonProgress[]> {
  const { data: lessonsData } = await supabase
    .from("lessons")
    .select("id, title, position, materials(count)")
    .eq("course_id", courseId)
    .order("position")
    .order("created_at");
  const lessons = lessonsData ?? [];
  const ids = lessons.map((l) => l.id);
  const { data: stepsData } = ids.length
    ? await supabase.from("lesson_steps").select("id, lesson_id").in("lesson_id", ids)
    : { data: [] as { id: string; lesson_id: string }[] };
  const steps = stepsData ?? [];
  const stepIds = steps.map((s) => s.id);
  const { data: progData } = stepIds.length
    ? await supabase.from("step_progress").select("step_id").eq("student_id", studentId).in("step_id", stepIds)
    : { data: [] as { step_id: string }[] };
  const doneSet = new Set((progData ?? []).map((p) => p.step_id));

  let blocked = false;
  return lessons.map((l) => {
    const ls = steps.filter((s) => s.lesson_id === l.id);
    const done = ls.filter((s) => doneSet.has(s.id)).length;
    const completed = ls.length > 0 && done === ls.length;
    const locked = !isEditor && blocked;
    if (ls.length > 0 && !completed) blocked = true;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const materials = (l as any).materials?.[0]?.count ?? 0;
    return { id: l.id, title: l.title, position: l.position, steps: ls.length, done, completed, locked, materials };
  });
}
