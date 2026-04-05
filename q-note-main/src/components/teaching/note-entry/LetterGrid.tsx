import { cn } from "@/lib/utils";

export interface LetterOption {
  arabic: string;
  transliteration?: string;
  name: string;
}

interface LetterGridProps {
  letters: LetterOption[];
  selectedLetter: string | null;
  notedLetters?: Set<string>;
  onSelect: (letter: LetterOption) => void;
}

export function LetterGrid({ letters, selectedLetter, notedLetters, onSelect }: LetterGridProps) {
  return (
    <div className="grid grid-cols-4 gap-3 sm:grid-cols-5 lg:grid-cols-7">
      {letters.map((letter) => {
        const isSelected = selectedLetter === letter.arabic;
        const hasNotes = notedLetters?.has(letter.arabic);

        return (
          <button
            key={letter.arabic}
            type="button"
            onClick={() => onSelect(letter)}
            className={cn(
              "relative flex min-h-24 flex-col items-center justify-center rounded-2xl border bg-white px-3 py-4 text-center shadow-sm transition-all",
              "hover:border-violet-300 hover:bg-violet-50 active:scale-[0.98]",
              isSelected && "border-violet-500 bg-violet-100 shadow-md",
            )}
          >
            <span className="text-4xl font-arabic leading-none">{letter.arabic}</span>
            <span className="mt-2 text-[11px] text-muted-foreground">{letter.name}</span>
            {hasNotes && <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-violet-500" />}
          </button>
        );
      })}
    </div>
  );
}
