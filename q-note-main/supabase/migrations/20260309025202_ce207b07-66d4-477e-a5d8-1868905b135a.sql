
-- Create a public storage bucket for theory media files
INSERT INTO storage.buckets (id, name, public)
VALUES ('theory-media', 'theory-media', true)
ON CONFLICT (id) DO NOTHING;

-- Allow authenticated users to upload to theory-media bucket
CREATE POLICY "Authenticated users can upload theory media"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'theory-media');

-- Allow public read access to theory-media bucket
CREATE POLICY "Public can read theory media"
ON storage.objects FOR SELECT TO public
USING (bucket_id = 'theory-media');

-- Allow authenticated users to delete their own theory media
CREATE POLICY "Authenticated users can delete theory media"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'theory-media');
