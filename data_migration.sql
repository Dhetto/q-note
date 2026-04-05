begin;

-- 3.1 user profile + roles
insert into public.user_profiles_new (user_id, display_name, account_status, created_at, updated_at)
select
  u.id,
  u.name,
  case
    when coalesce(u.status, 'active') in ('active', 'inactive', 'suspended') then u.status::public.account_status
    else 'active'::public.account_status
  end,
  coalesce(u.created_at, now()),
  coalesce(u.updated_at, now())
from public.users u;

insert into public.user_roles_new (user_id, role, created_at)
select distinct ur.user_id, ur.role::public.app_role, coalesce(ur.created_at, now())
from public.user_roles ur
where ur.role in ('student', 'teacher', 'guardian', 'admin')
union
select distinct u.id, u.role::public.app_role, coalesce(u.created_at, now())
from public.users u
where u.role in ('student', 'teacher', 'guardian', 'admin');

-- 3.2 role-specific profiles
insert into public.student_profiles_new (user_id, age, created_at, updated_at)
select sp.user_id, sp.age, now(), now()
from public.student_profiles sp;

insert into public.teacher_profiles_new (user_id, experience_years, certifications, created_at, updated_at)
select tp.user_id, tp.experience_years, tp.certifications, now(), now()
from public.teacher_profiles tp;

insert into public.guardian_profiles_new (user_id, age, created_at, updated_at)
select gp.user_id, gp.age, now(), now()
from public.guardian_profiles gp;

insert into public.student_guardians_new (student_user_id, guardian_user_id, relationship_type, created_at)
select sg.student_user_id, sg.guardian_user_id,
       coalesce(nullif(trim(gp.relationship_type), ''), 'guardian'),
       now()
from public.student_guardians sg
left join public.guardian_profiles gp on gp.user_id = sg.guardian_user_id;

insert into public.student_teachers_new (student_user_id, teacher_user_id, assigned_at)
select st.student_user_id, st.teacher_user_id, now()
from public.student_teachers st;

-- 3.3 curriculum
insert into public.learning_programs_new (id, code, name, description, sort_order, is_active, created_at, updated_at)
select id, code, name, description, sort_order, is_active, created_at, updated_at
from public.learning_programs;

insert into public.learning_levels_new (id, program_id, level_no, code, name, description, sort_order, is_active, created_at, updated_at)
select
  ll.id,
  ll.program_id,
  ll.level_no,
  ll.code,
  coalesce(nullif(ll.code, ''), 'Level ' || ll.level_no::text),
  null,
  ll.sort_order,
  ll.is_active,
  ll.created_at,
  ll.updated_at
from public.learning_levels ll
where ll.program_id is not null;

insert into public.learning_modules_new (id, level_id, code, name, description, sort_order, is_active, created_at, updated_at)
select
  lm.id,
  lm.level_id,
  lm.code,
  lm.name,
  lm.description,
  lm.sort_order,
  lm.is_active,
  lm.created_at,
  lm.updated_at
from public.learning_modules lm
where lm.level_id is not null;

insert into public.learning_topics_new (id, module_id, code, name, topic_type, description, sort_order, is_active, created_at, updated_at)
select
  lt.id,
  lt.module_id,
  lt.code,
  lt.name,
  lt.topic_type,
  lt.description,
  lt.sort_order,
  lt.is_active,
  lt.created_at,
  lt.updated_at
from public.learning_topics lt
where lt.module_id is not null;

-- 3.4 enrollments
insert into public.student_enrollments_new (
  student_user_id,
  learning_program_id,
  current_learning_level_id,
  status,
  enrolled_at,
  created_at,
  updated_at
)
select distinct
  sp.user_id,
  ll.program_id,
  ll.id,
  'active'::public.enrollment_status,
  now(),
  now(),
  now()
from public.student_profiles sp
join public.learning_levels ll
  on sp.level is not null
 and (
      ll.code = sp.level
      or ll.name = sp.level
      or ('Level ' || ll.level_no::text) = sp.level
     )
where ll.program_id is not null
on conflict (student_user_id, learning_program_id) do nothing;

-- 3.5 books
insert into public.books_new (
  id, created_by_user_id, title, chapters, total_pages, description,
  is_default, for_hurf_makhraj, for_tajweed, for_tahfidz, learning_module_id,
  created_at, updated_at
)
select
  b.id,
  b.user_id,
  b.title,
  b.chapters,
  b.total_pages,
  b.description,
  b.is_default,
  b.for_hurf_makhraj,
  b.for_tajweed,
  b.for_tahfidz,
  lt.module_id,
  b.created_at,
  b.updated_at
from public.books b
left join public.level_modules lm_old
  on lm_old.user_id = b.user_id
 and lm_old.module_key = b.module_key
left join public.learning_topics lt
  on lt.legacy_level_module_id = lm_old.id;

-- 3.6 theory entries
insert into public.theory_entries_new (
  id, author_user_id, learning_topic_id, title, category, content, example,
  common_mistakes, correction_tips, audio_url, image_url, metadata, sort_order,
  is_published, created_at, updated_at
)
select
  te.id,
  te.user_id,
  lt.id,
  te.title,
  te.category,
  te.content,
  te.example,
  te.common_mistakes,
  te.correction_tips,
  te.audio_url,
  te.image_url,
  coalesce(te.metadata, '{}'::jsonb),
  coalesce(te.sort_order, 0),
  coalesce(te.is_published, true),
  coalesce(te.created_at, now()),
  coalesce(te.updated_at, now())
from public.theory_entries te
join public.learning_topics lt
  on lt.legacy_theory_entry_id = te.id;

-- 3.7 correction notes
insert into public.correction_notes_new (
  id, owner_user_id, learning_level_id, learning_module_id, learning_topic_id,
  letter_text, category, mistake_type, note_text, created_at, updated_at
)
select
  cn.id,
  cn.user_id,
  cn.learning_level_id,
  cn.learning_module_id,
  cn.learning_topic_id,
  cn.letter_text,
  case
    when cn.category in ('forgetting','reading','letter','makhraj','tajweed','other','mistake','reminder','tip')
      then cn.category::public.note_category
    else 'mistake'::public.note_category
  end,
  cn.mistake_type,
  null,
  cn.created_at,
  cn.updated_at
from public.correction_notes cn
where cn.learning_level_id is not null
  and cn.learning_module_id is not null
  and cn.learning_topic_id is not null;

-- 3.8 sessions
insert into public.teaching_sessions_new (
  id, teacher_user_id, book_id, title, status, started_at, ended_at, notes,
  learning_level_id, learning_module_id, learning_topic_id, created_at, updated_at
)
select
  ts.id,
  coalesce(ts.teacher_id, ts.user_id),
  ts.book_id,
  ts.session_name,
  case
    when ts.status = 'completed' then 'completed'::public.teaching_session_status
    when ts.status = 'planned' then 'planned'::public.teaching_session_status
    else 'in_progress'::public.teaching_session_status
  end,
  ts.started_at,
  ts.ended_at,
  null,
  ts.learning_level_id,
  ts.learning_module_id,
  ts.learning_topic_id,
  ts.created_at,
  ts.updated_at
from public.teaching_sessions ts;

insert into public.session_students_new (session_id, student_user_id, sort_order, created_at)
select ss.session_id, ss.student_user_id, ss.sort_order, ss.created_at
from public.session_students ss;

-- 3.9 letter notes
insert into public.letter_notes_new (
  id, author_user_id, student_user_id, teacher_user_id, letter, note_text,
  category, subcategory, severity, audio_url, practice_date, created_at, updated_at
)
select
  ln.id,
  coalesce(ln.teacher_user_id, ln.student_user_id),
  ln.student_user_id,
  ln.teacher_user_id,
  ln.letter,
  ln.note_text,
  case
    when ln.category in ('forgetting','reading','letter','makhraj','tajweed','other','mistake','reminder','tip')
      then ln.category::public.note_category
    else 'mistake'::public.note_category
  end,
  ln.subcategory,
  case
    when ln.severity in ('low','medium','high')
      then ln.severity::public.note_severity
    else 'medium'::public.note_severity
  end,
  ln.audio_url,
  ln.practice_date,
  ln.created_at,
  ln.updated_at
from public.letter_notes ln;

-- 3.10 surah notes
insert into public.surah_notes_new (
  id, author_user_id, student_user_id, teacher_user_id, surah_number, ayah_number,
  note_text, category, severity, status, highlighted_text, start_offset, end_offset,
  audio_url, subcategory, learning_level_id, learning_module_id, learning_topic_id,
  created_at, updated_at
)
select
  sn.id,
  coalesce(sn.teacher_id, sn.user_id, sn.student_id),
  coalesce(sn.student_id, sn.user_id),
  sn.teacher_id,
  sn.surah_number,
  sn.ayah_number,
  sn.note_text,
  case
    when sn.category in ('forgetting','reading','letter','makhraj','tajweed','other','mistake','reminder','tip')
      then sn.category::public.note_category
    else 'mistake'::public.note_category
  end,
  sn.severity::public.note_severity,
  sn.status::public.note_status,
  sn.highlighted_text,
  sn.start_offset,
  sn.end_offset,
  sn.audio_url,
  sn.subcategory,
  sn.learning_level_id,
  sn.learning_module_id,
  sn.learning_topic_id,
  sn.created_at,
  sn.updated_at
from public.surah_notes sn
where coalesce(sn.student_id, sn.user_id) is not null;

-- 3.11 reading progress
insert into public.reading_progress_new (
  id, student_user_id, teacher_user_id, recorded_by_user_id, book_id, practice_date,
  last_chapter_read, last_page_read, remarks, learning_level_id, learning_module_id,
  learning_topic_id, created_at, updated_at
)
select
  rp.id,
  coalesce(rp.student_id, rp.user_id),
  rp.teacher_id,
  rp.user_id,
  rp.book_id,
  rp.practice_date,
  rp.last_chapter_read,
  rp.last_page_read,
  rp.remarks,
  rp.learning_level_id,
  rp.learning_module_id,
  rp.learning_topic_id,
  rp.created_at,
  rp.updated_at
from public.reading_progress rp
where coalesce(rp.student_id, rp.user_id) is not null;

-- 3.12 competition
insert into public.competitions_new (id, owner_user_id, title, start_date, end_date, banner_url, status, created_at, updated_at)
select id, user_id, title, start_date, end_date, banner_url, status::public.lifecycle_status, created_at, updated_at
from public.competitions;

insert into public.competition_members_new (competition_id, user_id, role, created_at)
select competition_id, user_id, role::public.competition_role, created_at
from public.competition_members
union
select id, user_id, 'owner'::public.competition_role, created_at
from public.competitions
on conflict do nothing;

insert into public.competition_categories_new (id, competition_id, name, category_type, config, status, created_at, updated_at)
select id, competition_id, name, category_type, coalesce(config, '{}'::jsonb), status::public.lifecycle_status, created_at, updated_at
from public.competition_categories;

insert into public.competition_participants_new (id, competition_id, category_id, student_user_id, display_name, age, sex, photo_url, created_at, updated_at)
select id, competition_id, category_id, student_id, name, age, sex, photo_url, created_at, updated_at
from public.competition_participants
where category_id is not null;

insert into public.competition_assessment_criteria_new (id, competition_id, name, weight_percentage, sort_order, created_at)
select id, competition_id, name, weight_percentage, sort_order, created_at
from public.competition_assessment_criteria;

insert into public.category_assessment_criteria_new (id, category_id, name, weight_percentage, sort_order, created_at)
select id, category_id, name, weight_percentage, sort_order, created_at
from public.category_assessment_criteria;

insert into public.competition_rounds_new (
  id, competition_id, category_id, round_type, title, round_number, status,
  scoring_method, display_format, verse_control, prompts_per_participant,
  verses_per_prompt, created_at, updated_at
)
select
  id, competition_id, category_id, round_type::text, title, round_number,
  status::public.lifecycle_status, scoring_method, display_format, verse_control,
  prompts_per_participant, verses_per_prompt, created_at, updated_at
from public.competition_rounds;

insert into public.round_assessment_criteria_new (id, round_id, name, weight_percentage, sort_order, created_at)
select id, round_id, name, weight_percentage, sort_order, created_at
from public.round_assessment_criteria;

insert into public.competition_prompts_new (
  id, round_id, prompt_number, surah_number, start_verse, end_verse,
  selection_method, participant_selection_method, status, created_at, updated_at
)
select
  id, round_id, prompt_number, surah_number, start_verse, end_verse,
  selection_method, participant_selection_method, status::public.lifecycle_status,
  created_at, updated_at
from public.competition_prompts;

insert into public.prompt_participants_new (prompt_id, participant_id, sort_order, created_at)
select prompt_id, participant_id, sort_order, created_at
from public.prompt_participants;

-- Assumption: existing prompt_scores.criterion_id should point to round_assessment_criteria.id.
insert into public.prompt_scores_new (
  id, prompt_id, participant_id, criterion_id, judge_user_id, score, created_at, updated_at
)
select
  ps.id, ps.prompt_id, ps.participant_id, ps.criterion_id, ps.judge_user_id,
  ps.score, ps.created_at, ps.updated_at
from public.prompt_scores ps
join public.round_assessment_criteria rac on rac.id = ps.criterion_id;

commit;
