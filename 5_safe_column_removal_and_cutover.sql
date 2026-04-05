begin;

-- stop legacy mutation first
drop trigger if exists trg_sync_correction_notes_to_learning_refs on public.correction_notes;
drop trigger if exists trg_sync_teaching_sessions_to_learning_refs on public.teaching_sessions;
drop function if exists public.sync_correction_notes_to_learning_refs();
drop function if exists public.sync_teaching_sessions_to_learning_refs();
drop function if exists public.teacher_create_session(uuid, text, uuid, text, integer, uuid, text);

-- archive old tables before rename
alter table public.users rename to users_legacy;
alter table public.user_roles rename to user_roles_legacy;
alter table public.student_profiles rename to student_profiles_legacy;
alter table public.teacher_profiles rename to teacher_profiles_legacy;
alter table public.guardian_profiles rename to guardian_profiles_legacy;
alter table public.student_guardians rename to student_guardians_legacy;
alter table public.student_teachers rename to student_teachers_legacy;
alter table public.learning_programs rename to learning_programs_legacy;
alter table public.learning_levels rename to learning_levels_legacy;
alter table public.learning_modules rename to learning_modules_legacy;
alter table public.learning_topics rename to learning_topics_legacy;
alter table public.books rename to books_legacy;
alter table public.theory_entries rename to theory_entries_legacy;
alter table public.correction_notes rename to correction_notes_legacy;
alter table public.letter_notes rename to letter_notes_legacy;
alter table public.student_notes rename to student_notes_legacy;
alter table public.surah_notes rename to surah_notes_legacy;
alter table public.reading_progress rename to reading_progress_legacy;
alter table public.teaching_sessions rename to teaching_sessions_legacy;
alter table public.session_students rename to session_students_legacy;
alter table public.competitions rename to competitions_legacy;
alter table public.competition_members rename to competition_members_legacy;
alter table public.competition_categories rename to competition_categories_legacy;
alter table public.competition_participants rename to competition_participants_legacy;
alter table public.competition_assessment_criteria rename to competition_assessment_criteria_legacy;
alter table public.category_assessment_criteria rename to category_assessment_criteria_legacy;
alter table public.competition_rounds rename to competition_rounds_legacy;
alter table public.round_assessment_criteria rename to round_assessment_criteria_legacy;
alter table public.competition_prompts rename to competition_prompts_legacy;
alter table public.prompt_participants rename to prompt_participants_legacy;
alter table public.prompt_scores rename to prompt_scores_legacy;
alter table public.student_levels rename to student_levels_legacy;
alter table public.level_modules rename to level_modules_legacy;

-- activate clean tables
alter table public.user_profiles_new rename to user_profiles;
alter table public.user_roles_new rename to user_roles;
alter table public.student_profiles_new rename to student_profiles;
alter table public.teacher_profiles_new rename to teacher_profiles;
alter table public.guardian_profiles_new rename to guardian_profiles;
alter table public.student_guardians_new rename to student_guardians;
alter table public.student_teachers_new rename to student_teachers;
alter table public.learning_programs_new rename to learning_programs;
alter table public.learning_levels_new rename to learning_levels;
alter table public.learning_modules_new rename to learning_modules;
alter table public.learning_topics_new rename to learning_topics;
alter table public.student_enrollments_new rename to student_enrollments;
alter table public.books_new rename to books;
alter table public.theory_entries_new rename to theory_entries;
alter table public.teaching_sessions_new rename to teaching_sessions;
alter table public.session_students_new rename to session_students;
alter table public.correction_notes_new rename to correction_notes;
alter table public.letter_notes_new rename to letter_notes;
alter table public.surah_notes_new rename to surah_notes;
alter table public.reading_progress_new rename to reading_progress;
alter table public.competitions_new rename to competitions;
alter table public.competition_members_new rename to competition_members;
alter table public.competition_categories_new rename to competition_categories;
alter table public.competition_participants_new rename to competition_participants;
alter table public.competition_assessment_criteria_new rename to competition_assessment_criteria;
alter table public.category_assessment_criteria_new rename to category_assessment_criteria;
alter table public.competition_rounds_new rename to competition_rounds;
alter table public.round_assessment_criteria_new rename to round_assessment_criteria;
alter table public.competition_prompts_new rename to competition_prompts;
alter table public.prompt_participants_new rename to prompt_participants;
alter table public.prompt_scores_new rename to prompt_scores;

commit;
