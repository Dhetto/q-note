begin;

drop view if exists public.v_teaching_sessions_content_compat;

alter table public.books
  drop constraint if exists books_learning_module_id_fkey;

alter table public.correction_notes
  drop constraint if exists correction_notes_learning_level_id_fkey,
  drop constraint if exists correction_notes_learning_module_id_fkey,
  drop constraint if exists correction_notes_learning_topic_id_fkey;

alter table public.reading_progress
  drop constraint if exists reading_progress_learning_level_id_fkey,
  drop constraint if exists reading_progress_learning_module_id_fkey,
  drop constraint if exists reading_progress_learning_topic_id_fkey;

alter table public.surah_notes
  drop constraint if exists surah_notes_learning_level_id_fkey,
  drop constraint if exists surah_notes_learning_module_id_fkey,
  drop constraint if exists surah_notes_learning_topic_id_fkey;

alter table public.teaching_sessions
  drop constraint if exists teaching_sessions_learning_level_id_fkey,
  drop constraint if exists teaching_sessions_learning_level_id_fkey_new,
  drop constraint if exists teaching_sessions_learning_module_id_fkey,
  drop constraint if exists teaching_sessions_learning_module_level_fkey,
  drop constraint if exists teaching_sessions_learning_topic_id_fkey,
  drop constraint if exists teaching_sessions_learning_topic_module_fkey;

alter table public.topics
  drop constraint if exists theory_entries_learning_topic_id_fkey;

drop table if exists public.student_enrollments;

alter table public.books
  drop column if exists learning_module_id;

alter table public.correction_notes
  drop column if exists learning_level_id,
  drop column if exists learning_module_id,
  drop column if exists learning_topic_id;

alter table public.reading_progress
  drop column if exists learning_level_id,
  drop column if exists learning_module_id,
  drop column if exists learning_topic_id;

alter table public.surah_notes
  drop column if exists learning_level_id,
  drop column if exists learning_module_id,
  drop column if exists learning_topic_id;

alter table public.teaching_sessions
  drop column if exists learning_level_id,
  drop column if exists learning_module_id,
  drop column if exists learning_topic_id;

alter table public.topics
  drop column if exists learning_topic_id;

drop table if exists public.level_modules;
drop table if exists public.student_levels;
drop table if exists public.learning_topics;
drop table if exists public.learning_modules;
drop table if exists public.learning_levels;
drop table if exists public.learning_programs;

commit;
