-- Add subcategory column to surah_notes table
ALTER TABLE public.surah_notes 
ADD COLUMN subcategory TEXT NULL;