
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
        'level', st.level,
        'level_id', st.level_id
      ) ORDER BY ss.sort_order)
      FROM public.session_students ss
      JOIN public.students st ON st.id = ss.student_id
      WHERE ss.session_id = _session_id
    ), '[]'::json),
    'all_students', COALESCE((
      SELECT json_agg(json_build_object('id', st.id, 'name', st.name, 'level', st.level, 'level_id', st.level_id) ORDER BY st.name)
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
