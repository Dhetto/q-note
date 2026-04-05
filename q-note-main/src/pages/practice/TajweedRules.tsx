import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function TajweedRules() {
  const { t } = useTranslation();

  const rules = [
    { slug: "law-of-hurf-jeem", title: t("tajweed.rules.lawOfHurfJeem"), emoji: "📚" },
    { slug: "law-of-hurf-meem", title: t("tajweed.rules.lawOfHurfMeem"), emoji: "📗" },
    { slug: "law-of-mad", title: t("tajweed.rules.lawOfMad"), emoji: "📘" },
    { slug: "law-of-waqf", title: t("tajweed.rules.lawOfWaqf"), emoji: "📙" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">{t("tajweed.rules.title")}</h1>
        <p className="mt-2 text-muted-foreground">{t("tajweed.rules.description")}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {rules.map((rule) => (
          <Card key={rule.slug} className="transition-shadow hover:shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <span className="text-2xl">{rule.emoji}</span>
                {rule.title}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Button asChild className="w-full">
                <Link to={`/practice/tajweed/rules/${rule.slug}`}>{t("tajweed.rules.learnRule")}</Link>
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
