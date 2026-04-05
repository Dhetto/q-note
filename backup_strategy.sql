-- Strongly recommended outside SQL as well:
-- pg_dump --schema=public --file=qnote_public_backup_before_refactor.sql <db_name>

create schema if not exists backup_20260328;

create table backup_20260328.users as table public.users;
create table backup_20260328.user_roles as table public.user_roles;
create table backup_20260328.student_profiles as table public.student_profiles;
create table backup_20260328.teacher_profiles as table public.teacher_profiles;
create table backup_20260328.guardian_profiles as table public.guardian_profiles;
create table backup_20260328.student_guardians as table public.student_guardians;
create table backup_20260328.student_teachers as table public.student_teachers;
create table backup_20260328.student_levels as table public.student_levels;
create table backup_20260328.level_modules as table public.level_modules;
create table backup_20260328.learning_programs as table public.learning_programs;
create table backup_20260328.learning_levels as table public.learning_levels;
create table backup_20260328.learning_modules as table public.learning_modules;
create table backup_20260328.learning_topics as table public.learning_topics;
create table backup_20260328.books as table public.books;
create table backup_20260328.theory_entries as table public.theory_entries;
create table backup_20260328.correction_notes as table public.correction_notes;
create table backup_20260328.letter_notes as table public.letter_notes;
create table backup_20260328.student_notes as table public.student_notes;
create table backup_20260328.surah_notes as table public.surah_notes;
create table backup_20260328.reading_progress as table public.reading_progress;
create table backup_20260328.teaching_sessions as table public.teaching_sessions;
create table backup_20260328.session_students as table public.session_students;
create table backup_20260328.competitions as table public.competitions;
create table backup_20260328.competition_members as table public.competition_members;
create table backup_20260328.competition_categories as table public.competition_categories;
create table backup_20260328.competition_participants as table public.competition_participants;
create table backup_20260328.competition_rounds as table public.competition_rounds;
create table backup_20260328.competition_prompts as table public.competition_prompts;
create table backup_20260328.prompt_participants as table public.prompt_participants;
create table backup_20260328.prompt_scores as table public.prompt_scores;
