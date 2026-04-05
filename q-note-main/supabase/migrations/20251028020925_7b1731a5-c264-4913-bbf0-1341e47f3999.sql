-- Update surah_notes table to support verse highlighting and detailed annotations
ALTER TABLE public.surah_notes 
ADD COLUMN IF NOT EXISTS highlighted_text TEXT,
ADD COLUMN IF NOT EXISTS start_offset INTEGER,
ADD COLUMN IF NOT EXISTS end_offset INTEGER,
ADD COLUMN IF NOT EXISTS severity TEXT CHECK (severity IN ('low', 'medium', 'high')),
ADD COLUMN IF NOT EXISTS category TEXT DEFAULT 'mistake' CHECK (category IN ('mistake', 'tip', 'reminder', 'tajweed', 'pronunciation', 'other'));

-- Update existing rows to have default severity
UPDATE public.surah_notes SET severity = 'medium' WHERE severity IS NULL;
UPDATE public.surah_notes SET category = COALESCE(note_type, 'mistake') WHERE category IS NULL;

-- Make severity required going forward
ALTER TABLE public.surah_notes ALTER COLUMN severity SET DEFAULT 'medium';
ALTER TABLE public.surah_notes ALTER COLUMN severity SET NOT NULL;

-- Add index for faster queries
CREATE INDEX IF NOT EXISTS idx_surah_notes_ayah ON public.surah_notes(surah_number, ayah_number);

COMMENT ON COLUMN public.surah_notes.highlighted_text IS 'The actual text portion that was highlighted';
COMMENT ON COLUMN public.surah_notes.start_offset IS 'Start position of highlight in the verse text';
COMMENT ON COLUMN public.surah_notes.end_offset IS 'End position of highlight in the verse text';
COMMENT ON COLUMN public.surah_notes.severity IS 'Severity level: low, medium, high';
COMMENT ON COLUMN public.surah_notes.category IS 'Category: mistake, tip, reminder, tajweed, pronunciation, other';