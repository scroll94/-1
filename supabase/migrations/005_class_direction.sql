-- Направление группы (как на лендинге Шаңырақ Code)
alter table public.classes add column if not exists direction text not null default 'other';
alter table public.classes drop constraint if exists classes_direction_check;
alter table public.classes add constraint classes_direction_check check (direction in ('code', 'math', 'games', 'other'));
alter table public.classes add column if not exists description text not null default '';
