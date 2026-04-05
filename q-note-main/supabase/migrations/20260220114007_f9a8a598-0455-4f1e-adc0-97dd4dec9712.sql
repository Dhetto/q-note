
-- Role type for competition access
CREATE TYPE public.competition_role AS ENUM ('admin', 'judge', 'viewer');

-- Competition status
CREATE TYPE public.competition_status AS ENUM ('planned', 'live', 'completed');

-- Round status
CREATE TYPE public.round_status AS ENUM ('planned', 'live', 'completed');

-- Round type
CREATE TYPE public.round_type AS ENUM ('reading', 'memorizing');

-- Category type
CREATE TYPE public.category_type AS ENUM ('age_range', 'level_based');

-- Selection method
CREATE TYPE public.selection_method AS ENUM ('random', 'manual');

-- Scoring method
CREATE TYPE public.scoring_method AS ENUM ('manual', 'automatic', 'hybrid');

-- Participant sex
CREATE TYPE public.participant_sex AS ENUM ('male', 'female');

-- =====================
-- COMPETITIONS TABLE
-- =====================
CREATE TABLE public.competitions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  title TEXT NOT NULL,
  start_date TIMESTAMP WITH TIME ZONE,
  end_date TIMESTAMP WITH TIME ZONE,
  banner_url TEXT,
  status public.competition_status NOT NULL DEFAULT 'planned',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.competitions ENABLE ROW LEVEL SECURITY;

-- =====================
-- COMPETITION MEMBERS (role-based access)
-- =====================
CREATE TABLE public.competition_members (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  competition_id UUID NOT NULL REFERENCES public.competitions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  role public.competition_role NOT NULL DEFAULT 'viewer',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(competition_id, user_id)
);
ALTER TABLE public.competition_members ENABLE ROW LEVEL SECURITY;

-- =====================
-- COMPETITION CATEGORIES
-- =====================
CREATE TABLE public.competition_categories (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  competition_id UUID NOT NULL REFERENCES public.competitions(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category_type public.category_type NOT NULL DEFAULT 'age_range',
  config JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.competition_categories ENABLE ROW LEVEL SECURITY;

-- =====================
-- COMPETITION PARTICIPANTS
-- =====================
CREATE TABLE public.competition_participants (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  competition_id UUID NOT NULL REFERENCES public.competitions(id) ON DELETE CASCADE,
  category_id UUID REFERENCES public.competition_categories(id) ON DELETE SET NULL,
  student_id UUID REFERENCES public.students(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  age INTEGER NOT NULL,
  sex public.participant_sex NOT NULL DEFAULT 'male',
  photo_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.competition_participants ENABLE ROW LEVEL SECURITY;

-- =====================
-- COMPETITION ROUNDS
-- =====================
CREATE TABLE public.competition_rounds (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  competition_id UUID NOT NULL REFERENCES public.competitions(id) ON DELETE CASCADE,
  category_id UUID REFERENCES public.competition_categories(id) ON DELETE SET NULL,
  round_type public.round_type NOT NULL DEFAULT 'memorizing',
  title TEXT NOT NULL,
  round_number INTEGER NOT NULL DEFAULT 1,
  status public.round_status NOT NULL DEFAULT 'planned',
  scoring_method public.scoring_method NOT NULL DEFAULT 'manual',
  display_format TEXT DEFAULT '1_verse',
  verse_control TEXT DEFAULT 'manual',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.competition_rounds ENABLE ROW LEVEL SECURITY;

-- =====================
-- ROUND ASSESSMENT CRITERIA
-- =====================
CREATE TABLE public.round_assessment_criteria (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  round_id UUID NOT NULL REFERENCES public.competition_rounds(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  weight_percentage NUMERIC(5,2) NOT NULL DEFAULT 25.00,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.round_assessment_criteria ENABLE ROW LEVEL SECURITY;

-- =====================
-- COMPETITION PROMPTS
-- =====================
CREATE TABLE public.competition_prompts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  round_id UUID NOT NULL REFERENCES public.competition_rounds(id) ON DELETE CASCADE,
  prompt_number INTEGER NOT NULL DEFAULT 1,
  surah_number INTEGER,
  start_verse INTEGER,
  end_verse INTEGER,
  selection_method public.selection_method NOT NULL DEFAULT 'manual',
  participant_selection_method public.selection_method NOT NULL DEFAULT 'random',
  status public.round_status NOT NULL DEFAULT 'planned',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.competition_prompts ENABLE ROW LEVEL SECURITY;

-- =====================
-- PROMPT PARTICIPANTS (many-to-many)
-- =====================
CREATE TABLE public.prompt_participants (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  prompt_id UUID NOT NULL REFERENCES public.competition_prompts(id) ON DELETE CASCADE,
  participant_id UUID NOT NULL REFERENCES public.competition_participants(id) ON DELETE CASCADE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(prompt_id, participant_id)
);
ALTER TABLE public.prompt_participants ENABLE ROW LEVEL SECURITY;

-- =====================
-- PROMPT SCORES
-- =====================
CREATE TABLE public.prompt_scores (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  prompt_id UUID NOT NULL REFERENCES public.competition_prompts(id) ON DELETE CASCADE,
  participant_id UUID NOT NULL REFERENCES public.competition_participants(id) ON DELETE CASCADE,
  criterion_id UUID NOT NULL REFERENCES public.round_assessment_criteria(id) ON DELETE CASCADE,
  score NUMERIC(5,2) NOT NULL DEFAULT 0,
  judge_user_id UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(prompt_id, participant_id, criterion_id, judge_user_id)
);
ALTER TABLE public.prompt_scores ENABLE ROW LEVEL SECURITY;

-- =====================
-- SECURITY DEFINER FUNCTION for competition role check
-- =====================
CREATE OR REPLACE FUNCTION public.has_competition_role(
  _competition_id UUID,
  _user_id UUID,
  _roles public.competition_role[]
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.competition_members
    WHERE competition_id = _competition_id
      AND user_id = _user_id
      AND role = ANY(_roles)
  )
$$;

-- Helper: check if user is competition owner
CREATE OR REPLACE FUNCTION public.is_competition_owner(
  _competition_id UUID,
  _user_id UUID
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.competitions
    WHERE id = _competition_id
      AND user_id = _user_id
  )
$$;

-- =====================
-- RLS POLICIES: competitions
-- =====================
CREATE POLICY "Owners can manage competitions"
  ON public.competitions FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Members can view competitions"
  ON public.competitions FOR SELECT
  USING (
    public.has_competition_role(id, auth.uid(), ARRAY['admin', 'judge', 'viewer']::public.competition_role[])
  );

-- =====================
-- RLS POLICIES: competition_members
-- =====================
CREATE POLICY "Owners can manage members"
  ON public.competition_members FOR ALL
  USING (
    public.is_competition_owner(competition_id, auth.uid())
  )
  WITH CHECK (
    public.is_competition_owner(competition_id, auth.uid())
  );

CREATE POLICY "Members can view own membership"
  ON public.competition_members FOR SELECT
  USING (auth.uid() = user_id);

-- =====================
-- RLS POLICIES: competition_categories
-- =====================
CREATE POLICY "Owners and admins can manage categories"
  ON public.competition_categories FOR ALL
  USING (
    public.is_competition_owner(competition_id, auth.uid())
    OR public.has_competition_role(competition_id, auth.uid(), ARRAY['admin']::public.competition_role[])
  )
  WITH CHECK (
    public.is_competition_owner(competition_id, auth.uid())
    OR public.has_competition_role(competition_id, auth.uid(), ARRAY['admin']::public.competition_role[])
  );

CREATE POLICY "Members can view categories"
  ON public.competition_categories FOR SELECT
  USING (
    public.has_competition_role(competition_id, auth.uid(), ARRAY['admin', 'judge', 'viewer']::public.competition_role[])
  );

-- =====================
-- RLS POLICIES: competition_participants
-- =====================
CREATE POLICY "Owners and admins can manage participants"
  ON public.competition_participants FOR ALL
  USING (
    public.is_competition_owner(competition_id, auth.uid())
    OR public.has_competition_role(competition_id, auth.uid(), ARRAY['admin']::public.competition_role[])
  )
  WITH CHECK (
    public.is_competition_owner(competition_id, auth.uid())
    OR public.has_competition_role(competition_id, auth.uid(), ARRAY['admin']::public.competition_role[])
  );

CREATE POLICY "Members can view participants"
  ON public.competition_participants FOR SELECT
  USING (
    public.has_competition_role(competition_id, auth.uid(), ARRAY['admin', 'judge', 'viewer']::public.competition_role[])
  );

-- =====================
-- RLS POLICIES: competition_rounds
-- =====================
CREATE POLICY "Owners and admins can manage rounds"
  ON public.competition_rounds FOR ALL
  USING (
    public.is_competition_owner(competition_id, auth.uid())
    OR public.has_competition_role(competition_id, auth.uid(), ARRAY['admin']::public.competition_role[])
  )
  WITH CHECK (
    public.is_competition_owner(competition_id, auth.uid())
    OR public.has_competition_role(competition_id, auth.uid(), ARRAY['admin']::public.competition_role[])
  );

CREATE POLICY "Members can view rounds"
  ON public.competition_rounds FOR SELECT
  USING (
    public.has_competition_role(competition_id, auth.uid(), ARRAY['admin', 'judge', 'viewer']::public.competition_role[])
  );

-- =====================
-- RLS POLICIES: round_assessment_criteria
-- =====================
CREATE POLICY "Owners and admins can manage criteria"
  ON public.round_assessment_criteria FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.competition_rounds r
      WHERE r.id = round_id
      AND (
        public.is_competition_owner(r.competition_id, auth.uid())
        OR public.has_competition_role(r.competition_id, auth.uid(), ARRAY['admin']::public.competition_role[])
      )
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.competition_rounds r
      WHERE r.id = round_id
      AND (
        public.is_competition_owner(r.competition_id, auth.uid())
        OR public.has_competition_role(r.competition_id, auth.uid(), ARRAY['admin']::public.competition_role[])
      )
    )
  );

CREATE POLICY "Members can view criteria"
  ON public.round_assessment_criteria FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.competition_rounds r
      WHERE r.id = round_id
      AND public.has_competition_role(r.competition_id, auth.uid(), ARRAY['admin', 'judge', 'viewer']::public.competition_role[])
    )
  );

-- =====================
-- RLS POLICIES: competition_prompts
-- =====================
CREATE POLICY "Owners and admins can manage prompts"
  ON public.competition_prompts FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.competition_rounds r
      WHERE r.id = round_id
      AND (
        public.is_competition_owner(r.competition_id, auth.uid())
        OR public.has_competition_role(r.competition_id, auth.uid(), ARRAY['admin']::public.competition_role[])
      )
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.competition_rounds r
      WHERE r.id = round_id
      AND (
        public.is_competition_owner(r.competition_id, auth.uid())
        OR public.has_competition_role(r.competition_id, auth.uid(), ARRAY['admin']::public.competition_role[])
      )
    )
  );

CREATE POLICY "Members can view prompts"
  ON public.competition_prompts FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.competition_rounds r
      WHERE r.id = round_id
      AND public.has_competition_role(r.competition_id, auth.uid(), ARRAY['admin', 'judge', 'viewer']::public.competition_role[])
    )
  );

-- =====================
-- RLS POLICIES: prompt_participants
-- =====================
CREATE POLICY "Owners and admins can manage prompt participants"
  ON public.prompt_participants FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.competition_prompts p
      JOIN public.competition_rounds r ON r.id = p.round_id
      WHERE p.id = prompt_id
      AND (
        public.is_competition_owner(r.competition_id, auth.uid())
        OR public.has_competition_role(r.competition_id, auth.uid(), ARRAY['admin']::public.competition_role[])
      )
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.competition_prompts p
      JOIN public.competition_rounds r ON r.id = p.round_id
      WHERE p.id = prompt_id
      AND (
        public.is_competition_owner(r.competition_id, auth.uid())
        OR public.has_competition_role(r.competition_id, auth.uid(), ARRAY['admin']::public.competition_role[])
      )
    )
  );

CREATE POLICY "Members can view prompt participants"
  ON public.prompt_participants FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.competition_prompts p
      JOIN public.competition_rounds r ON r.id = p.round_id
      WHERE p.id = prompt_id
      AND public.has_competition_role(r.competition_id, auth.uid(), ARRAY['admin', 'judge', 'viewer']::public.competition_role[])
    )
  );

-- =====================
-- RLS POLICIES: prompt_scores
-- =====================
CREATE POLICY "Judges can manage their own scores"
  ON public.prompt_scores FOR ALL
  USING (
    auth.uid() = judge_user_id
    AND EXISTS (
      SELECT 1 FROM public.competition_prompts p
      JOIN public.competition_rounds r ON r.id = p.round_id
      WHERE p.id = prompt_id
      AND public.has_competition_role(r.competition_id, auth.uid(), ARRAY['judge', 'admin']::public.competition_role[])
    )
  )
  WITH CHECK (
    auth.uid() = judge_user_id
    AND EXISTS (
      SELECT 1 FROM public.competition_prompts p
      JOIN public.competition_rounds r ON r.id = p.round_id
      WHERE p.id = prompt_id
      AND public.has_competition_role(r.competition_id, auth.uid(), ARRAY['judge', 'admin']::public.competition_role[])
    )
  );

CREATE POLICY "Owners can manage all scores"
  ON public.prompt_scores FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.competition_prompts p
      JOIN public.competition_rounds r ON r.id = p.round_id
      WHERE p.id = prompt_id
      AND public.is_competition_owner(r.competition_id, auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.competition_prompts p
      JOIN public.competition_rounds r ON r.id = p.round_id
      WHERE p.id = prompt_id
      AND public.is_competition_owner(r.competition_id, auth.uid())
    )
  );

CREATE POLICY "Members can view scores"
  ON public.prompt_scores FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.competition_prompts p
      JOIN public.competition_rounds r ON r.id = p.round_id
      WHERE p.id = prompt_id
      AND public.has_competition_role(r.competition_id, auth.uid(), ARRAY['admin', 'judge', 'viewer']::public.competition_role[])
    )
  );

-- =====================
-- TRIGGERS for updated_at
-- =====================
CREATE TRIGGER update_competitions_updated_at
  BEFORE UPDATE ON public.competitions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_competition_categories_updated_at
  BEFORE UPDATE ON public.competition_categories
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_competition_participants_updated_at
  BEFORE UPDATE ON public.competition_participants
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_competition_rounds_updated_at
  BEFORE UPDATE ON public.competition_rounds
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_competition_prompts_updated_at
  BEFORE UPDATE ON public.competition_prompts
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_prompt_scores_updated_at
  BEFORE UPDATE ON public.prompt_scores
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- =====================
-- Storage bucket for competition images
-- =====================
INSERT INTO storage.buckets (id, name, public) VALUES ('competition-assets', 'competition-assets', true);

CREATE POLICY "Authenticated users can upload competition assets"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'competition-assets' AND auth.role() = 'authenticated');

CREATE POLICY "Anyone can view competition assets"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'competition-assets');

CREATE POLICY "Users can update their own competition assets"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'competition-assets' AND auth.role() = 'authenticated');

CREATE POLICY "Users can delete their own competition assets"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'competition-assets' AND auth.role() = 'authenticated');
