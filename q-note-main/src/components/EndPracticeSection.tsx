import { useState } from "react";
import { CheckCircle2, Save, ChevronDown } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useReadingProgress } from "@/hooks/useReadingProgress";
import { Student } from "@/contexts/StudentContext";
import { Teacher } from "@/contexts/TeacherContext";
import { Book } from "@/hooks/useBooks";
import { useTranslation } from "react-i18next";

interface EndPracticeSectionProps {
  selectedStudent: Student | null;
  selectedTeacher: Teacher | null;
  selectedBook: Book | null;
  practiceDate: string;
}

export const EndPracticeSection = ({
  selectedStudent,
  selectedTeacher,
  selectedBook,
  practiceDate,
}: EndPracticeSectionProps) => {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [lastChapter, setLastChapter] = useState("");
  const [lastPage, setLastPage] = useState("");
  const [remarks, setRemarks] = useState("");
  const { createProgress } = useReadingProgress();

  const handleSave = async () => {
    if (!selectedStudent) {
      return;
    }

    await createProgress({
      student_id: selectedStudent.id,
      teacher_id: selectedTeacher?.id || null,
      book_id: selectedBook?.id || null,
      practice_date: practiceDate,
      last_chapter_read: lastChapter || null,
      last_page_read: lastPage ? parseInt(lastPage) : null,
      remarks: remarks || null,
    });

    // Clear form and close
    setLastChapter("");
    setLastPage("");
    setRemarks("");
    setIsOpen(false);
  };

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen} className="space-y-4">
      <CollapsibleTrigger asChild>
        <Button
          variant="default"
          className="w-full justify-between"
          disabled={!selectedStudent}
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5" />
            {isOpen ? t("practice.recordingProgress") : t("practice.endPractice")}
          </span>
          <ChevronDown className={`h-5 w-5 transition-transform ${isOpen ? "rotate-180" : ""}`} />
        </Button>
      </CollapsibleTrigger>

      <CollapsibleContent className="animate-in slide-in-from-top-2 duration-300">
        <div className="space-y-4 pt-2">
          {!selectedStudent && (
            <Alert>
              <AlertDescription>
                {t("practice.selectStudentBeforeProgress")}
              </AlertDescription>
            </Alert>
          )}

          {selectedStudent && (
            <>
              <div className="space-y-2">
                <Label htmlFor="lastChapter">{t("practice.lastChapterReadOptional")}</Label>
                <Input
                  id="lastChapter"
                  placeholder={t("practice.lastChapterPlaceholder")}
                  value={lastChapter}
                  onChange={(e) => setLastChapter(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="lastPage">{t("practice.lastPageReadOptional")}</Label>
                <Input
                  id="lastPage"
                  type="number"
                  min="1"
                  placeholder={t("practice.lastPagePlaceholder")}
                  value={lastPage}
                  onChange={(e) => setLastPage(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="remarks">{t("practice.remarksOptional")}</Label>
                <Textarea
                  id="remarks"
                  className="min-h-[100px]"
                  placeholder={t("practice.remarksPlaceholder")}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                />
              </div>

              <div className="flex gap-2 pt-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setIsOpen(false)}
                >
                  {t("common.cancel")}
                </Button>
                <Button
                  variant="default"
                  className="flex-1"
                  onClick={handleSave}
                >
                  <Save className="h-4 w-4 mr-2" />
                  {t("practice.saveProgress")}
                </Button>
              </div>
            </>
          )}
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
};
