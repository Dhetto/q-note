-- Competition-level assessment criteria (default for all rounds)
CREATE TABLE public.competition_assessment_criteria (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  competition_id UUID NOT NULL REFERENCES public.competitions(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  weight_percentage NUMERIC NOT NULL DEFAULT 25.00,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.competition_assessment_criteria ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view competition criteria"
ON public.competition_assessment_criteria
FOR SELECT
USING (has_competition_role(competition_id, auth.uid(), ARRAY['admin'::competition_role, 'judge'::competition_role, 'viewer'::competition_role]));

CREATE POLICY "Owners and admins can manage competition criteria"
ON public.competition_assessment_criteria
FOR ALL
USING (is_competition_owner(competition_id, auth.uid()) OR has_competition_role(competition_id, auth.uid(), ARRAY['admin'::competition_role]))
WITH CHECK (is_competition_owner(competition_id, auth.uid()) OR has_competition_role(competition_id, auth.uid(), ARRAY['admin'::competition_role]));

-- Category-level assessment criteria (override)
CREATE TABLE public.category_assessment_criteria (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  category_id UUID NOT NULL REFERENCES public.competition_categories(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  weight_percentage NUMERIC NOT NULL DEFAULT 25.00,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.category_assessment_criteria ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view category criteria"
ON public.category_assessment_criteria
FOR SELECT
USING (EXISTS (
  SELECT 1 FROM competition_categories c
  WHERE c.id = category_assessment_criteria.category_id
  AND has_competition_role(c.competition_id, auth.uid(), ARRAY['admin'::competition_role, 'judge'::competition_role, 'viewer'::competition_role])
));

CREATE POLICY "Owners and admins can manage category criteria"
ON public.category_assessment_criteria
FOR ALL
USING (EXISTS (
  SELECT 1 FROM competition_categories c
  WHERE c.id = category_assessment_criteria.category_id
  AND (is_competition_owner(c.competition_id, auth.uid()) OR has_competition_role(c.competition_id, auth.uid(), ARRAY['admin'::competition_role]))
))
WITH CHECK (EXISTS (
  SELECT 1 FROM competition_categories c
  WHERE c.id = category_assessment_criteria.category_id
  AND (is_competition_owner(c.competition_id, auth.uid()) OR has_competition_role(c.competition_id, auth.uid(), ARRAY['admin'::competition_role]))
));