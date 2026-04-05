import { useRef, useState } from "react";
import { Link, useOutletContext, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AlertTriangle, ArrowLeft, BookOpen, Lightbulb, Pause, Play, Volume2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useCurriculum } from "@/hooks/useCurriculum";
import { useStudentTopics, useTopicRelatedCorrections } from "@/hooks/useTopics";
import { getCurriculumEntityDisplayName } from "@/services/curriculumService";

interface StudentSession {
  studentId: string;
  studentName: string;
  ownerId: string;
}

export default function StudentTheoryDetail() {
  const { entryId } = useParams();
  const session = useOutletContext<StudentSession>();
  const { t } = useTranslation();
  const { data: topics = [], isLoading } = useStudentTopics(session?.studentId || null);
  const { modules } = useCurriculum();
  const entry = topics.find((topic) => topic.id === entryId);

  const { data: relatedCorrections = [] } = useTopicRelatedCorrections(
    session?.studentId || null,
    entry?.module_id || null,
    entry?.category || null,
  );

  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  const toggleAudio = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      void audioRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  const moduleLabel = entry
    ? getCurriculumEntityDisplayName(modules.find((module) => module.id === entry.module_id)) || entry.module_id
    : null;
  const topicLabel = getCurriculumEntityDisplayName(entry);

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="text-muted-foreground">{t("app.loading")}</div>
      </div>
    );
  }

  if (!entry) {
    return (
      <div className="p-4 md:p-6">
        <Link to="/student/topics">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="mr-2 h-4 w-4" />
            {t("common.back")}
          </Button>
        </Link>
        <Card className="mt-4">
          <CardContent className="py-12 text-center">
            <BookOpen className="mx-auto mb-4 h-12 w-12 text-muted-foreground/50" />
            <h3 className="text-lg font-medium">{t("theory.notFound")}</h3>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 md:p-6">
      <Link to="/student/topics">
        <Button variant="ghost" size="sm">
          <ArrowLeft className="mr-2 h-4 w-4" />
          {t("common.back")}
        </Button>
      </Link>

      <div>
        <div className="mb-2 flex flex-wrap items-center gap-2">
          {moduleLabel ? <Badge variant="secondary">{moduleLabel}</Badge> : null}
          {entry.key ? <Badge variant="outline">{entry.key}</Badge> : null}
        </div>
        <h1 className="text-2xl font-bold md:text-3xl">{topicLabel}</h1>
        <p className="mt-2 text-muted-foreground">{entry.name_id}</p>
        <p className="text-muted-foreground" dir="rtl">{entry.name_ar}</p>
      </div>

      {entry.audio_url && (
        <Card>
          <CardContent className="py-4">
            <div className="flex items-center gap-4">
              <Button variant="outline" size="icon" className="h-12 w-12 rounded-full" onClick={toggleAudio}>
                {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="ml-0.5 h-5 w-5" />}
              </Button>
              <div className="flex-1">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <Volume2 className="h-4 w-4 text-primary" />
                  {t("theory.audioRecording")}
                </div>
              </div>
              <audio ref={audioRef} src={entry.audio_url} onEnded={() => setIsPlaying(false)} />
            </div>
          </CardContent>
        </Card>
      )}

      {entry.image_url && (
        <Card className="overflow-hidden">
          <img src={entry.image_url} alt={topicLabel} className="h-auto max-h-80 w-full object-contain bg-muted" />
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-primary" />
            {t("theory.topicOverview")}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p><span className="font-medium">{t("theory.languageEnglish")}:</span> {entry.name_en}</p>
          <p><span className="font-medium">{t("theory.languageIndonesian")}:</span> {entry.name_id}</p>
          <p dir="rtl"><span className="font-medium">{t("theory.languageArabic")}:</span> {entry.name_ar}</p>
          {entry.content ? (
            <div className="rounded-lg border p-4">{entry.content}</div>
          ) : (
            <p className="text-muted-foreground">{t("theory.noDetailedContent")}</p>
          )}
        </CardContent>
      </Card>

      {entry.example ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Lightbulb className="h-5 w-5 text-warning" />
              {t("theory.fields.example")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="rounded-lg border border-warning/30 bg-warning/10 p-4">{entry.example}</div>
          </CardContent>
        </Card>
      ) : null}

      {entry.common_mistakes ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              {t("theory.fields.commonMistakes")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="rounded-lg border border-destructive/20 bg-destructive/5 p-4">{entry.common_mistakes}</div>
          </CardContent>
        </Card>
      ) : null}

      {relatedCorrections.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>{t("theory.relatedCorrections")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {relatedCorrections.map((item, index) => (
              <div key={`${item.letter_text}-${index}`} className="rounded-lg border p-3">
                <p className="font-medium">{item.letter_text}</p>
                <p className="text-sm text-muted-foreground">{item.category}</p>
                <p className="text-sm">{item.mistake_type}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
