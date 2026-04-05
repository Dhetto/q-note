import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { CalendarClock, Check, ChevronDown, ChevronsUpDown, Sparkles, Users } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { useLevels } from "@/hooks/useLevels";
import { useBooks } from "@/hooks/useBooks";
import { useCurriculum } from "@/hooks/useCurriculum";
import { useStudents } from "@/hooks/useStudents";
import { useTranslation } from "react-i18next";
import { sessionService } from "@/services/sessionService";
import { userService } from "@/services/userService";
import { cn } from "@/lib/utils";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  teacherId: string;
  onCreated: () => void;
}

interface TeacherStudent {
  id: string;
  name: string;
  level?: string | null;
  level_id?: string | null;
}

interface ReferenceOption {
  bookId: string;
  label: string;
  searchValue: string;
  candidateLevelIds: string[];
}

function formatSessionDate(date: string, time: string, locale: string) {
  if (!date) return "";
  const value = new Date(time ? `${date}T${time}` : `${date}T09:00`);
  if (Number.isNaN(value.getTime())) return "";
  return value.toLocaleDateString(locale === "id" ? "id-ID" : "en-GB", {
    day: "2-digit",
    month: "short",
  });
}

function serializeSessionNotes(payload: { scheduledAt: string | null; settingsNote: string }) {
  const data = {
    scheduledAt: payload.scheduledAt,
    settingsNote: payload.settingsNote.trim() || null,
  };

  if (!data.scheduledAt && !data.settingsNote) return null;
  return JSON.stringify(data);
}

export function TeacherCreateSessionDialog({ open, onOpenChange, teacherId, onCreated }: Props) {
  const [title, setTitle] = useState("");
  const [isTitleEdited, setIsTitleEdited] = useState(false);
  const [bookId, setBookId] = useState("");
  const [manualLevelId, setManualLevelId] = useState("");
  const [bookNumber, setBookNumber] = useState("");
  const [startPage, setStartPage] = useState("");
  const [scheduledDate, setScheduledDate] = useState("");
  const [scheduledTime, setScheduledTime] = useState("");
  const [settingsNote, setSettingsNote] = useState("");
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [studentsOpen, setStudentsOpen] = useState(false);
  const [referenceOpen, setReferenceOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const { levels } = useLevels();
  const { books } = useBooks();
  const { modules } = useCurriculum();
  const { students: legacyStudents = [] } = useStudents();

  const { data: assignedTeacherStudents = [], isLoading: isLoadingStudents } = useQuery({
    queryKey: ["teacher-students", teacherId],
    queryFn: async () => {
      const { data, error } = await userService.getTeacherStudents(teacherId);
      if (error) throw error;
      const parsed = typeof data === "string" ? JSON.parse(data) : data;
      return (parsed || []) as TeacherStudent[];
    },
    enabled: open,
  });

  const teacherStudents = useMemo<TeacherStudent[]>(() => {
    const merged = new Map<string, TeacherStudent>();

    legacyStudents.forEach((student) => {
      const id = student.user_id || student.id;
      merged.set(id, {
        id,
        name: student.name,
        level: student.level ?? null,
        level_id: student.level_id ?? null,
      });
    });

    assignedTeacherStudents.forEach((student) => {
      merged.set(student.id, student);
    });

    return Array.from(merged.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [assignedTeacherStudents, legacyStudents, teacherId]);

  const bookLevelMap = useMemo(() => {
    const map = new Map<string, string[]>();

    for (const book of books) {
      const candidateLevels = levels
        .filter((level) =>
          level.modules.some((module) => {
            if (book.module_id && module.id === book.module_id) return true;
            return !!book.module_key && module.module_key === book.module_key;
          }),
        )
        .map((level) => level.id);

      map.set(book.id, candidateLevels);
    }

    return map;
  }, [books, levels]);

  const referenceOptions = useMemo<ReferenceOption[]>(
    () =>
      books.map((book) => {
        const candidateLevels = bookLevelMap.get(book.id) ?? [];
        const levelNames = candidateLevels
          .map((levelId) => levels.find((level) => level.id === levelId)?.name)
          .filter(Boolean)
          .join(", ");

        return {
          bookId: book.id,
          label: levelNames ? `${book.title} • ${levelNames}` : book.title,
          searchValue: `${book.title} ${levelNames}`.trim(),
          candidateLevelIds: candidateLevels,
        };
      }),
    [bookLevelMap, books, levels],
  );

  const selectedBook = useMemo(() => books.find((book) => book.id === bookId), [books, bookId]);
  const selectedReference = useMemo(
    () => referenceOptions.find((option) => option.bookId === bookId),
    [referenceOptions, bookId],
  );

  const selectedStudents = useMemo(
    () => teacherStudents.filter((student) => selectedStudentIds.includes(student.id)),
    [teacherStudents, selectedStudentIds],
  );

  const commonStudentLevelId = useMemo(() => {
    const levelIds = [...new Set(selectedStudents.map((student) => student.level_id).filter(Boolean))];
    return levelIds.length === 1 ? levelIds[0]! : null;
  }, [selectedStudents]);

  const resolvedLevelId = useMemo(() => {
    const candidateLevelIds = selectedReference?.candidateLevelIds ?? [];
    if (manualLevelId && candidateLevelIds.includes(manualLevelId)) return manualLevelId;
    if (commonStudentLevelId && candidateLevelIds.includes(commonStudentLevelId)) return commonStudentLevelId;
    if (candidateLevelIds.length === 1) return candidateLevelIds[0];
    return "";
  }, [selectedReference, manualLevelId, commonStudentLevelId]);

  const resolvedLevel = useMemo(
    () => levels.find((level) => level.id === resolvedLevelId) ?? null,
    [levels, resolvedLevelId],
  );

  const derivedModuleKey = useMemo(() => {
    if (!bookId) return null;
    const book = books.find((item) => item.id === bookId);
    if (!book) return null;
    return book.module_key || modules.find((module) => module.id === book.module_id)?.module_key || null;
  }, [bookId, books, modules]);

  const chapterError = useMemo(() => {
    if (!bookNumber) return "";
    const chapter = parseInt(bookNumber, 10);
    if (Number.isNaN(chapter) || chapter < 1) return t("session.pageMinError");
    if (selectedBook?.chapters) {
      const maxChapter = parseInt(selectedBook.chapters, 10);
      if (!Number.isNaN(maxChapter) && chapter > maxChapter) {
        return t("session.chapterMaxError", { max: maxChapter });
      }
    }
    return "";
  }, [bookNumber, selectedBook, t]);

  const pageError = useMemo(() => {
    if (!startPage) return "";
    const page = parseInt(startPage, 10);
    if (Number.isNaN(page) || page < 1) return t("session.pageMinError");
    if (selectedBook?.total_pages && page > selectedBook.total_pages) {
      return t("session.pageMaxError", { max: selectedBook.total_pages });
    }
    return "";
  }, [startPage, selectedBook, t]);

  const autoTitle = useMemo(() => {
    const studentLabel =
      selectedStudents.length === 0
        ? t("session.autoTitleNoStudents")
        : selectedStudents.length === 1
          ? selectedStudents[0].name
          : t("session.autoTitleMultipleStudents", {
              first: selectedStudents[0].name,
              count: selectedStudents.length - 1,
            });

    const referenceLabel = selectedBook?.title || t("session.autoTitleNoReference");
    const dateLabel = formatSessionDate(scheduledDate, scheduledTime, i18n.language);

    return [studentLabel, referenceLabel, dateLabel].filter(Boolean).join(" • ");
  }, [selectedStudents, selectedBook, scheduledDate, scheduledTime, i18n.language, t]);

  const titleValue = isTitleEdited ? title : autoTitle;

  const selectedStudentsSummary =
    selectedStudents.length === 0
      ? t("session.noStudentsSelected")
      : selectedStudents.length === 1
        ? selectedStudents[0].name
        : t("session.studentsSelectedSummary", { count: selectedStudents.length });

  const levelStatusLabel = resolvedLevel
    ? t("session.levelAutoResolved", { level: resolvedLevel.name })
    : bookId
      ? t("session.levelNeedsSelection")
      : t("session.levelPendingReference");

  const toggleStudent = (studentId: string) => {
    setSelectedStudentIds((current) =>
      current.includes(studentId) ? current.filter((id) => id !== studentId) : [...current, studentId],
    );
  };

  const handleReferenceChange = (value: string) => {
    setBookId(value);
    setBookNumber("");
    setStartPage("");
    if (manualLevelId && !(bookLevelMap.get(value) ?? []).includes(manualLevelId)) {
      setManualLevelId("");
    }
    setReferenceOpen(false);
  };

  const resetForm = () => {
    setTitle("");
    setIsTitleEdited(false);
    setBookId("");
    setManualLevelId("");
    setBookNumber("");
    setStartPage("");
    setScheduledDate("");
    setScheduledTime("");
    setSettingsNote("");
    setSelectedStudentIds([]);
    setStudentsOpen(false);
    setReferenceOpen(false);
    setExpanded(false);
  };

  const handleDialogChange = (nextOpen: boolean) => {
    onOpenChange(nextOpen);
    if (!nextOpen && !isSubmitting) {
      resetForm();
    }
  };

  const handleSubmit = async () => {
    const effectiveTitle = titleValue.trim();

    if (!bookId || !resolvedLevelId || pageError || chapterError || !effectiveTitle) {
      toast({
        title: t("auth.errorTitle"),
        description: !bookId ? t("session.selectReferenceFirst") : t("session.selectLevelForReference"),
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const scheduledAt = scheduledDate ? `${scheduledDate}T${scheduledTime || "09:00"}` : null;
      const { data, error } = await sessionService.createTeacherSession({
        _teacher_id: teacherId,
        _session_name: effectiveTitle,
        _level_id: resolvedLevelId,
        _module_key: derivedModuleKey || null,
        _book_id: bookId,
        _book_number: bookNumber || null,
        _start_page: startPage ? parseInt(startPage, 10) : null,
        _notes: serializeSessionNotes({ scheduledAt, settingsNote }),
      });

      if (error) throw error;
      const result = typeof data === "string" ? JSON.parse(data) : data;

      if (result?.id && selectedStudentIds.length > 0) {
        await Promise.all(
          selectedStudentIds.map((studentId, index) =>
            sessionService.addSessionStudent(result.id, studentId, index),
          ),
        );
      }

      toast({ title: t("session.sessionCreated") });
      handleDialogChange(false);
      onCreated();

      if (result?.id) {
        navigate(`/teacher/session/${result.id}`);
      }
    } catch (e: any) {
      toast({ title: t("auth.errorTitle"), description: e.message, variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleDialogChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("session.newSession")}</DialogTitle>
          <DialogDescription>{t("session.fastCreateDescription")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-5 py-2">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              <Label htmlFor="session-title">{t("session.autoTitle")}</Label>
            </div>
            <Input
              id="session-title"
              value={titleValue}
              onChange={(event) => {
                setIsTitleEdited(true);
                setTitle(event.target.value);
              }}
              placeholder={t("session.sessionNamePlaceholder")}
              className="rounded-xl text-base"
            />
            <p className="text-xs text-muted-foreground">{t("session.autoTitleHint")}</p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-muted-foreground" />
                <Label>{t("nav.students")}</Label>
              </div>
              <Popover open={studentsOpen} onOpenChange={setStudentsOpen}>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-between rounded-xl">
                    <span className="truncate text-left">{selectedStudentsSummary}</span>
                    <ChevronsUpDown className="h-4 w-4 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
                  <Command>
                    <CommandInput placeholder={t("session.searchStudents")} />
                    <CommandList>
                      <CommandEmpty>
                        {isLoadingStudents ? t("common.loading") : t("session.noTeacherStudents")}
                      </CommandEmpty>
                      <CommandGroup>
                        {teacherStudents.map((student) => {
                          const checked = selectedStudentIds.includes(student.id);
                          return (
                            <CommandItem
                              key={student.id}
                              value={`${student.name} ${student.level ?? ""}`}
                              onSelect={() => toggleStudent(student.id)}
                            >
                              <Check className={cn("mr-2 h-4 w-4", checked ? "opacity-100" : "opacity-0")} />
                              <div className="flex min-w-0 flex-1 items-center justify-between gap-2">
                                <span className="truncate">{student.name}</span>
                                {student.level && (
                                  <Badge variant="outline" className="rounded-lg text-[10px]">
                                    {student.level}
                                  </Badge>
                                )}
                              </div>
                            </CommandItem>
                          );
                        })}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
              {selectedStudents.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {selectedStudents.map((student) => (
                    <Badge key={student.id} variant="secondary" className="rounded-lg">
                      {student.name}
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label>{t("session.reference")}</Label>
              <Popover open={referenceOpen} onOpenChange={setReferenceOpen}>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-between rounded-xl">
                    <span className="truncate text-left">
                      {selectedReference?.label || t("session.selectReference")}
                    </span>
                    <ChevronsUpDown className="h-4 w-4 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
                  <Command>
                    <CommandInput placeholder={t("session.searchReferences")} />
                    <CommandList>
                      <CommandEmpty>{t("session.noBooksForLevel")}</CommandEmpty>
                      <CommandGroup>
                        {referenceOptions.map((option) => (
                          <CommandItem
                            key={option.bookId}
                            value={option.searchValue}
                            onSelect={() => handleReferenceChange(option.bookId)}
                          >
                            <Check
                              className={cn("mr-2 h-4 w-4", option.bookId === bookId ? "opacity-100" : "opacity-0")}
                            />
                            <span className="truncate">{option.label}</span>
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
              <div className="flex items-center justify-between rounded-xl border border-dashed px-3 py-2 text-xs text-muted-foreground">
                <span>{levelStatusLabel}</span>
                {resolvedLevel && <Badge variant="secondary" className="rounded-lg">{resolvedLevel.name}</Badge>}
              </div>
            </div>
          </div>

          <Collapsible open={expanded} onOpenChange={setExpanded}>
            <CollapsibleTrigger asChild>
              <Button variant="ghost" className="w-full justify-between rounded-xl border border-dashed">
                <span>{expanded ? t("session.hideAdvanced") : t("session.expandAdvanced")}</span>
                <ChevronDown className={cn("h-4 w-4 transition-transform", expanded && "rotate-180")} />
              </Button>
            </CollapsibleTrigger>

            <CollapsibleContent className="space-y-4 pt-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <CalendarClock className="h-4 w-4 text-muted-foreground" />
                    <Label htmlFor="session-date">{t("session.sessionDate")}</Label>
                  </div>
                  <Input
                    id="session-date"
                    type="date"
                    value={scheduledDate}
                    onChange={(event) => setScheduledDate(event.target.value)}
                    className="rounded-xl"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="session-time">{t("session.sessionTime")}</Label>
                  <Input
                    id="session-time"
                    type="time"
                    value={scheduledTime}
                    onChange={(event) => setScheduledTime(event.target.value)}
                    className="rounded-xl"
                  />
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                <div className="space-y-2">
                  <Label>{t("session.level")}</Label>
                  <Select value={manualLevelId} onValueChange={setManualLevelId}>
                    <SelectTrigger className="rounded-xl">
                      <SelectValue placeholder={t("session.selectLevel")} />
                    </SelectTrigger>
                    <SelectContent>
                      {levels
                        .filter((level) => (selectedReference?.candidateLevelIds ?? []).includes(level.id))
                        .map((level) => (
                          <SelectItem key={level.id} value={level.id}>
                            {level.name}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>{t("session.chapter")}</Label>
                  <Input
                    type="number"
                    min="1"
                    max={selectedBook?.chapters ? parseInt(selectedBook.chapters, 10) || undefined : undefined}
                    placeholder={selectedBook?.chapters ? `1 - ${selectedBook.chapters}` : "1"}
                    value={bookNumber}
                    onChange={(event) => setBookNumber(event.target.value)}
                    className="rounded-xl"
                  />
                  {chapterError && <p className="text-xs text-destructive">{chapterError}</p>}
                </div>

                <div className="space-y-2">
                  <Label>{t("session.startingPage")}</Label>
                  <Input
                    type="number"
                    min="1"
                    max={selectedBook?.total_pages || undefined}
                    placeholder={selectedBook?.total_pages ? `1 - ${selectedBook.total_pages}` : "1"}
                    value={startPage}
                    onChange={(event) => setStartPage(event.target.value)}
                    className="rounded-xl"
                  />
                  {pageError && <p className="text-xs text-destructive">{pageError}</p>}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="session-settings-note">{t("session.additionalSettings")}</Label>
                <Textarea
                  id="session-settings-note"
                  value={settingsNote}
                  onChange={(event) => setSettingsNote(event.target.value)}
                  placeholder={t("session.additionalSettingsPlaceholder")}
                  className="min-h-24 rounded-xl"
                />
              </div>
            </CollapsibleContent>
          </Collapsible>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => handleDialogChange(false)}>
            {t("common.cancel")}
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={isSubmitting || !bookId || !resolvedLevelId || !!pageError || !!chapterError || !titleValue.trim()}
            className="rounded-xl"
          >
            {isSubmitting ? t("session.creating") : t("session.createSession")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
