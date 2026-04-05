
-- Guardian table
CREATE TABLE public.guardians (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  name text NOT NULL,
  contact text,
  notes text,
  username text,
  password_hash text,
  photo_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.guardians ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own guardians" ON public.guardians FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own guardians" ON public.guardians FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own guardians" ON public.guardians FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own guardians" ON public.guardians FOR DELETE USING (auth.uid() = user_id);

-- Guardian-Student linking table
CREATE TABLE public.guardian_students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  guardian_id uuid NOT NULL REFERENCES public.guardians(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(guardian_id, student_id)
);

ALTER TABLE public.guardian_students ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage guardian_students" ON public.guardian_students FOR ALL
USING (EXISTS (SELECT 1 FROM public.guardians g WHERE g.id = guardian_students.guardian_id AND g.user_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM public.guardians g WHERE g.id = guardian_students.guardian_id AND g.user_id = auth.uid()));

-- Guardian credentials RPC
CREATE OR REPLACE FUNCTION public.set_guardian_credentials(_guardian_id uuid, _username text, _password text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  UPDATE public.guardians SET username = _username, password_hash = extensions.crypt(_password, extensions.gen_salt('bf')) WHERE id = _guardian_id;
END;
$$;

-- Verify guardian credentials
CREATE OR REPLACE FUNCTION public.verify_guardian_credentials(_username text, _password text)
RETURNS json LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE _result json;
BEGIN
  SELECT json_build_object('id', id, 'name', name, 'user_id', user_id, 'photo_url', photo_url)
  INTO _result FROM public.guardians
  WHERE username = _username AND password_hash = extensions.crypt(_password, password_hash);
  RETURN _result;
END;
$$;
