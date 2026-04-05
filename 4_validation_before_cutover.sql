select 'users -> user_profiles' as check_name, count(*) from public.users
union all
select 'user_profiles_new', count(*) from public.user_profiles_new;

select 'learning_levels without program', count(*) from public.learning_levels where program_id is null;
select 'learning_modules without level', count(*) from public.learning_modules where level_id is null;
select 'teaching_sessions unresolved teacher', count(*) from public.teaching_sessions_new where teacher_user_id is null;
select 'surah_notes unresolved student', count(*) from public.surah_notes_new where student_user_id is null;
select 'theory_entries unmapped', count(*) from public.theory_entries te
left join public.learning_topics lt on lt.legacy_theory_entry_id = te.id
where lt.id is null;
