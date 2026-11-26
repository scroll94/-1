import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

export type LessonProgress = {
  id: string;
  title: string;
  position: number;
  courseId: string;
  steps: number;
  done: number;
  completed: boolean;
  locked: boolean;
  materials: number;
};

export type TopicProgress = {
  id: string;
  title: string;
  description: string;
  lessons: LessonProgress[];
};

/**
 * Путь направления: темы (курсы) по порядку, внутри — уроки.
 * Урок открывается, когда пройдены все предыдущие уроки с шагами (включая прошлые темы).
 */
export async function classPath(
  supabase: SupabaseClient,
  classId: string,
  studentId: string,
  isEditor: boolean,
): Promise<TopicProgress[]> {
  const { data: coursesData } = await supabase
    .from("courses")
    .select("id, title, description")
    .eq("class_id", classId)
    .order("created_at");
  const courses = coursesData ?? [];
  const courseIds = courses.map((c) => c.id);
  const { data: lessonsData } = courseIds.length
    ? await supabase
        .from("lessons")
        .select("id, title, position, course_id, materials(count)")
        .in("course_id", courseIds)
        .order("position")
        .order("created_at")
    : { data: [] };
  const lessons = lessonsData ?? [];
  const lessonIds = lessons.map((l) => l.id);
  const { data: stepsData } = lessonIds.length
    ? await supabase.from("lesson_steps").select("id, lesson_id").in("lesson_id", lessonIds)
    : { data: [] as { id: string; lesson_id: string }[] };
  const steps = stepsData ?? [];
  const stepIds = steps.map((s) => s.id);
  const { data: progData } = stepIds.length
    ? await supabase.from("step_progress").select("step_id").eq("student_id", studentId).in("step_id", stepIds)
    : { data: [] as { step_id: string }[] };
  const doneSet = new Set((progData ?? []).map((p) => p.step_id));

  let blocked = false;
  return courses.map((c) => ({
    id: c.id,
    title: c.title,
    description: c.description ?? "",
    lessons: lessons
      .filter((l) => l.course_id === c.id)
      .map((l) => {
        const ls = steps.filter((s) => s.lesson_id === l.id);
        const done = ls.filter((s) => doneSet.has(s.id)).length;
        const completed = ls.length > 0 && done === ls.length;
        const locked = !isEditor && blocked;
        if (ls.length > 0 && !completed) blocked = true;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const materials = (l as any).materials?.[0]?.count ?? 0;
        return { id: l.id, title: l.title, position: l.position, courseId: c.id, steps: ls.length, done, completed, locked, materials };
      }),
  }));
}

/** Уроки одного курса (темы) с учётом блокировки по всему направлению. */
export async function courseProgress(
  supabase: SupabaseClient,
  classId: string,
  courseId: string,
  studentId: string,
  isEditor: boolean,
): Promise<LessonProgress[]> {
  const path = await classPath(supabase, classId, studentId, isEditor);
  return path.find((t) => t.id === courseId)?.lessons ?? [];
}
