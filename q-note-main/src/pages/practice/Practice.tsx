import { Link } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BookOpen, FileText, BookMarked, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { StudentSelector } from "@/components/StudentSelector";
import { useStudent } from "@/contexts/StudentContext";
import { useTranslation } from "react-i18next";

export default function Practice() {
  const { selectedStudent } = useStudent();
  const { t } = useTranslation();

  const practiceModules = [
    {
      title: t("nav.hurfMakhraj"),
      description: t("practice.hurfMakhrajDesc"),
      icon: BookOpen,
      path: "/practice/hurf-makhraj",
      color: "text-blue-500",
    },
    {
      title: t("nav.tajweed"),
      description: t("practice.tajweedDesc"),
      icon: FileText,
      path: "/practice/tajweed",
      color: "text-green-500",
    },
    {
      title: t("nav.tahfidz"),
      description: t("practice.tahfidzDesc"),
      icon: BookMarked,
      path: "/practice/tahfidz",
      color: "text-purple-500",
    },
  ];

  return (
    <div className="space-y-6">
      <Card className="border-2 border-primary/20 bg-primary/5">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Users className="h-5 w-5" />
            {t("practice.practiceSession")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <Label>{t("practice.selectStudent")}</Label>
            <StudentSelector />
            {selectedStudent && (
              <p className="text-sm text-muted-foreground">
                {t("practice.currentlyTeaching")} <strong>{selectedStudent.name}</strong>
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      <div>
        <h1 className="text-3xl font-bold tracking-tight">{t("practice.title")}</h1>
        <p className="text-muted-foreground mt-2">{t("practice.chooseMode")}</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {practiceModules.map((module) => {
          const Icon = module.icon;
          return (
            <Card key={module.path} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <Icon className={`h-8 w-8 ${module.color}`} />
                  <CardTitle>{module.title}</CardTitle>
                </div>
                <CardDescription>{module.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <Button asChild className="w-full">
                  <Link to={module.path}>{t("practice.startPractice")}</Link>
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
