import Link from "next/link";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Icon } from "@/components/Icon";
import { Flash } from "@/components/Flash";
import { StatusBadge } from "@/components/StatusBadge";
import { classPath } from "@/lib/progress";
import { DIRECTIONS, directionOf } from "@/lib/directions";
import { WHATSAPP, formatDate, type Row } from "@/lib/utils";
import type { Profile } from "@/lib/auth";

export async function StudentHome({
  supabase,
  profile,
  hello,
  flash,
}: {
  supabase: SupabaseClient;
  profile: Profile;
  hello: string;
  flash: { error?: string; ok?: string };
}) {
  const [{ data: classesData }, { data: assignmentsData }, { data: subsData }] = await Promise.all([
    supabase.from("classes").select("id, name, direction, description").order("created_at"),
    supabase.from("assignments").select("id, title, due_at, classes(name)").order("due_at", { ascending: true, nullsFirst: false }),
    supabase.from("submissions").select("assignment_id, status").eq("student_id", profile.id),
  ]);
  const classes = (classesData ?? []) as Row[];
  const subs = new Map(((subsData ?? []) as Row[]).map((s) => [s.assignment_id, s]));
  const todo = ((assignmentsData ?? []) as Row[]).filter((a) => !subs.get(a.id) || subs.get(a.id).status === "returned");

  // Прогресс по каждому направлению
  const progress = new Map<string, { pct: number; next?: string; total: number }>();
  await Promise.all(
    classes.map(async (c) => {
      const path = await classPath(supabase, c.id, profile.id, false);
      const lessons = path.flatMap((t) => t.lessons).filter((l) => l.steps > 0);
      const done = lessons.filter((l) => l.completed).length;
      const next = path.flatMap((t) => t.lessons).find((l) => !l.locked && !l.completed && l.steps > 0)?.id;
      progress.set(c.id, { pct: lessons.length ? Math.round((done / lessons.length) * 100) : 0, next, total: lessons.length });
    }),
  );

  const byDirection = (key: string) => classes.find((c) => c.direction === key);
  const extra = classes.filter((c) => !(c.direction in DIRECTIONS) || classes.filter((x) => x.direction === c.direction)[0]?.id !== c.id);

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-3xl bg-night px-6 py-8 text-white sm:px-10 sm:py-10">
        <div className="pointer-events-none absolute -top-16 -right-10 h-56 w-56 rounded-full bg-gold/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 left-10 h-56 w-56 rounded-full bg-sky/20 blur-3xl" />
        <div className="relative">
          <div className="text-sm font-medium text-gold">{hello}</div>
          <h1 className="mt-2 text-white">
            Выбери <span className="text-gold">направление</span>
          </h1>
          <p className="mt-2 max-w-lg text-slate-300">Темы, уроки и задания шаг за шагом. Проходи по порядку — каждый урок открывает следующий.</p>
        </div>
      </section>
      <Flash error={flash.error} ok={flash.ok} />

      <div className="grid gap-4 md:grid-cols-3">
        {(Object.keys(DIRECTIONS) as (keyof typeof DIRECTIONS)[]).map((key) => {
          const d = DIRECTIONS[key];
          const cls = byDirection(key);
          const p = cls ? progress.get(cls.id) : undefined;
          const card = (
            <div className={`relative flex h-full flex-col overflow-hidden rounded-3xl bg-gradient-to-br ${d.gradient} p-6 text-white shadow-sm transition ${cls ? "hover:-translate-y-1 hover:shadow-lg" : ""}`}>
              <Icon name={d.icon} className="absolute -right-3 -bottom-3 h-28 w-28 text-white/10" />
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 backdrop-blur">
                <Icon name={d.icon} className="h-6 w-6" />
              </span>
              <div className="font-display mt-4 text-lg leading-tight font-bold">{d.title}</div>
              <p className="mt-1.5 text-sm text-white/80">{d.short}</p>
              <div className="mt-auto pt-6">
                {cls ? (
                  <>
                    <div className="mb-1.5 flex justify-between text-xs font-semibold text-white/85">
                      <span>{p?.total ? `${p.pct}% пройдено` : "Начни обучение"}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-white/20">
                      <div className="h-full rounded-full bg-white" style={{ width: `${p?.pct ?? 0}%` }} />
                    </div>
                    <div className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-sm font-bold text-night">
                      {p?.pct ? "Продолжить" : "Открыть"} <Icon name="chevron" className="h-4 w-4" />
                    </div>
                  </>
                ) : (
                  <div className="inline-flex items-center gap-2 rounded-xl bg-black/25 px-4 py-2 text-sm font-semibold">
                    <Icon name="lock" className="h-4 w-4" /> Записаться
                  </div>
                )}
              </div>
            </div>
          );
          return cls ? (
            <Link key={key} href={`/classes/${cls.id}`} className="block text-inherit no-underline hover:text-inherit">{card}</Link>
          ) : (
            <a
              key={key}
              href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`Сәлем! Хочу записаться на направление «${d.title}» в Шаңырақ Code.`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="block text-inherit no-underline opacity-90 hover:text-inherit hover:opacity-100"
            >
              {card}
            </a>
          );
        })}
      </div>

      {extra.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg">Ещё мои курсы</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {extra.map((c) => {
              const d = directionOf(c.direction);
              return (
                <Link key={c.id} href={`/classes/${c.id}`} className="card-link flex items-center gap-4 p-4">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-night text-gold"><Icon name={d?.icon ?? "book"} /></span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold">{c.name}</div>
                    <div className="text-xs text-slate-500">{progress.get(c.id)?.pct ?? 0}% пройдено</div>
                  </div>
                  <Icon name="chevron" className="h-4 w-4 text-slate-300" />
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {todo.length > 0 && (
        <section className="card-flat overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2>Домашние задания</h2>
            <span className="badge bg-amber-100 text-amber-800">{todo.length}</span>
          </div>
          <ul className="divide-y divide-slate-100">
            {todo.slice(0, 6).map((a) => {
              const overdue = a.due_at && new Date(a.due_at) < new Date();
              return (
                <li key={a.id}>
                  <Link href={`/assignments/${a.id}`} className="flex items-center gap-3 px-5 py-3.5 text-slate-900 no-underline hover:bg-slate-50">
                    <Icon name="clipboard" className={`h-5 w-5 ${overdue ? "text-red-500" : "text-indigo-500"}`} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium">{a.title}</div>
                      <div className={`text-xs ${overdue ? "text-red-600" : "text-slate-500"}`}>
                        {a.classes?.name} · {a.due_at ? `до ${formatDate(a.due_at)}` : "без срока"}
                      </div>
                    </div>
                    <StatusBadge status={subs.get(a.id)?.status} />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
