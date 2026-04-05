begin;

create extension if not exists pgcrypto;

create table if not exists public.programs (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name_en text not null,
  name_id text not null,
  name_ar text not null,
  alias text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.levels (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs(id) on delete cascade,
  level_code text not null,
  order_index integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (program_id, level_code),
  unique (id, program_id)
);

create table if not exists public.modules (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs(id) on delete cascade,
  level_id uuid not null references public.levels(id) on delete cascade,
  key text not null unique,
  name_en text not null,
  name_id text not null,
  name_ar text not null,
  alias text not null,
  order_index integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (level_id, program_id) references public.levels(id, program_id) on delete cascade
);

create table if not exists public.topics (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.modules(id) on delete cascade,
  key text not null,
  name_en text not null,
  name_id text not null,
  name_ar text not null,
  alias text not null,
  order_index integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (module_id, key)
);

create table if not exists public.sub_topics (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.topics(id) on delete cascade,
  key text not null,
  name_en text not null,
  name_id text not null,
  name_ar text not null,
  alias text not null,
  order_index integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (topic_id, key)
);

create table if not exists public.teacher_modules (
  teacher_user_id uuid not null references auth.users(id) on delete cascade,
  module_id uuid not null references public.modules(id) on delete cascade,
  assigned_at timestamptz not null default now(),
  primary key (teacher_user_id, module_id)
);

create table if not exists public.teacher_topics (
  teacher_user_id uuid not null references auth.users(id) on delete cascade,
  topic_id uuid not null references public.topics(id) on delete cascade,
  assigned_at timestamptz not null default now(),
  primary key (teacher_user_id, topic_id)
);

alter table public.modules
  add column if not exists program_id uuid;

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
    from pg_constraint
    where conname = 'modules_program_id_fkey'
  ) then
    alter table public.modules
      add constraint modules_program_id_fkey
      foreign key (program_id) references public.programs(id) on delete cascade;
  end if;
end $$;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'modules_level_id_program_id_fkey'
  ) then
    alter table public.modules
      add constraint modules_level_id_program_id_fkey
      foreign key (level_id, program_id) references public.levels(id, program_id) on delete cascade;
  end if;
end $$;

do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'levels'
      and column_name = 'name'
  ) then
    update public.levels
    set level_code = coalesce(nullif(level_code, ''), nullif(name, ''), level_code)
    where coalesce(level_code, '') = '';
  end if;
end $$;

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'levels' and column_name = 'sort_order'
  ) then
    update public.levels
    set order_index = coalesce(order_index, sort_order, 0)
    where order_index is null or order_index = 0;
  end if;
end $$;

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'modules' and column_name = 'module_key'
  ) then
    update public.modules
    set key = coalesce(nullif(key, ''), nullif(module_key, ''), key)
    where coalesce(key, '') = '';
  end if;
end $$;

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'modules' and column_name = 'name'
  ) then
    update public.modules
    set
      name_en = coalesce(nullif(name_en, ''), nullif(name, ''), name_en),
      name_id = coalesce(nullif(name_id, ''), nullif(name, ''), name_id),
      name_ar = coalesce(nullif(name_ar, ''), nullif(name, ''), name_ar),
      alias = coalesce(nullif(alias, ''), nullif(name, ''), alias)
    where true;
  end if;
end $$;

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'modules' and column_name = 'sort_order'
  ) then
    update public.modules
    set order_index = coalesce(order_index, sort_order, 0)
    where order_index is null or order_index = 0;
  end if;
end $$;

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'topics' and column_name = 'topic_name'
  ) then
    update public.topics
    set
      name_en = coalesce(nullif(name_en, ''), nullif(topic_name, ''), name_en),
      name_id = coalesce(nullif(name_id, ''), nullif(topic_name, ''), name_id),
      name_ar = coalesce(nullif(name_ar, ''), nullif(topic_name, ''), name_ar),
      alias = coalesce(nullif(alias, ''), nullif(topic_name, ''), alias)
    where true;
  end if;
end $$;

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'topics' and column_name = 'sort_order'
  ) then
    update public.topics
    set order_index = coalesce(order_index, sort_order, 0)
    where order_index is null or order_index = 0;
  end if;
end $$;

alter table public.programs
  alter column alias set not null;

alter table public.levels
  alter column program_id set not null,
  alter column level_code set not null,
  alter column order_index set not null;

alter table public.modules
  alter column program_id set not null,
  alter column level_id set not null,
  alter column key set not null,
  alter column name_en set not null,
  alter column name_id set not null,
  alter column name_ar set not null,
  alter column alias set not null,
  alter column order_index set not null;

alter table public.topics
  alter column module_id set not null,
  alter column key set not null,
  alter column name_en set not null,
  alter column name_id set not null,
  alter column name_ar set not null,
  alter column alias set not null,
  alter column order_index set not null;

alter table public.sub_topics
  alter column topic_id set not null,
  alter column key set not null,
  alter column name_en set not null,
  alter column name_id set not null,
  alter column name_ar set not null,
  alter column alias set not null,
  alter column order_index set not null;

update public.modules m
set program_id = l.program_id
from public.levels l
where l.id = m.level_id
  and (m.program_id is null or m.program_id <> l.program_id);

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'topics' and column_name = 'level_id'
  ) then
    alter table public.topics drop column level_id;
  end if;
end $$;

delete from public.topics t
where not exists (
  select 1
  from public.modules m
  where m.id = t.module_id
);

delete from public.sub_topics st
where not exists (
  select 1
  from public.topics t
  where t.id = st.topic_id
);

delete from public.modules m
where not exists (
  select 1
  from public.levels l
  where l.id = m.level_id
);

delete from public.levels l
where not exists (
  select 1
  from public.programs p
  where p.id = l.program_id
);

create index if not exists idx_levels_program_order on public.levels(program_id, order_index, level_code);
create index if not exists idx_modules_program_order on public.modules(program_id, order_index, key);
create index if not exists idx_modules_level_order on public.modules(level_id, order_index, key);
create index if not exists idx_topics_module_order on public.topics(module_id, order_index, key);
create index if not exists idx_sub_topics_topic_order on public.sub_topics(topic_id, order_index, key);
create index if not exists idx_teacher_modules_teacher on public.teacher_modules(teacher_user_id, module_id);
create index if not exists idx_teacher_topics_teacher on public.teacher_topics(teacher_user_id, topic_id);

commit;

select 'topics_without_module' as check_name, count(*) as total
from public.topics
where module_id is null;

select 'modules_without_level' as check_name, count(*) as total
from public.modules
where level_id is null;

select 'levels_without_program' as check_name, count(*) as total
from public.levels
where program_id is null;
