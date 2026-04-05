
-- Drop the FK constraint that only allows round_assessment_criteria IDs
-- Criteria can now come from competition, category, or round level
ALTER TABLE public.prompt_scores
  DROP CONSTRAINT prompt_scores_criterion_id_fkey;
