"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "./Icon";
import { uploadFile } from "@/lib/upload";
import { deleteStep, moveStep, saveStep, type QuizType, type StepKind, type StepOption } from "@/app/(app)/steps-actions";

export type EditorStep = {
  id: string;
  kind: StepKind;
  title: string;
  body: string;
  video_path: string | null;
  video_url: string | null;
  quiz_type: QuizType | null;
  options: StepOption[];
  correct: string[];
  explanation: string;
};

const KINDS: { kind: StepKind; label: string; icon: string; hint: string }[] = [
  { kind: "video", label: "Видео", icon: "play", hint: "Загрузить файл или YouTube" },
  { kind: "theory", label: "Теория", icon: "book", hint: "Текст, списки, код" },
  { kind: "quiz", label: "Вопрос", icon: "sparkles", hint: "С автопроверкой" },
];
const LABEL: Record<StepKind, string> = { video: "Видео", theory: "Теория", quiz: "Вопрос" };
const ICON: Record<StepKind, string> = { video: "play", theory: "book", quiz: "sparkles" };

const rid = () => Math.random().toString(36).slice(2, 9);

export function StepEditor({ lessonId, steps }: { lessonId: string; steps: EditorStep[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<string | null>(null); // id шага или "new:<kind>"
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const run = (fn: () => Promise<{ error?: string }>) =>
    start(async () => {
      setError(null);
      const r = await fn();
      if (r.error) setError(r.error);
      router.refresh();
    });

  return (
    <div className="space-y-3">
      {error && <p className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>}

      {steps.length === 0 && !editing && (
        <p className="rounded-2xl border-2 border-dashed border-slate-200 px-4 py-6 text-center text-sm text-slate-500">
          В уроке пока нет шагов. Добавьте видео, теорию и вопросы — ученик пройдёт их по порядку.
        </p>
      )}

      {steps.map((s, i) => (
        <div key={s.id} className="card-flat overflow-hidden">
          <div className="flex items-center gap-3 px-4 py-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-sm font-bold text-indigo-600">{i + 1}</span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <Icon name={ICON[s.kind]} className="h-3.5 w-3.5" /> {LABEL[s.kind]}
                {s.kind === "quiz" && <span className="font-normal">· {s.quiz_type === "text" ? "ввод ответа" : s.quiz_type === "multiple" ? "несколько ответов" : "один ответ"}</span>}
              </div>
              <div className="truncate text-sm font-medium">{s.title || s.body.split("\n")[0] || "Без названия"}</div>
            </div>
            <div className="flex shrink-0 items-center">
              <button type="button" disabled={pending || i === 0} onClick={() => run(() => moveStep(s.id, lessonId, -1))} className="btn-ghost p-2 disabled:opacity-30" aria-label="Выше">
                <Icon name="up" className="h-4 w-4" />
              </button>
              <button type="button" disabled={pending || i === steps.length - 1} onClick={() => run(() => moveStep(s.id, lessonId, 1))} className="btn-ghost p-2 disabled:opacity-30" aria-label="Ниже">
                <Icon name="down" className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => setEditing(editing === s.id ? null : s.id)} className="btn-ghost p-2" aria-label="Изменить">
                <Icon name="edit" className="h-4 w-4" />
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={() => confirm("Удалить этот шаг?") && run(() => deleteStep(s.id, lessonId))}
                className="btn-danger p-2"
                aria-label="Удалить"
              >
                <Icon name="trash" className="h-4 w-4" />
              </button>
            </div>
          </div>
          {editing === s.id && (
            <div className="border-t border-slate-100 bg-slate-50/60 p-4">
              <StepForm lessonId={lessonId} kind={s.kind} initial={s} onDone={() => setEditing(null)} />
            </div>
          )}
        </div>
      ))}

      {editing?.startsWith("new:") ? (
        <div className="card border-indigo-200">
          <StepForm lessonId={lessonId} kind={editing.slice(4) as StepKind} onDone={() => setEditing(null)} />
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          {KINDS.map((k) => (
            <button
              key={k.kind}
              type="button"
              onClick={() => setEditing(`new:${k.kind}`)}
              className="flex flex-col items-center gap-1.5 rounded-2xl border-2 border-dashed border-slate-200 bg-white px-2 py-4 text-center transition hover:border-indigo-300 hover:bg-indigo-50/40"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600"><Icon name={k.icon} /></span>
              <span className="text-sm font-semibold">+ {k.label}</span>
              <span className="hidden text-xs text-slate-500 sm:block">{k.hint}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function StepForm({
  lessonId,
  kind,
  initial,
  onDone,
}: {
  lessonId: string;
  kind: StepKind;
  initial?: EditorStep;
  onDone: () => void;
}) {
  const router = useRouter();
  const [title, setTitle] = useState(initial?.title ?? "");
  const [body, setBody] = useState(initial?.body ?? "");
  const [videoUrl, setVideoUrl] = useState(initial?.video_url ?? "");
  const [videoPath, setVideoPath] = useState(initial?.video_path ?? null);
  const [videoMode, setVideoMode] = useState<"file" | "youtube">(initial?.video_url ? "youtube" : "file");
  const [file, setFile] = useState<File | null>(null);
  const [quizType, setQuizType] = useState<QuizType>(initial?.quiz_type ?? "single");
  const [options, setOptions] = useState<StepOption[]>(
    initial?.options?.length ? initial.options : [{ id: rid(), text: "" }, { id: rid(), text: "" }, { id: rid(), text: "" }],
  );
  const [correct, setCorrect] = useState<string[]>(initial?.quiz_type !== "text" ? (initial?.correct ?? []) : []);
  const [textAnswers, setTextAnswers] = useState(initial?.quiz_type === "text" ? (initial?.correct ?? []).join("\n") : "");
  const [explanation, setExplanation] = useState(initial?.explanation ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      let path = videoMode === "file" ? videoPath : null;
      if (kind === "video" && videoMode === "file" && file) {
        if (!file.type.startsWith("video/")) throw new Error("Выберите видеофайл (mp4, mov, webm)");
        path = await uploadFile("materials", `lessons/${lessonId}/steps`, file);
      }
      const r = await saveStep({
        id: initial?.id,
        lessonId,
        kind,
        title,
        body,
        videoPath: path,
        videoUrl: videoMode === "youtube" ? videoUrl : null,
        quizType,
        options,
        correct: quizType === "text" ? textAnswers.split("\n") : correct,
        explanation,
      });
      if (r.error) throw new Error(r.error);
      router.refresh();
      onDone();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="flex items-center gap-2 font-semibold">
        <Icon name={ICON[kind]} className="h-5 w-5 text-indigo-600" />
        {initial ? "Изменить" : "Новый шаг"}: {LABEL[kind].toLowerCase()}
      </div>

      {kind !== "quiz" && (
        <div>
          <label className="label">Заголовок</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} className="input" placeholder={kind === "video" ? "Например: Что такое переменная" : "Например: Как работает print()"} />
        </div>
      )}

      {kind === "video" && (
        <>
          <div className="flex gap-1 rounded-xl bg-slate-100 p-1">
            {(["file", "youtube"] as const).map((m) => (
              <button key={m} type="button" onClick={() => setVideoMode(m)} className={`tab flex-1 justify-center py-1.5 ${videoMode === m ? "tab-active" : ""}`}>
                {m === "file" ? "Загрузить файл" : "Ссылка YouTube"}
              </button>
            ))}
          </div>
          {videoMode === "file" ? (
            <div>
              <input type="file" accept="video/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="input" />
              <p className="hint">
                {videoPath && !file ? "Видео уже загружено. Выберите файл, чтобы заменить. " : ""}
                На бесплатном тарифе — до 50 МБ на файл.
              </p>
            </div>
          ) : (
            <div>
              <input value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} className="input" placeholder="https://youtube.com/watch?v=…" />
              <p className="hint">Ставьте видео на YouTube с доступом «по ссылке».</p>
            </div>
          )}
          <div>
            <label className="label">Описание под видео (необязательно)</label>
            <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={3} className="input" />
          </div>
        </>
      )}

      {kind === "theory" && (
        <div>
          <label className="label">Текст</label>
          <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={10} className="input font-mono text-[13px]" required />
          <p className="hint">
            Разметка: <code># Заголовок</code>, <code>- пункт</code>, <code>**жирный**</code>, <code>`код`</code>, <code>&gt; заметка</code>, блок кода между <code>```</code>.
          </p>
        </div>
      )}

      {kind === "quiz" && (
        <>
          <div>
            <label className="label">Вопрос</label>
            <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={3} className="input" placeholder="Что выведет print(2 + 3)?" required />
          </div>
          <div className="flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1">
            {([
              ["single", "Один ответ"],
              ["multiple", "Несколько"],
              ["text", "Ввести ответ"],
            ] as const).map(([t, l]) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setQuizType(t);
                  if (t === "single") setCorrect((c) => c.slice(0, 1));
                }}
                className={`tab flex-1 justify-center py-1.5 ${quizType === t ? "tab-active" : ""}`}
              >
                {l}
              </button>
            ))}
          </div>

          {quizType === "text" ? (
            <div>
              <label className="label">Правильные ответы (каждый с новой строки)</label>
              <textarea value={textAnswers} onChange={(e) => setTextAnswers(e.target.value)} rows={3} className="input" placeholder={"5\nпять"} />
              <p className="hint">Регистр, лишние пробелы и «ё/е» не учитываются.</p>
            </div>
          ) : (
            <div className="space-y-2">
              <label className="label">Варианты — отметьте правильные</label>
              {options.map((o, i) => {
                const on = correct.includes(o.id);
                return (
                  <div key={o.id} className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setCorrect((c) => (quizType === "single" ? [o.id] : on ? c.filter((x) => x !== o.id) : [...c, o.id]))}
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 transition ${on ? "border-emerald-500 bg-emerald-500 text-white" : "border-slate-200 bg-white text-slate-300 hover:border-emerald-300"}`}
                      aria-label="Правильный ответ"
                    >
                      <Icon name="check" className="h-5 w-5" />
                    </button>
                    <input
                      value={o.text}
                      onChange={(e) => setOptions((os) => os.map((x) => (x.id === o.id ? { ...x, text: e.target.value } : x)))}
                      className="input"
                      placeholder={`Вариант ${String.fromCharCode(65 + i)}`}
                    />
                    <button
                      type="button"
                      disabled={options.length <= 2}
                      onClick={() => {
                        setOptions((os) => os.filter((x) => x.id !== o.id));
                        setCorrect((c) => c.filter((x) => x !== o.id));
                      }}
                      className="btn-ghost p-2 disabled:opacity-30"
                      aria-label="Убрать вариант"
                    >
                      <Icon name="x" className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
              {options.length < 8 && (
                <button type="button" onClick={() => setOptions((os) => [...os, { id: rid(), text: "" }])} className="btn-ghost btn-sm">
                  <Icon name="plus" className="h-4 w-4" /> Вариант
                </button>
              )}
            </div>
          )}
          <div>
            <label className="label">Пояснение после верного ответа (необязательно)</label>
            <input value={explanation} onChange={(e) => setExplanation(e.target.value)} className="input" placeholder="2 + 3 = 5, print выводит результат" />
          </div>
        </>
      )}

      {error && <p className="text-sm text-red-700">{error}</p>}
      <div className="flex gap-2">
        <button className="btn" disabled={busy}>{busy ? "Сохраняем…" : "Сохранить"}</button>
        <button type="button" onClick={onDone} className="btn-secondary">Отмена</button>
      </div>
    </form>
  );
}
