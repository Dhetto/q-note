export interface Surah {
  number: number;
  name: string;
  arabicName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  revelationType: 'Meccan' | 'Medinan';
}

export interface Ayah {
  number: number;
  text: string;
  surah: number;
  numberInSurah: number;
}

export interface MemorizationProgress {
  surahNumber: number;
  ayahNumber: number;
  memorized: boolean;
  lastReviewed?: Date;
  reviewCount: number;
  notes?: string;
}

export interface DailyGoal {
  date: string;
  versesMemorized: number;
  reviewsCompleted: number;
  target: number;
}
