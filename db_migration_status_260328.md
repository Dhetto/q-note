# Q-Note DB Migration Status

## Current Status

The live database migration is partially complete and is in a stable intermediate state.

Phase 1 is mostly done:
- user identity references have been moved toward `auth.users`
- new ownership/user columns were added and backfilled on core tables
- core curriculum integrity constraints were added
- `student_enrollments` was created
- competition domain user references were updated
- update triggers were added for key tables

The database is not yet in final cutover state.

## What Has Been Applied

The following migration areas were successfully applied:

1. Identity unification foundations
- `public.user_profiles` created
- major FK references updated to `auth.users`

2. Curriculum integrity updates
- `learning_levels.name` added and backfilled
- stricter FK and uniqueness support added for:
  - `learning_levels`
  - `learning_modules`
  - `learning_topics`

3. Student enrollment support
- `public.student_enrollments` created
- no legacy enrollment data existed to migrate, so `0` rows is expected

4. Books migration
- `books.created_by_user_id` added and backfilled from `books.user_id`
- `books.learning_module_id` added

5. Theory entries migration
- `theory_entries.author_user_id` added and backfilled
- `theory_entries.learning_topic_id` added

6. Teaching sessions migration
- `teacher_user_id` added and backfilled
- `title` added and backfilled from `session_name`
- `notes` added
- `learning_topic_id` added

7. Correction notes migration
- `owner_user_id` added and backfilled
- `note_text` added

8. Letter notes migration
- `author_user_id` added and backfilled

9. Surah notes migration
- `author_user_id` added and backfilled
- `student_user_id` added and backfilled
- `teacher_user_id` added and backfilled
- `teaching_session_id` added

10. Reading progress migration
- `student_user_id` added and backfilled
- `teacher_user_id` added and backfilled
- `recorded_by_user_id` added and backfilled
- `learning_topic_id` added

11. Competition domain migration
- `competitions.owner_user_id` added and backfilled
- `competition_participants.student_user_id` added and backfilled
- `prompt_scores.judge_user_id` now references `auth.users`

12. Updated-at triggers
- update triggers added for the new target tables

## Validation Results

The following validation checks passed with `0` missing rows:

- `books_missing_owner = 0`
- `sessions_missing_teacher = 0`
- `surah_notes_missing_student = 0`
- `reading_progress_missing_student = 0`

Remaining issue:
- `theory_entries_missing_topic = 12`

## Known Outstanding Issue

### Unmapped theory entries

There are `12` rows in `public.theory_entries` where:

- `learning_topic_id is null`

This means those legacy theory entries could not be mapped to a current learning topic using the existing compatibility mapping.

Likely reason:
- `public.learning_topics.legacy_theory_entry_id` does not cover those rows
- or legacy `theory_entries.module` values do not match the current topic structure

This is not a blocker for keeping the DB running, but it blocks final strict cleanup if `learning_topic_id` is intended to become required.

## What Is Safe Right Now

Safe to do now:
- keep running the app on the intermediate schema
- remove legacy sync triggers/functions/views that are no longer needed
- keep old columns/tables temporarily for compatibility

Safe cleanup SQL:

```sql
begin;

drop trigger if exists trg_sync_correction_notes_to_learning_refs on public.correction_notes;
drop trigger if exists trg_sync_teaching_sessions_to_learning_refs on public.teaching_sessions;

drop function if exists public.sync_correction_notes_to_learning_refs();
drop function if exists public.sync_teaching_sessions_to_learning_refs();
drop function if exists public.teacher_create_session(uuid, text, uuid, text, integer, uuid, text);

drop view if exists public.v_legacy_level_modules_compat;
drop view if exists public.v_legacy_student_levels_compat;

commit;
```

Optional, only if the app no longer depends on them:

```sql
drop view if exists public.v_curriculum_tree;
drop view if exists public.v_learning_curriculum_full;
```

## What Must Not Be Dropped Yet

Do not drop these yet:

- `public.users`
- `public.student_levels`
- `public.level_modules`
- `books.user_id`
- `books.module_key`
- `teaching_sessions.user_id`
- `teaching_sessions.teacher_id`
- `teaching_sessions.level_id`
- `teaching_sessions.module_key`
- `teaching_sessions.session_name`
- `surah_notes.user_id`
- `surah_notes.student_id`
- `surah_notes.teacher_id`
- `reading_progress.user_id`
- `reading_progress.student_id`
- `reading_progress.teacher_id`
- `theory_entries.user_id`
- `theory_entries.module`

These legacy fields should remain until:
- app code is fully switched to new columns
- no reads/writes depend on old columns
- unmapped theory entries are resolved or intentionally accepted as nullable

## Recommended Next Steps

### Option A: Safe pause point

Stop here if the goal is to keep the DB stable while the app catches up.

This is the safest option if:
- frontend/backend code still reads legacy columns
- you do not yet want to manually map the 12 theory entries

### Option B: Resolve theory entries

Inspect the remaining unmapped rows:

```sql
select id, title, module, category
from public.theory_entries
where learning_topic_id is null
order by title;
```

Possible resolution strategies:
- manually map each row to an existing `learning_topics.id`
- create placeholder topics, then assign those rows
- leave `learning_topic_id` nullable permanently

### Option C: Final cutover later

After app code is fully migrated:
- drop deprecated columns
- drop legacy tables
- retire `public.users`
- enforce stricter `not null` rules where still pending

## Summary

The database migration is in a good intermediate state.

Completed:
- major structural migration
- user reference normalization toward `auth.users`
- core schema extensions and backfills

Pending:
- resolve `12` unmapped theory entries
- final legacy cleanup and cutover

Current recommendation:
- keep the schema as-is for now
- apply only the safe cleanup block
- schedule final cutover after application code confirms use of the new columns
