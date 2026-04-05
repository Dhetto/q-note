-- Add status column to surah_notes table
ALTER TABLE public.surah_notes 
ADD COLUMN status text NOT NULL DEFAULT 'open';

-- Add a check constraint to ensure only 'open' or 'closed' values
ALTER TABLE public.surah_notes
ADD CONSTRAINT surah_notes_status_check CHECK (status IN ('open', 'closed'));