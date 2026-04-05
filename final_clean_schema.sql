create extension if not exists pgcrypto;

create type public.app_role as enum ('student', 'teacher', 'guardian', 'admin');
create type public.account_status as enum ('active', 'inactive', 'suspended');
create type public.enrollment_status as enum ('active', 'paused', 'completed', 'withdrawn');
create type public.teaching_session_status as enum ('planned', 'in_progress', 'completed', 'cancelled');
create type public.note_category as enum (
  'forgetting',
  'reading',
  'letter',
  'makhraj',
  'tajweed',
  'other',
  'mistake',
  'reminder',
  'tip'
);
create type public.note_severity as enum ('low', 'medium', 'high');
create type public.note_status as enum ('open', 'closed');
create type public.category_type as enum ('age_range', 'level_based');
create type public.lifecycle_status as enum ('planned', 'live', 'completed', 'cancelled');
create type public.participant_sex as enum ('male', 'female');
create type public.selection_method as enum ('manual', 'random');
create type public.scoring_method as enum ('manual', 'automatic');
create type public.competition_role as enum ('owner', 'admin', 'judge', 'viewer');

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.user_profiles (
  user_id uuid primary key
    references auth.users(id) on delete cascade,
  display_name text,
  account_status public.account_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_roles (
  user_id uuid not null
    references auth.users(id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);

create table public.student_profiles (
  user_id uuid primary key
    references auth.users(id) on delete cascade,
  age integer check (age is null or age > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.teacher_profiles (
  user_id uuid primary key
    references auth.users(id) on delete cascade,
  experience_years integer check (experience_years is null or experience_years >= 0),
  certifications text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.guardian_profiles (
  user_id uuid primary key
    references auth.users(id) on delete cascade,
  age integer check (age is null or age > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.student_guardians (
  student_user_id uuid not null
    references auth.users(id) on delete cascade,
  guardian_user_id uuid not null
    references auth.users(id) on delete cascade,
  relationship_type text not null default 'guardian',
  created_at timestamptz not null default now(),
  primary key (student_user_id, guardian_user_id),
  check (student_user_id <> guardian_user_id)
);

create table public.student_teachers (
  student_user_id uuid not null
    references auth.users(id) on delete cascade,
  teacher_user_id uuid not null
    references auth.users(id) on delete cascade,
  assigned_by_user_id uuid
    references auth.users(id) on delete set null,
  assigned_at timestamptz not null default now(),
  primary key (student_user_id, teacher_user_id),
  check (student_user_id <> teacher_user_id)
);

create table public.learning_programs (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  description text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.learning_levels (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null
    references public.learning_programs(id) on delete restrict,
  level_no integer not null check (level_no > 0),
  code text not null,
  name text not null,
  description text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (program_id, level_no),
  unique (program_id, code),
  unique (program_id, sort_order),
  unique (id, program_id)
);

create table public.learning_modules (
  id uuid primary key default gen_random_uuid(),
  level_id uuid not null
    references public.learning_levels(id) on delete restrict,
  code text not null,
  name text not null,
  description text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (level_id, code),
  unique (level_id, sort_order),
  unique (id, level_id)
);

create table public.learning_topics (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null
    references public.learning_modules(id) on delete restrict,
  code text not null,
  name text not null,
  topic_type text,
  description text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (module_id, code),
  unique (module_id, sort_order),
  unique (id, module_id)
);

create table public.student_enrollments (
  id uuid primary key default gen_random_uuid(),
  student_user_id uuid not null
    references auth.users(id) on delete cascade,
  learning_program_id uuid not null
    references public.learning_programs(id) on delete restrict,
  current_learning_level_id uuid not null,
  status public.enrollment_status not null default 'active',
  enrolled_at timestamptz not null default now(),
  completed_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_user_id, learning_program_id),
  foreign key (current_learning_level_id, learning_program_id)
    references public.learning_levels(id, program_id) on delete restrict,
  check (completed_at is null or completed_at >= enrolled_at)
);

create table public.books (
  id uuid primary key default gen_random_uuid(),
  created_by_user_id uuid not null
    references auth.users(id) on delete cascade,
  title text not null,
  chapters text,
  total_pages integer check (total_pages is null or total_pages > 0),
  description text,
  is_default boolean not null default false,
  for_hurf_makhraj boolean not null default false,
  for_tajweed boolean not null default false,
  for_tahfidz boolean not null default false,
  learning_module_id uuid
    references public.learning_modules(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index books_one_default_per_user_idx
  on public.books (created_by_user_id)
  where is_default = true;

create table public.theory_entries (
  id uuid primary key default gen_random_uuid(),
  author_user_id uuid not null
    references auth.users(id) on delete cascade,
  learning_topic_id uuid not null
    references public.learning_topics(id) on delete restrict,
  title text not null,
  category text,
  content text not null,
  example text,
  common_mistakes text,
  correction_tips text,
  audio_url text,
  image_url text,
  metadata jsonb not null default '{}'::jsonb,
  sort_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (learning_topic_id, sort_order)
);

create table public.teaching_sessions (
  id uuid primary key default gen_random_uuid(),
  teacher_user_id uuid not null
    references auth.users(id) on delete cascade,
  book_id uuid
    references public.books(id) on delete set null,
  title text,
  status public.teaching_session_status not null default 'planned',
  started_at timestamptz,
  ended_at timestamptz,
  notes text,
  learning_level_id uuid
    references public.learning_levels(id) on delete restrict,
  learning_module_id uuid,
  learning_topic_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (learning_module_id, learning_level_id)
    references public.learning_modules(id, level_id) on delete restrict,
  foreign key (learning_topic_id, learning_module_id)
    references public.learning_topics(id, module_id) on delete restrict,
  check (
    (learning_module_id is null or learning_level_id is not null)
    and (learning_topic_id is null or learning_module_id is not null)
    and (ended_at is null or started_at is null or ended_at >= started_at)
  )
);

create table public.session_students (
  session_id uuid not null
    references public.teaching_sessions(id) on delete cascade,
  student_user_id uuid not null
    references auth.users(id) on delete cascade,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  primary key (session_id, student_user_id)
);

create table public.correction_notes (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null
    references auth.users(id) on delete cascade,
  learning_level_id uuid not null
    references public.learning_levels(id) on delete restrict,
  learning_module_id uuid not null,
  learning_topic_id uuid not null,
  letter_text text not null,
  category public.note_category not null default 'mistake',
  mistake_type text not null,
  note_text text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (learning_module_id, learning_level_id)
    references public.learning_modules(id, level_id) on delete restrict,
  foreign key (learning_topic_id, learning_module_id)
    references public.learning_topics(id, module_id) on delete restrict,
  unique (owner_user_id, learning_topic_id, letter_text, category, mistake_type)
);

create table public.letter_notes (
  id uuid primary key default gen_random_uuid(),
  author_user_id uuid not null
    references auth.users(id) on delete cascade,
  student_user_id uuid not null
    references auth.users(id) on delete cascade,
  teacher_user_id uuid
    references auth.users(id) on delete set null,
  letter text not null,
  note_text text,
  category public.note_category not null default 'mistake',
  subcategory text,
  severity public.note_severity not null default 'medium',
  audio_url text,
  practice_date date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.surah_notes (
  id uuid primary key default gen_random_uuid(),
  author_user_id uuid not null
    references auth.users(id) on delete cascade,
  student_user_id uuid not null
    references auth.users(id) on delete cascade,
  teacher_user_id uuid
    references auth.users(id) on delete set null,
  teaching_session_id uuid
    references public.teaching_sessions(id) on delete set null,
  surah_number integer not null check (surah_number between 1 and 114),
  ayah_number integer check (ayah_number is null or ayah_number > 0),
  note_text text,
  category public.note_category not null default 'mistake',
  severity public.note_severity not null default 'medium',
  status public.note_status not null default 'open',
  highlighted_text text,
  start_offset integer,
  end_offset integer,
  audio_url text,
  subcategory text,
  learning_level_id uuid
    references public.learning_levels(id) on delete restrict,
  learning_module_id uuid,
  learning_topic_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (learning_module_id, learning_level_id)
    references public.learning_modules(id, level_id) on delete restrict,
  foreign key (learning_topic_id, learning_module_id)
    references public.learning_topics(id, module_id) on delete restrict,
  check (
    (learning_module_id is null or learning_level_id is not null)
    and (learning_topic_id is null or learning_module_id is not null)
    and (start_offset is null or start_offset >= 0)
    and (end_offset is null or end_offset >= 0)
    and (start_offset is null or end_offset is null or end_offset >= start_offset)
  )
);

create table public.reading_progress (
  id uuid primary key default gen_random_uuid(),
  student_user_id uuid not null
    references auth.users(id) on delete cascade,
  teacher_user_id uuid
    references auth.users(id) on delete set null,
  recorded_by_user_id uuid not null
    references auth.users(id) on delete cascade,
  book_id uuid
    references public.books(id) on delete set null,
  practice_date date not null default current_date,
  last_chapter_read text,
  last_page_read integer check (last_page_read is null or last_page_read > 0),
  remarks text,
  learning_level_id uuid
    references public.learning_levels(id) on delete restrict,
  learning_module_id uuid,
  learning_topic_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (learning_module_id, learning_level_id)
    references public.learning_modules(id, level_id) on delete restrict,
  foreign key (learning_topic_id, learning_module_id)
    references public.learning_topics(id, module_id) on delete restrict,
  check (
    (learning_module_id is null or learning_level_id is not null)
    and (learning_topic_id is null or learning_module_id is not null)
  )
);

create table public.competitions (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null
    references auth.users(id) on delete cascade,
  title text not null,
  start_date timestamptz,
  end_date timestamptz,
  banner_url text,
  status public.lifecycle_status not null default 'planned',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date is null or start_date is null or end_date >= start_date)
);

create table public.competition_members (
  competition_id uuid not null
    references public.competitions(id) on delete cascade,
  user_id uuid not null
    references auth.users(id) on delete cascade,
  role public.competition_role not null default 'viewer',
  created_at timestamptz not null default now(),
  primary key (competition_id, user_id)
);

create table public.competition_categories (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null
    references public.competitions(id) on delete cascade,
  name text not null,
  category_type public.category_type not null default 'age_range',
  config jsonb not null default '{}'::jsonb,
  status public.lifecycle_status not null default 'planned',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (competition_id, name),
  unique (id, competition_id)
);

create table public.competition_participants (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null
    references public.competitions(id) on delete cascade,
  category_id uuid not null,
  student_user_id uuid
    references auth.users(id) on delete set null,
  display_name text not null,
  age integer not null check (age > 0),
  sex public.participant_sex not null default 'male',
  photo_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (category_id, competition_id)
    references public.competition_categories(id, competition_id) on delete restrict
);

create table public.competition_assessment_criteria (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null
    references public.competitions(id) on delete cascade,
  name text not null,
  weight_percentage numeric(5,2) not null default 25.00,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (competition_id, name)
);

create table public.category_assessment_criteria (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null
    references public.competition_categories(id) on delete cascade,
  name text not null,
  weight_percentage numeric(5,2) not null default 25.00,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (category_id, name)
);

create table public.competition_rounds (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null
    references public.competitions(id) on delete cascade,
  category_id uuid not null,
  round_type text not null,
  title text not null,
  round_number integer not null default 1,
  status public.lifecycle_status not null default 'planned',
  scoring_method public.scoring_method not null default 'manual',
  display_format text not null default '1_verse',
  verse_control text not null default 'manual',
  prompts_per_participant integer not null default 1 check (prompts_per_participant > 0),
  verses_per_prompt integer not null default 3 check (verses_per_prompt > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (category_id, competition_id)
    references public.competition_categories(id, competition_id) on delete restrict,
  unique (competition_id, category_id, round_number),
  unique (id, competition_id)
);

create table public.round_assessment_criteria (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null
    references public.competition_rounds(id) on delete cascade,
  name text not null,
  weight_percentage numeric(5,2) not null default 25.00,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (round_id, name)
);

create table public.competition_prompts (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null
    references public.competition_rounds(id) on delete cascade,
  prompt_number integer not null default 1,
  surah_number integer check (surah_number is null or surah_number between 1 and 114),
  start_verse integer,
  end_verse integer,
  selection_method public.selection_method not null default 'manual',
  participant_selection_method public.selection_method not null default 'random',
  status public.lifecycle_status not null default 'planned',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (round_id, prompt_number),
  check (
    (start_verse is null or start_verse > 0)
    and (end_verse is null or end_verse > 0)
    and (start_verse is null or end_verse is null or end_verse >= start_verse)
  )
);

create table public.prompt_participants (
  prompt_id uuid not null
    references public.competition_prompts(id) on delete cascade,
  participant_id uuid not null
    references public.competition_participants(id) on delete cascade,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  primary key (prompt_id, participant_id)
);

create table public.prompt_scores (
  id uuid primary key default gen_random_uuid(),
  prompt_id uuid not null
    references public.competition_prompts(id) on delete cascade,
  participant_id uuid not null
    references public.competition_participants(id) on delete cascade,
  criterion_id uuid not null
    references public.round_assessment_criteria(id) on delete cascade,
  judge_user_id uuid not null
    references auth.users(id) on delete cascade,
  score numeric(5,2) not null default 0 check (score >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (prompt_id, participant_id, criterion_id, judge_user_id)
);

create index idx_user_roles_role on public.user_roles(role);

create index idx_student_teachers_teacher on public.student_teachers(teacher_user_id);
create index idx_student_guardians_guardian on public.student_guardians(guardian_user_id);

create index idx_learning_levels_program on public.learning_levels(program_id, sort_order);
create index idx_learning_modules_level on public.learning_modules(level_id, sort_order);
create index idx_learning_topics_module on public.learning_topics(module_id, sort_order);

create index idx_student_enrollments_student on public.student_enrollments(student_user_id, status);
create index idx_books_owner on public.books(created_by_user_id);
create index idx_theory_entries_topic on public.theory_entries(learning_topic_id, sort_order);

create index idx_teaching_sessions_teacher on public.teaching_sessions(teacher_user_id, status, started_at);
create index idx_teaching_sessions_curriculum on public.teaching_sessions(learning_level_id, learning_module_id, learning_topic_id);

create index idx_letter_notes_student_date on public.letter_notes(student_user_id, practice_date desc);
create index idx_surah_notes_student on public.surah_notes(student_user_id, surah_number, ayah_number);
create index idx_reading_progress_student_date on public.reading_progress(student_user_id, practice_date desc);

create index idx_competition_members_user on public.competition_members(user_id, role);
create index idx_competition_participants_category on public.competition_participants(category_id);
create index idx_competition_rounds_competition on public.competition_rounds(competition_id, category_id, round_number);
create index idx_competition_prompts_round on public.competition_prompts(round_id, prompt_number);
create index idx_prompt_scores_prompt on public.prompt_scores(prompt_id, participant_id);

create trigger trg_user_profiles_set_updated_at
before update on public.user_profiles
for each row execute function public.set_updated_at();

create trigger trg_student_profiles_set_updated_at
before update on public.student_profiles
for each row execute function public.set_updated_at();

create trigger trg_teacher_profiles_set_updated_at
before update on public.teacher_profiles
for each row execute function public.set_updated_at();

create trigger trg_guardian_profiles_set_updated_at
before update on public.guardian_profiles
for each row execute function public.set_updated_at();

create trigger trg_learning_programs_set_updated_at
before update on public.learning_programs
for each row execute function public.set_updated_at();

create trigger trg_learning_levels_set_updated_at
before update on public.learning_levels
for each row execute function public.set_updated_at();

create trigger trg_learning_modules_set_updated_at
before update on public.learning_modules
for each row execute function public.set_updated_at();

create trigger trg_learning_topics_set_updated_at
before update on public.learning_topics
for each row execute function public.set_updated_at();

create trigger trg_student_enrollments_set_updated_at
before update on public.student_enrollments
for each row execute function public.set_updated_at();

create trigger trg_books_set_updated_at
before update on public.books
for each row execute function public.set_updated_at();

create trigger trg_theory_entries_set_updated_at
before update on public.theory_entries
for each row execute function public.set_updated_at();

create trigger trg_teaching_sessions_set_updated_at
before update on public.teaching_sessions
for each row execute function public.set_updated_at();

create trigger trg_correction_notes_set_updated_at
before update on public.correction_notes
for each row execute function public.set_updated_at();

create trigger trg_letter_notes_set_updated_at
before update on public.letter_notes
for each row execute function public.set_updated_at();

create trigger trg_surah_notes_set_updated_at
before update on public.surah_notes
for each row execute function public.set_updated_at();

create trigger trg_reading_progress_set_updated_at
before update on public.reading_progress
for each row execute function public.set_updated_at();

create trigger trg_competitions_set_updated_at
before update on public.competitions
for each row execute function public.set_updated_at();

create trigger trg_competition_categories_set_updated_at
before update on public.competition_categories
for each row execute function public.set_updated_at();

create trigger trg_competition_participants_set_updated_at
before update on public.competition_participants
for each row execute function public.set_updated_at();

create trigger trg_competition_rounds_set_updated_at
before update on public.competition_rounds
for each row execute function public.set_updated_at();

create trigger trg_competition_prompts_set_updated_at
before update on public.competition_prompts
for each row execute function public.set_updated_at();

create trigger trg_prompt_scores_set_updated_at
before update on public.prompt_scores
for each row execute function public.set_updated_at();
