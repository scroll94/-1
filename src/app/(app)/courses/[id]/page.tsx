import Link from "next/link";
import { notFound } from "next/navigation";
import { canEditClass, getSession } from "@/lib/auth";
import { courseProgress } from "@/lib/progress";
import { Flash } from "@/components/Flash";
import { ConfirmButton } from "@/components/ConfirmButton";
import { Icon } from "@/components/Icon";
import { EmptyState, PageHeader } from "@/components/ui";
import type { Row } from "@/lib/utils";
import { createLesson, deleteCourse, updateCourse } from "../../actions";

export default async function CoursePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; ok?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase, profile } = await getSession();
  const { data: course } = await supabase.from("courses").select("id, title, description, class_id, classes(name)").eq("id", id).maybeSingle();
  if (!course) notFound();
  const c = course as Row;
  const editor = await canEditClass(c.class_id);
  const lessons = await courseProgress(supabase, c.class_id, id, profile.id, editor);
  const tracked = lessons.filter((l) => l.steps > 0);
  const completedCount = tracked.filter((l) => l.completed).length;
  const pct = tracked.length ? Math.round((completedCount / tracked.length) * 100) : 0;
  const currentId = lessons.find((l) => !l.locked && !l.completed && l.steps > 0)?.id;

  return (
    <div className="space-y-6">
      <PageHeader title={c.title} subtitle={c.description || undefined} back={{ href: `/classes/${c.class_id}`, label: c.classes?.name ?? "Класс" }} />
      <Flash error={sp.error} ok={sp.ok} />

      {!editor ? (
        <>
          <section className="card flex items-center gap-4">
            <div className="relative h-16 w-16 shrink-0">
              <svg viewBox="0 0 36 36" className="h-16 w-16 -rotate-90">
                <circle cx="18" cy="18" r="15.5" fill="none" stroke="#e2e8f0" strokeWidth="4" />
                {pct > 0 && (
                  <circle cx="18" cy="18" r="15.5" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" className="text-emerald-500" strokeDasharray={`${(pct / 100) * 97.4} 97.4`} />
                )}
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-sm font-bold">{pct}%</span>
            </div>
            <div>
              <div className="font-semibold">Прогресс курса</div>
              <div className="muted">Пройдено {completedCount} из {tracked.length} уроков</div>
            </div>
            {currentId && (
              <Link href={`/lessons/${currentId}`} className="btn ml-auto hidden sm:inline-flex">Продолжить <Icon name="chevron" className="h-4 w-4" /></Link>
            )}
          </section>

          {lessons.length === 0 ? (
            <div className="card-flat"><EmptyState icon="video" title="Уроков пока нет" text="Скоро здесь появятся уроки." /></div>
          ) : (
            <ol className="relative mx-auto max-w-xl">
              {lessons.map((l, i) => {
                const state = l.locked ? "locked" : l.completed ? "done" : l.id === currentId ? "current" : "open";
                const circle = {
                  done: "bg-emerald-500 text-white shadow-emerald-500/30",
                  current: "bg-indigo-600 text-white ring-4 ring-indigo-200 shadow-indigo-500/30",
                  open: "bg-white text-indigo-600 border-2 border-indigo-200",
                  locked: "bg-slate-200 text-slate-400",
                }[state];
                const inner = (
                  <div className={`flex items-center gap-4 rounded-2xl p-3 transition ${state === "locked" ? "opacity-70" : "hover:bg-white"} ${state === "current" ? "bg-white shadow-sm" : ""}`}>
                    <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-lg font-bold shadow-lg ${circle}`}>
                      {state === "done" ? <Icon name="check" className="h-7 w-7" /> : state === "locked" ? <Icon name="lock" className="h-6 w-6" /> : i + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-slate-900">{l.title}</div>
                      <div className="text-xs text-slate-500">
                        {state === "locked"
                          ? "Откроется после предыдущих уроков"
                          : l.steps > 0
                            ? `${l.done} из ${l.steps} шагов${state === "done" ? " · пройден" : ""}`
                            : "Материалы урока"}
                      </div>
                      {l.steps > 0 && !l.locked && (
                        <div className="mt-1.5 h-1.5 w-full max-w-48 overflow-hidden rounded-full bg-slate-200">
                          <div className="h-full rounded-full bg-emerald-500" style={{ width: `${(l.done / l.steps) * 100}%` }} />
                        </div>
                      )}
                    </div>
                    {state === "current" && <span className="badge bg-indigo-600 text-white">Начать</span>}
                  </div>
                );
                return (
                  <li key={l.id} className="relative pb-2">
                    {i < lessons.length - 1 && <span aria-hidden className="absolute top-[74px] left-[38px] h-[calc(100%-4rem)] w-1 rounded bg-slate-200" />}
                    {state === "locked" ? inner : <Link href={`/lessons/${l.id}`} className="block text-inherit no-underline">{inner}</Link>}
                  </li>
                );
              })}
            </ol>
          )}
          {currentId && (
            <div className="sticky bottom-4 sm:hidden">
              <Link href={`/lessons/${currentId}`} className="btn w-full py-3.5 text-base shadow-lg">Продолжить обучение</Link>
            </div>
          )}
        </>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
          <section className="card-flat overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h2 className="text-lg">Уроки</h2>
              <span className="badge bg-slate-100 text-slate-600">{lessons.length}</span>
            </div>
            {lessons.length === 0 ? (
              <EmptyState icon="video" title="Уроков пока нет" text="Создайте первый урок." />
            ) : (
              <ol className="divide-y divide-slate-100">
                {lessons.map((l, i) => (
                  <li key={l.id}>
                    <Link href={`/lessons/${l.id}`} className="flex items-center gap-4 px-5 py-4 text-slate-900 no-underline transition hover:bg-slate-50">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 font-bold text-indigo-600">{i + 1}</span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-medium">{l.title}</div>
                        <div className="text-xs text-slate-500">
                          {l.steps > 0 ? `${l.steps} шагов` : "Нет шагов"}
                          {l.materials > 0 && ` · ${l.materials} файлов`}
                        </div>
                      </div>
                      <Icon name="chevron" className="h-4 w-4 text-slate-300" />
                    </Link>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <div className="space-y-6">
            <section className="card">
              <h2 className="mb-4 flex items-center gap-2"><Icon name="plus" className="h-4 w-4" /> Новый урок</h2>
              <form action={createLesson} className="space-y-3">
                <input type="hidden" name="course_id" value={id} />
                <input name="title" className="input" placeholder="Название урока" required />
                <button className="btn w-full">Создать урок</button>
              </form>
            </section>
            <section className="card">
              <h2 className="mb-4">Настройки курса</h2>
              <form action={updateCourse} className="space-y-3">
                <input type="hidden" name="id" value={id} />
                <input name="title" defaultValue={c.title} className="input" required />
                <textarea name="description" defaultValue={c.description} rows={2} className="input" placeholder="Описание" />
                <button className="btn-secondary w-full">Сохранить</button>
              </form>
              <form action={deleteCourse} className="mt-4 border-t border-slate-100 pt-4">
                <input type="hidden" name="id" value={id} />
                <input type="hidden" name="class_id" value={c.class_id} />
                <ConfirmButton message="Удалить курс со всеми уроками и материалами?"><Icon name="trash" className="h-4 w-4" /> Удалить курс</ConfirmButton>
              </form>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
