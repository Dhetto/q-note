
-- Create student_levels table
CREATE TABLE public.student_levels (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  name text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Create level_modules table
CREATE TABLE public.level_modules (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  level_id uuid NOT NULL REFERENCES public.student_levels(id) ON DELETE CASCADE,
  module_key text NOT NULL,
  user_id uuid NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(user_id, module_key)
);

-- Add level_id column to students table
ALTER TABLE public.students ADD COLUMN level_id uuid REFERENCES public.student_levels(id) ON DELETE SET NULL;

-- Enable RLS
ALTER TABLE public.student_levels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.level_modules ENABLE ROW LEVEL SECURITY;

-- RLS for student_levels
CREATE POLICY "Users can view their own levels" ON public.student_levels FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own levels" ON public.student_levels FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own levels" ON public.student_levels FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own levels" ON public.student_levels FOR DELETE USING (auth.uid() = user_id);

-- RLS for level_modules
CREATE POLICY "Users can view their own level modules" ON public.level_modules FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own level modules" ON public.level_modules FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own level modules" ON public.level_modules FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own level modules" ON public.level_modules FOR DELETE USING (auth.uid() = user_id);

-- Updated_at trigger
CREATE TRIGGER update_student_levels_updated_at BEFORE UPDATE ON public.student_levels FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
