
-- Remove book_id from student_levels (was level-to-book, now module-to-book)
ALTER TABLE public.student_levels DROP COLUMN IF EXISTS book_id;

-- Add book_id to level_modules (module-to-book association)
ALTER TABLE public.level_modules ADD COLUMN book_id uuid REFERENCES public.books(id) ON DELETE SET NULL;
