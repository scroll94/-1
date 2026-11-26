import Link from "next/link";
import { notFound } from "next/navigation";
import { canEditClass, getSession } from "@/lib/auth";
import { signedUrls } from "@/lib/storage";
import { classPath } from "@/lib/progress";
import { Flash } from "@/components/Flash";
import { ConfirmButton } from "@/components/ConfirmButton";
import { Icon } from "@/components/Icon";
import { MaterialUpload } from "@/components/MaterialUpload";
import { StepPlayer, type PlayerStep } from "@/components/StepPlayer";
import { StepEditor, type EditorStep } from "@/components/StepEditor";
import { EmptyState, PageHeader } from "@/components/ui";
import { emailToLogin, formatDate, youtubeEmbed, type Row } from "@/lib/utils";
import { addLink, deleteLesson, deleteMaterial, updateLesson } from "../../actions";

export default async function LessonPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; ok?: string; preview?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase, profile } = await getSession();
  const { data: lesson } = await supabase
    .from("lessons")
    .select("id, title, content, position, course_id, courses(id, title, class_id)")
    .eq("id", id)
    .maybeSingle();
  if (!lesson) notFound();
  const l = lesson as Row;
  const classId: string = l.courses?.class_id;
  const editor = await canEditClass(classId);

  const [{ data: stepsData }, { data: matsData }, { data: asgData }, lessons] = await Promise.all([
    supabase.from("lesson_steps").select("*").eq("lesson_id", id).order("position").order("created_at"),
    supabase.from("materials").select("*").eq("lesson_id", id).order("created_at"),
    supabase.from("assignments").select("id, title, due_at").eq("lesson_id", id).order("due_at"),
    classPath(supabase, classId, profile.id, editor),
  ]);
  const allLessons = lessons.flatMap((t) => t.lessons);
  const steps = (stepsData ?? []) as Row[];
  const materials = (matsData ?? []) as Row[];
  const assignments = (asgData ?? []) as Row[];
  const me = allLessons.find((x) => x.id === id);
  const idx = allLessons.findIndex((x) => x.id === id);
  const nextLesson = allLessons[idx + 1];
  const topicIdx = allLessons.filter((x) => x.courseId === l.course_id).findIndex((x) => x.id === id);
  const courseHref = editor ? `/courses/${l.course_id}` : `/classes/${classId}`;
  const watermark = `${profile.full_name || ""} · ${emailToLogin(profile.email)}`;

  // Урок закрыт, пока не пройдены предыдущие
  if (me?.locked) {
    return (
      <div className="card-flat mx-auto mt-10 max-w-md">
        <EmptyState
          icon="lock"
          title="Урок пока закрыт"
          text="Сначала пройдите предыдущие уроки — этот откроется автоматически."
          action={<Link href={courseHref} className="btn">К пути обучения</Link>}
        />
      </div>
    );
  }

  const urls = await signedUrls(supabase, "materials", [...materials.map((m) => m.storage_path), ...steps.map((s) => s.video_path)]);

  const extras = (assignments.length > 0 || materials.some((m) => m.kind !== "video")) && (
    <div className="space-y-4">
      {assignments.length > 0 && (
        <section className="card-flat overflow-hidden">
          <div className="border-b border-slate-100 px-5 py-3 font-semibold">Домашнее задание</div>
          <ul className="divide-y divide-slate-100">
            {assignments.map((a) => (
              <li key={a.id}>
                <Link href={`/assignments/${a.id}`} className="flex items-center gap-3 px-5 py-3 text-slate-900 no-underline hover:bg-slate-50">
                  <Icon name="clipboard" className="h-5 w-5 text-indigo-600" />
                  <span className="flex-1 truncate text-sm font-medium">{a.title}</span>
                  <span className="text-xs text-slate-500">{a.due_at ? `до ${formatDate(a.due_at)}` : ""}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {materials.filter((m) => m.kind !== "video").length > 0 && (
        <section className="card-flat overflow-hidden">
          <div className="border-b border-slate-100 px-5 py-3 font-semibold">Материалы</div>
          <ul className="divide-y divide-slate-100">
            {materials
              .filter((m) => m.kind !== "video")
              .map((m) => (
                <li key={m.id} className="flex items-center gap-3 px-5 py-3">
                  <Icon name={m.kind === "link" ? "link" : "file"} className="h-4 w-4 text-slate-400" />
                  <a href={m.kind === "link" ? m.url : urls.get(m.storage_path)} target="_blank" rel="noopener noreferrer" className="truncate text-sm font-medium">
                    {m.name}
                  </a>
                </li>
              ))}
          </ul>
        </section>
      )}
    </div>
  );

  const playerSteps = async (): Promise<PlayerStep[]> => {
    const { data: prog } = steps.length
      ? await supabase.from("step_progress").select("step_id").eq("student_id", profile.id).in("step_id", steps.map((s) => s.id))
      : { data: [] };
    const done = new Set((prog ?? []).map((p) => p.step_id));
    return steps.map((s) => ({
      id: s.id,
      kind: s.kind,
      title: s.title,
      body: s.body,
      videoSrc: s.video_path ? urls.get(s.video_path) : undefined,
      youtube: s.video_url ? (youtubeEmbed(s.video_url) ?? undefined) : undefined,
      quizType: s.quiz_type ?? undefined,
      options: Array.isArray(s.options) ? s.options : [],
      done: done.has(s.id),
    }));
  };

  // ---------- Ученик (или учитель в режиме просмотра) ----------
  if ((!editor || sp.preview === "1") && steps.length > 0) {
    return (
      <StepPlayer
        lessonTitle={l.title}
        steps={await playerSteps()}
        watermark={watermark}
        exitHref={editor ? `/lessons/${id}` : courseHref}
        nextLessonHref={nextLesson ? `/lessons/${nextLesson.id}` : undefined}
        preview={editor}
        extras={extras || undefined}
      />
    );
  }

  if (!editor) {
    // Урок без шагов: показываем конспект и материалы как есть
    return (
      <div className="space-y-6">
        <PageHeader title={l.title} back={{ href: courseHref, label: l.courses?.title ?? "Курс" }} />
        {l.content ? (
          <section className="card whitespace-pre-wrap">{l.content}</section>
        ) : (
          !extras && <div className="card-flat"><EmptyState icon="video" title="Материалы скоро появятся" /></div>
        )}
        {extras}
        {nextLesson && (
          <Link href={`/lessons/${nextLesson.id}`} className="btn">Следующий урок <Icon name="chevron" className="h-4 w-4" /></Link>
        )}
      </div>
    );
  }

  // ---------- Учитель / админ: редактор ----------
  const { data: answersData } = steps.length
    ? await supabase.from("step_answers").select("*").in("step_id", steps.map((s) => s.id))
    : { data: [] };
  const answers = new Map(((answersData ?? []) as Row[]).map((a) => [a.step_id, a]));
  const editorSteps: EditorStep[] = steps.map((s) => ({
    id: s.id,
    kind: s.kind,
    title: s.title,
    body: s.body,
    video_path: s.video_path,
    video_url: s.video_url,
    quiz_type: s.quiz_type,
    options: Array.isArray(s.options) ? s.options : [],
    correct: Array.isArray(answers.get(s.id)?.correct) ? answers.get(s.id).correct.map(String) : [],
    explanation: answers.get(s.id)?.explanation ?? "",
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title={l.title}
        subtitle={`Урок ${topicIdx + 1} · ${steps.length} шагов`}
        back={{ href: courseHref, label: l.courses?.title ?? "Курс" }}
        actions={
          steps.length > 0 && (
            <Link href={`/lessons/${id}?preview=1`} className="btn">
              <Icon name="eye" className="h-4 w-4" /> Как видит ученик
            </Link>
          )
        }
      />
      <Flash error={sp.error} ok={sp.ok} />

      <section>
        <h2 className="mb-1 text-lg">Шаги урока</h2>
        <p className="muted mb-4">Ученик проходит шаги по порядку: смотрит видео, читает теорию и отвечает на вопросы.</p>
        <StepEditor lessonId={id} steps={editorSteps} />
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card">
          <h2 className="mb-1">Файлы к уроку</h2>
          <p className="muted mb-4">PDF, презентации — ученик увидит их в конце урока.</p>
          {materials.length > 0 && (
            <ul className="mb-4 divide-y divide-slate-100 rounded-xl border border-slate-100">
              {materials.map((m) => (
                <li key={m.id} className="flex items-center gap-3 px-3 py-2">
                  <Icon name={m.kind === "link" ? "link" : m.kind === "video" ? "play" : "file"} className="h-4 w-4 text-slate-400" />
                  <span className="flex-1 truncate text-sm">{m.name}</span>
                  <form action={deleteMaterial}>
                    <input type="hidden" name="id" value={m.id} />
                    <input type="hidden" name="lesson_id" value={id} />
                    <ConfirmButton message={`Удалить «${m.name}»?`} className="btn-danger btn-sm"><Icon name="trash" className="h-4 w-4" /></ConfirmButton>
                  </form>
                </li>
              ))}
            </ul>
          )}
          <MaterialUpload lessonId={id} />
          <form action={addLink} className="mt-4 space-y-2 border-t border-slate-100 pt-4">
            <input type="hidden" name="lesson_id" value={id} />
            <label className="label">Или ссылка</label>
            <div className="flex gap-2">
              <input name="url" className="input" placeholder="https://…" required />
              <button className="btn-secondary">Добавить</button>
            </div>
            <input name="name" className="input" placeholder="Название ссылки" />
          </form>
        </section>

        <section className="card">
          <div className="mb-4 flex items-center justify-between">
            <h2>Домашнее задание</h2>
            <Link href={`/classes/${classId}/new-assignment?lesson=${id}`} className="btn-ghost btn-sm"><Icon name="plus" className="h-4 w-4" /> Добавить</Link>
          </div>
          {assignments.length === 0 ? (
            <p className="muted">К уроку нет заданий.</p>
          ) : (
            <ul className="space-y-2">
              {assignments.map((a) => (
                <li key={a.id}><Link href={`/assignments/${a.id}`} className="text-sm font-medium">{a.title}</Link></li>
              ))}
            </ul>
          )}
          <details className="mt-6 border-t border-slate-100 pt-4">
            <summary className="flex cursor-pointer list-none items-center gap-2 font-semibold [&::-webkit-details-marker]:hidden">
              <Icon name="edit" className="h-4 w-4" /> Настройки урока
            </summary>
            <form action={updateLesson} className="mt-4 space-y-3">
              <input type="hidden" name="id" value={id} />
              <input type="hidden" name="content" value={l.content ?? ""} />
              <div className="grid gap-3 sm:grid-cols-[1fr_110px]">
                <input name="title" defaultValue={l.title} className="input" required />
                <input name="position" type="number" defaultValue={l.position} className="input" title="Порядковый номер" />
              </div>
              <button className="btn-secondary">Сохранить</button>
            </form>
            <form action={deleteLesson} className="mt-3">
              <input type="hidden" name="id" value={id} />
              <input type="hidden" name="course_id" value={l.course_id} />
              <ConfirmButton message="Удалить урок со всеми шагами и материалами?"><Icon name="trash" className="h-4 w-4" /> Удалить урок</ConfirmButton>
            </form>
          </details>
        </section>
      </div>
    </div>
  );
}
