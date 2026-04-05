begin;

alter table public.correction_notes
  alter column module drop not null;

drop index if exists public.correction_notes_unique_entry;

create unique index correction_notes_unique_entry
  on public.correction_notes (
    user_id,
    level,
    coalesce(module, ''),
    letter_text,
    category,
    mistake_type
  );

commit;
