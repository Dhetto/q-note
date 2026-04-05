import { useEffect, useMemo, useState } from "react";
import { StickyNote, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useCorrectionNotes, getCorrectionModuleAliases } from "@/hooks/useCorrectionNotes";
import { CategoryPanel } from "@/components/teaching/note-entry/CategoryPanel";
import { DetailsPanel } from "@/components/teaching/note-entry/DetailsPanel";
import { LetterGrid, type LetterOption } from "@/components/teaching/note-entry/LetterGrid";
import { MistakePanel } from "@/components/teaching/note-entry/MistakePanel";
import { ToastFeedback } from "@/components/teaching/note-entry/ToastFeedback";

export interface SpeedNotePayload {
  letter_text: string;
  category: string;
  mistake_type: string;
  detail?: string;
  audioBlob?: Blob | null;
}

interface ExistingNote {
  id: string;
  letter?: string | null;
}

interface SessionNotesSpeedToolProps {
  sessionTitle: string;
  studentLabel: string;
  letters: LetterOption[];
  moduleKey?: string | null;
  correctionLevel?: number | null;
  correctionOwnerId?: string | null;
  existingNotes?: ExistingNote[];
  onAddNote: (payload: SpeedNotePayload) => Promise<{ id?: string | null } | void>;
  onUndoNote?: (id: string) => Promise<void>;
}

const GENERAL_NOTE_KEY = "__general__";
const MODULE_OPTIONS = [
  { key: "iqro", label: "Iqro" },
  { key: "tajwid", label: "Tajwid" },
] as const;

const DEFAULT_CATEGORY_OPTIONS = [
  {
    label: "Huruf",
    aliases: ["makhraj", "makhrajul huruf", "huruf"],
    mistakes: [
      "Huruf tertukar",
      "Huruf tidak jelas",
      "Tekanan huruf salah",
      "Suara terlalu lemah",
      "Suara kurang tebal",
    ],
  },
  {
    label: "Panjang Pendek (Mad)",
    aliases: ["mad", "panjang pendek", "panjang_pendek", "panjang pendek mad", "panjang pendek (mad)"],
    mistakes: [
      "Mad tidak dipanjangkan",
      "Mad terlalu panjang",
      "Panjang tidak konsisten",
    ],
  },
  {
    label: "Dengung (Ghunnah)",
    aliases: ["ghunnah", "dengung", "dengung ghunnah", "dengung (ghunnah)"],
    mistakes: [
      "Tidak ada dengung",
      "Dengung berlebihan",
      "Dengung terlalu lemah",
    ],
  },
  {
    label: "Sukun & Tasyid",
    aliases: ["tasydid", "tasyid", "sukun", "sukun & tasyid", "sukun and tasyid"],
    mistakes: [
      "Sukun dibaca",
      "Tasydid tidak ditekankan",
      "Tasydid berlebihan",
    ],
  },
  {
    label: "Harakat Dasar",
    aliases: ["harakat", "harakat dasar"],
    mistakes: [
      "Salah fathah",
      "Salah kasrah",
      "Salah dhammah",
      "Harakat tidak jelas",
    ],
  },
  {
    label: "Kelancaran Bacaan",
    aliases: ["general", "kelancaran", "kelancaran bacaan", "bacaan umum"],
    mistakes: [
      "Terputus-putus",
      "Tidak menyambung",
      "Terlalu lambat",
      "Perlu pengulangan",
    ],
  },
] as const;

function normalizeCategoryValue(value: string | null | undefined) {
  return (value || "")
    .trim()
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[()]/g, "")
    .replace(/[\s-]+/g, " ");
}

function resolveCategoryOption(category: string | null) {
  if (!category) return null;
  const normalizedCategory = normalizeCategoryValue(category);
  return (
    DEFAULT_CATEGORY_OPTIONS.find((option) =>
      option.aliases.some((alias) => normalizeCategoryValue(alias) === normalizedCategory),
    ) || null
  );
}

function normalizeModuleSelection(module: string | null | undefined) {
  const aliases = getCorrectionModuleAliases(module || null);

  if (aliases.includes("tajwid") || aliases.includes("recitation_rules")) {
    return "tajwid";
  }

  return "iqro";
}

export function SessionNotesSpeedTool({
  sessionTitle,
  studentLabel,
  letters,
  moduleKey,
  correctionLevel,
  correctionOwnerId,
  existingNotes = [],
  onAddNote,
  onUndoNote,
}: SessionNotesSpeedToolProps) {
  const { correctionNotes = [] } = useCorrectionNotes(correctionOwnerId);
  const [selectedLetter, setSelectedLetter] = useState<LetterOption | null>(null);
  const [isGeneralMode, setIsGeneralMode] = useState(false);
  const [selectedModule, setSelectedModule] = useState<"iqro" | "tajwid">(() => normalizeModuleSelection(moduleKey));
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedMistake, setSelectedMistake] = useState<string | null>(null);
  const [detail, setDetail] = useState("");
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [feedback, setFeedback] = useState<{
    id: string;
    title: string;
    description: string;
    onUndo?: () => Promise<void>;
  } | null>(null);

  const moduleAliases = useMemo(() => getCorrectionModuleAliases(selectedModule), [selectedModule]);

  useEffect(() => {
    setSelectedModule(normalizeModuleSelection(moduleKey));
  }, [moduleKey]);

  const scopedCorrections = useMemo(
    () =>
      correctionNotes.filter((note) => {
        if (!moduleAliases.length) return false;
        if (!note.module) return true;
        return moduleAliases.includes((note.module || "").trim().toLowerCase().replace(/&/g, "and").replace(/[\s-]+/g, "_"));
      }),
    [correctionNotes, moduleAliases],
  );

  const activeLetterKey = isGeneralMode ? GENERAL_NOTE_KEY : selectedLetter?.arabic ?? null;
  const hasStartedFlow = activeLetterKey !== null;

  const categories = useMemo(() => {
    const letterSpecificSource =
      activeLetterKey && activeLetterKey !== GENERAL_NOTE_KEY
        ? scopedCorrections.filter((note) => note.letter_text === activeLetterKey)
        : [];
    const source = letterSpecificSource.length > 0 ? letterSpecificSource : scopedCorrections;
    const sourceCategories = [...new Set(source.map((note) => note.category).filter(Boolean))];

    return sourceCategories.length > 0
      ? sourceCategories
      : DEFAULT_CATEGORY_OPTIONS.map((option) => option.label);
  }, [activeLetterKey, scopedCorrections]);

  const mistakes = useMemo(() => {
    if (!selectedCategory) return [];

    const letterSpecificSource =
      activeLetterKey && activeLetterKey !== GENERAL_NOTE_KEY
        ? scopedCorrections.filter((note) => note.letter_text === activeLetterKey)
        : [];
    const source = letterSpecificSource.length > 0 ? letterSpecificSource : scopedCorrections;
    const selectedOption = resolveCategoryOption(selectedCategory);
    const matchedMistakes = [
      ...new Set(
        source
          .filter((note) => {
            const noteOption = resolveCategoryOption(note.category);
            return selectedOption?.label === noteOption?.label;
          })
          .map((note) => note.mistake_type)
          .filter(Boolean),
      ),
    ];

    if (matchedMistakes.length > 0) {
      return matchedMistakes;
    }

    return selectedOption ? [...selectedOption.mistakes] : [];
  }, [activeLetterKey, scopedCorrections, selectedCategory]);

  const notedLetters = useMemo(
    () => new Set(existingNotes.map((note) => note.letter).filter(Boolean) as string[]),
    [existingNotes],
  );

  useEffect(() => {
    setSelectedCategory(null);
    setSelectedMistake(null);
  }, [activeLetterKey]);

  useEffect(() => {
    setSelectedMistake(null);
  }, [selectedCategory]);

  useEffect(() => {
    setSelectedCategory(null);
    setSelectedMistake(null);
  }, [selectedModule]);

  const handleAdd = async (mistake: string) => {
    const letter_text = selectedLetter?.arabic ?? "";
    const category = selectedCategory ?? "General";
    const result = await onAddNote({
      letter_text,
      category,
      mistake_type: mistake,
      detail: detail.trim() || undefined,
      audioBlob,
    });

    const feedbackId = `${Date.now()}-${Math.random()}`;
    setFeedback({
      id: feedbackId,
      title: "Added",
      description: `${letter_text || "General"} | ${category} | ${mistake}`,
      onUndo:
        result?.id && onUndoNote
          ? async () => {
              await onUndoNote(result.id as string);
            }
          : undefined,
    });

    setDetail("");
    setAudioBlob(null);
    setSelectedCategory(null);
    setSelectedMistake(null);
    setSelectedLetter(null);
    setIsGeneralMode(false);
  };

  const handleSaveNote = async () => {
    if (!selectedMistake) return;
    await handleAdd(selectedMistake);
  };

  const handleFlowChange = (open: boolean) => {
    if (open) return;
    setSelectedCategory(null);
    setSelectedMistake(null);
    setDetail("");
    setAudioBlob(null);
    setSelectedLetter(null);
    setIsGeneralMode(false);
  };

  return (
    <div className="space-y-4">
      <ToastFeedback feedback={feedback} />

      <Card className="sticky top-0 z-10 overflow-hidden rounded-[28px] border-violet-200 bg-gradient-to-r from-white via-violet-50 to-slate-50 shadow-sm">
        <CardContent className="space-y-3 p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-lg font-semibold">{sessionTitle}</p>
              <p className="text-sm text-muted-foreground">{studentLabel}</p>
            </div>
            <Button
              type="button"
              variant={isGeneralMode ? "secondary" : "outline"}
              className="rounded-2xl"
              onClick={() => {
                setIsGeneralMode(true);
                setSelectedLetter(null);
              }}
            >
              <StickyNote className="mr-2 h-4 w-4" />
              + General Note
            </Button>
          </div>

          <div className="flex flex-wrap gap-2">
            <Badge variant="outline" className="rounded-xl border-sky-200 bg-white text-sky-700">
              Module {MODULE_OPTIONS.find((option) => option.key === selectedModule)?.label}
            </Badge>
            <Badge variant="secondary" className="rounded-xl bg-violet-100 text-violet-700">
              Tap letter
            </Badge>
            <Badge variant="secondary" className="rounded-xl bg-violet-100 text-violet-700">
              Tap category
            </Badge>
            <Badge variant="secondary" className="rounded-xl bg-violet-100 text-violet-700">
              Tap mistake
            </Badge>
            <Badge variant="outline" className="rounded-xl border-violet-200 bg-white text-violet-700">
              {selectedLetter ? `Letter ${selectedLetter.arabic}` : isGeneralMode ? "General note" : "Waiting"}
            </Badge>
          </div>
        </CardContent>
      </Card>

      <LetterGrid
        letters={letters}
        selectedLetter={selectedLetter?.arabic ?? null}
        notedLetters={notedLetters}
        onSelect={(letter) => {
          setIsGeneralMode(false);
          setSelectedLetter(letter);
        }}
      />

      <section className="rounded-3xl border border-dashed bg-white px-4 py-5 text-center text-sm text-muted-foreground shadow-sm">
        Tap a letter or choose General Note to begin.
      </section>

      <Dialog open={hasStartedFlow} onOpenChange={handleFlowChange}>
        <DialogContent className="left-1/2 top-1/2 grid w-[calc(100vw-1.5rem)] max-w-md translate-x-[-50%] translate-y-[-50%] gap-0 overflow-hidden rounded-[28px] border-violet-200 bg-white p-0 shadow-2xl sm:w-full">
          <DialogHeader className="border-b border-violet-100 px-4 pb-3 pt-5 text-left sm:px-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <DialogTitle>{selectedLetter ? `Letter ${selectedLetter.arabic}` : "General Note"}</DialogTitle>
                <DialogDescription className="mt-1">
                  {selectedCategory ? "Pilih jenis kesalahan, lalu tambah detail di bawah." : "Pilih modul dan kategori dulu untuk mulai."}
                </DialogDescription>
              </div>
              <DialogClose asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9 shrink-0 rounded-full text-muted-foreground"
                >
                  <X className="h-4 w-4" />
                </Button>
              </DialogClose>
            </div>
          </DialogHeader>

          <div className="max-h-[min(78vh,640px)] space-y-5 overflow-y-auto bg-[radial-gradient(circle_at_1px_1px,rgba(148,163,184,0.22)_1px,transparent_0)] bg-[size:14px_14px] px-4 pb-5 pt-4 sm:px-5">
            <section className="space-y-3">
              <p className="text-sm font-semibold text-foreground">Modul</p>
              <div className="flex flex-wrap gap-3">
                {MODULE_OPTIONS.map((option) => (
                  <button
                    key={option.key}
                    type="button"
                    onClick={() => setSelectedModule(option.key)}
                    className={
                      selectedModule === option.key
                        ? "min-h-12 rounded-full border-2 border-sky-500 bg-sky-100 px-5 py-3 text-sm font-medium text-sky-900 transition-all"
                        : "min-h-12 rounded-full border-2 border-slate-400 bg-white px-5 py-3 text-sm font-medium text-foreground transition-all hover:border-sky-400 hover:bg-sky-50 active:scale-[0.99]"
                    }
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </section>

            <CategoryPanel categories={categories} selectedCategory={selectedCategory} onSelect={setSelectedCategory} />

            <MistakePanel
              mistakes={mistakes}
              disabled={!selectedCategory}
              selectedMistake={selectedMistake}
              onSelect={(mistake) => {
                setSelectedMistake(mistake);
              }}
            />

            <DetailsPanel detail={detail} onDetailChange={setDetail} audioBlob={audioBlob} onAudioChange={setAudioBlob} />

            {selectedCategory && selectedMistake ? (
              <div className="sticky bottom-0 flex justify-center border-t border-violet-100 bg-white/95 px-4 pt-4 backdrop-blur-sm sm:px-5">
                <Button type="button" onClick={handleSaveNote} className="min-w-44 rounded-full bg-sky-500 px-8 py-6 text-base text-white hover:bg-sky-600">
                  Save Note
                </Button>
              </div>
            ) : null}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
