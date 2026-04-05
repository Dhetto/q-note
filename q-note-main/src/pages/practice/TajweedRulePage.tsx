import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowLeft } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function TajweedRulePage() {
  const { ruleSlug } = useParams();
  const { t } = useTranslation();

  const ruleContent: Record<string, { title: string; description: string; examples: string[] }> = {
    "law-of-hurf-jeem": {
      title: t("tajweed.rules.lawOfHurfJeem"),
      description: t("tajweed.ruleContent.jeem.description"),
      examples: [
        t("tajweed.ruleContent.jeem.example1"),
        t("tajweed.ruleContent.jeem.example2"),
        t("tajweed.ruleContent.jeem.example3"),
      ],
    },
    "law-of-hurf-meem": {
      title: t("tajweed.rules.lawOfHurfMeem"),
      description: t("tajweed.ruleContent.meem.description"),
      examples: [
        t("tajweed.ruleContent.meem.example1"),
        t("tajweed.ruleContent.meem.example2"),
        t("tajweed.ruleContent.meem.example3"),
      ],
    },
    "law-of-mad": {
      title: t("tajweed.rules.lawOfMad"),
      description: t("tajweed.ruleContent.mad.description"),
      examples: [
        t("tajweed.ruleContent.mad.example1"),
        t("tajweed.ruleContent.mad.example2"),
        t("tajweed.ruleContent.mad.example3"),
      ],
    },
    "law-of-waqf": {
      title: t("tajweed.rules.lawOfWaqf"),
      description: t("tajweed.ruleContent.waqf.description"),
      examples: [
        t("tajweed.ruleContent.waqf.example1"),
        t("tajweed.ruleContent.waqf.example2"),
        t("tajweed.ruleContent.waqf.example3"),
      ],
    },
  };

  const rule = ruleContent[ruleSlug || ""] || {
    title: t("tajweed.ruleNotFoundTitle"),
    description: t("tajweed.ruleNotFoundDescription"),
    examples: [],
  };

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost">
        <Link to="/practice/tajweed/rules">
          <ArrowLeft className="mr-2 h-4 w-4" />
          {t("tajweed.backToRules")}
        </Link>
      </Button>

      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">{rule.title}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <h3 className="mb-2 font-semibold">{t("tajweed.descriptionLabel")}</h3>
            <p className="text-muted-foreground">{rule.description}</p>
          </div>

          {rule.examples.length > 0 && (
            <div>
              <h3 className="mb-3 font-semibold">{t("tajweed.examplesLabel")}</h3>
              <div className="space-y-2">
                {rule.examples.map((example, index) => (
                  <div key={index} className="rounded-lg bg-muted p-3">
                    <p className="text-lg font-arabic">{example}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="pt-4">
            <Button className="w-full">{t("tajweed.startPracticeSession")}</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
