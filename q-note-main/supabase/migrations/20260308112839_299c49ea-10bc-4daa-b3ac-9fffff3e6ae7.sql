
-- Add module_key to books to associate each book with a learning module/topic
ALTER TABLE public.books ADD COLUMN module_key text;
