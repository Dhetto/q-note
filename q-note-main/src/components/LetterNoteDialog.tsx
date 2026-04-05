import { useState, useRef, useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Loader2, Mic, Square, ChevronDown, Pencil, Trash2, Plus, Filter } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { AudioRecorder } from "@/utils/audioRecorder";
import { TranscriptionService } from "@/services/transcriptionService";
import { useStudents } from "@/hooks/useStudents";
import { useCorrectionLookup, useCorrectionMasterCategories } from "@/hooks/useCorrectionNotes";
import { format } from "date-fns";

interface LetterNote {
  id: string;
  letter: string;
  note_text: string | null;
  audio_url: string | null;
  category: string;
  severity: string;
  practice_date: string;
  created_at: string;
  student_id?: string | null;
}

interface LetterNoteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  letter: { arabic: string; transliteration: string; name: string } | null;
  studentName?: string;
  practiceDate: string;
  existingNotes: LetterNote[];
  onSave: (data: {
    note_text?: string;
    audio_blob?: Blob;
    category: string;
    severity: "low" | "medium" | "high";
    practice_date: string;
  }) => void;
  onUpdateNote: (id: string, data: { note_text: string; category: string; severity: string; student_id?: string }) => void;
  onDeleteNote: (id: string) => void;
  correctionModule?: string | null;
  correctionLevel?: number | null;
}

// Hurf Makhraj Categories (fallback when no master categories available)
const categoryOptionKeys = [
  { value: "huruf", labelKey: "noteDialog.categoryLetter" },
  { value: "harakat", labelKey: "noteDialog.categoryHarakat" },
  { value: "sukun_tasydid", labelKey: "noteDialog.categorySukunShaddah" },
  { value: "panjang_pendek", labelKey: "noteDialog.categoryLength" },
  { value: "lainnya_huruf", labelKey: "noteDialog.categoryOthers" },
  { value: "makhraj_fathah", labelKey: "noteDialog.categoryMakhrajFathah" },
  { value: "makhraj_kasrah", labelKey: "noteDialog.categoryMakhrajKasrah" },
  { value: "makhraj_dhommah", labelKey: "noteDialog.categoryMakhrajDhammah" },
  { value: "makhraj_sukun", labelKey: "noteDialog.categoryMakhrajSukun" },
  { value: "makhraj_lainnya", labelKey: "noteDialog.categoryMakhrajOthers" }
];

// Tajweed Categories (for future implementation in Tajweed practice pages)
export const TAJWEED_CATEGORIES = [
  { value: "hukum_nun_sakinah", label: "Rules of Nūn Sakinah" },
  { value: "hukum_mim_sakinah", label: "Rules of Mīm Sakinah" },
  { value: "qalqalah", label: "Qalqalah" },
  { value: "ghunnah", label: "Ghunnah" },
  { value: "lam_tarif", label: "Lām Ta'rif" },
  { value: "tafkhim_tarqiq", label: "Tafkhim & Tarqiq" },
  { value: "mad", label: "Madd" },
  { value: "waqaf_ibtida", label: "Waqf & Ibtidā'" },
  { value: "sifat_huruf", label: "Letter Characteristics" },
  { value: "lainnya_tajweed", label: "Others" }
];

export function LetterNoteDialog({
  open,
  onOpenChange,
  letter,
  studentName,
  practiceDate,
  existingNotes,
  onSave,
  onUpdateNote,
  onDeleteNote,
  correctionModule,
  correctionLevel,
}: LetterNoteDialogProps) {
  const { toast } = useToast();
  const { t } = useTranslation();
  const { students } = useStudents();

  // Fetch correction notes from DB when module/level/letter are available
  const { data: correctionLookup = [] } = useCorrectionLookup(
    correctionModule || null,
    correctionLevel || null,
    letter?.arabic || null
  );

  // Fetch master categories from DB for this module/level
  const { data: masterCategories = [] } = useCorrectionMasterCategories(
    correctionModule || null,
    correctionLevel || null
  );

  // Group correction lookup by category
  const correctionsByCategory = useMemo(() => {
    const map: Record<string, string[]> = {};
    for (const item of correctionLookup) {
      if (!map[item.category]) map[item.category] = [];
      map[item.category].push(item.mistake_type);
    }
    return map;
  }, [correctionLookup]);

  const hasCorrectionLookup = correctionLookup.length > 0;
  
  // "Add Others" expanded state
  const [showAddOthers, setShowAddOthers] = useState(false);

  // Form state for adding new notes
  const [noteText, setNoteText] = useState("");
  const [errorType, setErrorType] = useState("");
  const [category, setCategory] = useState("");
  
  // Audio state
  const [showAudioOptions, setShowAudioOptions] = useState(false);
  const [storeAudio, setStoreAudio] = useState(false);
  const [transcribeAudio, setTranscribeAudio] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [transcriptionPreview, setTranscriptionPreview] = useState<string | null>(null);

  // Filter state
  const [filterCategory, setFilterCategory] = useState<string[]>([]);
  const [filterSeverity, setFilterSeverity] = useState<string[]>([]);

  // Edit state
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editNoteText, setEditNoteText] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editSeverity, setEditSeverity] = useState("");
  const [editStudentId, setEditStudentId] = useState<string>("");

  // Delete confirmation state
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [noteToDelete, setNoteToDelete] = useState<string | null>(null);

  const audioRecorder = useRef<AudioRecorder>(new AudioRecorder());
  const transcriptionService = useRef<TranscriptionService>(new TranscriptionService());

  // Reset form when dialog closes or opens
  useEffect(() => {
    if (open) {
      setNoteText("");
      setErrorType("");
      setCategory(masterCategories[0] || "");
      setShowAddOthers(false);
      setStoreAudio(false);
      setTranscribeAudio(false);
      setAudioBlob(null);
      setAudioUrl(null);
      setTranscriptionPreview(null);
    }
  }, [open, masterCategories]);

  // Update default category when master categories load
  useEffect(() => {
    if (masterCategories.length > 0 && !category) {
      setCategory(masterCategories[0]);
    }
  }, [masterCategories, category]);

  const handleStartRecording = async () => {
    try {
      await audioRecorder.current.start();
      setIsRecording(true);
      toast({
        title: t("noteDialog.recordingStarted"),
        description: t("noteDialog.speakYourNote"),
      });
    } catch (error) {
      toast({
        title: t("noteDialog.recordingFailed"),
        description: error instanceof Error ? error.message : t("noteDialog.failedToStart"),
        variant: "destructive",
      });
    }
  };

  const handleStopRecording = async () => {
    try {
      setIsRecording(false);
      setIsProcessing(true);

      const blob = await audioRecorder.current.stop();
      const url = URL.createObjectURL(blob);
      setAudioBlob(blob);
      setAudioUrl(url);

      if (transcribeAudio) {
        try {
          const transcriptResult = await transcriptionService.current.transcribe(blob);
          if (transcriptResult.success && transcriptResult.data?.trim()) {
            setTranscriptionPreview(transcriptResult.data);
            toast({
              title: t("noteDialog.transcriptionComplete"),
              description: t("noteDialog.reviewTranscription"),
            });
          } else {
            toast({
              title: t("noteDialog.noSpeechDetected"),
              description: t("noteDialog.tryAgainClearAudio"),
              variant: "destructive",
            });
          }
        } catch (error) {
          toast({
            title: t("noteDialog.transcriptionFailed"),
            description: error instanceof Error ? error.message : t("noteDialog.failedToTranscribe"),
            variant: "destructive",
          });
        }
      }

      setIsProcessing(false);
    } catch (error) {
      setIsProcessing(false);
      toast({
        title: t("noteDialog.recordingFailed"),
        description: error instanceof Error ? error.message : t("noteDialog.failedToStop"),
        variant: "destructive",
      });
    }
  };

  const handleAcceptTranscription = () => {
    if (transcriptionPreview) {
      setNoteText(transcriptionPreview);
      setTranscriptionPreview(null);
      toast({
        title: t("noteDialog.transcriptionAccepted"),
        description: t("noteDialog.textAddedToNote"),
      });
    }
  };

  const handleDiscardTranscription = () => {
    setTranscriptionPreview(null);
  };

  // Quick select: save directly with default severity and close dialog
  const handleQuickSelect = (cat: string, mistakeType: string) => {
    onSave({
      note_text: mistakeType,
      category: cat,
      severity: "medium",
      practice_date: practiceDate,
    });
    toast({
      title: t("noteDialog.noteAdded") || "Note added",
      description: mistakeType,
    });
    onOpenChange(false);
  };

  // "Add Others" manual save
  const handleSaveOther = () => {
    if (!errorType && !noteText && !audioBlob) {
      toast({
        title: t("noteDialog.missingContent"),
        description: t("noteDialog.addNoteOrAudio"),
        variant: "destructive",
      });
      return;
    }

    // Combine error type and note details
    const combinedText = [errorType, noteText].filter(Boolean).join("\n");

    onSave({
      note_text: combinedText || undefined,
      audio_blob: audioBlob || undefined,
      category: category || "Lainnya",
      severity: "medium",
      practice_date: practiceDate,
    });

    // Reset form
    setNoteText("");
    setErrorType("");
    setCategory(masterCategories[0] || "");
    setStoreAudio(false);
    setTranscribeAudio(false);
    setAudioBlob(null);
    setAudioUrl(null);
    setTranscriptionPreview(null);
    setShowAddOthers(false);
  };

  const handleUpdateNote = () => {
    if (!editingNoteId) return;
    
    if (!editNoteText.trim()) {
      toast({
        title: t("noteDialog.missingText"),
        description: t("noteDialog.noteTextEmpty"),
        variant: "destructive",
      });
      return;
    }

    onUpdateNote(editingNoteId, {
      note_text: editNoteText,
      category: editCategory,
      severity: editSeverity,
      student_id: editStudentId || undefined,
    });

    setEditingNoteId(null);
    setEditNoteText("");
    setEditCategory("");
    setEditSeverity("medium");
    setEditStudentId("");
  };

  const handleEditNote = (note: LetterNote) => {
    setEditingNoteId(note.id);
    setEditNoteText(note.note_text || "");
    setEditCategory(note.category);
    setEditSeverity(note.severity as "low" | "medium" | "high");
    setEditStudentId(note.student_id || "");
  };

  const handleCancelEdit = () => {
    setEditingNoteId(null);
    setEditNoteText("");
    setEditCategory("");
    setEditSeverity("");
    setEditStudentId("");
  };

  const handleDeleteClick = (noteId: string) => {
    setNoteToDelete(noteId);
    setDeleteConfirmOpen(true);
  };

  const handleConfirmDelete = () => {
    if (noteToDelete) {
      onDeleteNote(noteToDelete);
      setNoteToDelete(null);
      setDeleteConfirmOpen(false);
    }
  };

  const getCategoryLabel = (value: string) => {
    const opt = categoryOptionKeys.find(o => o.value === value);
    return opt ? t(opt.labelKey) : value;
  };

  // Determine category options for dropdowns: use master categories if available, else fallback
  const categoryDropdownOptions = useMemo(() => {
    if (masterCategories.length > 0) {
      return masterCategories.map(c => ({ value: c, label: c }));
    }
    return categoryOptionKeys.map(o => ({ value: o.value, label: t(o.labelKey) }));
  }, [masterCategories, t]);

  const filteredNotes = existingNotes.filter(note => {
    if (filterCategory.length > 0 && !filterCategory.includes(note.category)) return false;
    if (filterSeverity.length > 0 && !filterSeverity.includes(note.severity)) return false;
    return true;
  });

  const groupedNotes = filteredNotes.reduce((acc, note) => {
    const date = new Date(note.practice_date).toLocaleDateString();
    if (!acc[date]) {
      acc[date] = [];
    }
    acc[date].push(note);
    return acc;
  }, {} as Record<string, LetterNote[]>);

  if (!letter) return null;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              <span className="text-4xl font-arabic">{letter.arabic}</span>
              <span className="text-lg text-muted-foreground">
                {letter.transliteration} - {letter.name}
              </span>
            </DialogTitle>
          </DialogHeader>

          {/* Quick-select from correction_notes DB */}
          {hasCorrectionLookup && (
            <div className="space-y-3 border rounded-lg p-4 bg-muted/30">
              <h3 className="text-sm font-semibold">{t("corrections.quickSelect") || "Quick Select Correction"}</h3>
              {Object.entries(correctionsByCategory).map(([cat, mistakes]) => (
                <div key={cat} className="space-y-1">
                  <Label className="text-xs text-muted-foreground">{cat}</Label>
                  <div className="flex flex-wrap gap-1">
                    {mistakes.map((mt) => (
                      <Button
                        key={mt}
                        variant="outline"
                        size="sm"
                        className="text-xs h-7"
                        onClick={() => handleQuickSelect(cat, mt)}
                      >
                        {mt}
                      </Button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Add Others - Collapsible */}
          <Collapsible open={showAddOthers} onOpenChange={setShowAddOthers}>
            <CollapsibleTrigger asChild>
              <Button variant="outline" className="w-full gap-2">
                <Plus className="h-4 w-4" />
                {t("noteDialog.addOthers") || "Add Others"}
                <ChevronDown className={`ml-auto h-4 w-4 transition-transform ${showAddOthers ? 'rotate-180' : ''}`} />
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="mt-3">
               <div className="space-y-4 border rounded-lg p-4 bg-muted/30">
                 {/* Category from master list */}
                 <div className="space-y-2">
                   <Label>{t("noteDialog.category")}</Label>
                   <Select value={category} onValueChange={setCategory}>
                     <SelectTrigger>
                       <SelectValue placeholder={t("noteDialog.selectCategory") || "Select category"} />
                     </SelectTrigger>
                     <SelectContent>
                       {categoryDropdownOptions.map(option => (
                         <SelectItem key={option.value} value={option.value}>
                           {option.label}
                         </SelectItem>
                       ))}
                     </SelectContent>
                   </Select>
                 </div>

                 {/* Error Type */}
                 <div className="space-y-2">
                   <Label>{t("noteDialog.errorType")}</Label>
                   <Input
                     placeholder={t("noteDialog.errorTypePlaceholder") || "Enter error type"}
                     value={errorType}
                     onChange={(e) => setErrorType(e.target.value)}
                   />
                 </div>

                 <Separator />

                 {/* Note Details + Audio merged */}
                 <div className="space-y-3">
                   <Label>{t("noteDialog.noteDetails")}</Label>
                   <Textarea
                     placeholder={t("noteDialog.noteDetailsPlaceholder")}
                     value={noteText}
                     onChange={(e) => setNoteText(e.target.value)}
                     rows={3}
                   />

                   {/* Audio options inline */}
                   <div className="flex items-center gap-4">
                     <div className="flex items-center space-x-2">
                       <Checkbox
                         id="store-audio"
                         checked={storeAudio}
                         onCheckedChange={(checked) => setStoreAudio(checked as boolean)}
                       />
                       <label htmlFor="store-audio" className="text-sm cursor-pointer">
                         {t("noteDialog.storeAudio")}
                       </label>
                     </div>
                     <div className="flex items-center space-x-2">
                       <Checkbox
                         id="transcribe-audio"
                         checked={transcribeAudio}
                         onCheckedChange={(checked) => setTranscribeAudio(checked as boolean)}
                       />
                       <label htmlFor="transcribe-audio" className="text-sm cursor-pointer">
                         {t("noteDialog.transcribeAudio")}
                       </label>
                     </div>
                   </div>

                   {(storeAudio || transcribeAudio) && (
                     <div className="space-y-2">
                       {!isRecording && !audioBlob && (
                         <Button onClick={handleStartRecording} variant="secondary" className="w-full">
                           <Mic className="mr-2 h-4 w-4" />
                           {t("noteDialog.startRecording")}
                         </Button>
                       )}

                       {isRecording && (
                         <Button onClick={handleStopRecording} variant="destructive" className="w-full">
                           <Square className="mr-2 h-4 w-4" />
                           {t("noteDialog.stopRecording")}
                         </Button>
                       )}

                       {isProcessing && (
                         <div className="flex items-center justify-center py-4">
                           <Loader2 className="h-6 w-6 animate-spin" />
                           <span className="ml-2">{t("noteDialog.processingAudio")}</span>
                         </div>
                       )}

                       {audioUrl && !isProcessing && (
                         <div className="space-y-2">
                           <Label>{t("noteDialog.audioPreview")}</Label>
                           <audio controls src={audioUrl} className="w-full" />
                         </div>
                       )}

                       {transcriptionPreview && (
                         <div className="space-y-2 border rounded-lg p-3 bg-background">
                           <Label>{t("noteDialog.transcriptionPreview")}</Label>
                           <p className="text-sm">{transcriptionPreview}</p>
                           <div className="flex gap-2">
                             <Button size="sm" onClick={handleAcceptTranscription} variant="default">
                               {t("noteDialog.acceptAddToNote")}
                             </Button>
                             <Button size="sm" onClick={handleDiscardTranscription} variant="outline">
                               {t("noteDialog.discard")}
                             </Button>
                           </div>
                         </div>
                       )}
                     </div>
                   )}
                 </div>

                 <Button onClick={handleSaveOther} className="w-full">
                   {t("noteDialog.saveNote")}
                 </Button>
               </div>
            </CollapsibleContent>
          </Collapsible>

          {/* Historical Notes Section */}
          {existingNotes.length > 0 && (
            <div className="space-y-4 mt-6">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">{t("noteDialog.historicalNotes")}</h3>
                <Collapsible>
                  <CollapsibleTrigger asChild>
                    <Button variant="outline" size="sm">
                      <Filter className="mr-2 h-4 w-4" />
                      {t("noteDialog.filter")}
                    </Button>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="mt-2 space-y-2 p-3 border rounded-lg">
                    <div className="space-y-2">
                      <Label className="text-xs font-semibold">{t("noteDialog.category")}</Label>
                      <div className="flex flex-wrap gap-2">
                        {categoryDropdownOptions.map(option => (
                          <Badge
                            key={option.value}
                            variant={filterCategory.includes(option.value) ? "default" : "outline"}
                            className="cursor-pointer"
                            onClick={() => {
                              setFilterCategory(prev =>
                                prev.includes(option.value)
                                  ? prev.filter(c => c !== option.value)
                                  : [...prev, option.value]
                              );
                            }}
                          >
                            {option.label}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    {(filterCategory.length > 0 || filterSeverity.length > 0) && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setFilterCategory([]);
                          setFilterSeverity([]);
                        }}
                        className="w-full"
                      >
                        {t("noteDialog.clearFilters")}
                      </Button>
                    )}
                  </CollapsibleContent>
                </Collapsible>
              </div>

              <Accordion type="multiple" className="w-full">
                {Object.entries(groupedNotes).map(([date, notes]) => (
                  <AccordionItem key={date} value={date}>
                    <AccordionTrigger>
                      <div className="flex items-center gap-2">
                        <span>{date}</span>
                        <Badge variant="secondary">{notes.length} {t("noteDialog.notes")}</Badge>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent>
                      <div className="space-y-3">
                        {notes.map(note => (
                          <div key={note.id} className="border rounded-lg p-3 space-y-2">
                            {editingNoteId === note.id ? (
                              <div className="space-y-3">
                                <div className="space-y-2">
                                  <Label className="text-xs">{t("noteDialog.student")}</Label>
                                  <Select value={editStudentId} onValueChange={setEditStudentId}>
                                    <SelectTrigger className="h-8">
                                      <SelectValue placeholder={t("noteDialog.selectStudent")} />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {students.map(student => (
                                        <SelectItem key={student.id} value={student.id}>
                                          {student.name}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </div>

                                <div className="space-y-2">
                                  <Label className="text-xs">{t("noteDialog.category")}</Label>
                                  <Select value={editCategory} onValueChange={setEditCategory}>
                                    <SelectTrigger className="h-8">
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {categoryDropdownOptions.map(option => (
                                        <SelectItem key={option.value} value={option.value}>
                                          {option.label}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </div>

                                <div className="space-y-2">
                                  <Label className="text-xs">{t("noteDialog.noteText")}</Label>
                                  <Textarea
                                    value={editNoteText}
                                    onChange={(e) => setEditNoteText(e.target.value)}
                                    rows={2}
                                    className="text-sm"
                                  />
                                </div>

                                <div className="flex gap-2">
                                  <Button size="sm" onClick={handleUpdateNote}>
                                    {t("noteDialog.saveChanges")}
                                  </Button>
                                  <Button size="sm" variant="outline" onClick={handleCancelEdit}>
                                    {t("common.cancel")}
                                  </Button>
                                </div>
                              </div>
                            ) : (
                              <>
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <Badge variant="outline">{getCategoryLabel(note.category)}</Badge>
                                  </div>
                                  <div className="flex gap-1">
                                    <Button
                                      size="icon"
                                      variant="ghost"
                                      onClick={() => handleEditNote(note)}
                                      className="h-7 w-7"
                                    >
                                      <Pencil className="h-3.5 w-3.5" />
                                    </Button>
                                    <Button
                                      size="icon"
                                      variant="ghost"
                                      onClick={() => handleDeleteClick(note.id)}
                                      className="h-7 w-7"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </Button>
                                  </div>
                                </div>

                                {note.note_text && (
                                  <p className="text-sm">{note.note_text}</p>
                                )}

                                {note.audio_url && (
                                  <audio controls className="w-full h-8" src={note.audio_url} />
                                )}

                                <p className="text-xs text-muted-foreground">
                                  {format(new Date(note.created_at), "PPp")}
                                </p>
                              </>
                            )}
                          </div>
                        ))}
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("noteDialog.deleteNote")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("noteDialog.deleteNoteDesc")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmDelete}>{t("common.delete")}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
