BEGIN;

CREATE OR REPLACE FUNCTION public.get_user_roles(_user_id UUID)
RETURNS TEXT[]
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO public, pg_temp
AS $$
  SELECT COALESCE(array_agg(ur.role ORDER BY ur.role), ARRAY[]::text[])
  FROM public.user_roles ur
  WHERE ur.user_id = _user_id;
$$;

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    WHERE ur.user_id = _user_id
      AND ur.role = _role
  );
$$;

CREATE OR REPLACE FUNCTION public.is_student(_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO public, pg_temp
AS $$
  SELECT public.has_role(_user_id, 'STUDENT');
$$;

CREATE OR REPLACE FUNCTION public.is_teacher(_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO public, pg_temp
AS $$
  SELECT public.has_role(_user_id, 'TEACHER');
$$;

CREATE OR REPLACE FUNCTION public.is_guardian(_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO public, pg_temp
AS $$
  SELECT public.has_role(_user_id, 'GUARDIAN');
$$;

CREATE OR REPLACE FUNCTION public.set_student_credentials(_student_id UUID, _username TEXT, _password TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public, pg_temp
AS $$
BEGIN
  UPDATE public.student_profiles
  SET username = _username,
      password_hash = extensions.crypt(_password, extensions.gen_salt('bf'))
  WHERE user_id = _student_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid student';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.set_teacher_credentials(_teacher_id UUID, _username TEXT, _password TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public, pg_temp
AS $$
BEGIN
  UPDATE public.teacher_profiles
  SET username = _username,
      password_hash = extensions.crypt(_password, extensions.gen_salt('bf'))
  WHERE user_id = _teacher_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid teacher';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.set_guardian_credentials(_guardian_id UUID, _username TEXT, _password TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public, pg_temp
AS $$
BEGIN
  UPDATE public.guardian_profiles
  SET username = _username,
      password_hash = extensions.crypt(_password, extensions.gen_salt('bf'))
  WHERE user_id = _guardian_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid guardian';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.verify_student_credentials(_username TEXT, _password TEXT)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public, pg_temp
AS $$
DECLARE
  _result JSON;
BEGIN
  SELECT json_build_object(
    'id', u.id,
    'user_id', u.id,
    'name', u.name,
    'photo_url', sp.photo_url
  )
  INTO _result
  FROM public.student_profiles sp
  JOIN public.users u ON u.id = sp.user_id
  WHERE sp.username = _username
    AND sp.password_hash = extensions.crypt(_password, sp.password_hash)
    AND public.is_student(sp.user_id);

  RETURN _result;
END;
$$;

CREATE OR REPLACE FUNCTION public.verify_teacher_credentials(_username TEXT, _password TEXT)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public, pg_temp
AS $$
DECLARE
  _result JSON;
BEGIN
  SELECT json_build_object(
    'id', u.id,
    'user_id', u.id,
    'name', u.name,
    'photo_url', tp.photo_url
  )
  INTO _result
  FROM public.teacher_profiles tp
  JOIN public.users u ON u.id = tp.user_id
  WHERE tp.username = _username
    AND tp.password_hash = extensions.crypt(_password, tp.password_hash)
    AND public.is_teacher(tp.user_id);

  RETURN _result;
END;
$$;

CREATE OR REPLACE FUNCTION public.verify_guardian_credentials(_username TEXT, _password TEXT)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public, pg_temp
AS $$
DECLARE
  _result JSON;
BEGIN
  SELECT json_build_object(
    'id', u.id,
    'user_id', u.id,
    'name', u.name,
    'photo_url', gp.photo_url
  )
  INTO _result
  FROM public.guardian_profiles gp
  JOIN public.users u ON u.id = gp.user_id
  WHERE gp.username = _username
    AND gp.password_hash = extensions.crypt(_password, gp.password_hash)
    AND public.is_guardian(gp.user_id);

  RETURN _result;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_teacher_sessions(_teacher_id UUID)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public, pg_temp
AS $$
DECLARE
  _result JSON;
BEGIN
  IF NOT public.is_teacher(_teacher_id) THEN
    RETURN NULL;
  END IF;

  SELECT COALESCE(json_agg(row_to_json(s) ORDER BY s.created_at DESC), '[]'::json)
  INTO _result
  FROM public.teaching_sessions s
  WHERE s.user_id = _teacher_id;

  RETURN _result;
END;
$$;

CREATE OR REPLACE FUNCTION public.teacher_create_session(
  _teacher_id UUID,
  _session_name TEXT DEFAULT NULL,
  _book_id UUID DEFAULT NULL,
  _book_number TEXT DEFAULT NULL,
  _start_page INTEGER DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public, pg_temp
AS $$
DECLARE
  _result JSON;
BEGIN
  IF NOT public.is_teacher(_teacher_id) THEN
    RAISE EXCEPTION 'Invalid teacher';
  END IF;

  INSERT INTO public.teaching_sessions (
    user_id,
    teacher_id,
    session_name,
    book_id,
    book_number,
    start_page
  )
  VALUES (
    _teacher_id,
    NULL,
    _session_name,
    _book_id,
    _book_number,
    _start_page
  )
  RETURNING row_to_json(teaching_sessions) INTO _result;

  RETURN _result;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_teacher_session_detail(_teacher_id UUID, _session_id UUID)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public, pg_temp
AS $$
DECLARE
  _result JSON;
BEGIN
  IF NOT public.is_teacher(_teacher_id) THEN
    RETURN NULL;
  END IF;

  SELECT json_build_object(
    'session', (
      SELECT row_to_json(s)
      FROM public.teaching_sessions s
      WHERE s.id = _session_id
        AND s.user_id = _teacher_id
    ),
    'students', '[]'::json,
    'all_students', COALESCE((
      SELECT json_agg(
        json_build_object(
          'id', sp.user_id,
          'name', u.name,
          'level', sp.level,
          'level_id', sp.level_id,
          'photo_url', sp.photo_url
        )
        ORDER BY u.name
      )
      FROM public.student_teachers st
      JOIN public.student_profiles sp ON sp.user_id = st.student_user_id
      JOIN public.users u ON u.id = sp.user_id
      WHERE st.teacher_user_id = _teacher_id
    ), '[]'::json),
    'teachers', COALESCE((
      SELECT json_agg(
        json_build_object(
          'id', tp.user_id,
          'name', u.name,
          'photo_url', tp.photo_url
        )
        ORDER BY u.name
      )
      FROM public.teacher_profiles tp
      JOIN public.users u ON u.id = tp.user_id
      WHERE tp.user_id = _teacher_id
    ), '[]'::json),
    'books', COALESCE((
      SELECT json_agg(json_build_object('id', b.id, 'title', b.title) ORDER BY b.title)
      FROM public.books b
      WHERE b.user_id = _teacher_id
    ), '[]'::json)
  )
  INTO _result;

  RETURN _result;
END;
$$;

CREATE OR REPLACE FUNCTION public.teacher_toggle_session_student(_teacher_id UUID, _session_id UUID, _student_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public, pg_temp
AS $$
BEGIN
  IF NOT public.is_teacher(_teacher_id) THEN
    RAISE EXCEPTION 'Invalid teacher';
  END IF;

  IF NOT public.is_student(_student_id) THEN
    RAISE EXCEPTION 'Invalid student';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.teaching_sessions
    WHERE id = _session_id
      AND user_id = _teacher_id
  ) THEN
    RAISE EXCEPTION 'Invalid session';
  END IF;

  RAISE EXCEPTION 'session_students still uses legacy student ids and must be migrated before this RPC can be used with the new model';
END;
$$;

CREATE OR REPLACE FUNCTION public.teacher_update_session_status(_teacher_id UUID, _session_id UUID, _status TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public, pg_temp
AS $$
BEGIN
  IF NOT public.is_teacher(_teacher_id) THEN
    RAISE EXCEPTION 'Invalid teacher';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.teaching_sessions
    WHERE id = _session_id
      AND user_id = _teacher_id
  ) THEN
    RAISE EXCEPTION 'Invalid session';
  END IF;

  IF _status = 'active' THEN
    UPDATE public.teaching_sessions
    SET status = 'active',
        started_at = now()
    WHERE id = _session_id;
  ELSIF _status = 'completed' THEN
    UPDATE public.teaching_sessions
    SET status = 'completed',
        ended_at = now()
    WHERE id = _session_id;
  ELSE
    RAISE EXCEPTION 'Invalid status';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.teacher_create_letter_note(
  _teacher_id UUID,
  _student_id UUID,
  _letter TEXT,
  _note_text TEXT DEFAULT NULL,
  _severity TEXT DEFAULT 'medium',
  _category TEXT DEFAULT 'mistake',
  _subcategory TEXT DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public, pg_temp
AS $$
BEGIN
  IF NOT public.is_teacher(_teacher_id) THEN
    RAISE EXCEPTION 'Invalid teacher';
  END IF;

  IF NOT public.is_student(_student_id) THEN
    RAISE EXCEPTION 'Invalid student';
  END IF;

  RAISE EXCEPTION 'letter_notes still uses legacy teacher_id/student_id references and must be migrated before this RPC can use the new model';
END;
$$;

CREATE OR REPLACE FUNCTION public.get_teacher_letter_notes(_teacher_id UUID, _student_id UUID DEFAULT NULL)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public, pg_temp
AS $$
BEGIN
  IF NOT public.is_teacher(_teacher_id) THEN
    RETURN '[]'::json;
  END IF;

  IF _student_id IS NOT NULL AND NOT public.is_student(_student_id) THEN
    RETURN '[]'::json;
  END IF;

  RAISE EXCEPTION 'letter_notes still uses legacy teacher_id/student_id references and must be migrated before this RPC can use the new model';
END;
$$;

CREATE OR REPLACE FUNCTION public.get_student_class_sessions(_student_id UUID)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public, pg_temp
AS $$
BEGIN
  IF NOT public.is_student(_student_id) THEN
    RETURN '[]'::json;
  END IF;

  RAISE EXCEPTION 'session_students still uses legacy student ids and must be migrated before this RPC can use the new model';
END;
$$;

CREATE OR REPLACE FUNCTION public.get_student_session_corrections(_student_id UUID, _session_id UUID)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public, pg_temp
AS $$
BEGIN
  IF NOT public.is_student(_student_id) THEN
    RETURN '[]'::json;
  END IF;

  RAISE EXCEPTION 'letter_notes and student_notes still use legacy student ids and must be migrated before this RPC can use the new model';
END;
$$;

CREATE OR REPLACE FUNCTION public.student_create_note(_student_id UUID, _letter_note_id UUID, _note_text TEXT)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public, pg_temp
AS $$
BEGIN
  IF NOT public.is_student(_student_id) THEN
    RAISE EXCEPTION 'Invalid student';
  END IF;

  RAISE EXCEPTION 'student_notes still uses legacy student ids and must be migrated before this RPC can use the new model';
END;
$$;

CREATE OR REPLACE FUNCTION public.student_update_note(_student_id UUID, _note_id UUID, _note_text TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public, pg_temp
AS $$
BEGIN
  IF NOT public.is_student(_student_id) THEN
    RAISE EXCEPTION 'Invalid student';
  END IF;

  RAISE EXCEPTION 'student_notes still uses legacy student ids and must be migrated before this RPC can use the new model';
END;
$$;

CREATE OR REPLACE FUNCTION public.student_delete_note(_student_id UUID, _note_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public, pg_temp
AS $$
BEGIN
  IF NOT public.is_student(_student_id) THEN
    RAISE EXCEPTION 'Invalid student';
  END IF;

  RAISE EXCEPTION 'student_notes still uses legacy student ids and must be migrated before this RPC can use the new model';
END;
$$;

CREATE OR REPLACE FUNCTION public.get_student_theory_entries(_student_id UUID)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public, pg_temp
AS $$
DECLARE
  _result JSON;
BEGIN
  IF NOT public.is_student(_student_id) THEN
    RETURN '[]'::json;
  END IF;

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
    )
    ORDER BY te.module, te.sort_order, te.title
  ), '[]'::json)
  INTO _result
  FROM public.theory_entries te
  WHERE te.user_id = _student_id
    AND te.is_published = true;

  RETURN _result;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_theory_related_corrections(
  _student_id UUID,
  _module TEXT,
  _category TEXT DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public, pg_temp
AS $$
DECLARE
  _result JSON;
BEGIN
  IF NOT public.is_student(_student_id) THEN
    RETURN '[]'::json;
  END IF;

  SELECT COALESCE(json_agg(
    json_build_object(
      'letter_text', cn.letter_text,
      'category', cn.category,
      'mistake_type', cn.mistake_type
    )
    ORDER BY cn.letter_text, cn.category
  ), '[]'::json)
  INTO _result
  FROM public.correction_notes cn
  WHERE cn.user_id = _student_id
    AND cn.module = _module
    AND (_category IS NULL OR cn.category = _category);

  RETURN _result;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_guardian_children(_guardian_id UUID)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public, pg_temp
AS $$
DECLARE
  _result JSON;
BEGIN
  IF NOT public.is_guardian(_guardian_id) THEN
    RETURN '[]'::json;
  END IF;

  SELECT COALESCE(json_agg(
    json_build_object(
      'id', sp.user_id,
      'name', u.name,
      'age', sp.age,
      'level', sp.level,
      'level_id', sp.level_id,
      'photo_url', sp.photo_url
    )
    ORDER BY u.name
  ), '[]'::json)
  INTO _result
  FROM public.student_guardians sg
  JOIN public.student_profiles sp ON sp.user_id = sg.student_user_id
  JOIN public.users u ON u.id = sp.user_id
  WHERE sg.guardian_user_id = _guardian_id;

  RETURN _result;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_guardian_children_sessions(_guardian_id UUID)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public, pg_temp
AS $$
BEGIN
  IF NOT public.is_guardian(_guardian_id) THEN
    RETURN '[]'::json;
  END IF;

  RAISE EXCEPTION 'session_students still uses legacy student ids and must be migrated before this RPC can use the new model';
END;
$$;

CREATE OR REPLACE FUNCTION public.get_teacher_students(_teacher_id UUID)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public, pg_temp
AS $$
DECLARE
  _result JSON;
BEGIN
  IF NOT public.is_teacher(_teacher_id) THEN
    RETURN '[]'::json;
  END IF;

  SELECT COALESCE(json_agg(
    json_build_object(
      'id', sp.user_id,
      'name', u.name,
      'age', sp.age,
      'level', sp.level,
      'level_id', sp.level_id,
      'photo_url', sp.photo_url
    )
    ORDER BY u.name
  ), '[]'::json)
  INTO _result
  FROM public.student_teachers st
  JOIN public.student_profiles sp ON sp.user_id = st.student_user_id
  JOIN public.users u ON u.id = sp.user_id
  WHERE st.teacher_user_id = _teacher_id;

  RETURN _result;
END;
$$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'students_old'
  ) THEN
    ALTER TABLE public.students_old ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS "Users can view their own students" ON public.students_old;
    DROP POLICY IF EXISTS "Users can insert their own students" ON public.students_old;
    DROP POLICY IF EXISTS "Users can update their own students" ON public.students_old;
    DROP POLICY IF EXISTS "Users can delete their own students" ON public.students_old;
    DROP POLICY IF EXISTS "Service role full access" ON public.students_old;
    CREATE POLICY "Service role full access"
    ON public.students_old
    FOR ALL
    USING (auth.role() = 'service_role')
    WITH CHECK (auth.role() = 'service_role');
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'teachers_old'
  ) THEN
    ALTER TABLE public.teachers_old ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS "Users can view their own teachers" ON public.teachers_old;
    DROP POLICY IF EXISTS "Users can insert their own teachers" ON public.teachers_old;
    DROP POLICY IF EXISTS "Users can update their own teachers" ON public.teachers_old;
    DROP POLICY IF EXISTS "Users can delete their own teachers" ON public.teachers_old;
    DROP POLICY IF EXISTS "Service role full access" ON public.teachers_old;
    CREATE POLICY "Service role full access"
    ON public.teachers_old
    FOR ALL
    USING (auth.role() = 'service_role')
    WITH CHECK (auth.role() = 'service_role');
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'guardians_old'
  ) THEN
    ALTER TABLE public.guardians_old ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS "Users can view their own guardians" ON public.guardians_old;
    DROP POLICY IF EXISTS "Users can insert their own guardians" ON public.guardians_old;
    DROP POLICY IF EXISTS "Users can update their own guardians" ON public.guardians_old;
    DROP POLICY IF EXISTS "Users can delete their own guardians" ON public.guardians_old;
    DROP POLICY IF EXISTS "Service role full access" ON public.guardians_old;
    CREATE POLICY "Service role full access"
    ON public.guardians_old
    FOR ALL
    USING (auth.role() = 'service_role')
    WITH CHECK (auth.role() = 'service_role');
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'student_notes'
  ) THEN
    ALTER TABLE public.student_notes ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS "Owner can manage student notes" ON public.student_notes;
    DROP POLICY IF EXISTS "Service role full access" ON public.student_notes;
    CREATE POLICY "Service role full access"
    ON public.student_notes
    FOR ALL
    USING (auth.role() = 'service_role')
    WITH CHECK (auth.role() = 'service_role');
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'guardian_students'
  ) THEN
    ALTER TABLE public.guardian_students ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS "Users can manage guardian_students" ON public.guardian_students;
    DROP POLICY IF EXISTS "Service role full access" ON public.guardian_students;
    CREATE POLICY "Service role full access"
    ON public.guardian_students
    FOR ALL
    USING (auth.role() = 'service_role')
    WITH CHECK (auth.role() = 'service_role');
  END IF;
END $$;

COMMIT;
