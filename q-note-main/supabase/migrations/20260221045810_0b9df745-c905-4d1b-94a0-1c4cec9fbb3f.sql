
ALTER TABLE public.competition_rounds
  ADD COLUMN prompts_per_participant integer NOT NULL DEFAULT 1,
  ADD COLUMN verses_per_prompt integer NOT NULL DEFAULT 3;
