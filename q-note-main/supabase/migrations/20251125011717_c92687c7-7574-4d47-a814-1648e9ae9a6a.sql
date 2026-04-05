-- Add practice type columns to books table
ALTER TABLE public.books
ADD COLUMN for_hurf_makhraj boolean NOT NULL DEFAULT false,
ADD COLUMN for_tajweed boolean NOT NULL DEFAULT false,
ADD COLUMN for_tahfidz boolean NOT NULL DEFAULT false;

-- Update default Quran book to be available for all practice types
UPDATE public.books
SET 
  for_hurf_makhraj = true,
  for_tajweed = true,
  for_tahfidz = true
WHERE is_default = true;