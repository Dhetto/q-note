import { Link } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Target, Calendar, ScrollText } from "lucide-react";
import { useTranslation } from "react-i18next";

export default function Report() {
  const { t } = useTranslation();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">{t("report.title")}</h1>
        <p className="text-muted-foreground mt-2">{t("report.description")}</p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader>
            <div className="flex items-center gap-3">
              <Target className="h-8 w-8 text-blue-500" />
              <CardTitle>{t("report.byPracticeModeCard")}</CardTitle>
            </div>
            <CardDescription>{t("report.byPracticeModeCardDesc")}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild className="w-full">
              <Link to="/reports/by-practice-mode">{t("common.viewReport")}</Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader>
            <div className="flex items-center gap-3">
              <Calendar className="h-8 w-8 text-green-500" />
              <CardTitle>{t("report.byDateCard")}</CardTitle>
            </div>
            <CardDescription>{t("report.byDateCardDesc")}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild className="w-full">
              <Link to="/reports/by-date">{t("common.viewReport")}</Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader>
            <div className="flex items-center gap-3">
              <ScrollText className="h-8 w-8 text-purple-500" />
              <CardTitle>{t("report.notesSummaryCard")}</CardTitle>
            </div>
            <CardDescription>{t("report.notesSummaryCardDesc")}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild className="w-full">
              <Link to="/reports/notes-summary">{t("common.viewReport")}</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
