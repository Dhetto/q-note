import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, BookOpen, AlertCircle, Calendar } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { StudentSelector } from "@/components/StudentSelector";
import { TeacherSelector } from "@/components/TeacherSelector";
import { BookSelector } from "@/components/BookSelector";
import { EndPracticeSection } from "@/components/EndPracticeSection";
import { useStudent } from "@/contexts/StudentContext";
import { useTeacher } from "@/contexts/TeacherContext";
import { usePractice } from "@/contexts/PracticeContext";
import { useLetterNotes } from "@/hooks/useLetterNotes";
import { LetterNotesList } from "@/components/LetterNotesList";
import { useStudents } from "@/hooks/useStudents";
import { Book } from "@/hooks/useBooks";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { noteService } from "@/services/noteService";
import { SessionNotesSpeedTool } from "@/components/teaching/SessionNotesSpeedTool";

const arabicLetters = [
  { arabic: "ا", transliteration: "a", name: "Alif" },
  { arabic: "ب", transliteration: "b", name: "Ba" },
  { arabic: "ت", transliteration: "t", name: "Ta" },
  { arabic: "ث", transliteration: "th", name: "Tha" },
  { arabic: "ج", transliteration: "j", name: "Jim" },
  { arabic: "ح", transliteration: "h", name: "Ha" },
  { arabic: "خ", transliteration: "kh", name: "Kha" },
  { arabic: "د", transliteration: "d", name: "Dal" },
  { arabic: "ذ", transliteration: "dh", name: "Dhal" },
  { arabic: "ر", transliteration: "r", name: "Ra" },
  { arabic: "ز", transliteration: "z", name: "Zay" },
  { arabic: "س", transliteration: "s", name: "Sin" },
  { arabic: "ش", transliteration: "sh", name: "Shin" },
  { arabic: "ص", transliteration: "s", name: "Sad" },
  { arabic: "ض", transliteration: "d", name: "Dad" },
  { arabic: "ط", transliteration: "t", name: "Ta" },
  { arabic: "ظ", transliteration: "z", name: "Zha" },
  { arabic: "ع", transliteration: "'", name: "Ain" },
  { arabic: "غ", transliteration: "gh", name: "Ghain" },
  { arabic: "ف", transliteration: "f", name: "Fa" },
  { arabic: "ق", transliteration: "q", name: "Qaf" },
  { arabic: "ك", transliteration: "k", name: "Kaf" },
  { arabic: "ل", transliteration: "l", name: "Lam" },
  { arabic: "م", transliteration: "m", name: "Mim" },
  { arabic: "ن", transliteration: "n", name: "Nun" },
  { arabic: "ه", transliteration: "h", name: "Ha" },
  { arabic: "و", transliteration: "w", name: "Waw" },
  { arabic: "ي", transliteration: "y", name: "Ya" },
];

export default function HurfMakhraj() {
  const { selectedStudent, setSelectedStudent } = useStudent();
  const { selectedTeacher } = useTeacher();
  const { practiceDate, setPracticeDate } = usePractice();
  const { students } = useStudents();
  const { notes, createNote, updateNote, deleteNote, hasNotes } = useLetterNotes();
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const activeModuleKey = selectedBook?.module_key || "letter_recognition";
  const activeCorrectionLevel = noteService.getCorrectionLevelForModule(activeModuleKey).data ?? 1;

  // Validate selected student and auto-select if needed
  useEffect(() => {
    if (students.length === 0) {
      // No students available, clear selection
      if (selectedStudent) {
        setSelectedStudent(null);
      }
      return;
    }

    // Check if selected student exists in current student list
    const studentExists = selectedStudent && students.some(s => s.id === selectedStudent.id);
    
    if (!studentExists) {
      // Selected student doesn't exist anymore (stale localStorage), select first available
      setSelectedStudent(students[0]);
    }
  }, [selectedStudent, students, setSelectedStudent]);

  const handleUpdateNote = (id: string, data: { note_text: string; category: string; subcategory?: string; severity: string; student_id?: string }) => {
    updateNote({
      id,
      ...data,
    });
  };

  // Filter notes for selected student
  const studentNotes = selectedStudent 
    ? notes.filter(note => note.student_id === selectedStudent.id)
    : [];

  // Debug logging
  console.log("🔍 Debug Info:", {
    totalNotes: notes.length,
    selectedStudent: selectedStudent,
    studentNotes: studentNotes.length,
    allNotes: notes,
    filteredNotes: studentNotes
  });

  return (
    <div className="space-y-6">
      {/* Practice Session */}
      <Card className="border-2 border-primary/20 bg-primary/5">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Users className="h-5 w-5" />
            Practice Session
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Practice Date
              </Label>
              <Input
                type="date"
                value={practiceDate}
                onChange={(e) => setPracticeDate(e.target.value)}
              />
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Select Teacher</Label>
                <TeacherSelector />
              </div>
              <div className="space-y-2">
                <Label>Select Student</Label>
                <StudentSelector />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Select Book (optional)</Label>
              <BookSelector 
                selectedBook={selectedBook}
                onSelectBook={setSelectedBook}
              />
            </div>

            {(selectedTeacher || selectedStudent || selectedBook) && (
              <div className="text-sm text-muted-foreground space-y-1">
                {selectedTeacher && (
                  <p>Teacher: <strong>{selectedTeacher.name}</strong></p>
                )}
                {selectedStudent && (
                  <p>Student: <strong>{selectedStudent.name}</strong></p>
                )}
                {selectedBook && (
                  <p>Book: <strong>{selectedBook.title}</strong></p>
                )}
              </div>
            )}

            <EndPracticeSection
              selectedStudent={selectedStudent}
              selectedTeacher={selectedTeacher}
              selectedBook={selectedBook}
              practiceDate={practiceDate}
            />
          </div>
        </CardContent>
      </Card>

      {/* Main Section */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Hurf & Makhraj Practice</h1>
        <p className="text-muted-foreground mt-2">
          Select an Arabic letter below to view its makhraj and record notes
        </p>
      </div>

      {/* Letter Grid */}
      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-7 gap-4">
        {arabicLetters.map((letter) => (
          <Card
            key={letter.arabic}
            className="relative cursor-pointer hover:shadow-lg hover:scale-105 transition-all duration-200 hover:border-primary/50"
            onClick={() => {
              if (!selectedStudent) return;
              const element = document.getElementById("practice-speed-tool");
              element?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
          >
            <CardContent className="p-6 flex flex-col items-center justify-center gap-2">
              {hasNotes(letter.arabic) && (
                <BookOpen className="absolute top-2 right-2 h-4 w-4 text-primary" />
              )}
              <div className="text-5xl font-arabic">{letter.arabic}</div>
              <div className="text-sm text-muted-foreground">{letter.transliteration}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Notes List */}
      {!selectedStudent ? (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>No Student Selected</AlertTitle>
          <AlertDescription>
            Please select a student above to view and add notes for their letter practice.
          </AlertDescription>
        </Alert>
      ) : (
        <div className="space-y-6">
          {studentNotes.length === 0 ? (
            <Alert>
              <BookOpen className="h-4 w-4" />
              <AlertTitle>No Notes Yet</AlertTitle>
              <AlertDescription>
                No notes recorded for <strong>{selectedStudent.name}</strong> yet. Tap a letter below to add the first note.
              </AlertDescription>
            </Alert>
          ) : null}

          <div id="practice-speed-tool">
            <SessionNotesSpeedTool
              sessionTitle={selectedBook ? `${selectedBook.title} Practice` : "Hurf & Makhraj Practice"}
              studentLabel={selectedStudent.name}
              letters={arabicLetters}
              moduleKey={activeModuleKey}
              correctionLevel={activeCorrectionLevel}
              existingNotes={studentNotes}
              onAddNote={async ({ letter_text, category, mistake_type, detail, audioBlob }) => {
                const response = await noteService.createLetterNote({
                  letter: letter_text || "GENERAL",
                  note_text: detail ? `${mistake_type}\n${detail}` : mistake_type,
                  audio_blob: audioBlob || undefined,
                  category,
                  severity: "medium",
                  practice_date: practiceDate,
                  teacher_id: selectedTeacher?.id,
                  student_id: selectedStudent.id,
                });

                if (response.error) {
                  throw new Error(response.error);
                }

                return response.data as { id?: string | null };
              }}
              onUndoNote={async (id) => {
                const response = await noteService.deleteLetterNote(id);
                if (response.error) {
                  throw new Error(response.error);
                }
              }}
            />
          </div>

          <LetterNotesList
            notes={studentNotes}
            onDeleteNote={deleteNote}
            onEditNote={() => {}}
          />
        </div>
      )}
    </div>
  );
}
