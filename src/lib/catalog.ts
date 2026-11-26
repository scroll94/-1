import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { FALLBACK_PROGRAM } from "@/lib/program-fallback";

export type CatalogLesson = { title: string; video: number; theory: number; quiz: number };
export type CatalogTopic = { title: string; text: string; lessons: CatalogLesson[] };

/** Темы направления из системы (только названия и состав уроков — без содержимого). */
async function fromSystem(dir: string): Promise<CatalogTopic[]> {
  const admin = createAdminClient();
  const { data: classes } = await admin.from("classes").select("id").eq("direction", dir);
  if (!classes?.length) return [];
  const { data: courses } = await admin
    .from("courses")
    .select("id, class_id, title, description, created_at")
    .in("class_id", classes.map((c) => c.id))
    .order("created_at");
  if (!courses?.length) return [];
  const { data: lessons } = await admin
    .from("lessons")
    .select("id, course_id, title, position, created_at")
    .in("course_id", courses.map((c) => c.id))
    .order("position")
    .order("created_at");
  const { data: steps } = lessons?.length
    ? await admin.from("lesson_steps").select("lesson_id, kind").in("lesson_id", lessons.map((l) => l.id))
    : { data: [] };
  // Основной поток — группа с наибольшим числом уроков
  const count = new Map<string, number>();
  for (const l of lessons ?? []) {
    const cid = courses.find((c) => c.id === l.course_id)?.class_id;
    if (cid) count.set(cid, (count.get(cid) ?? 0) + 1);
  }
  const main = [...count.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? courses[0].class_id;
  return courses
    .filter((c) => c.class_id === main)
    .map((c) => ({
      title: c.title,
      text: c.description ?? "",
      lessons: (lessons ?? [])
        .filter((l) => l.course_id === c.id)
        .map((l) => {
          const ks = (steps ?? []).filter((s) => s.lesson_id === l.id).map((s) => s.kind);
          return {
            title: l.title,
            video: ks.filter((k) => k === "video").length,
            theory: ks.filter((k) => k === "theory").length,
            quiz: ks.filter((k) => k === "quiz").length,
          };
        }),
    }));
}

export async function loadTopics(dir: string): Promise<{ topics: CatalogTopic[]; live: boolean }> {
  try {
    const topics = await fromSystem(dir);
    if (topics.length) return { topics, live: true };
  } catch {
    // нет ключа или сети — показываем программу с лендинга
  }
  return { topics: (FALLBACK_PROGRAM[dir] ?? []).map((t) => ({ ...t, lessons: [] })), live: false };
}
