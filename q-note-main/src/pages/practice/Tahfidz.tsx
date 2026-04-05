import { SurahList } from "@/components/SurahList";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users } from "lucide-react";
import { Label } from "@/components/ui/label";
import { StudentSelector } from "@/components/StudentSelector";
import { TeacherSelector } from "@/components/TeacherSelector";
import { useStudent } from "@/contexts/StudentContext";
import { useTeacher } from "@/contexts/TeacherContext";
import { usePractice } from "@/contexts/PracticeContext";
import { useTranslation } from "react-i18next";

export default function Tahfidz() {
  const { selectedStudent } = useStudent();
  const { selectedTeacher } = useTeacher();
  const { practiceDate } = usePractice();
  const { t } = useTranslation();

  const handleSelectSurah = (surahNumber: number) => {};

  return (
    <div className="space-y-4">
      <Card className="border-2 border-primary/20 bg-primary/5">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <Users className="h-5 w-5" />
              {t("practice.practiceSession")}
            </CardTitle>
            <span className="text-sm text-muted-foreground">
              {new Date(practiceDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
            </span>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>{t("practice.selectTeacher")}</Label>
                <TeacherSelector />
              </div>
              <div className="space-y-2">
                <Label>{t("practice.selectStudent")}</Label>
                <StudentSelector />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <SurahList onSelectSurah={handleSelectSurah} />
    </div>
  );
}
