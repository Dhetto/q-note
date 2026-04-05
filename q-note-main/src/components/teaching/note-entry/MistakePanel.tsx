import { cn } from "@/lib/utils";

interface MistakePanelProps {
  title?: string;
  mistakes: string[];
  disabled?: boolean;
  selectedMistake?: string | null;
  onSelect: (mistake: string) => void;
}

export function MistakePanel({ title = "Jenis Kesalahan", mistakes, disabled, selectedMistake, onSelect }: MistakePanelProps) {
  return (
    <section className="space-y-3">
      <p className="text-sm font-semibold text-foreground">{title}</p>
      {disabled ? (
        <div className="rounded-3xl border border-dashed bg-slate-50 px-4 py-8 text-center text-sm text-muted-foreground">
          Pick a category to continue.
        </div>
      ) : mistakes.length === 0 ? (
        <div className="rounded-3xl border border-dashed bg-slate-50 px-4 py-8 text-center text-sm text-muted-foreground">
          No quick mistakes available for this category.
        </div>
      ) : (
        <div className="flex flex-wrap gap-3">
          {mistakes.map((mistake) => (
            <button
              key={mistake}
              type="button"
              onClick={() => onSelect(mistake)}
              className={cn(
                "min-h-12 rounded-full border-2 px-5 py-3 text-center text-sm transition-all",
                "hover:border-sky-400 hover:bg-sky-50 active:scale-[0.99]",
                selectedMistake === mistake
                  ? "border-sky-500 bg-sky-100 text-sky-900"
                  : "border-slate-400 bg-white text-foreground",
              )}
            >
              {mistake}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
