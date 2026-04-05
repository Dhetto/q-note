begin;

create extension if not exists pgcrypto;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'levels_id_program_id_key'
  ) then
    alter table public.levels
      add constraint levels_id_program_id_key unique (id, program_id);
  end if;
end $$;

do $$
begin
  if not exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'student_profiles'
      and column_name = 'module_ids'
  ) then
    alter table public.student_profiles
      add column module_ids uuid[] not null default '{}';
  end if;

  if not exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'student_profiles'
      and column_name = 'enrollment_date'
  ) then
    alter table public.student_profiles
      add column enrollment_date date null;
  end if;

  if not exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'student_profiles'
      and column_name = 'status'
  ) then
    alter table public.student_profiles
      add column status text not null default 'active';
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'student_profiles_status_check'
  ) then
    alter table public.student_profiles
      add constraint student_profiles_status_check
      check (status in ('active', 'paused', 'completed', 'withdrawn'));
  end if;
end $$;

create table if not exists public.student_programs (
  id uuid primary key default gen_random_uuid(),
  student_user_id uuid not null references auth.users(id) on delete cascade,
  program_id uuid not null references public.programs(id) on delete cascade,
  level_id uuid not null,
  order_index integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint student_programs_student_program_unique unique (student_user_id, program_id),
  constraint student_programs_student_order_unique unique (student_user_id, order_index),
  constraint student_programs_level_program_fkey
    foreign key (level_id, program_id)
    references public.levels(id, program_id)
    on delete restrict
);

insert into public.student_programs (student_user_id, program_id, level_id, order_index)
select
  sp.user_id,
  resolved_level.program_id,
  resolved_level.id,
  0
from public.student_profiles sp
join lateral (
  select l.id, l.program_id
  from public.levels l
  where l.id::text = coalesce(nullif(sp.level, ''), '00000000-0000-0000-0000-000000000000')
     or l.name = sp.level
     or l.level_code = sp.level
  order by l.order_index nulls last, l.created_at
  limit 1
) resolved_level on true
where not exists (
  select 1
  from public.student_programs existing
  where existing.student_user_id = sp.user_id
);

do $$
begin
  if not exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'student_teachers'
      and column_name = 'assigned_at'
  ) then
    alter table public.student_teachers
      add column assigned_at timestamptz not null default now();
  end if;
end $$;

create index if not exists idx_student_programs_student_user_id on public.student_programs(student_user_id);
create index if not exists idx_student_programs_program_id on public.student_programs(program_id);
create index if not exists idx_student_programs_level_id on public.student_programs(level_id);
create index if not exists idx_student_teachers_teacher_user_id on public.student_teachers(teacher_user_id);
create index if not exists idx_teacher_modules_teacher_user_id on public.teacher_modules(teacher_user_id);
create index if not exists idx_teacher_topics_teacher_user_id on public.teacher_topics(teacher_user_id);

update public.modules m
set level_id = (
  select l.id
  from public.levels l
  where l.program_id = m.program_id
  order by l.order_index nulls last, l.created_at
  limit 1
)
where m.level_id is null;

alter table public.modules
  drop constraint if exists modules_level_id_program_id_fkey;

alter table public.modules
  add constraint modules_level_program_fkey
  foreign key (level_id, program_id)
  references public.levels(id, program_id)
  on delete cascade;

alter table public.modules
  alter column level_id set not null;

alter table public.topics
  alter column module_id set not null;

alter table public.sub_topics
  alter column topic_id set not null;

alter table public.teaching_sessions
  drop constraint if exists teaching_sessions_level_id_fkey;

alter table public.teaching_sessions
  drop constraint if exists teaching_sessions_learning_level_id_fkey;

alter table public.teaching_sessions
  drop constraint if exists teaching_sessions_learning_level_id_fkey_new;

alter table public.teaching_sessions
  drop constraint if exists teaching_sessions_learning_module_id_fkey;

alter table public.teaching_sessions
  drop constraint if exists teaching_sessions_learning_module_level_fkey;

alter table public.teaching_sessions
  drop constraint if exists teaching_sessions_learning_topic_id_fkey;

alter table public.teaching_sessions
  drop constraint if exists teaching_sessions_learning_topic_module_fkey;

alter table public.teaching_sessions
  add constraint teaching_sessions_level_id_fkey
  foreign key (level_id)
  references public.levels(id)
  on delete set null;

alter table public.session_students
  drop constraint if exists session_students_student_user_id_fkey;

alter table public.session_students
  add constraint session_students_student_user_id_fkey
  foreign key (student_user_id)
  references auth.users(id)
  on delete cascade;

create unique index if not exists session_students_session_student_unique
  on public.session_students(session_id, student_user_id);

commit;
