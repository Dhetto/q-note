
-- Add credentials columns to students
ALTER TABLE public.students ADD COLUMN username text;
ALTER TABLE public.students ADD COLUMN password_hash text;
CREATE UNIQUE INDEX idx_students_username ON public.students(username) WHERE username IS NOT NULL;

-- Add credentials columns to teachers
ALTER TABLE public.teachers ADD COLUMN username text;
ALTER TABLE public.teachers ADD COLUMN password_hash text;
CREATE UNIQUE INDEX idx_teachers_username ON public.teachers(username) WHERE username IS NOT NULL;

-- Function to set student credentials (used by admin)
CREATE OR REPLACE FUNCTION public.set_student_credentials(_student_id uuid, _username text, _password text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  UPDATE public.students
  SET username = _username,
      password_hash = extensions.crypt(_password, extensions.gen_salt('bf'))
  WHERE id = _student_id;
END;
$$;

-- Function to set teacher credentials (used by admin)
CREATE OR REPLACE FUNCTION public.set_teacher_credentials(_teacher_id uuid, _username text, _password text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  UPDATE public.teachers
  SET username = _username,
      password_hash = extensions.crypt(_password, extensions.gen_salt('bf'))
  WHERE id = _teacher_id;
END;
$$;

-- Verify student credentials (returns json with id, name, user_id)
CREATE OR REPLACE FUNCTION public.verify_student_credentials(_username text, _password text)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _result json;
BEGIN
  SELECT json_build_object('id', id, 'name', name, 'user_id', user_id)
  INTO _result
  FROM public.students
  WHERE username = _username
    AND password_hash = extensions.crypt(_password, password_hash);
  RETURN _result;
END;
$$;

-- Verify teacher credentials (returns json with id, name, user_id)
CREATE OR REPLACE FUNCTION public.verify_teacher_credentials(_username text, _password text)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _result json;
BEGIN
  SELECT json_build_object('id', id, 'name', name, 'user_id', user_id)
  INTO _result
  FROM public.teachers
  WHERE username = _username
    AND password_hash = extensions.crypt(_password, password_hash);
  RETURN _result;
END;
$$;
