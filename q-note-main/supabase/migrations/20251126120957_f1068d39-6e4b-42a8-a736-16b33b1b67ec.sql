-- Update the note_type check constraint to allow all practice note types
ALTER TABLE public.surah_notes 
DROP CONSTRAINT IF EXISTS surah_notes_note_type_check;

ALTER TABLE public.surah_notes 
ADD CONSTRAINT surah_notes_note_type_check 
CHECK (note_type = ANY (ARRAY['mistake'::text, 'reminder'::text, 'tip'::text, 'letter'::text, 'makhraj'::text, 'tajweed'::text, 'other'::text]));