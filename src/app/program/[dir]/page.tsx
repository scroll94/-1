import Link from "next/link";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { DIRECTIONS } from "@/lib/directions";
import { FALLBACK_PROGRAM } from "@/lib/program-fallback";
import { Icon } from "@/components/Icon";
import { WHATSAPP } from "@/lib/utils";

export const revalidate = 60;

const ACCENT: Record<string, string> = { code: "#e8b64a", math: "#3cc6dc", games: "#e65f43" };

type Topic = { title: string; text: string; lessons: { title: string; video: number; theory: number; quiz: number }[] };

/** Темы направления из системы (только названия — без содержимого уроков). */
async function loadTopics(dir: string): Promise<Topic[]> {
  try {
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
    // Берём группу с наибольшим числом уроков (основной поток)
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
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: { params: Promise<{ dir: string }> }) {
  const { dir } = await params;
  const d = DIRECTIONS[dir as keyof typeof DIRECTIONS];
  return { title: d ? `${d.title} — темы · Шаңырақ Code` : "Шаңырақ Code" };
}

export default async function ProgramPage({ params }: { params: Promise<{ dir: string }> }) {
  const { dir } = await params;
  const d = DIRECTIONS[dir as keyof typeof DIRECTIONS];
  if (!d) notFound();
  const accent = ACCENT[dir];
  const fromSystem = await loadTopics(dir);
  const topics: Topic[] = fromSystem.length ? fromSystem : FALLBACK_PROGRAM[dir].map((t) => ({ ...t, lessons: [] }));
  const lessonsTotal = topics.reduce((n, t) => n + t.lessons.length, 0);
  const wa = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`Сәлем! Хочу на бесплатный пробный урок по направлению «${d.title}».`)}`;

  return (
    <main className="min-h-screen overflow-x-hidden bg-night text-milk" style={{ ["--accent" as string]: accent }}>
      <div className="pointer-events-none fixed inset-0 opacity-60" style={{ background: `radial-gradient(circle at 85% 0%, ${accent}22, transparent 45%), radial-gradient(circle at 0% 100%, #3cc6dc14, transparent 40%)` }} />
      <header className="sticky top-0 z-20 border-b border-white/5 bg-night/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-4xl items-center gap-3 px-4 sm:px-6">
          <Link href="/#directions" className="flex items-center gap-1.5 text-sm font-medium text-slate-300 no-underline hover:text-milk">
            <Icon name="back" className="h-4 w-4" /> Шаңырақ Code
          </Link>
          <Link href="/login" className="ml-auto rounded-full bg-gold px-4 py-2 text-sm font-semibold text-night no-underline hover:bg-gold-soft hover:text-night">
            Войти
          </Link>
        </div>
      </header>

      <div className="relative mx-auto max-w-4xl px-4 pt-10 pb-28 sm:px-6 sm:pt-14">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl" style={{ background: `${accent}22`, color: accent }}>
          <Icon name={d.icon} className="h-6 w-6" />
        </span>
        <h1 lang="ru" className="mt-5 text-[25px] break-words hyphens-auto text-milk sm:text-5xl">{d.title}</h1>
        <p className="mt-4 max-w-2xl text-lg text-slate-300">{d.short}</p>

        <div className="mt-8 grid gap-3 sm:grid-cols-3">
          {d.learn.map((x) => (
            <div key={x} className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm">
              <span className="mr-2 inline-block h-2 w-2 rotate-45" style={{ background: accent }} />
              {x}
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-wrap items-end justify-between gap-3">
          <h2 className="font-display text-2xl font-bold text-milk">Темы курса</h2>
          <span className="text-sm text-slate-400">
            {topics.length} тем{lessonsTotal ? ` · ${lessonsTotal} уроков` : ""}
          </span>
        </div>

        <ol className="mt-6 space-y-4">
          {topics.map((t, i) => (
            <li key={i} className="overflow-hidden rounded-3xl border border-white/10 bg-night-2/80">
              <details className="group" open={i === 0}>
                <summary className="flex cursor-pointer list-none items-start gap-4 p-5 sm:p-6 [&::-webkit-details-marker]:hidden">
                  <span className="font-display flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-lg font-bold text-night" style={{ background: accent }}>
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold tracking-widest uppercase" style={{ color: accent }}>Тема {i + 1}</div>
                    <div className="font-display mt-1 text-lg leading-snug font-bold text-milk sm:text-xl">{t.title}</div>
                    {t.text && <p className="mt-1.5 text-sm text-slate-300">{t.text}</p>}
                  </div>
                  {t.lessons.length > 0 && (
                    <Icon name="down" className="mt-3 h-5 w-5 shrink-0 text-slate-400 transition group-open:rotate-180" />
                  )}
                </summary>
                {t.lessons.length > 0 && (
                  <ul className="border-t border-white/5 px-5 pb-5 sm:px-6">
                    {t.lessons.map((l, k) => (
                      <li key={k} className="flex items-center gap-3 border-b border-white/5 py-3 last:border-b-0">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/15 text-xs font-semibold text-slate-300">{k + 1}</span>
                        <span className="min-w-0 flex-1 text-sm font-medium text-milk">{l.title}</span>
                        <span className="flex shrink-0 gap-2 text-xs text-slate-400">
                          {l.video > 0 && <span className="flex items-center gap-1"><Icon name="play" className="h-3.5 w-3.5" />{l.video}</span>}
                          {l.theory > 0 && <span className="flex items-center gap-1"><Icon name="book" className="h-3.5 w-3.5" />{l.theory}</span>}
                          {l.quiz > 0 && <span className="flex items-center gap-1"><Icon name="sparkles" className="h-3.5 w-3.5" />{l.quiz}</span>}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </details>
            </li>
          ))}
        </ol>

        <p className="mt-6 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-400">
          <span className="flex items-center gap-1"><Icon name="play" className="h-3.5 w-3.5" /> видео</span>
          <span className="flex items-center gap-1"><Icon name="book" className="h-3.5 w-3.5" /> теория</span>
          <span className="flex items-center gap-1"><Icon name="sparkles" className="h-3.5 w-3.5" /> задания с проверкой</span>
        </p>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-white/10 bg-night/90 px-4 pt-3 pb-[max(.75rem,env(safe-area-inset-bottom))] backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center gap-3">
          <span className="hidden flex-1 text-sm text-slate-300 sm:block">Первый урок — бесплатно</span>
          <a href={wa} target="_blank" rel="noopener noreferrer" className="flex-1 rounded-full bg-gold px-5 py-3 text-center text-sm font-bold text-night no-underline hover:bg-gold-soft hover:text-night sm:flex-none">
            Записаться на бесплатный урок
          </a>
        </div>
      </div>
    </main>
  );
}
