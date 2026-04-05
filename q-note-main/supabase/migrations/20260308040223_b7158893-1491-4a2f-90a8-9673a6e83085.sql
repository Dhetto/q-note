
-- RPC: Get all teaching sessions for a teacher's owner
CREATE OR REPLACE FUNCTION public.get_teacher_sessions(_teacher_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _owner_id uuid;
  _result json;
BEGIN
  SELECT user_id INTO _owner_id FROM public.teachers WHERE id = _teacher_id;
  IF _owner_id IS NULL THEN RETURN NULL; END IF;

  SELECT COALESCE(json_agg(row_to_json(s) ORDER BY s.created_at DESC), '[]'::json)
  INTO _result
  FROM public.teaching_sessions s
  WHERE s.user_id = _owner_id;

  RETURN _result;
END;
$function$;

-- RPC: Create a session as a teacher
CREATE OR REPLACE FUNCTION public.teacher_create_session(
  _teacher_id uuid,
  _session_name text DEFAULT NULL,
  _book_id uuid DEFAULT NULL,
  _book_number text DEFAULT NULL,
  _start_page integer DEFAULT NULL
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _owner_id uuid;
  _result json;
BEGIN
  SELECT user_id INTO _owner_id FROM public.teachers WHERE id = _teacher_id;
  IF _owner_id IS NULL THEN
    RAISE EXCEPTION 'Invalid teacher';
  END IF;

  INSERT INTO public.teaching_sessions (user_id, teacher_id, session_name, book_id, book_number, start_page)
  VALUES (_owner_id, _teacher_id, _session_name, _book_id, _book_number, _start_page)
  RETURNING row_to_json(teaching_sessions) INTO _result;

  RETURN _result;
END;
$function$;

-- RPC: Get session detail for a teacher
CREATE OR REPLACE FUNCTION public.get_teacher_session_detail(_teacher_id uuid, _session_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _owner_id uuid;
  _result json;
BEGIN
  SELECT user_id INTO _owner_id FROM public.teachers WHERE id = _teacher_id;
  IF _owner_id IS NULL THEN RETURN NULL; END IF;

  SELECT json_build_object(
    'session', (SELECT row_to_json(s) FROM public.teaching_sessions s WHERE s.id = _session_id AND s.user_id = _owner_id),
    'students', COALESCE((
      SELECT json_agg(json_build_object(
        'session_student_id', ss.id,
        'student_id', ss.student_id,
        'sort_order', ss.sort_order,
        'name', st.name,
        'level', st.level
      ) ORDER BY ss.sort_order)
      FROM public.session_students ss
      JOIN public.students st ON st.id = ss.student_id
      WHERE ss.session_id = _session_id
    ), '[]'::json),
    'all_students', COALESCE((
      SELECT json_agg(json_build_object('id', st.id, 'name', st.name, 'level', st.level) ORDER BY st.name)
      FROM public.students st WHERE st.user_id = _owner_id
    ), '[]'::json),
    'teachers', COALESCE((
      SELECT json_agg(json_build_object('id', t.id, 'name', t.name) ORDER BY t.name)
      FROM public.teachers t WHERE t.user_id = _owner_id
    ), '[]'::json),
    'books', COALESCE((
      SELECT json_agg(json_build_object('id', b.id, 'title', b.title) ORDER BY b.title)
      FROM public.books b WHERE b.user_id = _owner_id
    ), '[]'::json)
  ) INTO _result;

  RETURN _result;
END;
$function$;

-- RPC: Toggle student in session (for teacher)
CREATE OR REPLACE FUNCTION public.teacher_toggle_session_student(_teacher_id uuid, _session_id uuid, _student_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _owner_id uuid;
  _existing_id uuid;
  _max_order integer;
BEGIN
  SELECT user_id INTO _owner_id FROM public.teachers WHERE id = _teacher_id;
  IF _owner_id IS NULL THEN RAISE EXCEPTION 'Invalid teacher'; END IF;

  -- Verify session belongs to same owner
  IF NOT EXISTS (SELECT 1 FROM public.teaching_sessions WHERE id = _session_id AND user_id = _owner_id) THEN
    RAISE EXCEPTION 'Invalid session';
  END IF;

  SELECT id INTO _existing_id FROM public.session_students WHERE session_id = _session_id AND student_id = _student_id;

  IF _existing_id IS NOT NULL THEN
    DELETE FROM public.session_students WHERE id = _existing_id;
  ELSE
    SELECT COALESCE(MAX(sort_order), -1) + 1 INTO _max_order FROM public.session_students WHERE session_id = _session_id;
    INSERT INTO public.session_students (session_id, student_id, sort_order) VALUES (_session_id, _student_id, _max_order);
  END IF;
END;
$function$;

-- RPC: Start/end session for teacher
CREATE OR REPLACE FUNCTION public.teacher_update_session_status(_teacher_id uuid, _session_id uuid, _status text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _owner_id uuid;
BEGIN
  SELECT user_id INTO _owner_id FROM public.teachers WHERE id = _teacher_id;
  IF _owner_id IS NULL THEN RAISE EXCEPTION 'Invalid teacher'; END IF;

  IF NOT EXISTS (SELECT 1 FROM public.teaching_sessions WHERE id = _session_id AND user_id = _owner_id) THEN
    RAISE EXCEPTION 'Invalid session';
  END IF;

  IF _status = 'active' THEN
    UPDATE public.teaching_sessions SET status = 'active', started_at = now() WHERE id = _session_id;
  ELSIF _status = 'completed' THEN
    UPDATE public.teaching_sessions SET status = 'completed', ended_at = now() WHERE id = _session_id;
  ELSE
    RAISE EXCEPTION 'Invalid status';
  END IF;
END;
$function$;

-- RPC: Create letter note as teacher (bypasses RLS)
CREATE OR REPLACE FUNCTION public.teacher_create_letter_note(
  _teacher_id uuid,
  _student_id uuid,
  _letter text,
  _note_text text DEFAULT NULL,
  _severity text DEFAULT 'medium',
  _category text DEFAULT 'mistake',
  _subcategory text DEFAULT NULL
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _owner_id uuid;
  _result json;
BEGIN
  SELECT user_id INTO _owner_id FROM public.teachers WHERE id = _teacher_id;
  IF _owner_id IS NULL THEN RAISE EXCEPTION 'Invalid teacher'; END IF;

  INSERT INTO public.letter_notes (user_id, teacher_id, student_id, letter, note_text, severity, category, subcategory)
  VALUES (_owner_id, _teacher_id, _student_id, _letter, _note_text, _severity, _category, _subcategory)
  RETURNING row_to_json(letter_notes) INTO _result;

  RETURN _result;
END;
$function$;

-- RPC: Get letter notes for teacher's owner
CREATE OR REPLACE FUNCTION public.get_teacher_letter_notes(_teacher_id uuid, _student_id uuid DEFAULT NULL)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _owner_id uuid;
  _result json;
BEGIN
  SELECT user_id INTO _owner_id FROM public.teachers WHERE id = _teacher_id;
  IF _owner_id IS NULL THEN RETURN '[]'::json; END IF;

  IF _student_id IS NOT NULL THEN
    SELECT COALESCE(json_agg(row_to_json(n) ORDER BY n.created_at DESC), '[]'::json)
    INTO _result
    FROM public.letter_notes n
    WHERE n.user_id = _owner_id AND n.student_id = _student_id;
  ELSE
    SELECT COALESCE(json_agg(row_to_json(n) ORDER BY n.created_at DESC), '[]'::json)
    INTO _result
    FROM public.letter_notes n
    WHERE n.user_id = _owner_id;
  END IF;

  RETURN _result;
END;
$function$;
