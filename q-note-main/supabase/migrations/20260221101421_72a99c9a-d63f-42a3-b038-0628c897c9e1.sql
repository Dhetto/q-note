
-- Enable pgcrypto for password hashing
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

-- Table for competition-specific judge accounts
CREATE TABLE public.competition_judges (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  competition_id UUID NOT NULL REFERENCES public.competitions(id) ON DELETE CASCADE,
  username TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  display_name TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX idx_competition_judges_unique_username ON public.competition_judges(competition_id, username);

ALTER TABLE public.competition_judges ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owners can manage judges"
ON public.competition_judges
FOR ALL
USING (is_competition_owner(competition_id, auth.uid()))
WITH CHECK (is_competition_owner(competition_id, auth.uid()));

CREATE POLICY "Admins can manage judges"
ON public.competition_judges
FOR ALL
USING (has_competition_role(competition_id, auth.uid(), ARRAY['admin'::competition_role]))
WITH CHECK (has_competition_role(competition_id, auth.uid(), ARRAY['admin'::competition_role]));

-- Function to create judge with hashed password
CREATE OR REPLACE FUNCTION public.create_competition_judge(
  _competition_id UUID,
  _username TEXT,
  _password TEXT,
  _display_name TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _id UUID;
BEGIN
  INSERT INTO public.competition_judges (competition_id, username, password_hash, display_name)
  VALUES (_competition_id, _username, extensions.crypt(_password, extensions.gen_salt('bf')), _display_name)
  RETURNING id INTO _id;
  RETURN _id;
END;
$$;

-- Function to verify judge credentials
CREATE OR REPLACE FUNCTION public.verify_judge_credentials(
  _competition_id UUID,
  _username TEXT,
  _password TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _id UUID;
BEGIN
  SELECT id INTO _id
  FROM public.competition_judges
  WHERE competition_id = _competition_id
    AND username = _username
    AND password_hash = extensions.crypt(_password, password_hash);
  RETURN _id;
END;
$$;
