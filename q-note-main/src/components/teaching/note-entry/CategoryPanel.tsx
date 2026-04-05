import { cn } from "@/lib/utils";

interface CategoryPanelProps {
  categories: string[];
  selectedCategory: string | null;
  onSelect: (category: string) => void;
}

export function CategoryPanel({ categories, selectedCategory, onSelect }: CategoryPanelProps) {
  return (
    <section className="space-y-3">
      <p className="text-sm font-semibold text-foreground">Kategori</p>
      <div className="flex flex-wrap gap-3">
        {categories.map((category) => (
          <button
            key={category}
            type="button"
            onClick={() => onSelect(category)}
            className={cn(
              "min-h-12 rounded-full border-2 px-5 py-3 text-center text-sm font-medium transition-all",
              "hover:border-sky-400 hover:bg-sky-50 active:scale-[0.99]",
              selectedCategory === category
                ? "border-sky-500 bg-sky-100 text-sky-900"
                : "border-slate-400 bg-white text-foreground",
            )}
          >
            {category}
          </button>
        ))}
      </div>
    </section>
  );
}
