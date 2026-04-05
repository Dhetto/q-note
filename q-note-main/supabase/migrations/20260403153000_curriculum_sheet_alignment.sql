begin;

alter table public.programs
  add column if not exists level numeric;

alter table public.modules
  add column if not exists level numeric;

update public.programs p
set level = derived.program_level
from (
  select
    l.program_id,
    min(split_part(l.level_code, '.', 1)::numeric) as program_level
  from public.levels l
  where l.level_code ~ '^[0-9]+(\.[0-9]+)?$'
  group by l.program_id
) as derived
where p.id = derived.program_id
  and p.level is null;

update public.modules m
set level = l.level_code::numeric
from public.levels l
where l.id = m.level_id
  and l.level_code ~ '^[0-9]+(\.[0-9]+)?$'
  and m.level is null;

create index if not exists idx_programs_level on public.programs(level);
create index if not exists idx_modules_level on public.modules(level);

commit;
