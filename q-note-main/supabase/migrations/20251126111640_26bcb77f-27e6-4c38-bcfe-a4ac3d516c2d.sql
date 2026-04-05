-- Remove the check constraint that requires note_text or audio_url
-- This allows saving notes with just category and severity
ALTER TABLE public.surah_notes 
DROP CONSTRAINT IF EXISTS check_note_content;