import { useQuery } from "@tanstack/react-query";

export interface QuranVerse {
  number: number;
  numberInSurah: number;
  text: string;
  surah: {
    number: number;
    name: string;
  };
}

// Uses Quran.com API with Uthmanic text (same source as alim.org)
export const useQuranVerses = (surahNumber: number) => {
  return useQuery({
    queryKey: ["quran-verses", surahNumber],
    queryFn: async () => {
      // Fetch verse count first
      const chapterResponse = await fetch(
        `https://api.quran.com/api/v4/chapters/${surahNumber}`
      );
      
      if (!chapterResponse.ok) {
        throw new Error("Failed to fetch chapter info");
      }
      
      const chapterData = await chapterResponse.json();
      const versesCount = chapterData.chapter.verses_count;
      
      // Fetch Uthmanic text (the same text style used by alim.org)
      const versesResponse = await fetch(
        `https://api.quran.com/api/v4/quran/verses/uthmani?chapter_number=${surahNumber}`
      );
      
      if (!versesResponse.ok) {
        throw new Error("Failed to fetch Quran verses");
      }

      const versesData = await versesResponse.json();
      
      // Transform to match existing interface
      return versesData.verses.map((verse: { id: number; verse_key: string; text_uthmani: string }, index: number) => ({
        number: verse.id,
        numberInSurah: index + 1,
        text: verse.text_uthmani,
        surah: {
          number: surahNumber,
          name: chapterData.chapter.name_arabic
        }
      })) as QuranVerse[];
    },
    staleTime: Infinity, // Quran text never changes
  });
};
