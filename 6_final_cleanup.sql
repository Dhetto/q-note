drop view if exists public.v_legacy_level_modules_compat;
drop view if exists public.v_legacy_student_levels_compat;
drop view if exists public.v_curriculum_tree;
drop view if exists public.v_learning_curriculum_full;

-- Keep *_legacy tables for one release cycle.
-- After verification, drop them explicitly.
