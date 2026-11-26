"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { Icon } from "./Icon";
import { ContentGuard, ProtectedVideo } from "./Protected";
import { RichText } from "./RichText";
import { checkAnswer, completeStep } from "@/app/(app)/steps-actions";

export type PlayerStep = {
  id: string;
  kind: "video" | "theory" | "quiz";
  title: string;
  body: string;
  videoSrc?: string;
  youtube?: string;
  quizType?: "single" | "multiple" | "text";
  options: { id: string; text: string }[];
  done: boolean;
};

type Feedback = { correct: boolean; explanation?: string } | null;

const KIND_LABEL = { video: "Видео", theory: "Теория", quiz: "Вопрос" };
const KIND_ICON = { video: "play", theory: "book", quiz: "sparkles" };

export function StepPlayer({
  lessonTitle,
  steps,
  watermark,
  exitHref,
  nextLessonHref,
  preview,
  extras,
}: {
  lessonTitle: string;
  steps: PlayerStep[];
  watermark: string;
  exitHref: string;
  nextLessonHref?: string;
  preview?: boolean;
  extras?: React.ReactNode;
}) {
  const firstOpen = steps.findIndex((s) => !s.done);
  const [index, setIndex] = useState(firstOpen === -1 ? (preview ? 0 : steps.length) : firstOpen);
  const [done, setDone] = useState<Set<string>>(new Set(steps.filter((s) => s.done).map((s) => s.id)));
  const [selected, setSelected] = useState<string[]>([]);
  const [text, setText] = useState("");
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const finished = index >= steps.length;
  const step = steps[index];
  const reached = Math.max(index, ...steps.map((s, i) => (done.has(s.id) ? i + 1 : 0)));
  const progress = Math.round((Math.min(index, steps.length) / Math.max(steps.length, 1)) * 100);

  function go(i: number) {
    setIndex(i);
    setSelected([]);
    setText("");
    setFeedback(null);
    setError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function next() {
    if (!step) return;
    if (step.kind === "quiz" && !done.has(step.id) && !preview && !feedback?.correct) return;
    if (step.kind !== "quiz" && !done.has(step.id) && !preview) {
      start(async () => {
        const r = await completeStep(step.id);
        if (r.error) return setError(r.error);
        setDone((d) => new Set(d).add(step.id));
        go(index + 1);
      });
      return;
    }
    go(index + 1);
  }

  function check() {
    if (!step) return;
    const answer = step.quizType === "text" ? [text] : selected;
    if (!answer.length || (step.quizType === "text" && !text.trim())) return;
    start(async () => {
      const r = await checkAnswer(step.id, answer);
      if (r.error) return setError(r.error);
      setFeedback({ correct: !!r.correct, explanation: r.explanation });
      if (r.correct) setDone((d) => new Set(d).add(step.id));
    });
  }

  function toggle(id: string) {
    if (feedback?.correct) return;
    setFeedback(null);
    setSelected((s) => (step?.quizType === "multiple" ? (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]) : [id]));
  }

  return (
    <ContentGuard>
      <div className="mx-auto flex min-h-[calc(100dvh-4rem)] max-w-3xl flex-col lg:min-h-[calc(100dvh-5rem)]">
        {/* Верх: выход и прогресс */}
        <div className="sticky top-[60px] z-20 -mx-4 bg-[#f5f6fb]/95 px-4 pt-1 pb-3 backdrop-blur sm:-mx-6 sm:px-6 lg:top-0 lg:pt-0">
          <div className="flex items-center gap-3">
            <Link href={exitHref} className="btn-ghost -ml-2 p-2" aria-label="Выйти из урока">
              <Icon name="x" className="h-6 w-6" />
            </Link>
            <div className="flex flex-1 gap-1">
              {steps.map((s, i) => (
                <button
                  key={s.id}
                  type="button"
                  disabled={i > reached}
                  onClick={() => go(i)}
                  aria-label={`Шаг ${i + 1}`}
                  className={`h-2.5 flex-1 rounded-full transition ${
                    i === index ? "bg-indigo-500" : done.has(s.id) ? "bg-emerald-400" : "bg-slate-200"
                  } ${i <= reached ? "cursor-pointer" : "cursor-default"}`}
                />
              ))}
            </div>
            <span className="w-12 text-right text-sm font-semibold text-slate-500">{progress}%</span>
          </div>
          {preview && <div className="mt-2 text-center text-xs font-semibold text-amber-700">Режим просмотра учителем — прогресс не сохраняется</div>}
        </div>

        {finished ? (
          <div className="flex flex-1 flex-col items-center justify-center py-10 text-center">
            <div className="mb-5 flex h-24 w-24 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <Icon name="check" className="h-12 w-12" />
            </div>
            <h1>Урок пройден!</h1>
            <p className="mt-2 text-slate-500">«{lessonTitle}» — отличная работа.</p>
            <div className="mt-8 flex w-full max-w-xs flex-col gap-3">
              {nextLessonHref && (
                <Link href={nextLessonHref} className="btn py-3.5 text-base">
                  Следующий урок <Icon name="chevron" className="h-4 w-4" />
                </Link>
              )}
              <Link href={exitHref} className="btn-secondary py-3.5">К списку уроков</Link>
              {steps.length > 0 && (
                <button type="button" onClick={() => go(0)} className="btn-ghost">Пройти ещё раз</button>
              )}
            </div>
            {extras && <div className="mt-10 w-full text-left">{extras}</div>}
          </div>
        ) : (
          <>
            <div className="flex-1 pt-2 pb-40">
              <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-indigo-600">
                <Icon name={KIND_ICON[step.kind]} className="h-4 w-4" />
                {KIND_LABEL[step.kind]} · шаг {index + 1} из {steps.length}
              </div>
              {step.title && <h1 className="mb-5 text-xl sm:text-2xl">{step.title}</h1>}

              {step.kind === "video" && (
                <div className="space-y-4">
                  <div className="overflow-hidden rounded-2xl shadow-sm">
                    <ProtectedVideo src={step.videoSrc} youtube={step.youtube} watermark={watermark} />
                  </div>
                  {step.body && <div className="card"><RichText text={step.body} /></div>}
                </div>
              )}

              {step.kind === "theory" && (
                <div className="card relative overflow-hidden">
                  <RichText text={step.body} />
                  <div aria-hidden className="pointer-events-none absolute right-3 bottom-2 text-[10px] font-semibold text-slate-300 select-none">{watermark}</div>
                </div>
              )}

              {step.kind === "quiz" && (
                <div className="space-y-5">
                  <div className="text-lg font-semibold text-slate-900 sm:text-xl"><RichText text={step.body} /></div>
                  {step.quizType === "text" ? (
                    <input
                      value={text}
                      onChange={(e) => {
                        setText(e.target.value);
                        if (!feedback?.correct) setFeedback(null);
                      }}
                      onKeyDown={(e) => e.key === "Enter" && !feedback?.correct && check()}
                      disabled={!!feedback?.correct}
                      placeholder="Введите ответ"
                      className="input py-4 text-lg"
                      autoComplete="off"
                    />
                  ) : (
                    <div className="space-y-3">
                      {step.quizType === "multiple" && <p className="muted">Выберите все правильные варианты</p>}
                      {step.options.map((o, i) => {
                        const on = selected.includes(o.id);
                        const tone =
                          on && feedback?.correct
                            ? "border-emerald-400 bg-emerald-50"
                            : on && feedback && !feedback.correct
                              ? "border-red-300 bg-red-50"
                              : on
                                ? "border-indigo-400 bg-indigo-50"
                                : "border-slate-200 bg-white hover:border-slate-300";
                        return (
                          <button
                            key={o.id}
                            type="button"
                            onClick={() => toggle(o.id)}
                            className={`flex w-full items-center gap-4 rounded-2xl border-2 px-4 py-4 text-left text-base font-medium transition active:scale-[0.99] ${tone}`}
                          >
                            <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 text-sm font-bold ${on ? "border-indigo-500 bg-indigo-500 text-white" : "border-slate-200 text-slate-400"}`}>
                              {step.quizType === "multiple" && on ? <Icon name="check" className="h-4 w-4" /> : String.fromCharCode(65 + i)}
                            </span>
                            {o.text}
                          </button>
                        );
                      })}
                    </div>
                  )}
                  {done.has(step.id) && !feedback && <p className="text-sm font-medium text-emerald-700">Вы уже правильно ответили на этот вопрос.</p>}
                </div>
              )}
              {error && <p className="mt-4 text-sm text-red-700">{error}</p>}
            </div>

            {/* Низ: кнопка действия, как в Duolingo */}
            <div
              className={`fixed inset-x-0 bottom-0 z-30 border-t-2 px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:left-64 ${
                feedback ? (feedback.correct ? "border-emerald-200 bg-emerald-50" : "border-red-200 bg-red-50") : "border-slate-200 bg-white"
              }`}
            >
              <div className="mx-auto flex max-w-3xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                {feedback && (
                  <div className={`flex items-start gap-3 ${feedback.correct ? "text-emerald-800" : "text-red-800"}`}>
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${feedback.correct ? "bg-emerald-500" : "bg-red-500"} text-white`}>
                      <Icon name={feedback.correct ? "check" : "x"} className="h-5 w-5" />
                    </span>
                    <div>
                      <div className="font-bold">{feedback.correct ? "Верно!" : "Неверно, попробуйте ещё раз"}</div>
                      {feedback.explanation && <div className="text-sm">{feedback.explanation}</div>}
                    </div>
                  </div>
                )}
                <div className="sm:ml-auto">
                  {step.kind === "quiz" && !feedback?.correct && !(done.has(step.id) && !feedback) && !preview ? (
                    <button
                      type="button"
                      onClick={check}
                      disabled={pending || (step.quizType === "text" ? !text.trim() : !selected.length)}
                      className={`btn w-full py-3.5 text-base sm:w-48 ${feedback && !feedback.correct ? "bg-red-600 hover:bg-red-700" : ""}`}
                    >
                      {pending ? "Проверяем…" : "Проверить"}
                    </button>
                  ) : step.kind === "quiz" && preview && !feedback ? (
                    <div className="flex gap-2">
                      <button type="button" onClick={check} disabled={pending} className="btn-secondary flex-1 py-3.5 sm:w-40">Проверить</button>
                      <button type="button" onClick={next} className="btn flex-1 py-3.5 sm:w-40">Дальше</button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={next}
                      disabled={pending}
                      className={`btn w-full py-3.5 text-base sm:w-48 ${feedback?.correct ? "bg-emerald-600 shadow-emerald-600/20 hover:bg-emerald-700" : ""}`}
                    >
                      {pending ? "Сохраняем…" : index === steps.length - 1 ? "Завершить" : "Продолжить"}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </ContentGuard>
  );
}
