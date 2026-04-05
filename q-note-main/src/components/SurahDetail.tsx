import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ArrowLeft, Loader2, Plus, Minus, ArrowDown, Filter } from "lucide-react";
import { surahs } from "@/data/surahs";
import { useSurahNotes } from "@/hooks/useSurahNotes";
import { useQuranVerses } from "@/hooks/useQuranVerses";
import { useTeacher } from "@/contexts/TeacherContext";
import { useStudent } from "@/contexts/StudentContext";
import { VerseDisplay } from "./VerseDisplay";
import { VerseNoteDialog } from "./VerseNoteDialog";
import { useToast } from "@/hooks/use-toast";
import { useFontSize } from "@/hooks/useFontSize";
import { useMemorization } from "@/hooks/useMemorization";
import { MemorizationButton } from "./MemorizationButton";
import { MemorizationVerseDisplay } from "./MemorizationVerseDisplay";
const STORAGE_KEY_SHOW_NOTES = "qnote_surah_show_notes_filter";
const STORAGE_KEY_STATUS = "qnote_surah_status_filter";
const STORAGE_KEY_CATEGORY = "qnote_surah_category_filter";
const STORAGE_KEY_SUBCATEGORY = "qnote_surah_subcategory_filter";

interface SurahDetailProps {
  surahNumber: number;
  onBack: () => void;
}

export const SurahDetail = ({ surahNumber, onBack }: SurahDetailProps) => {
  const surah = surahs.find((s) => s.number === surahNumber);
  const { selectedTeacher } = useTeacher();
  const { selectedStudent } = useStudent();
  const { toast } = useToast();
  const { notes, isLoading: notesLoading, createNote, updateNote, deleteNote } = useSurahNotes(surahNumber);
  const { data: verses, isLoading: versesLoading } = useQuranVerses(surahNumber);
  const { fontSize, increase, decrease, canIncrease, canDecrease } = useFontSize();
  
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<any | null>(null);
  const [selectedVerse, setSelectedVerse] = useState<{
    verseNumber: number;
    verseText: string;
    highlightedText: string;
    startOffset: number;
    endOffset: number;
  } | null>(null);
  const [goToVerseInput, setGoToVerseInput] = useState("");
  const [showOnlyWithNotes, setShowOnlyWithNotes] = useState(() => {
    const stored = localStorage.getItem(STORAGE_KEY_SHOW_NOTES);
    return stored === "true";
  });
  const [statusFilter, setStatusFilter] = useState<"all" | "open" | "closed">(() => {
    const stored = localStorage.getItem(STORAGE_KEY_STATUS);
    return (stored === "all" || stored === "open" || stored === "closed") ? stored : "all";
  });
  const [categoryFilter, setCategoryFilter] = useState<"all" | "forgetting" | "reading">(() => {
    const stored = localStorage.getItem(STORAGE_KEY_CATEGORY);
    return (stored === "all" || stored === "forgetting" || stored === "reading") ? stored : "all";
  });
  const [subcategoryFilter, setSubcategoryFilter] = useState<string>(() => {
    const stored = localStorage.getItem(STORAGE_KEY_SUBCATEGORY);
    return stored || "all";
  });

  // Save filter preferences to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_SHOW_NOTES, String(showOnlyWithNotes));
  }, [showOnlyWithNotes]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_STATUS, statusFilter);
  }, [statusFilter]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_CATEGORY, categoryFilter);
  }, [categoryFilter]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_SUBCATEGORY, subcategoryFilter);
  }, [subcategoryFilter]);

  if (!surah) return null;

  const handleTextSelect = (verseNumber: number, verseText: string, selectedText: string, startOffset: number, endOffset: number) => {
    setSelectedVerse({ verseNumber, verseText, highlightedText: selectedText, startOffset, endOffset });
    setDialogOpen(true);
  };

  const handleSaveNote = (noteData: {
    note_text?: string;
    audio_blob?: Blob;
    category: string;
    subcategory?: string;
    severity: "low" | "medium" | "high";
    ayah_number: number;
    highlighted_text: string;
    start_offset: number;
    end_offset: number;
    student_id?: string;
  }) => {
    const targetStudentId = noteData.student_id || selectedStudent?.id;

    if (!targetStudentId) {
      toast({
        title: "Student Required",
        description: "Please select a student from the Practice Session section before saving notes.",
        variant: "destructive",
      });
      return;
    }

    createNote({
      note_text: noteData.note_text,
      audio_blob: noteData.audio_blob,
      note_type: noteData.category, // Using category as note_type for backward compatibility
      category: noteData.category,
      subcategory: noteData.subcategory,
      severity: noteData.severity,
      ayah_number: noteData.ayah_number,
      highlighted_text: noteData.highlighted_text,
      start_offset: noteData.start_offset,
      end_offset: noteData.end_offset,
      teacher_id: selectedTeacher?.id,
      student_id: targetStudentId,
    });
  };

  const getVerseNotes = (verseNumber: number) => {
    let filtered = notes.filter((note) => note.ayah_number === verseNumber);
    if (statusFilter !== "all") {
      filtered = filtered.filter((note) => note.status === statusFilter);
    }
    if (categoryFilter !== "all") {
      filtered = filtered.filter((note) => note.category === categoryFilter);
    }
    if (subcategoryFilter !== "all") {
      filtered = filtered.filter((note) => note.subcategory === subcategoryFilter);
    }
    return filtered;
  };

  // Helper to check if verse has blank_start notes
  const hasBlankStartNote = (verseNumber: number) => {
    const verseNotes = getVerseNotes(verseNumber);
    return verseNotes.some(note => 
      note.category === "forgetting" && note.subcategory === "blank_start"
    );
  };

  // Get verses to display including previous verses for blank_start notes
  const getVersesToDisplay = () => {
    if (!verses) return [];
    
    let baseVerses = showOnlyWithNotes
      ? verses.filter((verse) => getVerseNotes(verse.numberInSurah).length > 0)
      : verses;
    
    // Add previous verses for blank_start notes
    const versesToInclude = new Set<number>();
    baseVerses.forEach(verse => {
      versesToInclude.add(verse.numberInSurah);
      if (hasBlankStartNote(verse.numberInSurah) && verse.numberInSurah > 1) {
        versesToInclude.add(verse.numberInSurah - 1);
      }
    });
    
    // Filter and sort verses
    return verses
      .filter(verse => versesToInclude.has(verse.numberInSurah))
      .sort((a, b) => a.numberInSurah - b.numberInSurah);
  };

  const filteredVerses = getVersesToDisplay();

  // Memorization feature
  const handleMemorizationSessionEnd = (sessionData: {
    surahNumber: number;
    verseIds: number[];
    startTime: number;
    endTime: number;
    durationMs: number;
    totalLettersRevealed: number;
  }) => {
    console.log("Memorization session ended:", sessionData);
    toast({
      title: "Memorization Complete",
      description: `Revealed ${sessionData.totalLettersRevealed} letters in ${Math.round(sessionData.durationMs / 1000)}s`,
    });
  };

  const memorization = useMemorization({
    filteredVerses: filteredVerses.map((v, idx) => ({ 
      numberInSurah: v.numberInSurah, 
      text: v.text 
    })),
    surahNumber,
    onSessionEnd: handleMemorizationSessionEnd,
  });

  const handleGoToVerse = () => {
    const verseNum = parseInt(goToVerseInput);
    if (!isNaN(verseNum) && verseNum >= 1 && verseNum <= surah.numberOfAyahs) {
      const element = document.getElementById(`verse-${verseNum}`);
      if (element) {
        element.scrollIntoView({ behavior: "smooth", block: "center" });
        setGoToVerseInput("");
      }
    } else {
      toast({
        title: "Invalid Verse Number",
        description: `Please enter a number between 1 and ${surah.numberOfAyahs}`,
        variant: "destructive",
      });
    }
  };

  return (
    <div className="px-2 py-2 sm:px-4 sm:py-4">
      <div className="space-y-3">
        {/* Compact Header */}
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold">
              {surah.number}. {surah.name}
            </h1>
            <Badge variant="outline" className="text-xs">
              {notes.length} notes
            </Badge>
          </div>
          <div className="text-2xl font-bold" dir="rtl">
            {surah.arabicName}
          </div>
        </div>

        {/* Compact Controls */}
        <div className="bg-background border rounded-lg p-2 space-y-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm whitespace-nowrap">With notes</span>
              <Button
                variant={showOnlyWithNotes ? "default" : "outline"}
                size="sm"
                onClick={() => setShowOnlyWithNotes(!showOnlyWithNotes)}
                className="h-7 px-2"
              >
                <Filter className="h-3 w-3" />
              </Button>
            </div>
            
            <div className="flex items-center gap-2">
              <Input
                type="number"
                placeholder="Go to verse"
                value={goToVerseInput}
                onChange={(e) => setGoToVerseInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleGoToVerse()}
                className="h-7 w-20 text-sm"
                min={1}
                max={surah.numberOfAyahs}
              />
              <Button
                variant="outline"
                size="sm"
                onClick={handleGoToVerse}
                className="h-7 w-7 p-0"
              >
                <ArrowDown className="h-3 w-3" />
              </Button>
            </div>
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm whitespace-nowrap">Status:</span>
            <div className="flex gap-1 flex-wrap">
              <Button
                variant={statusFilter === "all" ? "default" : "outline"}
                size="sm"
                onClick={() => setStatusFilter("all")}
                className="h-7 px-2 text-xs"
              >
                All
              </Button>
              <Button
                variant={statusFilter === "open" ? "default" : "outline"}
                size="sm"
                onClick={() => setStatusFilter("open")}
                className="h-7 px-2 text-xs"
              >
                Open
              </Button>
              <Button
                variant={statusFilter === "closed" ? "default" : "outline"}
                size="sm"
                onClick={() => setStatusFilter("closed")}
                className="h-7 px-2 text-xs"
              >
                Closed
              </Button>
            </div>
          </div>

          {/* Category Filter */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm whitespace-nowrap">Category:</span>
            <div className="flex gap-1 flex-wrap">
              <Button
                variant={categoryFilter === "all" ? "default" : "outline"}
                size="sm"
                onClick={() => {
                  setCategoryFilter("all");
                  setSubcategoryFilter("all");
                }}
                className="h-7 px-2 text-xs"
              >
                All
              </Button>
              <Button
                variant={categoryFilter === "forgetting" ? "default" : "outline"}
                size="sm"
                onClick={() => {
                  setCategoryFilter("forgetting");
                  setSubcategoryFilter("all");
                }}
                className="h-7 px-2 text-xs"
              >
                Forgetting
              </Button>
              <Button
                variant={categoryFilter === "reading" ? "default" : "outline"}
                size="sm"
                onClick={() => {
                  setCategoryFilter("reading");
                  setSubcategoryFilter("all");
                }}
                className="h-7 px-2 text-xs"
              >
                Reading
              </Button>
            </div>
          </div>

          {/* Subcategory Filter - Only show when a main category is selected */}
          {categoryFilter !== "all" && (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm whitespace-nowrap">Subcategory:</span>
              <div className="flex gap-1 flex-wrap">
                <Button
                  variant={subcategoryFilter === "all" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSubcategoryFilter("all")}
                  className="h-7 px-2 text-xs"
                >
                  All
                </Button>
                {categoryFilter === "forgetting" && (
                  <>
                    <Button
                      variant={subcategoryFilter === "blank_start" ? "default" : "outline"}
                      size="sm"
                      onClick={() => setSubcategoryFilter("blank_start")}
                      className="h-7 px-2 text-xs"
                    >
                      Blank Start
                    </Button>
                    <Button
                      variant={subcategoryFilter === "blank_mid" ? "default" : "outline"}
                      size="sm"
                      onClick={() => setSubcategoryFilter("blank_mid")}
                      className="h-7 px-2 text-xs"
                    >
                      Blank Mid
                    </Button>
                    <Button
                      variant={subcategoryFilter === "missed_word" ? "default" : "outline"}
                      size="sm"
                      onClick={() => setSubcategoryFilter("missed_word")}
                      className="h-7 px-2 text-xs"
                    >
                      Missed Word
                    </Button>
                    <Button
                      variant={subcategoryFilter === "mixed_up" ? "default" : "outline"}
                      size="sm"
                      onClick={() => setSubcategoryFilter("mixed_up")}
                      className="h-7 px-2 text-xs"
                    >
                      Mixed Up
                    </Button>
                  </>
                )}
                {categoryFilter === "reading" && (
                  <>
                    <Button
                      variant={subcategoryFilter === "letters" ? "default" : "outline"}
                      size="sm"
                      onClick={() => setSubcategoryFilter("letters")}
                      className="h-7 px-2 text-xs"
                    >
                      Letters
                    </Button>
                    <Button
                      variant={subcategoryFilter === "makhraj" ? "default" : "outline"}
                      size="sm"
                      onClick={() => setSubcategoryFilter("makhraj")}
                      className="h-7 px-2 text-xs"
                    >
                      Makhraj
                    </Button>
                    <Button
                      variant={subcategoryFilter === "tajweed" ? "default" : "outline"}
                      size="sm"
                      onClick={() => setSubcategoryFilter("tajweed")}
                      className="h-7 px-2 text-xs"
                    >
                      Tajweed
                    </Button>
                  </>
                )}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-2">
            <span className="text-sm whitespace-nowrap">Font size: {fontSize}px</span>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                onClick={decrease}
                disabled={!canDecrease}
                className="h-7 w-7 p-0"
              >
                <Minus className="h-3 w-3" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={increase}
                disabled={!canIncrease}
                className="h-7 w-7 p-0"
              >
                <Plus className="h-3 w-3" />
              </Button>
            </div>
          </div>
        </div>
        {/* Verses */}
        {versesLoading || notesLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        ) : filteredVerses && filteredVerses.length > 0 ? (
          <div className="space-y-3 pb-24">
            {filteredVerses.map((verse, verseIndex) => {
              const isMemorizationActive = memorization.mode !== "STOPPED";
              const revealedText = memorization.getRevealedText(verseIndex, verse.text);
              const isHidden = memorization.isVerseHidden(verseIndex);
              const isRevealing = memorization.isVerseRevealing(verseIndex);

              if (isMemorizationActive) {
                return (
                  <div key={verse.numberInSurah} id={`verse-${verse.numberInSurah}`}>
                    <MemorizationVerseDisplay
                      verseNumber={verse.numberInSurah}
                      text={verse.text}
                      revealedText={revealedText}
                      fontSize={fontSize}
                      isHidden={isHidden}
                      isRevealing={isRevealing}
                      isActive={true}
                    />
                  </div>
                );
              }

              return (
                <div key={verse.numberInSurah} id={`verse-${verse.numberInSurah}`}>
                  <VerseDisplay
                    verseNumber={verse.numberInSurah}
                    text={verse.text}
                    fontSize={fontSize}
                    notes={getVerseNotes(verse.numberInSurah)}
                    onTextSelect={(text, start, end) =>
                      handleTextSelect(verse.numberInSurah, verse.text, text, start, end)
                    }
                    onDeleteNote={deleteNote}
                    onEditNote={(note) => {
                      const fullNote = notes.find(n => n.id === note.id);
                      if (fullNote) {
                        setEditingNote(fullNote);
                        const verseData = verses?.find(v => v.numberInSurah === fullNote.ayah_number);
                        setSelectedVerse({
                          verseNumber: fullNote.ayah_number || 0,
                          verseText: verseData?.text || "",
                          highlightedText: fullNote.highlighted_text || "",
                          startOffset: fullNote.start_offset || 0,
                          endOffset: fullNote.end_offset || 0,
                        });
                        setDialogOpen(true);
                      }
                    }}
                    onUpdateNoteStatus={(noteId, status) => {
                      updateNote({
                        id: noteId,
                        status: status,
                      });
                    }}
                  />
                </div>
              );
            })}
          </div>
        ) : (
          <div className="py-8 text-center text-muted-foreground text-sm">
            No verses found.
          </div>
        )}

        {/* Memorization Button */}
        <MemorizationButton
          mode={memorization.mode}
          onPressStart={memorization.handlePressStart}
          onPressEnd={memorization.handlePressEnd}
          onStop={memorization.stopMemorization}
        />

        {selectedVerse && (
          <VerseNoteDialog
            open={dialogOpen}
            onOpenChange={(open) => {
              setDialogOpen(open);
              if (!open) {
                setEditingNote(null);
              }
            }}
            verseNumber={selectedVerse.verseNumber}
            verseText={selectedVerse.verseText}
            highlightedText={selectedVerse.highlightedText}
            startOffset={selectedVerse.startOffset}
            endOffset={selectedVerse.endOffset}
            editingNote={editingNote}
            onSave={handleSaveNote}
            onUpdate={(noteId, noteData) => {
              updateNote({
                id: noteId,
                note_text: noteData.note_text,
                category: noteData.category,
                subcategory: noteData.subcategory,
                severity: noteData.severity,
                status: noteData.status,
                student_id: noteData.student_id,
              });
            }}
          />
        )}
      </div>
    </div>
  );
};
