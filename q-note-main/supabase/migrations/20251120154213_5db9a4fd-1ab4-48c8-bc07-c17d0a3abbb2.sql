-- Create teachers table
CREATE TABLE public.teachers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  name TEXT NOT NULL,
  gender TEXT CHECK (gender IN ('male', 'female', 'other')),
  contact TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.teachers ENABLE ROW LEVEL SECURITY;

-- RLS Policies for teachers
CREATE POLICY "Users can view their own teachers"
  ON public.teachers FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own teachers"
  ON public.teachers FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own teachers"
  ON public.teachers FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own teachers"
  ON public.teachers FOR DELETE
  USING (auth.uid() = user_id);

-- Trigger for updated_at
CREATE TRIGGER update_teachers_updated_at
  BEFORE UPDATE ON public.teachers
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Add columns to students table
ALTER TABLE public.students
ADD COLUMN teacher_id UUID REFERENCES public.teachers(id) ON DELETE SET NULL,
ADD COLUMN age INTEGER,
ADD COLUMN level TEXT,
ADD COLUMN notes TEXT;