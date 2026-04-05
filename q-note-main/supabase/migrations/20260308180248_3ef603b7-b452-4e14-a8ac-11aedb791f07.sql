
CREATE TABLE public.correction_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  level integer NOT NULL,
  module text NOT NULL,
  letter_text text NOT NULL,
  category text NOT NULL,
  mistake_type text NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Unique constraint for dedup
CREATE UNIQUE INDEX correction_notes_unique_entry ON public.correction_notes (user_id, level, module, letter_text, category, mistake_type);

-- Enable RLS
ALTER TABLE public.correction_notes ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Users can view their own correction notes" ON public.correction_notes FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own correction notes" ON public.correction_notes FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own correction notes" ON public.correction_notes FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own correction notes" ON public.correction_notes FOR DELETE USING (auth.uid() = user_id);

-- Updated_at trigger
CREATE TRIGGER update_correction_notes_updated_at BEFORE UPDATE ON public.correction_notes FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
