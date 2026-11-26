import Link from "next/link";
import { Icon } from "./Icon";
import type { TopicProgress } from "@/lib/progress";

// Смещение кружков по горизонтали — «змейка», как в Duolingo
const OFFSETS = [0, 44, 72, 44, 0, -44, -72, -44];

export function LearningPath({ topics }: { topics: TopicProgress[] }) {
  const all = topics.flatMap((t) => t.lessons);
  const currentId = all.find((l) => !l.locked && !l.completed && l.steps > 0)?.id;
  let n = 0;

  if (!all.length) {
    return (
      <div className="rounded-3xl border-2 border-dashed border-slate-200 bg-white px-6 py-12 text-center">
        <Icon name="book" className="mx-auto h-10 w-10 text-slate-300" />
        <div className="mt-3 font-semibold">Темы скоро появятся</div>
        <p className="muted mt-1">Учитель готовит уроки для этого направления.</p>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      {topics.map((t, ti) => {
        const tracked = t.lessons.filter((l) => l.steps > 0);
        const doneCount = tracked.filter((l) => l.completed).length;
        const topicDone = tracked.length > 0 && doneCount === tracked.length;
        const topicLocked = t.lessons.length > 0 && t.lessons.every((l) => l.locked);
        return (
          <section key={t.id}>
            <div
              className={`relative overflow-hidden rounded-3xl px-5 py-4 text-white shadow-sm ${
                topicLocked ? "bg-slate-400" : topicDone ? "bg-emerald-600" : "bg-night-3"
              }`}
            >
              <div className="text-xs font-semibold tracking-wider text-white/70 uppercase">Тема {ti + 1}</div>
              <div className="font-display mt-0.5 text-lg font-bold">{t.title}</div>
              {t.description && <div className="mt-1 text-sm text-white/80">{t.description}</div>}
              <div className="mt-2 text-xs font-medium text-white/80">
                {topicLocked ? "Откроется после предыдущей темы" : `${doneCount} из ${tracked.length} уроков`}
              </div>
              <Icon name={topicDone ? "check" : topicLocked ? "lock" : "flag"} className="absolute top-4 right-4 h-7 w-7 text-white/40" />
            </div>

            <ol className="mt-8 flex flex-col items-center gap-12">
              {t.lessons.map((l) => {
                const offset = OFFSETS[n++ % OFFSETS.length];
                const state = l.locked ? "locked" : l.completed ? "done" : l.id === currentId ? "current" : "open";
                const node = {
                  done: "bg-emerald-500 border-emerald-700 text-white",
                  current: "bg-gold border-[#b5862a] text-night",
                  open: "bg-indigo-500 border-indigo-800 text-white",
                  locked: "bg-slate-200 border-slate-300 text-slate-400",
                }[state];
                const circle = (
                  <span className="relative flex flex-col items-center">
                    {state === "current" && (
                      <span className="absolute -top-10 animate-bounce rounded-xl border-2 border-slate-200 bg-white px-3 py-1 text-xs font-bold whitespace-nowrap text-night shadow-sm">
                        Начать
                      </span>
                    )}
                    <span
                      className={`flex h-[72px] w-[72px] items-center justify-center rounded-full border-b-[6px] shadow-sm transition active:translate-y-1 active:border-b-2 ${node} ${
                        state === "current" ? "ring-8 ring-gold/25" : ""
                      }`}
                    >
                      <Icon
                        name={state === "done" ? "check" : state === "locked" ? "lock" : l.steps === 0 ? "book" : "star"}
                        className="h-8 w-8"
                      />
                    </span>
                    <span className={`mt-2 max-w-[11rem] text-center text-sm leading-tight font-semibold ${state === "locked" ? "text-slate-400" : "text-slate-800"}`}>
                      {l.title}
                    </span>
                    {l.steps > 0 && !l.locked && !l.completed && l.done > 0 && (
                      <span className="mt-1 text-xs text-slate-500">{l.done}/{l.steps} шагов</span>
                    )}
                  </span>
                );
                return (
                  <li key={l.id} style={{ transform: `translateX(${offset}px)` }}>
                    {state === "locked" ? (
                      <span className="block cursor-not-allowed" title="Сначала пройдите предыдущие уроки">{circle}</span>
                    ) : (
                      <Link href={`/lessons/${l.id}`} className="block text-inherit no-underline" aria-label={l.title}>
                        {circle}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}

      {all.length > 0 && all.every((l) => l.steps === 0 || l.completed) && (
        <div className="rounded-3xl bg-gradient-to-br from-gold to-[#f4d48a] px-6 py-8 text-center text-night">
          <Icon name="award" className="mx-auto h-12 w-12" />
          <div className="font-display mt-2 text-xl font-bold">Все уроки пройдены!</div>
          <p className="mt-1 text-sm">Новые темы появятся здесь, как только учитель их добавит.</p>
        </div>
      )}
    </div>
  );
}
