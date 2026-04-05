import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { CalendarIcon, FileText, BookOpen, AlertTriangle, Filter, X } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useStudents } from "@/hooks/useStudents";
import { useTeachers } from "@/hooks/useTeachers";
import { useQuranVerses } from "@/hooks/useQuranVerses";
import { format, startOfDay, endOfDay } from "date-fns";
import { cn } from "@/lib/utils";
import { reportService } from "@/services/reportService";

interface LetterNote {
  id: string;
  letter: string;
  note_text: string | null;
  category: string | null;
  severity: string | null;
  practice_date: string;
  created_at: string | null;
  student_id: string | null;
  teacher_id: string | null;
}

interface SurahNote {
  id: string;
  surah_number: number;
  ayah_number: number | null;
  note_text: string | null;
  category: string | null;
  subcategory: string | null;
  severity: string;
  status: string;
  highlighted_text: string | null;
  start_offset: number | null;
  end_offset: number | null;
  practice_date?: string;
  created_at: string;
  student_id: string | null;
  teacher_id: string | null;
}

const severityColors: Record<string, string> = {
  low: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200",
  medium: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  high: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
};

// Sub-component to display surah notes with verse text
function SurahNotesWithVerses({
  surahNumber,
  notes,
  showVerses,
  severityColors,
  getStudentName,
  getTeacherName,
}: {
  surahNumber: number;
  notes: SurahNote[];
  showVerses: boolean;
  severityColors: Record<string, string>;
  getStudentName: (id: string | null) => string;
  getTeacherName: (id: string | null) => string;
}) {
  const { data: verses = [] } = useQuranVerses(surahNumber);

  // Assign note numbers (1-based)
  const numberedNotes = notes.map((note, idx) => ({ ...note, noteNumber: idx + 1 }));

  // Group notes by ayah for verse display
  const notesByAyah = useMemo(() => {
    const map: Record<number, typeof numberedNotes> = {};
    numberedNotes.forEach((note) => {
      if (note.ayah_number) {
        if (!map[note.ayah_number]) map[note.ayah_number] = [];
        map[note.ayah_number].push(note);
      }
    });
    return map;
  }, [numberedNotes]);

  // Get unique ayah numbers that have notes
  const ayahsWithNotes = useMemo(() => {
    return [...new Set(notes.filter(n => n.ayah_number).map(n => n.ayah_number!))].sort((a, b) => a - b);
  }, [notes]);

  // Render verse text with note number markers at highlighted positions
  const renderVerseWithMarkers = (verseText: string, ayahNotes: typeof numberedNotes) => {
    if (!ayahNotes.length) return <span>{verseText}</span>;

    // Sort notes by start_offset
    const sorted = [...ayahNotes]
      .filter(n => n.start_offset != null && n.end_offset != null)
      .sort((a, b) => (a.start_offset ?? 0) - (b.start_offset ?? 0));

    if (sorted.length === 0) {
      // No offset info, just show the text with note numbers after
      return (
        <span>
          {verseText}
          {ayahNotes.map(n => (
            <sup key={n.id} className="mx-0.5 text-xs font-bold text-primary">[{n.noteNumber}]</sup>
          ))}
        </span>
      );
    }

    const segments: React.ReactNode[] = [];
    let lastEnd = 0;

    sorted.forEach((note) => {
      const start = note.start_offset!;
      const end = note.end_offset!;

      // Text before this highlight
      if (start > lastEnd) {
        segments.push(<span key={`pre-${note.id}`}>{verseText.slice(lastEnd, start)}</span>);
      }

      // Highlighted portion with note number
      segments.push(
        <span key={note.id} className="bg-accent/50 rounded px-0.5">
          {verseText.slice(start, end)}
          <sup className="mx-0.5 text-xs font-bold text-primary">[{note.noteNumber}]</sup>
        </span>
      );

      lastEnd = Math.max(lastEnd, end);
    });

    // Remaining text
    if (lastEnd < verseText.length) {
      segments.push(<span key="tail">{verseText.slice(lastEnd)}</span>);
    }

    return <>{segments}</>;
  };

  const renderNoteCard = (note: typeof numberedNotes[0]) => (
    <div key={note.id} className="border rounded-lg p-3 space-y-1 ml-7">
      <div className="flex items-center gap-2 flex-wrap">
        <span className="inline-flex items-center justify-center h-5 w-5 rounded-full bg-primary text-primary-foreground text-xs font-bold shrink-0">
          {note.noteNumber}
        </span>
        <Badge variant="outline" className="text-xs">{note.category || "—"}</Badge>
        {note.subcategory && (
          <Badge variant="outline" className="text-xs">{note.subcategory}</Badge>
        )}
        <span className={cn("text-xs px-2 py-0.5 rounded-full", severityColors[note.severity] || "")}>
          {note.severity}
        </span>
        <Badge variant={note.status === "open" ? "default" : "secondary"} className="text-xs">
          {note.status}
        </Badge>
        <span className="text-xs text-muted-foreground ml-auto">
          {note.created_at ? format(new Date(note.created_at), "PP") : "—"}
        </span>
      </div>
      {note.highlighted_text && (
        <p className="text-sm font-arabic text-muted-foreground" dir="rtl">
          "{note.highlighted_text}"
        </p>
      )}
      {note.note_text && <p className="text-sm">{note.note_text}</p>}
      <div className="text-xs text-muted-foreground">
        Student: {getStudentName(note.student_id)} · Teacher: {getTeacherName(note.teacher_id)}
      </div>
    </div>
  );

  // Notes without ayah_number
  const orphanNotes = numberedNotes.filter(n => !n.ayah_number);

  return (
    <div className="space-y-4">
      {ayahsWithNotes.map((ayahNum) => {
        const verse = verses.find(v => v.numberInSurah === ayahNum);
        const ayahNotes = notesByAyah[ayahNum] || [];
        return (
          <div key={ayahNum} className="space-y-2">
            {/* Verse */}
            {showVerses && (
              <div className="flex items-start gap-2 border rounded-lg p-3 bg-muted/30">
                <Badge variant="outline" className="text-xs shrink-0 mt-1">
                  {ayahNum}
                </Badge>
                <p className="text-lg leading-loose font-arabic" dir="rtl">
                  {verse ? renderVerseWithMarkers(verse.text, ayahNotes) : `(Ayah ${ayahNum})`}
                </p>
              </div>
            )}
            {!showVerses && (
              <p className="text-xs font-medium text-muted-foreground">Ayah {ayahNum}</p>
            )}
            {/* Notes for this ayah */}
            {ayahNotes.map(renderNoteCard)}
          </div>
        );
      })}

      {/* Notes without a specific ayah */}
      {orphanNotes.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground">General Notes</p>
          {orphanNotes.map(renderNoteCard)}
        </div>
      )}
    </div>
  );
}

export default function NotesSummary() {
  const { students } = useStudents();
  const { teachers } = useTeachers();

  // Filters
  const [dateFrom, setDateFrom] = useState<Date | undefined>(undefined);
  const [dateTo, setDateTo] = useState<Date | undefined>(undefined);
  const [selectedStudentId, setSelectedStudentId] = useState<string>("all");
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>("all");
  const [showVerses, setShowVerses] = useState(false);

  // Fetch letter notes
  const { data: letterNotes = [] } = useQuery({
    queryKey: ["report-letter-notes"],
    queryFn: async () => {
      const { data, error } = await reportService.listAllLetterNotes();
      if (error) throw error;
      return data as LetterNote[];
    },
  });

  // Fetch surah notes
  const { data: surahNotes = [] } = useQuery({
    queryKey: ["report-surah-notes"],
    queryFn: async () => {
      const { data, error } = await reportService.listAllSurahNotes();
      if (error) throw error;
      return data as SurahNote[];
    },
  });

  // Apply filters
  const filteredLetterNotes = useMemo(() => {
    return letterNotes.filter((note) => {
      if (selectedStudentId !== "all" && note.student_id !== selectedStudentId) return false;
      if (selectedTeacherId !== "all" && note.teacher_id !== selectedTeacherId) return false;
      if (dateFrom || dateTo) {
        const noteDate = new Date(note.practice_date);
        if (dateFrom && noteDate < startOfDay(dateFrom)) return false;
        if (dateTo && noteDate > endOfDay(dateTo)) return false;
      }
      return true;
    });
  }, [letterNotes, selectedStudentId, selectedTeacherId, dateFrom, dateTo]);

  const filteredSurahNotes = useMemo(() => {
    return surahNotes.filter((note) => {
      if (selectedStudentId !== "all" && note.student_id !== selectedStudentId) return false;
      if (selectedTeacherId !== "all" && note.teacher_id !== selectedTeacherId) return false;
      if (dateFrom || dateTo) {
        const noteDate = new Date(note.created_at);
        if (dateFrom && noteDate < startOfDay(dateFrom)) return false;
        if (dateTo && noteDate > endOfDay(dateTo)) return false;
      }
      return true;
    });
  }, [surahNotes, selectedStudentId, selectedTeacherId, dateFrom, dateTo]);

  // Summary stats
  const totalNotes = filteredLetterNotes.length + filteredSurahNotes.length;

  const severityCounts = useMemo(() => {
    const counts = { low: 0, medium: 0, high: 0 };
    filteredLetterNotes.forEach((n) => {
      if (n.severity && counts[n.severity as keyof typeof counts] !== undefined) counts[n.severity as keyof typeof counts]++;
    });
    filteredSurahNotes.forEach((n) => {
      if (counts[n.severity as keyof typeof counts] !== undefined) counts[n.severity as keyof typeof counts]++;
    });
    return counts;
  }, [filteredLetterNotes, filteredSurahNotes]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    filteredLetterNotes.forEach((n) => {
      const cat = n.category || "uncategorized";
      counts[cat] = (counts[cat] || 0) + 1;
    });
    filteredSurahNotes.forEach((n) => {
      const cat = n.category || "uncategorized";
      counts[cat] = (counts[cat] || 0) + 1;
    });
    return counts;
  }, [filteredLetterNotes, filteredSurahNotes]);

  // Group letter notes by letter
  const letterGrouped = useMemo(() => {
    const groups: Record<string, LetterNote[]> = {};
    filteredLetterNotes.forEach((note) => {
      if (!groups[note.letter]) groups[note.letter] = [];
      groups[note.letter].push(note);
    });
    return groups;
  }, [filteredLetterNotes]);

  // Group surah notes by surah
  const surahGrouped = useMemo(() => {
    const groups: Record<number, SurahNote[]> = {};
    filteredSurahNotes.forEach((note) => {
      if (!groups[note.surah_number]) groups[note.surah_number] = [];
      groups[note.surah_number].push(note);
    });
    return groups;
  }, [filteredSurahNotes]);

  // Student by notes count
  const studentNoteCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    [...filteredLetterNotes, ...filteredSurahNotes].forEach((n) => {
      const sid = n.student_id || "unknown";
      counts[sid] = (counts[sid] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([id, count]) => ({
        id,
        name: students.find((s) => s.id === id)?.name || "Unknown",
        count,
      }))
      .sort((a, b) => b.count - a.count);
  }, [filteredLetterNotes, filteredSurahNotes, students]);

  const getStudentName = (id: string | null) => students.find((s) => s.id === id)?.name || "—";
  const getTeacherName = (id: string | null) => teachers.find((t) => t.id === id)?.name || "—";

  const clearFilters = () => {
    setDateFrom(undefined);
    setDateTo(undefined);
    setSelectedStudentId("all");
    setSelectedTeacherId("all");
  };

  const hasFilters = dateFrom || dateTo || selectedStudentId !== "all" || selectedTeacherId !== "all";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Notes Summary</h1>
        <p className="text-muted-foreground mt-2">
          Overview of all practice notes across Hurf & Makhraj and Tahfidz
        </p>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Filter className="h-4 w-4" />
            Filters
            {hasFilters && (
              <Button variant="ghost" size="sm" onClick={clearFilters} className="ml-auto h-7 text-xs">
                <X className="h-3 w-3 mr-1" />
                Clear
              </Button>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Date From */}
            <div className="space-y-1.5">
              <Label className="text-xs">From Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn("w-full justify-start text-left font-normal h-9", !dateFrom && "text-muted-foreground")}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {dateFrom ? format(dateFrom, "PP") : "Pick date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar mode="single" selected={dateFrom} onSelect={setDateFrom} initialFocus className="p-3 pointer-events-auto" />
                </PopoverContent>
              </Popover>
            </div>

            {/* Date To */}
            <div className="space-y-1.5">
              <Label className="text-xs">To Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn("w-full justify-start text-left font-normal h-9", !dateTo && "text-muted-foreground")}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {dateTo ? format(dateTo, "PP") : "Pick date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar mode="single" selected={dateTo} onSelect={setDateTo} initialFocus className="p-3 pointer-events-auto" />
                </PopoverContent>
              </Popover>
            </div>

            {/* Student */}
            <div className="space-y-1.5">
              <Label className="text-xs">Student</Label>
              <Select value={selectedStudentId} onValueChange={setSelectedStudentId}>
                <SelectTrigger className="h-9">
                  <SelectValue placeholder="All students" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Students</SelectItem>
                  {students.map((s) => (
                    <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Teacher */}
            <div className="space-y-1.5">
              <Label className="text-xs">Teacher</Label>
              <Select value={selectedTeacherId} onValueChange={setSelectedTeacherId}>
                <SelectTrigger className="h-9">
                  <SelectValue placeholder="All teachers" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Teachers</SelectItem>
                  {teachers.map((t) => (
                    <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card>
          <CardContent className="pt-6 text-center">
            <p className="text-3xl font-bold">{totalNotes}</p>
            <p className="text-xs text-muted-foreground mt-1">Total Notes</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6 text-center">
            <p className="text-3xl font-bold">{filteredLetterNotes.length}</p>
            <p className="text-xs text-muted-foreground mt-1">Hurf & Makhraj</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6 text-center">
            <p className="text-3xl font-bold">{filteredSurahNotes.length}</p>
            <p className="text-xs text-muted-foreground mt-1">Tahfidz / Surah</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6 text-center">
            <p className="text-3xl font-bold text-red-500">{severityCounts.high}</p>
            <p className="text-xs text-muted-foreground mt-1">High Severity</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6 text-center">
            <p className="text-3xl font-bold text-yellow-500">{severityCounts.medium}</p>
            <p className="text-xs text-muted-foreground mt-1">Medium Severity</p>
          </CardContent>
        </Card>
      </div>

      {/* Category Breakdown */}
      {Object.keys(categoryCounts).length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">By Category</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {Object.entries(categoryCounts)
                .sort(([, a], [, b]) => b - a)
                .map(([cat, count]) => (
                  <Badge key={cat} variant="secondary" className="text-sm">
                    {cat} <span className="ml-1 font-bold">{count}</span>
                  </Badge>
                ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Student Breakdown */}
      {studentNoteCounts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">By Student</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {studentNoteCounts.map((s) => (
                <div key={s.id} className="flex items-center justify-between">
                  <span className="text-sm font-medium">{s.name}</span>
                  <Badge variant="outline">{s.count} notes</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Letter Notes Detail */}
      {Object.keys(letterGrouped).length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <BookOpen className="h-4 w-4" />
              Hurf & Makhraj Notes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Accordion type="multiple" className="w-full">
              {Object.entries(letterGrouped).map(([letter, notes]) => (
                <AccordionItem key={letter} value={letter}>
                  <AccordionTrigger>
                    <div className="flex items-center gap-3">
                      <span className="text-2xl font-arabic">{letter}</span>
                      <Badge variant="secondary">{notes.length}</Badge>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent>
                    <div className="space-y-2">
                      {notes.map((note) => (
                        <div key={note.id} className="border rounded-lg p-3 space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <Badge variant="outline" className="text-xs">{note.category || "—"}</Badge>
                            {note.severity && (
                              <span className={cn("text-xs px-2 py-0.5 rounded-full", severityColors[note.severity] || "")}>
                                {note.severity}
                              </span>
                            )}
                            <span className="text-xs text-muted-foreground ml-auto">
                              {note.practice_date ? format(new Date(note.practice_date + "T00:00:00"), "PP") : "—"}
                            </span>
                          </div>
                          {note.note_text && <p className="text-sm">{note.note_text}</p>}
                          <div className="text-xs text-muted-foreground">
                            Student: {getStudentName(note.student_id)} · Teacher: {getTeacherName(note.teacher_id)}
                          </div>
                        </div>
                      ))}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </CardContent>
        </Card>
      )}

      {/* Surah Notes Detail */}
      {Object.keys(surahGrouped).length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Surah / Tahfidz Notes
              <div className="ml-auto flex items-center gap-2">
                <Label htmlFor="show-verses" className="text-xs font-normal text-muted-foreground">Show Verses</Label>
                <Switch id="show-verses" checked={showVerses} onCheckedChange={setShowVerses} />
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Accordion type="multiple" className="w-full">
              {Object.entries(surahGrouped).map(([surahNum, notes]) => (
                <AccordionItem key={surahNum} value={`surah-${surahNum}`}>
                  <AccordionTrigger>
                    <div className="flex items-center gap-3">
                      <span className="font-medium">Surah {surahNum}</span>
                      <Badge variant="secondary">{notes.length}</Badge>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent>
                    <SurahNotesWithVerses
                      surahNumber={Number(surahNum)}
                      notes={notes}
                      showVerses={showVerses}
                      severityColors={severityColors}
                      getStudentName={getStudentName}
                      getTeacherName={getTeacherName}
                    />
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </CardContent>
        </Card>
      )}

      {totalNotes === 0 && (
        <Card>
          <CardContent className="py-12 text-center">
            <AlertTriangle className="h-8 w-8 mx-auto text-muted-foreground mb-3" />
            <p className="text-muted-foreground">No notes found matching your filters.</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
