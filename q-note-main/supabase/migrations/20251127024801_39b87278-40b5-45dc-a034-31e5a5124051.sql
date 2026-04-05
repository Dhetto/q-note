-- Drop the existing category check constraint
ALTER TABLE surah_notes DROP CONSTRAINT IF EXISTS surah_notes_category_check;

-- Update existing notes from Indonesian to English categories
UPDATE surah_notes 
SET category = CASE 
  WHEN category = 'lupa' THEN 'forgetting'
  WHEN category = 'huruf' THEN 'letter'
  WHEN category = 'makhraj' THEN 'makhraj'
  WHEN category = 'tajwid' THEN 'tajweed'
  WHEN category = 'lainnya' THEN 'other'
  ELSE category
END
WHERE category IN ('lupa', 'huruf', 'tajwid', 'lainnya');

-- Also update note_type to match category for consistency
UPDATE surah_notes 
SET note_type = CASE 
  WHEN note_type = 'lupa' THEN 'forgetting'
  WHEN note_type = 'huruf' THEN 'letter'
  WHEN note_type = 'makhraj' THEN 'makhraj'
  WHEN note_type = 'tajwid' THEN 'tajweed'
  WHEN note_type = 'lainnya' THEN 'other'
  ELSE note_type
END
WHERE note_type IN ('lupa', 'huruf', 'tajwid', 'lainnya');

-- Add new check constraint with English values
ALTER TABLE surah_notes ADD CONSTRAINT surah_notes_category_check 
CHECK (category IN ('forgetting', 'letter', 'makhraj', 'tajweed', 'other', 'mistake'));