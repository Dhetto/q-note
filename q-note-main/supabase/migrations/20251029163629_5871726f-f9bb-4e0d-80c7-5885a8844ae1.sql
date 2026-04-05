-- Add audio_url column to store audio file references
ALTER TABLE surah_notes ADD COLUMN IF NOT EXISTS audio_url TEXT;

-- Make note_text nullable since users might only store audio
ALTER TABLE surah_notes ALTER COLUMN note_text DROP NOT NULL;

-- Add constraint: at least one of note_text or audio_url must be present
ALTER TABLE surah_notes DROP CONSTRAINT IF EXISTS check_note_content;
ALTER TABLE surah_notes ADD CONSTRAINT check_note_content 
  CHECK (note_text IS NOT NULL OR audio_url IS NOT NULL);

-- Create audio-notes bucket for storing audio recordings
INSERT INTO storage.buckets (id, name, public) 
VALUES ('audio-notes', 'audio-notes', false)
ON CONFLICT (id) DO NOTHING;

-- RLS Policy: Users can upload their own audio notes
CREATE POLICY "Users can upload their own audio notes"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'audio-notes' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- RLS Policy: Users can view their own audio notes
CREATE POLICY "Users can view their own audio notes"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'audio-notes'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- RLS Policy: Users can delete their own audio notes
CREATE POLICY "Users can delete their own audio notes"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'audio-notes'
  AND auth.uid()::text = (storage.foldername(name))[1]
);