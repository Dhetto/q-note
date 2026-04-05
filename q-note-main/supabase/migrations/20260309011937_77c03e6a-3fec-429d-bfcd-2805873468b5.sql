-- Create theory_entries table with flexible schema for various theory content
CREATE TABLE public.theory_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Core fields (required)
  title text NOT NULL,
  module text NOT NULL,
  category text,
  content text NOT NULL,
  
  -- Optional fields (flexible based on module type)
  example text,
  common_mistakes text,
  correction_tips text,
  
  -- Media (optional)
  audio_url text,
  image_url text,
  
  -- Module-specific optional fields stored as JSONB for flexibility
  metadata jsonb DEFAULT '{}'::jsonb,
  
  -- Ordering and status
  sort_order integer DEFAULT 0,
  is_published boolean DEFAULT true,
  
  -- Timestamps
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create indexes for common queries
CREATE INDEX idx_theory_entries_user_id ON public.theory_entries(user_id);
CREATE INDEX idx_theory_entries_module ON public.theory_entries(module);
CREATE INDEX idx_theory_entries_category ON public.theory_entries(module, category);

-- Enable RLS
ALTER TABLE public.theory_entries ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Users can view their own theory entries"
  ON public.theory_entries FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own theory entries"
  ON public.theory_entries FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own theory entries"
  ON public.theory_entries FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own theory entries"
  ON public.theory_entries FOR DELETE
  USING (auth.uid() = user_id);

-- Trigger for updated_at
CREATE TRIGGER update_theory_entries_updated_at
  BEFORE UPDATE ON public.theory_entries
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- RPC function to get theory entries for students
CREATE OR REPLACE FUNCTION public.get_student_theory_entries(_student_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _owner_id uuid;
  _result json;
BEGIN
  SELECT user_id INTO _owner_id FROM public.students WHERE id = _student_id;
  IF _owner_id IS NULL THEN RETURN '[]'::json; END IF;

  SELECT COALESCE(json_agg(
    json_build_object(
      'id', te.id,
      'title', te.title,
      'module', te.module,
      'category', te.category,
      'content', te.content,
      'example', te.example,
      'common_mistakes', te.common_mistakes,
      'correction_tips', te.correction_tips,
      'audio_url', te.audio_url,
      'image_url', te.image_url,
      'metadata', te.metadata,
      'sort_order', te.sort_order
    ) ORDER BY te.module, te.sort_order, te.title
  ), '[]'::json)
  INTO _result
  FROM public.theory_entries te
  WHERE te.user_id = _owner_id AND te.is_published = true;

  RETURN _result;
END;
$$;

-- RPC to get related correction notes for a theory entry
CREATE OR REPLACE FUNCTION public.get_theory_related_corrections(
  _student_id uuid,
  _module text,
  _category text DEFAULT NULL
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _owner_id uuid;
  _result json;
BEGIN
  SELECT user_id INTO _owner_id FROM public.students WHERE id = _student_id;
  IF _owner_id IS NULL THEN RETURN '[]'::json; END IF;

  SELECT COALESCE(json_agg(
    json_build_object(
      'letter_text', cn.letter_text,
      'category', cn.category,
      'mistake_type', cn.mistake_type
    ) ORDER BY cn.letter_text, cn.category
  ), '[]'::json)
  INTO _result
  FROM public.correction_notes cn
  WHERE cn.user_id = _owner_id
    AND cn.module = _module
    AND (_category IS NULL OR cn.category = _category);

  RETURN _result;
END;
$$;