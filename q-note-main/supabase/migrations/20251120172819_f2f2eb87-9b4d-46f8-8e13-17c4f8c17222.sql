-- Add teacher_id to letter_notes table (for Hurf Makhraj)
ALTER TABLE public.letter_notes
ADD COLUMN teacher_id UUID REFERENCES public.teachers(id) ON DELETE SET NULL;

-- Add teacher_id to surah_notes table (for Tahfidz)
ALTER TABLE public.surah_notes
ADD COLUMN teacher_id UUID REFERENCES public.teachers(id) ON DELETE SET NULL;