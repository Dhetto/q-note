DELETE FROM theory_entries
WHERE id NOT IN (
  SELECT DISTINCT ON (title, module) id
  FROM theory_entries
  WHERE module = 'makharijul_huruf'
  ORDER BY title, module, created_at ASC
)
AND module = 'makharijul_huruf';