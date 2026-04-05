-- =========================================================
-- PHASE 5: CLEANUP PLAN (COMMENTED ONLY - DO NOT EXECUTE YET)
-- =========================================================
-- This phase is intentionally non-executable.
-- Use only after:
-- 1. all reads have moved to learning_levels / learning_modules / learning_topics
-- 2. all writes populate new references directly
-- 3. legacy RPCs, views, and frontend/backend services no longer depend on old schema
-- 4. historical backfill has been verified in production
-- 5. rollback is no longer needed

-- Legacy tables slated for removal:
-- DROP TABLE public.level_modules;
-- DROP TABLE public.student_levels;

-- Legacy columns that may later be removed:
-- ALTER TABLE public.teaching_sessions DROP COLUMN level_id;
-- ALTER TABLE public.teaching_sessions DROP COLUMN module_key;

-- ALTER TABLE public.correction_notes DROP COLUMN level;
-- ALTER TABLE public.correction_notes DROP COLUMN module;

-- Temporary compatibility columns on new tables that may later be removed:
-- ALTER TABLE public.learning_levels DROP COLUMN legacy_student_level_id;
-- ALTER TABLE public.learning_modules DROP COLUMN legacy_student_level_id;
-- ALTER TABLE public.learning_topics DROP COLUMN legacy_level_module_id;
-- ALTER TABLE public.learning_topics DROP COLUMN legacy_theory_entry_id;

-- Compatibility views that may later be removed:
-- DROP VIEW IF EXISTS public.v_legacy_student_levels_compat;
-- DROP VIEW IF EXISTS public.v_legacy_level_modules_compat;
-- DROP VIEW IF EXISTS public.v_teaching_sessions_content_compat;

-- Compatibility triggers/functions that may later be removed:
-- DROP TRIGGER IF EXISTS trg_sync_teaching_sessions_to_learning_refs ON public.teaching_sessions;
-- DROP FUNCTION IF EXISTS public.sync_teaching_sessions_to_learning_refs();

-- DROP TRIGGER IF EXISTS trg_sync_correction_notes_to_learning_refs ON public.correction_notes;
-- DROP FUNCTION IF EXISTS public.sync_correction_notes_to_learning_refs();
