alter table public.student_profiles
  add column if not exists id uuid default gen_random_uuid();

update public.student_profiles
set id = gen_random_uuid()
where id is null;

alter table public.student_profiles
  alter column id set not null;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'student_profiles_id_key'
  ) then
    alter table public.student_profiles
      add constraint student_profiles_id_key unique (id);
  end if;
end $$;

alter table public.student_profiles
  add column if not exists module_ids uuid[] not null default '{}',
  add column if not exists enrollment_date date,
  add column if not exists status text not null default 'active';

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

create table if not exists public.student_programs (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null
    references public.student_profiles(id) on delete cascade,
  program_id uuid not null
    references public.programs(id) on delete restrict,
  level_id uuid,
  order_index integer not null check (order_index >= 0),
  created_at timestamptz not null default now(),
  unique (student_id, program_id),
  unique (student_id, order_index),
  check (
    (order_index = 0 and level_id is not null)
    or (order_index > 0 and level_id is null)
  ),
  foreign key (level_id, program_id)
    references public.levels(id, program_id) on delete restrict
);

create index if not exists idx_student_programs_student_order
  on public.student_programs(student_id, order_index);
