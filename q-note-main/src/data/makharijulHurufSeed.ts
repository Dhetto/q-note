import type { TheoryEntryInput } from "@/hooks/useTheory";

export const MAKHARIJUL_HURUF_SEED: TheoryEntryInput[] = [
  {
    title: "Introduction to Makharijul Huruf",
    module: "makharijul_huruf",
    category: "Introduction",
    content: `Makharijul Huruf refers to the articulation points from which Arabic letters are pronounced. Each Arabic letter originates from a specific location in the mouth, throat, or nasal passage. Correct pronunciation of the Qur'an depends on producing every letter from its correct articulation point.

Classical scholars of Tajwid studied the Arabic language and identified the exact physical locations where letters originate during pronunciation. These articulation points ensure that each letter is distinct and prevents confusion between similar sounds.

Makharijul Huruf are traditionally categorized into five main articulation regions:

Al-Jauf (the oral cavity)
Al-Halq (the throat)
Al-Lisan (the tongue)
Ash-Shafatain (the lips)
Al-Khaysyum (the nasal passage)

Within these five regions, scholars identified seventeen detailed articulation points that produce the twenty-nine Arabic letters.

Learning Makharijul Huruf helps students:

Pronounce letters correctly
Avoid mixing similar letters
Improve Qur'anic recitation
Understand Tajwid rules more easily`,
    example: "All Arabic letters originate from specific articulation points.",
    common_mistakes: "Students often pronounce Arabic letters using sounds from their native language, which leads to incorrect articulation.",
    correction_tips: "Practice pronouncing each letter slowly while focusing on where the sound originates in the mouth or throat.",
    audio_url: null,
    image_url: null,
    metadata: {},
    sort_order: 1,
    is_published: true,
  },
  {
    title: "Al-Jauf (The Oral Cavity)",
    module: "makharijul_huruf",
    category: "Articulation Regions",
    content: `Al-Jauf refers to the empty space inside the mouth and throat where the airflow resonates without touching a specific articulation organ. Letters produced from Al-Jauf are known as the letters of elongation (Huruf Al-Madd).

These letters rely on the natural flow of air through the oral cavity rather than a physical contact point between the tongue and mouth structures.

The letters produced from Al-Jauf are:

Alif (ا) when preceded by a fathah
Waw (و) when preceded by a dhammah
Ya (ي) when preceded by a kasrah

These letters are used to extend vowel sounds in Qur'anic recitation.`,
    example: "قَالَ\nيَقُولُ\nقِيلَ",
    common_mistakes: "Students shorten the elongation and do not give the madd letters their proper length.",
    correction_tips: "Ensure the airflow continues smoothly through the mouth without obstruction and extend the sound according to the Tajwid rules.",
    audio_url: null,
    image_url: null,
    metadata: {},
    sort_order: 2,
    is_published: true,
  },
  {
    title: "Al-Halq (The Throat)",
    module: "makharijul_huruf",
    category: "Articulation Regions",
    content: `Al-Halq refers to the throat. Six Arabic letters originate from three different parts of the throat.

The deepest part of the throat produces the letters:
ء (Hamzah) and ه (Ha)

The middle part of the throat produces the letters:
ع (Ain) and ح (Ha)

The upper part of the throat produces the letters:
غ (Ghain) and خ (Kha)

These letters require precise throat control and are often difficult for students whose native languages do not contain similar sounds.`,
    example: "أَحَد\nعَلِيم\nغَفُور\nخَالِق",
    common_mistakes: "Students replace the letter ح with ه or pronounce ع incorrectly.",
    correction_tips: "Focus on producing the sound deep in the throat and avoid substituting it with easier sounds from other languages.",
    audio_url: null,
    image_url: null,
    metadata: {},
    sort_order: 3,
    is_published: true,
  },
  {
    title: "Al-Lisan (The Tongue)",
    module: "makharijul_huruf",
    category: "Articulation Regions",
    content: `Al-Lisan refers to the tongue. It is responsible for producing the largest number of Arabic letters. Different parts of the tongue interact with different parts of the mouth such as the palate, teeth, and gums.

The tongue produces eighteen Arabic letters across multiple articulation points.

Examples of tongue articulation include:

The back of the tongue with the soft palate producing
ق (Qaf)

The back of the tongue slightly forward producing
ك (Kaf)

The middle of the tongue producing
ج (Jeem), ش (Sheen), ي (Ya)

The side of the tongue producing
ض (Dhad)

The tip of the tongue producing
ت (Ta), د (Dal), ط (Ta), ن (Noon), ر (Ra), س (Seen), ز (Zay), ص (Sad)`,
    example: "قُل\nجَعَلَ\nضَالِّين\nرَبّ",
    common_mistakes: "Students place the tongue incorrectly which causes letters to sound like other letters.",
    correction_tips: "Practice slowly and focus on the exact placement of the tongue against the roof of the mouth or teeth.",
    audio_url: null,
    image_url: null,
    metadata: {},
    sort_order: 4,
    is_published: true,
  },
  {
    title: "Ash-Shafatain (The Lips)",
    module: "makharijul_huruf",
    category: "Articulation Regions",
    content: `Ash-Shafatain refers to the two lips. Several Arabic letters are produced using the lips either alone or together with the teeth.

The letters produced from the lips are:

ف (Fa) — produced when the lower lip touches the upper front teeth

ب (Ba) — produced by closing the lips and releasing air

م (Meem) — produced by closing the lips with nasal resonance

و (Waw) — produced by rounding the lips without full closure`,
    example: "فَضْل\nبَصِير\nمَالِك\nوَقَالَ",
    common_mistakes: "Students fail to close the lips properly for ب and م.",
    correction_tips: "Ensure proper lip contact and control airflow during pronunciation.",
    audio_url: null,
    image_url: null,
    metadata: {},
    sort_order: 5,
    is_published: true,
  },
  {
    title: "Al-Khaysyum (The Nasal Passage)",
    module: "makharijul_huruf",
    category: "Articulation Regions",
    content: `Al-Khaysyum refers to the nasal passage. It produces the nasal sound known as Ghunnah.

The ghunnah sound occurs primarily with the letters:

م (Meem)
ن (Noon)

When these letters appear with specific Tajwid rules such as idgham or ikhfa, the sound resonates through the nasal cavity.`,
    example: "إِنَّ\nأَمَانَة",
    common_mistakes: "Students either remove the nasal sound completely or exaggerate it too much.",
    correction_tips: "Allow the sound to resonate naturally through the nose without forcing the airflow.",
    audio_url: null,
    image_url: null,
    metadata: {},
    sort_order: 6,
    is_published: true,
  },
];
