BEGIN;

CREATE TABLE IF NOT EXISTS public.programs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE,
  name_id TEXT,
  name_en TEXT,
  name_ar TEXT,
  alias TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.programs
  ADD COLUMN IF NOT EXISTS code TEXT,
  ADD COLUMN IF NOT EXISTS name_id TEXT,
  ADD COLUMN IF NOT EXISTS name_en TEXT,
  ADD COLUMN IF NOT EXISTS name_ar TEXT,
  ADD COLUMN IF NOT EXISTS alias TEXT,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'programs'
      AND column_name = 'name'
  ) THEN
    UPDATE public.programs
    SET
      name_id = COALESCE(name_id, name),
      name_en = COALESCE(name_en, name),
      alias = COALESCE(alias, name)
    WHERE name IS NOT NULL;
  END IF;
END $$;

UPDATE public.programs
SET
  code = COALESCE(
    NULLIF(code, ''),
    UPPER(REGEXP_REPLACE(COALESCE(alias, name_en, name_id, 'PROGRAM'), '[^A-Za-z0-9]+', '_', 'g'))
  ),
  name_id = COALESCE(NULLIF(name_id, ''), alias, name_en, code),
  name_en = COALESCE(NULLIF(name_en, ''), alias, name_id, code),
  name_ar = COALESCE(NULLIF(name_ar, ''), name_en, name_id, code),
  alias = COALESCE(NULLIF(alias, ''), name_en, name_id, code)
WHERE code IS NULL
   OR name_id IS NULL
   OR name_en IS NULL
   OR name_ar IS NULL
   OR alias IS NULL;

ALTER TABLE public.programs
  ALTER COLUMN code SET NOT NULL,
  ALTER COLUMN name_id SET NOT NULL,
  ALTER COLUMN name_en SET NOT NULL,
  ALTER COLUMN name_ar SET NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'programs_code_unique'
  ) THEN
    ALTER TABLE public.programs
      ADD CONSTRAINT programs_code_unique UNIQUE (code);
  END IF;
END $$;

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS language TEXT DEFAULT 'id';

UPDATE public.users
SET language = 'id'
WHERE language IS NULL OR TRIM(language) = '';

INSERT INTO public.programs (code, name_id, name_en, name_ar, alias)
VALUES
  ('IQRO', 'Pengenalan Huruf', 'Letter Recognition', 'القاعدة / الإقراء', 'Iqro'),
  ('TAJWID', 'Kaidah Membaca Al-Qur''an', 'Recitation Rules', 'أحكام التجويد', 'Tajwid'),
  ('TAHSIN', 'Penyempurnaan Bacaan', 'Recitation Improvement', 'تحسين التلاوة', 'Tahsin'),
  ('TAHFIDZ', 'Menghafal Al-Qur''an', 'Qur''an Memorization', 'حفظ القرآن', 'Tahfidz')
ON CONFLICT (code) DO UPDATE
SET
  name_id = EXCLUDED.name_id,
  name_en = EXCLUDED.name_en,
  name_ar = EXCLUDED.name_ar,
  alias = EXCLUDED.alias;

CREATE TABLE IF NOT EXISTS public.levels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  sort_order INTEGER DEFAULT 0,
  program_id UUID REFERENCES public.programs(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.levels
  ADD COLUMN IF NOT EXISTS program_id UUID REFERENCES public.programs(id) ON DELETE CASCADE;

CREATE TABLE IF NOT EXISTS public.modules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  program_id UUID REFERENCES public.programs(id) ON DELETE CASCADE,
  level_id UUID REFERENCES public.levels(id) ON DELETE CASCADE,
  module_key TEXT,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.modules
  ADD COLUMN IF NOT EXISTS program_id UUID REFERENCES public.programs(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS level_id UUID REFERENCES public.levels(id) ON DELETE CASCADE;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'modules_program_or_level_check'
  ) THEN
    ALTER TABLE public.modules
      ADD CONSTRAINT modules_program_or_level_check
      CHECK (program_id IS NOT NULL);
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name = 'student_levels'
  ) THEN
    INSERT INTO public.levels (id, name, description, sort_order, created_at, updated_at)
    SELECT
      sl.id,
      sl.name,
      NULL,
      COALESCE(sl.sort_order, 0),
      COALESCE(sl.created_at, NOW()),
      COALESCE(sl.updated_at, NOW())
    FROM public.student_levels sl
    ON CONFLICT (id) DO UPDATE
    SET
      name = EXCLUDED.name,
      description = EXCLUDED.description,
      sort_order = EXCLUDED.sort_order,
      updated_at = EXCLUDED.updated_at;
  END IF;
END $$;

UPDATE public.levels
SET program_id = CASE
  WHEN LOWER(COALESCE(name, '')) LIKE '%3.2%' OR LOWER(COALESCE(name, '')) LIKE '%tahfidz%' OR sort_order = 3
    THEN (SELECT id FROM public.programs WHERE code = 'TAHFIDZ' LIMIT 1)
  WHEN LOWER(COALESCE(name, '')) LIKE '%3.1%' OR LOWER(COALESCE(name, '')) LIKE '%tahsin%' OR sort_order = 2
    THEN (SELECT id FROM public.programs WHERE code = 'TAHSIN' LIMIT 1)
  WHEN LOWER(COALESCE(name, '')) LIKE '%2%' OR LOWER(COALESCE(name, '')) LIKE '%tajwid%' OR sort_order = 1
    THEN (SELECT id FROM public.programs WHERE code = 'TAJWID' LIMIT 1)
  ELSE (SELECT id FROM public.programs WHERE code = 'IQRO' LIMIT 1)
END
WHERE program_id IS NULL;

ALTER TABLE public.levels
  ALTER COLUMN program_id SET NOT NULL;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name = 'level_modules'
  ) THEN
    INSERT INTO public.modules (name, program_id, level_id, module_key, created_at, updated_at)
    SELECT DISTINCT
      INITCAP(REPLACE(lm.module_key, '_', ' ')),
      lvl.program_id,
      lm.level_id,
      lm.module_key,
      NOW(),
      NOW()
    FROM public.level_modules lm
    LEFT JOIN public.levels lvl ON lvl.id = lm.level_id
    WHERE lm.module_key IS NOT NULL
    ON CONFLICT DO NOTHING;
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name = 'theory_entries'
  ) AND NOT EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name = 'topics'
  ) THEN
    ALTER TABLE public.theory_entries RENAME TO topics;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.topics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  topic_name TEXT NOT NULL,
  category TEXT,
  content TEXT NOT NULL,
  example TEXT,
  common_mistakes TEXT,
  correction_tips TEXT,
  audio_url TEXT,
  image_url TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  sort_order INTEGER DEFAULT 0,
  is_published BOOLEAN DEFAULT TRUE,
  module_id UUID REFERENCES public.modules(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.topics
  ADD COLUMN IF NOT EXISTS topic_name TEXT,
  ADD COLUMN IF NOT EXISTS module_id UUID REFERENCES public.modules(id) ON DELETE CASCADE;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'topics'
      AND column_name = 'theory_name'
  ) THEN
    ALTER TABLE public.topics
      RENAME COLUMN theory_name TO topic_name;
  END IF;
END $$;

UPDATE public.topics
SET topic_name = COALESCE(topic_name, title)
WHERE topic_name IS NULL
  AND EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'topics'
      AND column_name = 'title'
  );

UPDATE public.topics
SET topic_name = COALESCE(topic_name, 'Untitled Topic')
WHERE topic_name IS NULL;

ALTER TABLE public.topics
  ALTER COLUMN topic_name SET NOT NULL;

INSERT INTO public.modules (name, program_id, module_key, created_at, updated_at)
SELECT DISTINCT
  INITCAP(REPLACE(t.module, '_', ' ')),
  CASE
    WHEN LOWER(t.module) LIKE '%tahfidz%' THEN (SELECT id FROM public.programs WHERE code = 'TAHFIDZ' LIMIT 1)
    WHEN LOWER(t.module) LIKE '%tahsin%' THEN (SELECT id FROM public.programs WHERE code = 'TAHSIN' LIMIT 1)
    WHEN LOWER(t.module) LIKE '%tajwid%' OR LOWER(t.module) LIKE '%makharij%' THEN (SELECT id FROM public.programs WHERE code = 'TAJWID' LIMIT 1)
    ELSE (SELECT id FROM public.programs WHERE code = 'IQRO' LIMIT 1)
  END,
  t.module,
  NOW(),
  NOW()
FROM public.topics t
WHERE EXISTS (
  SELECT 1
  FROM information_schema.columns
  WHERE table_schema = 'public'
    AND table_name = 'topics'
    AND column_name = 'module'
)
AND t.module IS NOT NULL
AND NOT EXISTS (
  SELECT 1
  FROM public.modules m
  WHERE m.module_key = t.module
);

UPDATE public.modules m
SET program_id = COALESCE(
  lvl.program_id,
  CASE
    WHEN LOWER(COALESCE(m.module_key, m.name, '')) LIKE '%tahfidz%' THEN (SELECT id FROM public.programs WHERE code = 'TAHFIDZ' LIMIT 1)
    WHEN LOWER(COALESCE(m.module_key, m.name, '')) LIKE '%tahsin%' THEN (SELECT id FROM public.programs WHERE code = 'TAHSIN' LIMIT 1)
    WHEN LOWER(COALESCE(m.module_key, m.name, '')) LIKE '%tajwid%' OR LOWER(COALESCE(m.module_key, m.name, '')) LIKE '%makharij%' THEN (SELECT id FROM public.programs WHERE code = 'TAJWID' LIMIT 1)
    ELSE (SELECT id FROM public.programs WHERE code = 'IQRO' LIMIT 1)
  END
)
FROM public.levels lvl
WHERE m.level_id = lvl.id
  AND m.program_id IS DISTINCT FROM COALESCE(
    lvl.program_id,
    (SELECT id FROM public.programs WHERE code = 'IQRO' LIMIT 1)
  );

UPDATE public.modules
SET program_id = CASE
  WHEN LOWER(COALESCE(module_key, name, '')) LIKE '%tahfidz%' THEN (SELECT id FROM public.programs WHERE code = 'TAHFIDZ' LIMIT 1)
  WHEN LOWER(COALESCE(module_key, name, '')) LIKE '%tahsin%' THEN (SELECT id FROM public.programs WHERE code = 'TAHSIN' LIMIT 1)
  WHEN LOWER(COALESCE(module_key, name, '')) LIKE '%tajwid%' OR LOWER(COALESCE(module_key, name, '')) LIKE '%makharij%' THEN (SELECT id FROM public.programs WHERE code = 'TAJWID' LIMIT 1)
  ELSE (SELECT id FROM public.programs WHERE code = 'IQRO' LIMIT 1)
END
WHERE program_id IS NULL;

ALTER TABLE public.modules
  ALTER COLUMN program_id SET NOT NULL;

UPDATE public.topics t
SET module_id = m.id
FROM public.modules m
WHERE t.module_id IS NULL
  AND EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'topics'
      AND column_name = 'module'
  )
  AND t.module = m.module_key;

COMMIT;
