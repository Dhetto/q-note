import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { surahs } from "@/data/surahs";
import { BookOpen, ChevronRight, Search, LayoutGrid, List } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { useState, useMemo, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useStudent } from "@/contexts/StudentContext";
import { reportService } from "@/services/reportService";

const STORAGE_KEY_SORT = "qnote_surah_sort_preference";
const STORAGE_KEY_VIEW = "qnote_surah_view_preference";
interface SurahListProps {
  onSelectSurah: (surahNumber: number) => void;
}
export const SurahList = ({
  onSelectSurah
}: SurahListProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const isInPracticeMode = location.pathname.startsWith("/practice/tahfidz");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"number" | "recent">(() => {
    const stored = localStorage.getItem(STORAGE_KEY_SORT);
    return (stored === "number" || stored === "recent") ? stored : "number";
  });
  const [viewMode, setViewMode] = useState<"list" | "grid">(() => {
    const stored = localStorage.getItem(STORAGE_KEY_VIEW);
    return (stored === "list" || stored === "grid") ? stored : "list";
  });
  const { selectedStudent } = useStudent();

  // Save preferences to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_SORT, sortBy);
  }, [sortBy]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_VIEW, viewMode);
  }, [viewMode]);

  // Fetch recent notes for all surahs
  const { data: recentNotes = [] } = useQuery({
    queryKey: ["recent-surah-notes", selectedStudent?.id],
    queryFn: async () => {
      if (!selectedStudent?.id) return [];
      
      const { data, error } = await reportService.listRecentStudentSurahUpdates(selectedStudent.id);

      if (error) throw error;
      return data;
    },
    enabled: !!selectedStudent?.id,
  });

  // Fetch note counts per surah
  const { data: noteCounts = [] } = useQuery({
    queryKey: ["surah-note-counts", selectedStudent?.id],
    queryFn: async () => {
      if (!selectedStudent?.id) return [];
      
      const { data, error } = await reportService.listStudentSurahStatuses(selectedStudent.id);

      if (error) throw error;
      
      // Count open notes per surah
      const counts = data.reduce((acc, note) => {
        if (!acc[note.surah_number]) {
          acc[note.surah_number] = { open: 0, total: 0 };
        }
        acc[note.surah_number].total += 1;
        if (note.status === "open") {
          acc[note.surah_number].open += 1;
        }
        return acc;
      }, {} as Record<number, { open: number; total: number }>);
      
      return counts;
    },
    enabled: !!selectedStudent?.id,
  });
  const handleSurahClick = (surahNumber: number) => {
    if (isInPracticeMode) {
      navigate(`/practice/tahfidz/${surahNumber}`);
    } else {
      onSelectSurah(surahNumber);
    }
  };
  const filteredAndSortedSurahs = useMemo(() => {
    // First filter
    const filtered = surahs.filter(surah => {
      const query = searchQuery.toLowerCase();
      return surah.number.toString().includes(query) || 
             surah.name.toLowerCase().includes(query) || 
             surah.arabicName.includes(searchQuery) || 
             surah.englishNameTranslation.toLowerCase().includes(query);
    });

    // Then sort
    if (sortBy === "recent" && recentNotes.length > 0) {
      // Create a map of surah number to most recent note date
      const surahLastNote = new Map<number, string>();
      recentNotes.forEach(note => {
        if (!surahLastNote.has(note.surah_number)) {
          surahLastNote.set(note.surah_number, note.updated_at);
        }
      });

      return filtered.sort((a, b) => {
        const aDate = surahLastNote.get(a.number);
        const bDate = surahLastNote.get(b.number);
        
        // Surahs with notes come first
        if (aDate && !bDate) return -1;
        if (!aDate && bDate) return 1;
        if (aDate && bDate) {
          return new Date(bDate).getTime() - new Date(aDate).getTime();
        }
        
        // Both have no notes, sort by number
        return a.number - b.number;
      });
    }

    // Default sort by number
    return filtered;
  }, [searchQuery, sortBy, recentNotes]);
  return <section className="container px-4 pt-4 pb-12">
      <div className="space-y-8">
        <div>
          <h2 className="text-3xl font-bold tracking-tight py-px">Surahs</h2>
        </div>

        <div className="flex gap-2 flex-col sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input type="text" placeholder="Search by name, number, or translation..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="pr-9" />
          </div>
          <div className="flex gap-2">
            <Select value={sortBy} onValueChange={(value: "number" | "recent") => setSortBy(value)}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="number">Sort by Number</SelectItem>
                <SelectItem value="recent">Recent Notes</SelectItem>
              </SelectContent>
            </Select>
            <div className="flex border rounded-md">
              <Button
                variant={viewMode === "list" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("list")}
                className="rounded-r-none"
              >
                <List className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === "grid" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("grid")}
                className="rounded-l-none"
              >
                <LayoutGrid className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>

        {viewMode === "list" ? (
          <div className="grid gap-3">
            {filteredAndSortedSurahs.map(surah => {
              const noteCount = noteCounts[surah.number];
              const openNotes = noteCount?.open || 0;
              
              return (
                <Card 
                  key={surah.number} 
                  className="hover:border-primary/50 transition-colors cursor-pointer group"
                  onClick={() => handleSurahClick(surah.number)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="text-base font-semibold group-hover:text-primary transition-colors">
                            {surah.number}. {surah.name}
                          </h3>
                          <span className="text-base font-bold" dir="rtl">
                            {surah.arabicName}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground mb-2">
                          {surah.englishNameTranslation}
                        </p>
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge variant="outline" className="text-xs">
                            <BookOpen className="h-3 w-3 mr-1" />
                            {surah.numberOfAyahs} verses
                          </Badge>
                          <Badge 
                            variant="outline" 
                            className={`text-xs ${openNotes > 0 ? 'bg-yellow-100 border-yellow-300 text-yellow-900' : ''}`}
                          >
                            {openNotes} open note{openNotes !== 1 ? "s" : ""}
                          </Badge>
                        </div>
                      </div>
                      <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredAndSortedSurahs.map(surah => {
              const noteCount = noteCounts[surah.number];
              const openNotes = noteCount?.open || 0;
              
              return (
                <Card 
                  key={surah.number} 
                  className="hover:border-primary/50 transition-colors cursor-pointer group"
                  onClick={() => handleSurahClick(surah.number)}
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between mb-2">
                      <CardTitle className="text-lg group-hover:text-primary transition-colors">
                        {surah.number}. {surah.name}
                      </CardTitle>
                      <div className="text-xl font-bold" dir="rtl">
                        {surah.arabicName}
                      </div>
                    </div>
                    <CardDescription>{surah.englishNameTranslation}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="outline" className="text-xs">
                        <BookOpen className="h-3 w-3 mr-1" />
                        {surah.numberOfAyahs} verses
                      </Badge>
                      <Badge 
                        variant="outline" 
                        className={`text-xs ${openNotes > 0 ? 'bg-yellow-100 border-yellow-300 text-yellow-900' : ''}`}
                      >
                        {openNotes} open note{openNotes !== 1 ? "s" : ""}
                      </Badge>
                      <ChevronRight className="h-4 w-4 ml-auto text-muted-foreground group-hover:text-primary transition-colors" />
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </section>;
};
