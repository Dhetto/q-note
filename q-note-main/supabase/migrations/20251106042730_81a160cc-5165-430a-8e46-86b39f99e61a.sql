-- Create table for letter notes
CREATE TABLE IF NOT EXISTS public.letter_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  student_id UUID REFERENCES public.students(id) ON DELETE SET NULL,
  letter TEXT NOT NULL,
  note_text TEXT,
  practice_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.letter_notes ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view their own letter notes"
ON public.letter_notes FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own letter notes"
ON public.letter_notes FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own letter notes"
ON public.letter_notes FOR UPDATE
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own letter notes"
ON public.letter_notes FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_letter_notes_student_id ON public.letter_notes(student_id);
CREATE INDEX IF NOT EXISTS idx_letter_notes_letter ON public.letter_notes(letter);

-- Trigger for updated_at
CREATE TRIGGER update_letter_notes_updated_at
BEFORE UPDATE ON public.letter_notes
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();