
ALTER TABLE public.student_levels ADD COLUMN book_id uuid REFERENCES public.books(id) ON DELETE SET NULL;
