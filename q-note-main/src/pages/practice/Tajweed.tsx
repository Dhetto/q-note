import { Link } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BookMarked } from "lucide-react";
import { useTranslation } from "react-i18next";

export default function Tajweed() {
  const { t } = useTranslation();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">{t("practice.tajweedTitle")}</h1>
        <p className="text-muted-foreground mt-2">{t("practice.tajweedDesc")}</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader>
            <div className="flex items-center gap-3">
              <BookMarked className="h-8 w-8 text-green-500" />
              <CardTitle>{t("practice.tajweedRules")}</CardTitle>
            </div>
            <CardDescription>{t("practice.tajweedRulesDesc")}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild className="w-full">
              <Link to="/practice/tajweed/rules">{t("practice.viewRules")}</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
