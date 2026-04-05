-- Fix search_path for the trigger function
CREATE OR REPLACE FUNCTION public.prevent_default_book_modification()
RETURNS TRIGGER 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF OLD.is_default = true AND NEW.title != OLD.title THEN
    RAISE EXCEPTION 'Cannot modify title of default book';
  END IF;
  
  IF OLD.is_default = true AND NEW.is_default = false THEN
    RAISE EXCEPTION 'Cannot remove default status from book';
  END IF;
  
  RETURN NEW;
END;
$$;
