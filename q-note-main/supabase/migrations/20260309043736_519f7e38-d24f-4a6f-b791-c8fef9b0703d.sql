
CREATE OR REPLACE FUNCTION public.verify_student_credentials(_username text, _password text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $$
DECLARE
  _result json;
BEGIN
  SELECT json_build_object('id', id, 'name', name, 'user_id', user_id, 'photo_url', photo_url)
  INTO _result
  FROM public.students
  WHERE username = _username
    AND password_hash = extensions.crypt(_password, password_hash);
  RETURN _result;
END;
$$;

CREATE OR REPLACE FUNCTION public.verify_teacher_credentials(_username text, _password text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $$
DECLARE
  _result json;
BEGIN
  SELECT json_build_object('id', id, 'name', name, 'user_id', user_id, 'photo_url', photo_url)
  INTO _result
  FROM public.teachers
  WHERE username = _username
    AND password_hash = extensions.crypt(_password, password_hash);
  RETURN _result;
END;
$$;
