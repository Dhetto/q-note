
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

  IF NOT EXISTS (SELECT 1 FROM public.teaching_sessions WHERE id = _session_id AND user_id = _owner_id AND teacher_id = _teacher_id) THEN
    RAISE EXCEPTION 'Only the session creator can change status';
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
