BEGIN;

DO $$
DECLARE
  study_program_id uuid;
  improvements_program_id uuid;
  memorizations_program_id uuid;
  legacy_iqro_program_id uuid;
  legacy_tajwid_program_id uuid;
  legacy_tahsin_program_id uuid;
  legacy_tahfidz_program_id uuid;
  level_1_id uuid;
  level_2_id uuid;
  level_31_id uuid;
  level_32_id uuid;
  letter_recognition_module_id uuid;
  recitation_rules_module_id uuid;
  recitation_improvement_module_id uuid;
  memorization_module_id uuid;
BEGIN
  SELECT id INTO legacy_iqro_program_id FROM public.programs WHERE code = 'IQRO' LIMIT 1;
  SELECT id INTO legacy_tajwid_program_id FROM public.programs WHERE code = 'TAJWID' LIMIT 1;
  SELECT id INTO legacy_tahsin_program_id FROM public.programs WHERE code = 'TAHSIN' LIMIT 1;
  SELECT id INTO legacy_tahfidz_program_id FROM public.programs WHERE code = 'TAHFIDZ' LIMIT 1;

  IF legacy_iqro_program_id IS NOT NULL THEN
    UPDATE public.programs
    SET
      code = 'STUDY',
      name_id = 'Belajar',
      name_en = 'Study',
      name_ar = 'Study',
      alias = 'Study'
    WHERE id = legacy_iqro_program_id;

    study_program_id := legacy_iqro_program_id;
  ELSE
    INSERT INTO public.programs (code, name_id, name_en, name_ar, alias)
    VALUES ('STUDY', 'Belajar', 'Study', 'Study', 'Study')
    ON CONFLICT (code) DO UPDATE
    SET
      name_id = EXCLUDED.name_id,
      name_en = EXCLUDED.name_en,
      name_ar = EXCLUDED.name_ar,
      alias = EXCLUDED.alias
    RETURNING id INTO study_program_id;
  END IF;

  IF legacy_tahsin_program_id IS NOT NULL THEN
    UPDATE public.programs
    SET
      code = 'IMPROVEMENTS',
      name_id = 'Perbaikan',
      name_en = 'Improvements',
      name_ar = 'Improvements',
      alias = 'Improvements'
    WHERE id = legacy_tahsin_program_id;

    improvements_program_id := legacy_tahsin_program_id;
  ELSE
    INSERT INTO public.programs (code, name_id, name_en, name_ar, alias)
    VALUES ('IMPROVEMENTS', 'Perbaikan', 'Improvements', 'Improvements', 'Improvements')
    ON CONFLICT (code) DO UPDATE
    SET
      name_id = EXCLUDED.name_id,
      name_en = EXCLUDED.name_en,
      name_ar = EXCLUDED.name_ar,
      alias = EXCLUDED.alias
    RETURNING id INTO improvements_program_id;
  END IF;

  IF legacy_tahfidz_program_id IS NOT NULL THEN
    UPDATE public.programs
    SET
      code = 'MEMORIZATIONS',
      name_id = 'Hafalan',
      name_en = 'Memorizations',
      name_ar = 'Memorizations',
      alias = 'Memorizations'
    WHERE id = legacy_tahfidz_program_id;

    memorizations_program_id := legacy_tahfidz_program_id;
  ELSE
    INSERT INTO public.programs (code, name_id, name_en, name_ar, alias)
    VALUES ('MEMORIZATIONS', 'Hafalan', 'Memorizations', 'Memorizations', 'Memorizations')
    ON CONFLICT (code) DO UPDATE
    SET
      name_id = EXCLUDED.name_id,
      name_en = EXCLUDED.name_en,
      name_ar = EXCLUDED.name_ar,
      alias = EXCLUDED.alias
    RETURNING id INTO memorizations_program_id;
  END IF;

  IF study_program_id IS NULL THEN
    SELECT id INTO study_program_id FROM public.programs WHERE code = 'STUDY' LIMIT 1;
  END IF;

  IF improvements_program_id IS NULL THEN
    SELECT id INTO improvements_program_id FROM public.programs WHERE code = 'IMPROVEMENTS' LIMIT 1;
  END IF;

  IF memorizations_program_id IS NULL THEN
    SELECT id INTO memorizations_program_id FROM public.programs WHERE code = 'MEMORIZATIONS' LIMIT 1;
  END IF;

  SELECT id INTO level_1_id FROM public.levels WHERE sort_order = 0 ORDER BY created_at LIMIT 1;
  SELECT id INTO level_2_id FROM public.levels WHERE sort_order = 1 ORDER BY created_at LIMIT 1;
  SELECT id INTO level_31_id FROM public.levels WHERE sort_order = 2 ORDER BY created_at LIMIT 1;
  SELECT id INTO level_32_id FROM public.levels WHERE sort_order = 3 ORDER BY created_at LIMIT 1;

  IF level_1_id IS NULL THEN
    INSERT INTO public.levels (name, description, sort_order, program_id, created_at, updated_at)
    VALUES ('Level 1', NULL, 0, study_program_id, NOW(), NOW())
    RETURNING id INTO level_1_id;
  END IF;

  IF level_2_id IS NULL THEN
    INSERT INTO public.levels (name, description, sort_order, program_id, created_at, updated_at)
    VALUES ('Level 2', NULL, 1, study_program_id, NOW(), NOW())
    RETURNING id INTO level_2_id;
  END IF;

  IF level_31_id IS NULL THEN
    INSERT INTO public.levels (name, description, sort_order, program_id, created_at, updated_at)
    VALUES ('Level 3.1', NULL, 2, improvements_program_id, NOW(), NOW())
    RETURNING id INTO level_31_id;
  END IF;

  IF level_32_id IS NULL THEN
    INSERT INTO public.levels (name, description, sort_order, program_id, created_at, updated_at)
    VALUES ('Level 3.2', NULL, 3, memorizations_program_id, NOW(), NOW())
    RETURNING id INTO level_32_id;
  END IF;

  UPDATE public.levels
  SET
    name = CASE sort_order
      WHEN 0 THEN 'Level 1'
      WHEN 1 THEN 'Level 2'
      WHEN 2 THEN 'Level 3.1'
      WHEN 3 THEN 'Level 3.2'
      ELSE name
    END,
    program_id = CASE sort_order
      WHEN 0 THEN study_program_id
      WHEN 1 THEN study_program_id
      WHEN 2 THEN improvements_program_id
      WHEN 3 THEN memorizations_program_id
      ELSE program_id
    END,
    updated_at = NOW()
  WHERE sort_order IN (0, 1, 2, 3);

  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name = 'student_programs'
  ) THEN
    UPDATE public.student_programs
    SET program_id = study_program_id
    WHERE level_id IN (level_1_id, level_2_id)
      AND program_id <> study_program_id;

    UPDATE public.student_programs
    SET program_id = improvements_program_id
    WHERE level_id = level_31_id
      AND program_id <> improvements_program_id;

    UPDATE public.student_programs
    SET program_id = memorizations_program_id
    WHERE level_id = level_32_id
      AND program_id <> memorizations_program_id;
  END IF;

  INSERT INTO public.modules (name, description, module_key, sort_order, program_id, level_id, created_at, updated_at)
  VALUES
    ('Letter Recognition (Iqro)', NULL, 'letter_recognition', 0, study_program_id, level_1_id, NOW(), NOW()),
    ('Recitation Rules (Tajwid)', NULL, 'recitation_rules', 1, study_program_id, level_2_id, NOW(), NOW()),
    ('Qur''an Recitation Improvement (Tahsin)', NULL, 'quran_recitation_improvement', 2, improvements_program_id, level_31_id, NOW(), NOW()),
    ('Qur''an Memorization (Tahfidz)', NULL, 'quran_memorization', 3, memorizations_program_id, level_32_id, NOW(), NOW())
  ON CONFLICT DO NOTHING;

  SELECT id INTO letter_recognition_module_id
  FROM public.modules
  WHERE level_id = level_1_id
  ORDER BY sort_order, created_at
  LIMIT 1;

  SELECT id INTO recitation_rules_module_id
  FROM public.modules
  WHERE level_id = level_2_id
  ORDER BY sort_order, created_at
  LIMIT 1;

  SELECT id INTO recitation_improvement_module_id
  FROM public.modules
  WHERE level_id = level_31_id
  ORDER BY sort_order, created_at
  LIMIT 1;

  SELECT id INTO memorization_module_id
  FROM public.modules
  WHERE level_id = level_32_id
  ORDER BY sort_order, created_at
  LIMIT 1;

  IF letter_recognition_module_id IS NOT NULL THEN
    UPDATE public.modules
    SET
      name = 'Letter Recognition (Iqro)',
      module_key = 'letter_recognition',
      program_id = study_program_id,
      level_id = level_1_id,
      sort_order = 0,
      updated_at = NOW()
    WHERE id = letter_recognition_module_id;
  END IF;

  IF recitation_rules_module_id IS NOT NULL THEN
    UPDATE public.modules
    SET
      name = 'Recitation Rules (Tajwid)',
      module_key = 'recitation_rules',
      program_id = study_program_id,
      level_id = level_2_id,
      sort_order = 1,
      updated_at = NOW()
    WHERE id = recitation_rules_module_id;
  END IF;

  IF recitation_improvement_module_id IS NOT NULL THEN
    UPDATE public.modules
    SET
      name = 'Qur''an Recitation Improvement (Tahsin)',
      module_key = 'quran_recitation_improvement',
      program_id = improvements_program_id,
      level_id = level_31_id,
      sort_order = 2,
      updated_at = NOW()
    WHERE id = recitation_improvement_module_id;
  END IF;

  IF memorization_module_id IS NOT NULL THEN
    UPDATE public.modules
    SET
      name = 'Qur''an Memorization (Tahfidz)',
      module_key = 'quran_memorization',
      program_id = memorizations_program_id,
      level_id = level_32_id,
      sort_order = 3,
      updated_at = NOW()
    WHERE id = memorization_module_id;
  END IF;

  IF letter_recognition_module_id IS NOT NULL THEN
    INSERT INTO public.topics (topic_name, category, content, module_id, sort_order, is_published, metadata, created_at, updated_at)
    SELECT seed.topic_name, NULL, seed.topic_name, letter_recognition_module_id, seed.sort_order, TRUE, '{}'::jsonb, NOW(), NOW()
    FROM (
      VALUES
        ('Individual Letters (Huruf Mufrod)', 0),
        ('Connected Letters (Huruf Muthasil)', 1),
        ('Gemination (Shaddah)', 2),
        ('Vowel Length (Basic Madd)', 3)
    ) AS seed(topic_name, sort_order)
    WHERE NOT EXISTS (
      SELECT 1
      FROM public.topics existing
      WHERE existing.module_id = letter_recognition_module_id
        AND LOWER(existing.topic_name) = LOWER(seed.topic_name)
    );
  END IF;

  IF recitation_rules_module_id IS NOT NULL THEN
    INSERT INTO public.topics (topic_name, category, content, module_id, sort_order, is_published, metadata, created_at, updated_at)
    SELECT seed.topic_name, NULL, seed.topic_name, recitation_rules_module_id, seed.sort_order, TRUE, '{}'::jsonb, NOW(), NOW()
    FROM (
      VALUES
        ('Letter''s Articulation', 0),
        ('Throat Letters', 1),
        ('Tongue Letters', 2),
        ('Letter Characteristics', 3),
        ('Rules of Noon & Meem Sakinah', 4)
    ) AS seed(topic_name, sort_order)
    WHERE NOT EXISTS (
      SELECT 1
      FROM public.topics existing
      WHERE existing.module_id = recitation_rules_module_id
        AND LOWER(existing.topic_name) = LOWER(seed.topic_name)
    );
  END IF;

  IF legacy_tajwid_program_id IS NOT NULL
    AND legacy_tajwid_program_id <> study_program_id
    AND EXISTS (
      SELECT 1
      FROM information_schema.tables
      WHERE table_schema = 'public'
        AND table_name = 'student_programs'
    ) THEN
    DELETE FROM public.programs
    WHERE id = legacy_tajwid_program_id
      AND NOT EXISTS (SELECT 1 FROM public.levels WHERE program_id = legacy_tajwid_program_id)
      AND NOT EXISTS (SELECT 1 FROM public.modules WHERE program_id = legacy_tajwid_program_id)
      AND NOT EXISTS (SELECT 1 FROM public.student_programs WHERE program_id = legacy_tajwid_program_id);
  ELSIF legacy_tajwid_program_id IS NOT NULL AND legacy_tajwid_program_id <> study_program_id THEN
    DELETE FROM public.programs
    WHERE id = legacy_tajwid_program_id
      AND NOT EXISTS (SELECT 1 FROM public.levels WHERE program_id = legacy_tajwid_program_id)
      AND NOT EXISTS (SELECT 1 FROM public.modules WHERE program_id = legacy_tajwid_program_id);
  END IF;
END $$;

COMMIT;
