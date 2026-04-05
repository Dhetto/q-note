
CREATE OR REPLACE FUNCTION public.update_competition_judge(
  _judge_id uuid,
  _username text,
  _display_name text DEFAULT NULL,
  _password text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF _password IS NOT NULL AND _password != '' THEN
    UPDATE public.competition_judges
    SET username = _username,
        display_name = _display_name,
        password_hash = extensions.crypt(_password, extensions.gen_salt('bf'))
    WHERE id = _judge_id;
  ELSE
    UPDATE public.competition_judges
    SET username = _username,
        display_name = _display_name
    WHERE id = _judge_id;
  END IF;
END;
$function$;
