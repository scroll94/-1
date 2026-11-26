-- Поэтапные уроки (как в Duolingo): видео → теория → вопросы
create table if not exists public.lesson_steps (
  id         uuid primary key default gen_random_uuid(),
  lesson_id  uuid not null references public.lessons (id) on delete cascade,
  position   int not null default 0,
  kind       text not null check (kind in ('video', 'theory', 'quiz')),
  title      text not null default '',
  body       text not null default '',          -- текст теории / вопрос / описание видео
  video_path text,                              -- загруженное видео (bucket "materials")
  video_url  text,                              -- или ссылка YouTube
  quiz_type  text check (quiz_type in ('single', 'multiple', 'text')),
  options    jsonb not null default '[]',       -- [{id, text}] — БЕЗ правильных ответов
  created_at timestamptz not null default now()
);
create index if not exists lesson_steps_lesson_idx on public.lesson_steps (lesson_id, position);

-- Правильные ответы хранятся отдельно: ученики их не видят
create table if not exists public.step_answers (
  step_id     uuid primary key references public.lesson_steps (id) on delete cascade,
  correct     jsonb not null default '[]',      -- id вариантов или допустимые текстовые ответы
  explanation text not null default ''
);

-- Прогресс ученика (пишет только сервер)
create table if not exists public.step_progress (
  step_id      uuid not null references public.lesson_steps (id) on delete cascade,
  student_id   uuid not null references public.profiles (id) on delete cascade,
  completed_at timestamptz not null default now(),
  primary key (step_id, student_id)
);
create index if not exists step_progress_student_idx on public.step_progress (student_id);

create or replace function public.step_class(step uuid)
returns uuid language sql stable security definer set search_path = public as $$
  select public.lesson_class(lesson_id) from public.lesson_steps where id = step
$$;

alter table public.lesson_steps  enable row level security;
alter table public.step_answers  enable row level security;
alter table public.step_progress enable row level security;

create policy "lesson_steps_select" on public.lesson_steps for select to authenticated
  using (public.can_view_class(public.lesson_class(lesson_id)));
create policy "lesson_steps_edit" on public.lesson_steps for all to authenticated
  using (public.can_edit_class(public.lesson_class(lesson_id)))
  with check (public.can_edit_class(public.lesson_class(lesson_id)));

create policy "step_answers_editors" on public.step_answers for all to authenticated
  using (public.can_edit_class(public.step_class(step_id)))
  with check (public.can_edit_class(public.step_class(step_id)));

create policy "step_progress_select" on public.step_progress for select to authenticated
  using (student_id = auth.uid() or public.can_edit_class(public.step_class(step_id)));
