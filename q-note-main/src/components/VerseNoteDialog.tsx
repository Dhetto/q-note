import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Mic, Square, Loader2, ChevronDown, ChevronUp, RefreshCcw } from "lucide-react";
import { AudioRecorder } from "@/utils/audioRecorder";
import { TranscriptionService } from "@/services/transcriptionService";
import { toast } from "@/hooks/use-toast";
import { useStudents } from "@/hooks/useStudents";
import { useStudent } from "@/contexts/StudentContext";

interface VerseNoteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  verseNumber: number;
  verseText: string;
  highlightedText: string;
  startOffset: number;
  endOffset: number;
  editingNote?: {
    id: string;
    note_text: string | null;
    audio_url: string | null;
    category: string;
    subcategory: string | null;
    severity: "low" | "medium" | "high";
    status: "open" | "closed";
  } | null;
  onSave: (note: {
    note_text?: string;
    audio_blob?: Blob;
    category: string;
    subcategory?: string;
    severity: "low" | "medium" | "high";
    status?: "open" | "closed";
    ayah_number: number;
    highlighted_text: string;
    start_offset: number;
    end_offset: number;
    student_id?: string;
  }) => void;
  onUpdate?: (
    noteId: string,
    note: {
      note_text: string;
      category: string;
      subcategory?: string;
      severity: "low" | "medium" | "high";
      status: "open" | "closed";
      student_id?: string;
    },
  ) => void;
}

// Category and Subcategory Options
const categoryConfig = {
  forgetting: {
    label: "Forgetting",
    subcategories: [
      { value: "blank_start", label: "Blank Start" },
      { value: "blank_mid", label: "Blank Mid" },
      { value: "missed_word", label: "Missed Word" },
      { value: "mixed_up", label: "Mixed Up" },
    ],
  },
  reading: {
    label: "Reading",
    subcategories: [
      { value: "letters", label: "Letters" },
      { value: "makhraj", label: "Makhraj" },
      { value: "tajweed", label: "Tajweed" },
    ],
  },
};

export const VerseNoteDialog = ({
  open,
  onOpenChange,
  verseNumber,
  verseText,
  highlightedText,
  startOffset,
  endOffset,
  editingNote,
  onSave,
  onUpdate,
}: VerseNoteDialogProps) => {
  const [noteText, setNoteText] = useState("");
  const [category, setCategory] = useState<"forgetting" | "reading">("forgetting");
  const [subcategory, setSubcategory] = useState("blank_start");
  const [severity, setSeverity] = useState<"low" | "medium" | "high">("medium");
  const [status, setStatus] = useState<"open" | "closed">("open");
  const [selectedStudentId, setSelectedStudentId] = useState<string>("");

  const { students } = useStudents();
  const { selectedStudent } = useStudent();

  // Verse Preview State
  const [showVersePreview, setShowVersePreview] = useState(false);
  const [isReHighlighting, setIsReHighlighting] = useState(false);
  const [currentHighlightedText, setCurrentHighlightedText] = useState(highlightedText);
  const [currentStartOffset, setCurrentStartOffset] = useState(startOffset);
  const [currentEndOffset, setCurrentEndOffset] = useState(endOffset);

  // Details Collapsible State
  const [isDetailsExpanded, setIsDetailsExpanded] = useState(false);

  // Audio State
  const [storeAudio, setStoreAudio] = useState(false);
  const [transcribeAudio, setTranscribeAudio] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [transcriptionPreview, setTranscriptionPreview] = useState<string | null>(null);

  const [recorder] = useState(() => new AudioRecorder());
  const [transcriptionService] = useState(() => new TranscriptionService());

  useEffect(() => {
    if (open) {
      // Reset highlight state when dialog opens
      setCurrentHighlightedText(highlightedText);
      setCurrentStartOffset(startOffset);
      setCurrentEndOffset(endOffset);
      setShowVersePreview(false);
      setIsReHighlighting(false);

      if (editingNote) {
        // Pre-populate fields for editing
        setNoteText(editingNote.note_text || "");
        const editCategory =
          editingNote.category === "forgetting" || editingNote.category === "reading"
            ? editingNote.category
            : "forgetting";
        setCategory(editCategory);
        setSubcategory(editingNote.subcategory || (editCategory === "forgetting" ? "blank_start" : "letters"));
        setSeverity(editingNote.severity);
        setStatus(editingNote.status);
        setIsDetailsExpanded(true); // Auto-expand for editing
        setSelectedStudentId(selectedStudent?.id || "");
        if (editingNote.audio_url) {
          setAudioUrl(editingNote.audio_url);
        }
      } else {
        // Reset for new note
        setNoteText("");
        setCategory("forgetting");
        setSubcategory("blank_start");
        setSeverity("medium");
        setSelectedStudentId(selectedStudent?.id || "");
        setIsDetailsExpanded(false);
        setStoreAudio(false);
        setTranscribeAudio(false);
        setAudioBlob(null);
        setAudioUrl(null);
        setTranscriptionPreview(null);
      }
    }
  }, [open, editingNote, highlightedText, startOffset, endOffset]);

  // Update subcategory when category changes
  useEffect(() => {
    if (category === "forgetting") {
      setSubcategory("blank_start");
    } else if (category === "reading") {
      setSubcategory("letters");
    }
  }, [category]);

  const handleStartRecording = async () => {
    try {
      setTranscriptionPreview(null);
      await recorder.start();
      setIsRecording(true);
      toast({
        title: "Recording started",
        description: "Speak your note...",
      });
    } catch (error) {
      toast({
        title: "Recording failed",
        description: error instanceof Error ? error.message : "Failed to start recording",
        variant: "destructive",
      });
    }
  };

  const handleStopRecording = async () => {
    try {
      setIsRecording(false);
      setIsProcessing(true);

      const blob = await recorder.stop();
      setAudioBlob(blob);

      const url = URL.createObjectURL(blob);
      setAudioUrl(url);

      if (transcribeAudio) {
        try {
          const transcriptResult = await transcriptionService.transcribe(blob);
          if (transcriptResult.success && transcriptResult.data?.trim()) {
            setTranscriptionPreview(transcriptResult.data);
            toast({
              title: "Transcription complete",
              description: "Review the transcription below",
            });
          } else {
            toast({
              title: "No speech detected",
              description: "Please try recording again with clear audio",
              variant: "destructive",
            });
          }
        } catch (error) {
          toast({
            title: "Transcription failed",
            description: "You can still save the audio recording",
            variant: "destructive",
          });
        }
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to process recording",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSave = () => {
    // Validation Logic - notes and audio are now optional
    if (editingNote && onUpdate) {
      onUpdate(editingNote.id, { note_text: noteText, category, subcategory, severity, status, student_id: selectedStudentId || undefined });
      resetAndClose();
      return;
    }

    if (!selectedStudentId) {
      toast({
        title: "Student required",
        description: "Please select a student before saving this note.",
        variant: "destructive",
      });
      return;
    }

    if ((storeAudio || transcribeAudio) && !audioBlob) {
      toast({
        title: "No recording",
        description: "Please record audio or uncheck audio options",
        variant: "destructive",
      });
      return;
    }

    onSave({
      note_text: noteText.trim() || undefined,
      audio_blob: storeAudio ? audioBlob || undefined : undefined,
      category,
      subcategory,
      severity,
      status,
      ayah_number: verseNumber,
      highlighted_text: currentHighlightedText,
      start_offset: currentStartOffset,
      end_offset: currentEndOffset,
      student_id: selectedStudentId,
    });

    resetAndClose();
  };

  const handleTextSelection = () => {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return;

    const range = selection.getRangeAt(0);
    const selectedText = range.toString().trim();

    if (!selectedText) return;

    const preSelectionRange = range.cloneRange();
    const verseElement = document.getElementById("rehighlight-verse-text");

    if (verseElement) {
      preSelectionRange.selectNodeContents(verseElement);
      preSelectionRange.setEnd(range.startContainer, range.startOffset);
      const start = preSelectionRange.toString().length;
      const end = start + selectedText.length;

      setCurrentHighlightedText(selectedText);
      setCurrentStartOffset(start);
      setCurrentEndOffset(end);

      // CRITICAL: Clear browser selection immediately to allow the UI
      // to switch from "Full Verse" back to "Snippet Mode" without interference
      setTimeout(() => {
        selection.removeAllRanges();
      }, 0);
    }
  };

  const handleConfirmReHighlight = () => {
    setIsReHighlighting(false);
    toast({
      title: "Highlight updated",
      description: "The verse selection has been updated",
    });
  };

  const resetAndClose = () => {
    setNoteText("");
    setCategory("forgetting");
    setSubcategory("blank_start");
    setSeverity("medium");
    setStatus("open");
    setStoreAudio(false);
    setTranscribeAudio(false);
    setAudioBlob(null);
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
      setAudioUrl(null);
    }
    onOpenChange(false);
  };

  const handleAcceptTranscription = () => {
    if (transcriptionPreview) {
      setNoteText(transcriptionPreview);
      setTranscriptionPreview(null);
      toast({ title: "Transcription accepted", description: "You can further edit the note before saving" });
    }
  };

  const handleDiscardTranscription = () => {
    setTranscriptionPreview(null);
    toast({ title: "Transcription discarded", description: "You can record again or enter text manually" });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[540px] p-0 max-h-[90vh] flex flex-col gap-0 overflow-hidden">
        <DialogHeader className="flex-shrink-0 px-6 pt-5 pb-3">
          <DialogTitle className="text-xl font-semibold">{editingNote ? `Edit Note` : `Add New Note`}</DialogTitle>
        </DialogHeader>

        <ScrollArea className="flex-1 px-6">
          <div className="space-y-4 pb-4">
            {/* Verse Preview Section (Optional, Collapsible) */}
            <div className="border rounded-lg bg-card overflow-hidden">
              <button
                type="button"
                onClick={() => setShowVersePreview(!showVersePreview)}
                className="w-full flex items-center justify-between p-3 bg-muted/30 hover:bg-muted/50 transition-colors text-sm font-medium"
              >
                <span className="text-muted-foreground">
                  {showVersePreview ? "Hide Verse Preview" : "Show Verse Preview (Optional)"}
                </span>
                {showVersePreview ? (
                  <ChevronUp className="h-4 w-4 text-muted-foreground" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                )}
              </button>

              {showVersePreview && (
                <div className="p-4 space-y-3 border-t bg-background">
                  {!isReHighlighting ? (
                    <>
                      {/* Preview with Selected Portion Only */}
                      <div
                        className="font-arabic text-4xl leading-relaxed p-5 bg-emerald-50/80 rounded-lg text-center"
                        dir="rtl"
                      >
                        {currentHighlightedText}
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setIsReHighlighting(true);
                          // FIX: Clear offsets immediately so user sees full text to select from
                          setCurrentStartOffset(0);
                          setCurrentEndOffset(0);
                        }}
                        className="w-full"
                      >
                        Re-Select / Re-Highlight
                      </Button>
                    </>
                  ) : (
                    <>
                      {/* Re-Highlighting Mode */}
                      {/* Re-Highlighting Mode */}
                      <div className="space-y-3">
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                          <p className="text-sm font-medium text-blue-900">
                            Drag to select the portion you want to highlight:
                          </p>
                        </div>

                        <div
                          id="rehighlight-verse-text"
                          className={`font-arabic text-3xl leading-relaxed p-4 bg-muted/20 rounded-lg text-right select-text border-2 border-dashed border-blue-300 whitespace-pre-wrap transition-all ${
                            // If we have a selection (endOffset > 0), show pointer to indicate it's clickable (to reset)
                            currentEndOffset > 0 ? "cursor-pointer hover:bg-muted/30" : "cursor-text"
                          }`}
                          dir="rtl"
                          // SELECTION HANDLER: Only active when showing FULL VERSE (offsets are 0)
                          onMouseUp={currentEndOffset === 0 ? handleTextSelection : undefined}
                          onTouchEnd={currentEndOffset === 0 ? handleTextSelection : undefined}
                          // RESET HANDLER: Clicking the snippet resets offsets to 0, revealing the full verse
                          onClick={() => {
                            if (currentEndOffset > 0) {
                              setCurrentStartOffset(0);
                              setCurrentEndOffset(0);
                            }
                          }}
                        >
                          {currentEndOffset > 0 ? (
                            /* MODE 1: SNIPPET VIEW (Default) */
                            /* User clicks this to reveal full verse */
                            <div className="flex flex-col items-center justify-center gap-2 animate-in zoom-in-95 duration-200">
                              <div className="relative group pointer-events-none">
                                <span className="font-arabic text-4xl leading-relaxed bg-yellow-200/80 dark:bg-yellow-800/80 text-foreground rounded-lg px-4 py-2 shadow-sm font-semibold box-decoration-clone text-center inline-block">
                                  {/* We use currentHighlightedText directly to ensure we display exactly what is saved */}
                                  {currentHighlightedText || verseText.substring(currentStartOffset, currentEndOffset)}
                                </span>
                              </div>
                              <span className="text-[10px] text-muted-foreground uppercase tracking-widest font-sans">
                                Tap to edit selection
                              </span>
                            </div>
                          ) : (
                            /* MODE 2: FULL VERSE VIEW (Editing) */
                            /* This only appears after clicking the snippet */
                            <span className="text-foreground">{verseText}</span>
                          )}
                        </div>

                        {/* Buttons Row */}
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            onClick={handleConfirmReHighlight}
                            className="flex-1 bg-emerald-600 hover:bg-emerald-700"
                            // Only enable if a NEW valid selection has been made
                            disabled={
                              !currentHighlightedText ||
                              (currentStartOffset === startOffset && currentEndOffset === endOffset)
                            }
                          >
                            Confirm Selection
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => {
                              setIsReHighlighting(false);
                              setCurrentHighlightedText(highlightedText);
                              setCurrentStartOffset(startOffset);
                              setCurrentEndOffset(endOffset);
                            }}
                            className="flex-1"
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Student Selector */}
            <div className="space-y-2">
              <Label className="text-sm font-medium">Student</Label>
              <Select value={selectedStudentId} onValueChange={setSelectedStudentId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select student" />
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

            {/* Category Tabs */}
            <div className="space-y-3">
              <Label className="text-sm font-medium">Category</Label>
              <Tabs
                value={category}
                onValueChange={(v) => setCategory(v as "forgetting" | "reading")}
                className="w-full"
              >
                <TabsList className="grid w-full grid-cols-2 h-10">
                  <TabsTrigger value="forgetting" className="text-sm">
                    {categoryConfig.forgetting.label}
                  </TabsTrigger>
                  <TabsTrigger value="reading" className="text-sm">
                    {categoryConfig.reading.label}
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="forgetting" className="mt-3">
                  <RadioGroup value={subcategory} onValueChange={setSubcategory} className="grid grid-cols-2 gap-3">
                    {categoryConfig.forgetting.subcategories.map((sub) => (
                      <label
                        key={sub.value}
                        htmlFor={`sub-${sub.value}`}
                        className={`flex items-center space-x-2 border-2 rounded-lg p-3 cursor-pointer transition-all hover:bg-muted/50 ${
                          subcategory === sub.value ? "border-primary bg-primary/5" : "border-border"
                        }`}
                      >
                        <RadioGroupItem value={sub.value} id={`sub-${sub.value}`} />
                        <span className="font-medium text-sm">{sub.label}</span>
                      </label>
                    ))}
                  </RadioGroup>
                </TabsContent>

                <TabsContent value="reading" className="mt-3">
                  <RadioGroup value={subcategory} onValueChange={setSubcategory} className="grid grid-cols-2 gap-3">
                    {categoryConfig.reading.subcategories.map((sub) => (
                      <label
                        key={sub.value}
                        htmlFor={`sub-${sub.value}`}
                        className={`flex items-center space-x-2 border-2 rounded-lg p-3 cursor-pointer transition-all hover:bg-muted/50 ${
                          subcategory === sub.value ? "border-primary bg-primary/5" : "border-border"
                        }`}
                      >
                        <RadioGroupItem value={sub.value} id={`sub-${sub.value}`} />
                        <span className="font-medium text-sm">{sub.label}</span>
                      </label>
                    ))}
                  </RadioGroup>
                </TabsContent>
              </Tabs>
            </div>
            {/* Collapsible Details Section */}
            <div className="border rounded-lg bg-card overflow-hidden">
              <button
                type="button"
                onClick={() => setIsDetailsExpanded(!isDetailsExpanded)}
                className="w-full flex items-center justify-between p-3 bg-muted/30 hover:bg-muted/50 transition-colors text-sm font-medium"
              >
                <span className="flex items-center gap-2 text-muted-foreground">
                  {isDetailsExpanded ? "Hide Other Details" : "Other Details (Optional)"}
                </span>
                {isDetailsExpanded ? (
                  <ChevronUp className="h-4 w-4 text-muted-foreground" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                )}
              </button>

              {isDetailsExpanded && (
                <div className="p-4 space-y-4 border-t bg-background animate-in slide-in-from-top-2 duration-200">
                  {/* Severity Selection */}
                  <div className="space-y-3">
                    <Label className="font-medium">Severity</Label>
                    <RadioGroup
                      value={severity}
                      onValueChange={(v) => setSeverity(v as "low" | "medium" | "high")}
                      className="flex flex-wrap gap-3"
                    >
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="low" id="severity-low" />
                        <Label htmlFor="severity-low" className="cursor-pointer font-normal">
                          Low
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="medium" id="severity-medium" />
                        <Label htmlFor="severity-medium" className="cursor-pointer font-normal">
                          Medium
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="high" id="severity-high" />
                        <Label htmlFor="severity-high" className="cursor-pointer font-normal">
                          High
                        </Label>
                      </div>
                    </RadioGroup>
                  </div>

                  {/* Status Selection */}
                  <div className="space-y-3">
                    <Label className="font-medium">Status</Label>
                    <RadioGroup
                      value={status}
                      onValueChange={(v) => setStatus(v as "open" | "closed")}
                      className="flex flex-wrap gap-3"
                    >
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="open" id="status-open" />
                        <Label htmlFor="status-open" className="cursor-pointer font-normal">
                          Open
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="closed" id="status-closed" />
                        <Label htmlFor="status-closed" className="cursor-pointer font-normal">
                          Closed
                        </Label>
                      </div>
                    </RadioGroup>
                  </div>

                  {/* Note Details Textarea */}
                  <div className="space-y-2">
                    <Label className="font-medium">Note Details</Label>
                    <Textarea
                      placeholder="Enter note details..."
                      value={noteText}
                      onChange={(e) => setNoteText(e.target.value)}
                      className="min-h-[120px] resize-none bg-muted/20"
                    />
                  </div>

                  {/* Audio Section */}
                  <div className="space-y-3 pt-2 border-t">
                    <Label className="font-medium">Audio Options</Label>
                    <div className="flex flex-col gap-2">
                      {/* Checkboxes */}
                      <div className="flex flex-wrap gap-4 mb-2">
                        <div className="flex items-center space-x-2">
                          <Checkbox
                            id="store-audio"
                            checked={storeAudio}
                            onCheckedChange={(c) => setStoreAudio(c as boolean)}
                          />
                          <label htmlFor="store-audio" className="text-sm">
                            Store Audio
                          </label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Checkbox
                            id="transcribe-audio"
                            checked={transcribeAudio}
                            onCheckedChange={(c) => setTranscribeAudio(c as boolean)}
                          />
                          <label htmlFor="transcribe-audio" className="text-sm">
                            Transcribe
                          </label>
                        </div>
                      </div>

                      {/* Recording Controls */}
                      {!isRecording && !audioBlob && (
                        <Button type="button" onClick={handleStartRecording} variant="outline" className="w-full">
                          <Mic className="mr-2 h-4 w-4" /> Start Recording
                        </Button>
                      )}
                      {isRecording && (
                        <Button type="button" onClick={handleStopRecording} variant="destructive" className="w-full">
                          <Square className="mr-2 h-4 w-4" /> Stop Recording
                        </Button>
                      )}
                      {isProcessing && (
                        <div className="flex items-center justify-center py-2">
                          <Loader2 className="h-5 w-5 animate-spin mr-2" /> Processing...
                        </div>
                      )}
                      {audioUrl && !isRecording && !isProcessing && (
                        <div className="space-y-2">
                          <audio controls className="w-full h-8" src={audioUrl} />
                          <Button
                            type="button"
                            onClick={handleStartRecording}
                            variant="ghost"
                            size="sm"
                            className="w-full h-8 text-xs"
                          >
                            Re-record
                          </Button>
                        </div>
                      )}

                      {/* Transcription Preview */}
                      {transcriptionPreview && (
                        <div className="mt-2 p-3 bg-muted rounded text-sm space-y-2">
                          <p className="font-medium text-xs text-muted-foreground">Preview:</p>
                          <p className="italic">{transcriptionPreview}</p>
                          <div className="flex gap-2 pt-1">
                            <Button size="sm" onClick={handleAcceptTranscription} className="flex-1 h-7 text-xs">
                              Accept
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={handleDiscardTranscription}
                              className="flex-1 h-7 text-xs"
                            >
                              Discard
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </ScrollArea>

        {/* Footer Actions */}
        <div className="pt-3 flex-shrink-0">
          <Button
            onClick={handleSave}
            disabled={isRecording || isProcessing}
            className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-medium h-10"
          >
            {editingNote ? "Update Note" : "Save Note"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
