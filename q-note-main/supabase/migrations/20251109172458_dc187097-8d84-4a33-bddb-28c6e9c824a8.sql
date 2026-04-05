-- Step 1: Delete duplicate students (keep the one with notes or earliest created)
WITH duplicates AS (
  SELECT 
    s.id,
    s.name,
    s.user_id,
    COUNT(ln.id) as note_count,
    ROW_NUMBER() OVER (
      PARTITION BY s.name, s.user_id 
      ORDER BY COUNT(ln.id) DESC, s.created_at ASC
    ) as rn
  FROM students s
  LEFT JOIN letter_notes ln ON ln.student_id = s.id
  GROUP BY s.id, s.name, s.user_id, s.created_at
)
DELETE FROM students
WHERE id IN (
  SELECT id FROM duplicates WHERE rn > 1
);

-- Step 2: Add unique constraint to prevent future duplicates
ALTER TABLE students 
ADD CONSTRAINT students_name_user_id_unique UNIQUE (name, user_id);