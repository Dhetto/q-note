
CREATE OR REPLACE FUNCTION public.verify_judge_credentials_any(_username text, _password text)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _result json;
BEGIN
  SELECT json_build_object('id', id, 'display_name', display_name, 'competition_id', competition_id)
  INTO _result
  FROM public.competition_judges
  WHERE username = _username
    AND password_hash = extensions.crypt(_password, password_hash)
  LIMIT 1;
  RETURN _result;
END;
$function$;
