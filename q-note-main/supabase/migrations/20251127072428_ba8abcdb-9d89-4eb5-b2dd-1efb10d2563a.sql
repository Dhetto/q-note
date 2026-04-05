-- Drop the old category check constraint
ALTER TABLE public.surah_notes 
DROP CONSTRAINT IF EXISTS surah_notes_category_check;

-- Add new constraint with updated categories including 'reading'
ALTER TABLE public.surah_notes 
ADD CONSTRAINT surah_notes_category_check 
CHECK (category = ANY (ARRAY['forgetting'::text, 'reading'::text, 'letter'::text, 'makhraj'::text, 'tajweed'::text, 'other'::text, 'mistake'::text]));