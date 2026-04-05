ALTER TABLE public.teaching_sessions 
ADD COLUMN end_chapter text DEFAULT NULL,
ADD COLUMN end_page integer DEFAULT NULL;