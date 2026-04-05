-- Drop the old note_type check constraint
ALTER TABLE public.surah_notes 
DROP CONSTRAINT IF EXISTS surah_notes_note_type_check;

-- Add new constraint with updated note_type values including 'reading'
ALTER TABLE public.surah_notes 
ADD CONSTRAINT surah_notes_note_type_check 
CHECK (note_type = ANY (ARRAY['forgetting'::text, 'reading'::text, 'letter'::text, 'makhraj'::text, 'tajweed'::text, 'other'::text, 'mistake'::text, 'reminder'::text, 'tip'::text]));