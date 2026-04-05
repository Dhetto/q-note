BEGIN;

ALTER TABLE public.books
  ADD COLUMN IF NOT EXISTS module_id UUID REFERENCES public.modules(id) ON DELETE SET NULL;

UPDATE public.books b
SET module_id = m.id
FROM public.modules m
WHERE b.module_id IS NULL
  AND b.module_key IS NOT NULL
  AND (
    m.module_key = b.module_key
    OR m.name = b.module_key
  );

UPDATE public.books b
SET module_key = COALESCE(m.module_key, m.name, b.module_key)
FROM public.modules m
WHERE b.module_id = m.id
  AND (
    b.module_key IS NULL
    OR b.module_key IS DISTINCT FROM COALESCE(m.module_key, m.name)
  );

COMMIT;
