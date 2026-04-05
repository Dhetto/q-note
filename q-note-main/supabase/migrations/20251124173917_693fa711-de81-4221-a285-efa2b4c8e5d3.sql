-- Add is_default column to books table
ALTER TABLE public.books 
ADD COLUMN is_default boolean NOT NULL DEFAULT false;

-- Add unique constraint to ensure only one default book per user
CREATE UNIQUE INDEX idx_books_single_default_per_user 
ON public.books (user_id, is_default) 
WHERE is_default = true;

-- Update RLS policy to prevent deletion of default books
DROP POLICY IF EXISTS "Users can delete their own books" ON public.books;

CREATE POLICY "Users can delete their own books" 
ON public.books 
FOR DELETE 
USING (auth.uid() = user_id AND is_default = false);

-- Trigger to prevent title updates and is_default removal for default books
CREATE OR REPLACE FUNCTION public.prevent_default_book_modification()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.is_default = true AND NEW.title != OLD.title THEN
    RAISE EXCEPTION 'Cannot modify title of default book';
  END IF;
  
  IF OLD.is_default = true AND NEW.is_default = false THEN
    RAISE EXCEPTION 'Cannot remove default status from book';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER prevent_default_book_changes
BEFORE UPDATE ON public.books
FOR EACH ROW
EXECUTE FUNCTION public.prevent_default_book_modification();
