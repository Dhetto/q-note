begin;

update public.programs
set
  name_en = case code
    when 'IQRO' then 'STUDY'
    when 'TAJWID' then 'STUDY'
    when 'TAHSIN' then 'IMPROVEMENT'
    when 'TAHFIDZ' then 'MEMORIZE'
    else name_en
  end,
  name_id = case code
    when 'IQRO' then 'BELAJAR'
    when 'TAJWID' then 'BELAJAR'
    when 'TAHSIN' then 'PEMANTAPAN'
    when 'TAHFIDZ' then 'MENGHAFAL'
    else name_id
  end,
  alias = case code
    when 'IQRO' then 'Iqro'
    when 'TAJWID' then 'Tajwid'
    when 'TAHSIN' then 'Tahsin'
    when 'TAHFIDZ' then 'Tahfidz'
    else alias
  end,
  updated_at = now()
where code in ('IQRO', 'TAJWID', 'TAHSIN', 'TAHFIDZ');

update public.levels l
set
  level_code = case p.code
    when 'IQRO' then '1'
    when 'TAJWID' then '2'
    when 'TAHSIN' then '3.1'
    when 'TAHFIDZ' then '3.2'
    else l.level_code
  end,
  name = case p.code
    when 'IQRO' then '1'
    when 'TAJWID' then '2'
    when 'TAHSIN' then '3.1'
    when 'TAHFIDZ' then '3.2'
    else l.name
  end,
  order_index = case p.code
    when 'IQRO' then 1
    when 'TAJWID' then 2
    when 'TAHSIN' then 3
    when 'TAHFIDZ' then 4
    else l.order_index
  end,
  sort_order = case p.code
    when 'IQRO' then 1
    when 'TAJWID' then 2
    when 'TAHSIN' then 3
    when 'TAHFIDZ' then 4
    else l.sort_order
  end,
  updated_at = now()
from public.programs p
where l.program_id = p.id
  and p.code in ('IQRO', 'TAJWID', 'TAHSIN', 'TAHFIDZ');

delete from public.sub_topics;
delete from public.topics;
delete from public.modules;

insert into public.modules (program_id, level_id, key, module_key, name, name_en, name_id, alias, order_index, sort_order)
select p.id, l.id, seed.key, seed.key, seed.name_en, seed.name_en, seed.name_id, seed.alias, seed.order_index, seed.order_index
from (
  values
    ('IQRO', 'letter_recognition', 'Letter''s Recognition', 'Pengenalan Huruf', 'Iqro', 1),
    ('TAJWID', 'recitation_rules', 'Recitation''s Rules', 'Kaidah Membaca Al-Qur''an', 'Tajwid', 1),
    ('TAHSIN', 'recitation_improvement', 'Recitation''s Improvement', 'Penyempurnaan Bacaan', 'Tahsin', 1),
    ('TAHFIDZ', 'quran_memorization', 'Recitation''s Memorization', 'Menghafal Al-Qur''an', 'Tahfidz', 1)
) as seed(program_code, key, name_en, name_id, alias, order_index)
join public.programs p on p.code = seed.program_code
join public.levels l on l.program_id = p.id;

with actor as (
  select coalesce(
    (select id from public.users where email is not null order by created_at limit 1),
    (select id from public.users order by created_at limit 1)
  ) as user_id
)
insert into public.topics (
  user_id,
  title,
  module,
  category,
  content,
  module_id,
  key,
  topic_name,
  name_en,
  name_id,
  alias,
  order_index,
  sort_order,
  is_published
)
select actor.user_id, seed.name_en, seed.module_key, 'curriculum', seed.name_en, m.id, seed.key, seed.name_en, seed.name_en, seed.name_id, seed.alias, seed.order_index, seed.order_index, true
from (
  values
    ('letter_recognition', 'individual_letters', 'Individual Letters', 'Huruf Tunggal', 'Mufrod''s Letters', 1),
    ('letter_recognition', 'connected_letters', 'Connected Letters', 'Huruf Bersambung', 'Muthasil''s Letters', 2),
    ('letter_recognition', 'vowel_marks', 'Vowel Marks', 'Harakat', 'Harakah', 3),
    ('letter_recognition', 'gemination', 'Gemination (Shaddah)', 'Tasydid', 'Shaddah', 4),
    ('letter_recognition', 'sukun', 'Sukun (No Vowel)', 'Sukun', 'Shukoon', 5),
    ('letter_recognition', 'vowel_length', 'Vowel Length (Basic Madd)', 'Panjang Pendek', 'Madd', 6),
    ('recitation_rules', 'letter_articulation', 'Letter''s Articulation', 'Pelafalan/Artikulasi Huruf', 'Makharijul Huruf', 1),
    ('recitation_rules', 'letter_characteristics', 'Letter Characteristics', 'Karakteristik Huruf', 'Sifatul Huruf', 2),
    ('recitation_rules', 'noon_meem_sakinah', 'Rules of Noon & Meem Sakinah', 'Hukum Bacaan Nun & Mim Mati', 'Nun & Mim Sakeenah', 3),
    ('recitation_rules', 'pausing_signs', 'Pausing Signs', 'Tanda-Tanda Waqaf', 'Waqf Signs', 4),
    ('recitation_rules', 'types_of_madd', 'Types of Madd', 'Jenis-Jenis Mad', 'Types of Madd', 5),
    ('recitation_rules', 'muqottoah_letters', 'Muqottoah''s Letters', 'Huruf Muqotoah', 'Muqottoah''s Letters', 6),
    ('recitation_rules', 'tafkhim_tarqiq', 'Taqrir & Tafkhim', 'Taqrir & Tafkhim', 'Taqrir & Tafkhim', 7),
    ('recitation_rules', 'saqtah_variety', 'Law''s Variety', 'Ragam Hukum (Saqtah)', 'Saqtah', 8),
    ('recitation_rules', 'recitals_variety', 'Recital''s Variety', 'Ragam Bacaan', 'Recital''s Variety', 9)
) as seed(module_key, key, name_en, name_id, alias, order_index)
cross join actor
join public.modules m on m.key = seed.module_key;

commit;

select
  p.code as program_code,
  p.name_en as program_name_en,
  p.name_id as program_name_id,
  l.level_code,
  m.key as module_key,
  m.name_en as module_name_en,
  m.name_id as module_name_id,
  m.alias as module_alias,
  t.key as topic_key,
  t.name_en as topic_name_en,
  t.name_id as topic_name_id,
  t.alias as topic_alias
from public.programs p
join public.levels l on l.program_id = p.id
join public.modules m on m.level_id = l.id
left join public.topics t on t.module_id = m.id
order by l.order_index, m.order_index, t.order_index nulls first;
