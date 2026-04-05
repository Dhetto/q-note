
-- Teaching sessions table
CREATE TABLE public.teaching_sessions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  teacher_id UUID REFERENCES public.teachers(id) ON DELETE SET NULL,
  book_id UUID REFERENCES public.books(id) ON DELETE SET NULL,
  book_number TEXT,
  start_page INTEGER,
  session_name TEXT,
  status TEXT NOT NULL DEFAULT 'planned',
  started_at TIMESTAMP WITH TIME ZONE,
  ended_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Session students junction table
CREATE TABLE public.session_students (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id UUID NOT NULL REFERENCES public.teaching_sessions(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(session_id, student_id)
);

-- Enable RLS
ALTER TABLE public.teaching_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.session_students ENABLE ROW LEVEL SECURITY;

-- RLS for teaching_sessions
CREATE POLICY "Users can view their own sessions"
  ON public.teaching_sessions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own sessions"
  ON public.teaching_sessions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own sessions"
  ON public.teaching_sessions FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own sessions"
  ON public.teaching_sessions FOR DELETE
  USING (auth.uid() = user_id);

-- RLS for session_students (based on parent session ownership)
CREATE POLICY "Users can view their session students"
  ON public.session_students FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.teaching_sessions ts
    WHERE ts.id = session_students.session_id AND ts.user_id = auth.uid()
  ));

CREATE POLICY "Users can manage their session students"
  ON public.session_students FOR ALL
  USING (EXISTS (
    SELECT 1 FROM public.teaching_sessions ts
    WHERE ts.id = session_students.session_id AND ts.user_id = auth.uid()
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.teaching_sessions ts
    WHERE ts.id = session_students.session_id AND ts.user_id = auth.uid()
  ));
