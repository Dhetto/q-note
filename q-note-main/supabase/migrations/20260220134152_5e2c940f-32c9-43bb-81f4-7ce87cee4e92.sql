
-- Add status column to competition_categories
ALTER TABLE public.competition_categories 
ADD COLUMN status text NOT NULL DEFAULT 'planned' 
CHECK (status IN ('planned', 'live', 'completed'));

-- Make category_id NOT NULL on competition_rounds (no existing nulls)
ALTER TABLE public.competition_rounds 
ALTER COLUMN category_id SET NOT NULL;
