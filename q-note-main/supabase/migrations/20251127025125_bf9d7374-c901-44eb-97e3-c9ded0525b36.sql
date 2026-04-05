-- Drop the old note_type check constraint
ALTER TABLE surah_notes DROP CONSTRAINT IF EXISTS surah_notes_note_type_check;

-- Add new check constraint with English values for note_type
ALTER TABLE surah_notes ADD CONSTRAINT surah_notes_note_type_check 
CHECK (note_type IN ('forgetting', 'letter', 'makhraj', 'tajweed', 'other', 'mistake', 'reminder', 'tip'));