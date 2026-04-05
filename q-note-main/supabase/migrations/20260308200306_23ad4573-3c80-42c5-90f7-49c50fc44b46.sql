
-- 1. Create student_notes table
CREATE TABLE public.student_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  letter_note_id uuid NOT NULL REFERENCES public.letter_notes(id) ON DELETE CASCADE,
  note_text text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.student_notes ENABLE ROW LEVEL SECURITY;

-- RLS: owner (user who owns the student) can manage
CREATE POLICY "Owner can manage student notes"
  ON public.student_notes FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.students s
      WHERE s.id = student_notes.student_id AND s.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.students s
      WHERE s.id = student_notes.student_id AND s.user_id = auth.uid()
    )
  );

-- Updated_at trigger
CREATE TRIGGER update_student_notes_updated_at
  BEFORE UPDATE ON public.student_notes
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- 2. RPC: get sessions for a student (via session_students)
CREATE OR REPLACE FUNCTION public.get_student_class_sessions(_student_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _owner_id uuid;
  _result json;
BEGIN
  SELECT user_id INTO _owner_id FROM public.students WHERE id = _student_id;
  IF _owner_id IS NULL THEN RETURN '[]'::json; END IF;

  SELECT COALESCE(json_agg(
    json_build_object(
      'id', ts.id,
      'session_name', ts.session_name,
      'status', ts.status,
      'started_at', ts.started_at,
      'ended_at', ts.ended_at,
      'created_at', ts.created_at,
      'module_key', ts.module_key,
      'book_number', ts.book_number,
      'start_page', ts.start_page,
      'end_page', ts.end_page,
      'end_chapter', ts.end_chapter,
      'teacher_name', t.name,
      'book_title', b.title
    ) ORDER BY ts.created_at DESC
  ), '[]'::json)
  INTO _result
  FROM public.session_students ss
  JOIN public.teaching_sessions ts ON ts.id = ss.session_id
  LEFT JOIN public.teachers t ON t.id = ts.teacher_id
  LEFT JOIN public.books b ON b.id = ts.book_id
  WHERE ss.student_id = _student_id
    AND ts.user_id = _owner_id;

  RETURN _result;
END;
$$;

-- 3. RPC: get session detail for a student (corrections + student notes)
CREATE OR REPLACE FUNCTION public.get_student_session_corrections(_student_id uuid, _session_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _owner_id uuid;
  _session_start timestamptz;
  _session_end timestamptz;
  _result json;
BEGIN
  SELECT user_id INTO _owner_id FROM public.students WHERE id = _student_id;
  IF _owner_id IS NULL THEN RETURN '[]'::json; END IF;

  -- Verify student is in session
  IF NOT EXISTS (
    SELECT 1 FROM public.session_students
    WHERE session_id = _session_id AND student_id = _student_id
  ) THEN
    RETURN '[]'::json;
  END IF;

  -- Get session time range
  SELECT started_at, ended_at INTO _session_start, _session_end
  FROM public.teaching_sessions
  WHERE id = _session_id AND user_id = _owner_id;

  IF _session_start IS NULL THEN RETURN '[]'::json; END IF;

  SELECT COALESCE(json_agg(
    json_build_object(
      'id', ln.id,
      'letter', ln.letter,
      'note_text', ln.note_text,
      'category', ln.category,
      'subcategory', ln.subcategory,
      'severity', ln.severity,
      'created_at', ln.created_at,
      'audio_url', ln.audio_url,
      'student_notes', COALESCE((
        SELECT json_agg(
          json_build_object(
            'id', sn.id,
            'note_text', sn.note_text,
            'created_at', sn.created_at,
            'updated_at', sn.updated_at
          ) ORDER BY sn.created_at DESC
        )
        FROM public.student_notes sn
        WHERE sn.letter_note_id = ln.id AND sn.student_id = _student_id
      ), '[]'::json)
    ) ORDER BY ln.created_at ASC
  ), '[]'::json)
  INTO _result
  FROM public.letter_notes ln
  WHERE ln.student_id = _student_id
    AND ln.user_id = _owner_id
    AND ln.created_at >= _session_start
    AND (_session_end IS NULL OR ln.created_at <= _session_end);

  RETURN _result;
END;
$$;

-- 4. RPC: create student note
CREATE OR REPLACE FUNCTION public.student_create_note(_student_id uuid, _letter_note_id uuid, _note_text text)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _owner_id uuid;
  _result json;
BEGIN
  SELECT user_id INTO _owner_id FROM public.students WHERE id = _student_id;
  IF _owner_id IS NULL THEN RAISE EXCEPTION 'Invalid student'; END IF;

  -- Verify the letter_note belongs to this student
  IF NOT EXISTS (
    SELECT 1 FROM public.letter_notes
    WHERE id = _letter_note_id AND student_id = _student_id
  ) THEN
    RAISE EXCEPTION 'Invalid correction note';
  END IF;

  INSERT INTO public.student_notes (student_id, letter_note_id, note_text)
  VALUES (_student_id, _letter_note_id, _note_text)
  RETURNING row_to_json(student_notes) INTO _result;

  RETURN _result;
END;
$$;

-- 5. RPC: update student note
CREATE OR REPLACE FUNCTION public.student_update_note(_student_id uuid, _note_id uuid, _note_text text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  UPDATE public.student_notes
  SET note_text = _note_text, updated_at = now()
  WHERE id = _note_id AND student_id = _student_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Note not found or not owned by student';
  END IF;
END;
$$;

-- 6. RPC: delete student note
CREATE OR REPLACE FUNCTION public.student_delete_note(_student_id uuid, _note_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  DELETE FROM public.student_notes
  WHERE id = _note_id AND student_id = _student_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Note not found or not owned by student';
  END IF;
END;
$$;
