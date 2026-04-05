
-- Add level_id and module_key to teaching_sessions
ALTER TABLE public.teaching_sessions 
  ADD COLUMN level_id uuid REFERENCES public.student_levels(id) ON DELETE SET NULL,
  ADD COLUMN module_key text;

-- Update the teacher_create_session function to accept level_id and module_key
CREATE OR REPLACE FUNCTION public.teacher_create_session(
  _teacher_id uuid, 
  _session_name text DEFAULT NULL, 
  _book_id uuid DEFAULT NULL, 
  _book_number text DEFAULT NULL, 
  _start_page integer DEFAULT NULL,
  _level_id uuid DEFAULT NULL,
  _module_key text DEFAULT NULL
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _owner_id uuid;
  _result json;
BEGIN
  SELECT user_id INTO _owner_id FROM public.teachers WHERE id = _teacher_id;
  IF _owner_id IS NULL THEN
    RAISE EXCEPTION 'Invalid teacher';
  END IF;

  INSERT INTO public.teaching_sessions (user_id, teacher_id, session_name, book_id, book_number, start_page, level_id, module_key)
  VALUES (_owner_id, _teacher_id, _session_name, _book_id, _book_number, _start_page, _level_id, _module_key)
  RETURNING row_to_json(teaching_sessions) INTO _result;

  RETURN _result;
END;
$$;
