-- Drop the existing category check constraint
ALTER TABLE public.surah_notes DROP CONSTRAINT IF EXISTS surah_notes_category_check;

-- Add new constraint with Indonesian category values
ALTER TABLE public.surah_notes ADD CONSTRAINT surah_notes_category_check 
CHECK (category IN ('lupa', 'huruf', 'makhraj', 'tajwid', 'lainnya'));