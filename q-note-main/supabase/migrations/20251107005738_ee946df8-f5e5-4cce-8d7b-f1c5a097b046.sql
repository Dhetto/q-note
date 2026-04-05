-- Add audio support columns to letter_notes table
ALTER TABLE public.letter_notes 
ADD COLUMN IF NOT EXISTS audio_url TEXT,
ADD COLUMN IF NOT EXISTS category TEXT DEFAULT 'mistake',
ADD COLUMN IF NOT EXISTS severity TEXT DEFAULT 'medium';

-- Create index for faster audio queries
CREATE INDEX IF NOT EXISTS idx_letter_notes_audio_url 
ON public.letter_notes(audio_url) 
WHERE audio_url IS NOT NULL;

-- Create storage bucket for letter audio recordings
INSERT INTO storage.buckets (id, name, public)
VALUES ('letter-audio', 'letter-audio', true)
ON CONFLICT (id) DO NOTHING;

-- RLS Policy: Users can upload their own audio
CREATE POLICY "Users can upload their own letter audio"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'letter-audio' AND
  (storage.foldername(name))[1] = auth.uid()::text
);

-- RLS Policy: Users can view their own audio
CREATE POLICY "Users can view their own letter audio"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'letter-audio' AND
  (storage.foldername(name))[1] = auth.uid()::text
);

-- RLS Policy: Users can delete their own audio
CREATE POLICY "Users can delete their own letter audio"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'letter-audio' AND
  (storage.foldername(name))[1] = auth.uid()::text
);