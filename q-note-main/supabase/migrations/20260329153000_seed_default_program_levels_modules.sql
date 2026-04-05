BEGIN;

WITH program_refs AS (
  SELECT
    (SELECT id FROM public.programs WHERE code = 'STUDY' LIMIT 1) AS study_id,
    (SELECT id FROM public.programs WHERE code = 'IMPROVEMENTS' LIMIT 1) AS improvements_id,
    (SELECT id FROM public.programs WHERE code = 'MEMORIZATIONS' LIMIT 1) AS memorizations_id
)
UPDATE public.levels l
SET
  name = CASE
    WHEN l.sort_order = 0 THEN 'Level 1'
    WHEN l.sort_order = 1 THEN 'Level 2'
    WHEN l.sort_order = 2 THEN 'Level 3.1'
    WHEN l.sort_order = 3 THEN 'Level 3.2'
    ELSE l.name
  END,
  program_id = CASE
    WHEN l.sort_order = 0 THEN program_refs.study_id
    WHEN l.sort_order = 1 THEN program_refs.study_id
    WHEN l.sort_order = 2 THEN program_refs.improvements_id
    WHEN l.sort_order = 3 THEN program_refs.memorizations_id
    ELSE l.program_id
  END,
  updated_at = NOW()
FROM program_refs
WHERE l.sort_order IN (0, 1, 2, 3);

WITH program_refs AS (
  SELECT
    (SELECT id FROM public.programs WHERE code = 'STUDY' LIMIT 1) AS study_id,
    (SELECT id FROM public.programs WHERE code = 'IMPROVEMENTS' LIMIT 1) AS improvements_id,
    (SELECT id FROM public.programs WHERE code = 'MEMORIZATIONS' LIMIT 1) AS memorizations_id
)
INSERT INTO public.levels (name, description, sort_order, program_id, created_at, updated_at)
SELECT seed.name, NULL, seed.sort_order, seed.program_id, NOW(), NOW()
FROM (
  SELECT 'Level 1' AS name, 0 AS sort_order, study_id AS program_id FROM program_refs
  UNION ALL
  SELECT 'Level 2', 1, study_id FROM program_refs
  UNION ALL
  SELECT 'Level 3.1', 2, improvements_id FROM program_refs
  UNION ALL
  SELECT 'Level 3.2', 3, memorizations_id FROM program_refs
) AS seed
WHERE seed.program_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1
    FROM public.levels existing
    WHERE existing.sort_order = seed.sort_order
       OR LOWER(existing.name) = LOWER(seed.name)
  );

WITH level_refs AS (
  SELECT
    (SELECT id FROM public.levels WHERE sort_order = 0 ORDER BY created_at LIMIT 1) AS level_1_id,
    (SELECT id FROM public.levels WHERE sort_order = 1 ORDER BY created_at LIMIT 1) AS level_2_id,
    (SELECT id FROM public.levels WHERE sort_order = 2 ORDER BY created_at LIMIT 1) AS level_31_id,
    (SELECT id FROM public.levels WHERE sort_order = 3 ORDER BY created_at LIMIT 1) AS level_32_id
),
program_refs AS (
  SELECT
    (SELECT id FROM public.programs WHERE code = 'STUDY' LIMIT 1) AS study_id,
    (SELECT id FROM public.programs WHERE code = 'IMPROVEMENTS' LIMIT 1) AS improvements_id,
    (SELECT id FROM public.programs WHERE code = 'MEMORIZATIONS' LIMIT 1) AS memorizations_id
)
INSERT INTO public.modules (name, description, module_key, sort_order, program_id, level_id, created_at, updated_at)
SELECT seed.name, NULL, seed.module_key, seed.sort_order, seed.program_id, seed.level_id, NOW(), NOW()
FROM (
  SELECT 'Letter Recognition (Iqro)' AS name, 'letter_recognition' AS module_key, 0 AS sort_order, program_refs.study_id AS program_id, level_refs.level_1_id AS level_id
  FROM program_refs CROSS JOIN level_refs
  UNION ALL
  SELECT 'Recitation Rules (Tajwid)', 'recitation_rules', 1, program_refs.study_id, level_refs.level_2_id
  FROM program_refs CROSS JOIN level_refs
  UNION ALL
  SELECT 'Qur''an Recitation Improvement (Tahsin)', 'quran_recitation_improvement', 2, program_refs.improvements_id, level_refs.level_31_id
  FROM program_refs CROSS JOIN level_refs
  UNION ALL
  SELECT 'Qur''an Memorization (Tahfidz)', 'quran_memorization', 3, program_refs.memorizations_id, level_refs.level_32_id
  FROM program_refs CROSS JOIN level_refs
) AS seed
WHERE seed.program_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1
    FROM public.modules existing
    WHERE LOWER(existing.module_key) = LOWER(seed.module_key)
       OR (
         existing.program_id = seed.program_id
         AND COALESCE(existing.level_id, '00000000-0000-0000-0000-000000000000'::uuid) = COALESCE(seed.level_id, '00000000-0000-0000-0000-000000000000'::uuid)
         AND LOWER(existing.name) = LOWER(seed.name)
       )
  );

WITH level_refs AS (
  SELECT
    (SELECT id FROM public.levels WHERE sort_order = 0 ORDER BY created_at LIMIT 1) AS level_1_id,
    (SELECT id FROM public.levels WHERE sort_order = 1 ORDER BY created_at LIMIT 1) AS level_2_id
),
module_refs AS (
  SELECT
    (SELECT id FROM public.modules WHERE level_id = level_refs.level_1_id ORDER BY sort_order, created_at LIMIT 1) AS level_1_module_id,
    (SELECT id FROM public.modules WHERE level_id = level_refs.level_2_id ORDER BY sort_order, created_at LIMIT 1) AS level_2_module_id
  FROM level_refs
)
INSERT INTO public.topics (topic_name, category, content, module_id, sort_order, is_published, metadata, created_at, updated_at)
SELECT seed.topic_name, NULL, seed.topic_name, seed.module_id, seed.sort_order, TRUE, '{}'::jsonb, NOW(), NOW()
FROM (
  SELECT 'Individual Letters (Huruf Mufrod)' AS topic_name, 0 AS sort_order, module_refs.level_1_module_id AS module_id FROM module_refs
  UNION ALL
  SELECT 'Connected Letters (Huruf Muthasil)', 1, module_refs.level_1_module_id FROM module_refs
  UNION ALL
  SELECT 'Gemination (Shaddah)', 2, module_refs.level_1_module_id FROM module_refs
  UNION ALL
  SELECT 'Vowel Length (Basic Madd)', 3, module_refs.level_1_module_id FROM module_refs
  UNION ALL
  SELECT 'Letter''s Articulation', 0, module_refs.level_2_module_id FROM module_refs
  UNION ALL
  SELECT 'Throat Letters', 1, module_refs.level_2_module_id FROM module_refs
  UNION ALL
  SELECT 'Tongue Letters', 2, module_refs.level_2_module_id FROM module_refs
  UNION ALL
  SELECT 'Letter Characteristics', 3, module_refs.level_2_module_id FROM module_refs
  UNION ALL
  SELECT 'Rules of Noon & Meem Sakinah', 4, module_refs.level_2_module_id FROM module_refs
) AS seed
WHERE seed.module_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1
    FROM public.topics existing
    WHERE existing.module_id = seed.module_id
      AND LOWER(existing.topic_name) = LOWER(seed.topic_name)
  );

COMMIT;
