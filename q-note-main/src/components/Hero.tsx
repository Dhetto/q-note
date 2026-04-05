import { Button } from "@/components/ui/button";
import { BookOpen, Brain, TrendingUp } from "lucide-react";
import { useTranslation } from "react-i18next";

interface HeroProps {
  onNavigate: (view: "dashboard" | "surahs") => void;
}

export const Hero = ({ onNavigate }: HeroProps) => {
  const { t } = useTranslation();

  return (
    <section className="relative min-h-[600px] flex items-center justify-center overflow-hidden islamic-pattern">
      <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-accent/30 to-background" />
      
      <div className="container relative z-10 px-4 py-20 text-center">
        <div className="mx-auto max-w-3xl space-y-8">
          <div className="mx-auto h-16 w-16 rounded-2xl bg-primary flex items-center justify-center shadow-lg mb-4">
            <BookOpen className="h-8 w-8 text-primary-foreground" />
          </div>
          <h1 className="text-5xl md:text-7xl font-bold tracking-tight">
            <span className="bg-gradient-to-r from-primary via-primary/80 to-primary bg-clip-text text-transparent">
              {t("app.name")}
            </span>
          </h1>
          <p className="text-xl md:text-2xl text-muted-foreground">
            {t("app.tagline")}
          </p>
          <p className="text-base md:text-lg text-muted-foreground max-w-2xl mx-auto">
            {t("app.description")}
          </p>
          
          <div className="flex flex-wrap gap-4 justify-center pt-4">
            <Button size="lg" className="gap-2 rounded-xl h-12 px-8 font-semibold shadow-md" onClick={() => onNavigate("surahs")}>
              <BookOpen className="h-5 w-5" />
              {t("hero.startMemorizing")}
            </Button>
            <Button variant="outline" size="lg" className="gap-2 rounded-xl h-12 px-8 font-semibold" onClick={() => onNavigate("dashboard")}>
              <Brain className="h-5 w-5" />
              {t("hero.reviewProgress")}
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-12">
            {[
              { icon: BookOpen, title: t("hero.surahs114"), desc: t("hero.completeAccess") },
              { icon: Brain, title: t("hero.smartReview"), desc: t("hero.spacedRepetition") },
              { icon: TrendingUp, title: t("hero.trackProgress"), desc: t("hero.visualAnalytics") },
            ].map((feature, idx) => (
              <div key={idx} className="flex flex-col items-center gap-3 p-6 rounded-2xl bg-card/80 backdrop-blur-sm border border-border/60 shadow-sm">
                <div className="p-3 rounded-xl bg-accent">
                  <feature.icon className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-semibold text-lg text-foreground">{feature.title}</h3>
                <p className="text-sm text-muted-foreground">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
