
-- RPC for guardian to get their linked children with details
CREATE OR REPLACE FUNCTION public.get_guardian_children(_guardian_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _owner_id uuid;
  _result json;
BEGIN
  SELECT user_id INTO _owner_id FROM public.guardians WHERE id = _guardian_id;
  IF _owner_id IS NULL THEN RETURN '[]'::json; END IF;

  SELECT COALESCE(json_agg(
    json_build_object(
      'id', s.id,
      'name', s.name,
      'age', s.age,
      'level', s.level,
      'level_id', s.level_id,
      'photo_url', s.photo_url,
      'teacher_name', t.name,
      'notes_count', (SELECT COUNT(*) FROM public.letter_notes ln WHERE ln.student_id = s.id),
      'sessions_count', (SELECT COUNT(*) FROM public.session_students ss WHERE ss.student_id = s.id)
    ) ORDER BY s.name
  ), '[]'::json)
  INTO _result
  FROM public.guardian_students gs
  JOIN public.students s ON s.id = gs.student_id
  LEFT JOIN public.teachers t ON t.id = s.teacher_id
  WHERE gs.guardian_id = _guardian_id;

  RETURN _result;
END;
$$;

-- RPC for guardian to get sessions of their children
CREATE OR REPLACE FUNCTION public.get_guardian_children_sessions(_guardian_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _owner_id uuid;
  _result json;
BEGIN
  SELECT user_id INTO _owner_id FROM public.guardians WHERE id = _guardian_id;
  IF _owner_id IS NULL THEN RETURN '[]'::json; END IF;

  SELECT COALESCE(json_agg(
    json_build_object(
      'id', ts.id,
      'session_name', ts.session_name,
      'status', ts.status,
      'started_at', ts.started_at,
      'ended_at', ts.ended_at,
      'created_at', ts.created_at,
      'student_name', s.name,
      'student_id', s.id,
      'teacher_name', t.name,
      'book_title', b.title
    ) ORDER BY ts.created_at DESC
  ), '[]'::json)
  INTO _result
  FROM public.guardian_students gs
  JOIN public.session_students ss ON ss.student_id = gs.student_id
  JOIN public.teaching_sessions ts ON ts.id = ss.session_id
  JOIN public.students s ON s.id = gs.student_id
  LEFT JOIN public.teachers t ON t.id = ts.teacher_id
  LEFT JOIN public.books b ON b.id = ts.book_id
  WHERE gs.guardian_id = _guardian_id
    AND ts.user_id = _owner_id;

  RETURN _result;
END;
$$;

-- RPC for teacher to get their assigned students
CREATE OR REPLACE FUNCTION public.get_teacher_students(_teacher_id uuid)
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
  IF _owner_id IS NULL THEN RETURN '[]'::json; END IF;

  SELECT COALESCE(json_agg(
    json_build_object(
      'id', s.id,
      'name', s.name,
      'age', s.age,
      'level', s.level,
      'level_id', s.level_id,
      'photo_url', s.photo_url,
      'notes_count', (SELECT COUNT(*) FROM public.letter_notes ln WHERE ln.student_id = s.id AND ln.teacher_id = _teacher_id),
      'sessions_count', (SELECT COUNT(*) FROM public.session_students ss 
        JOIN public.teaching_sessions ts ON ts.id = ss.session_id 
        WHERE ss.student_id = s.id AND ts.teacher_id = _teacher_id)
    ) ORDER BY s.name
  ), '[]'::json)
  INTO _result
  FROM public.students s
  WHERE s.user_id = _owner_id AND s.teacher_id = _teacher_id;

  RETURN _result;
END;
$$;
