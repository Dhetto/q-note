import { useOutletContext } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { BookOpen } from "lucide-react";
import type { TeacherSession } from "@/hooks/useTeacherSession";
import { useCurriculum } from "@/hooks/useCurriculum";
import { getCurriculumEntityDisplayName } from "@/services/curriculumService";

export default function TeacherModules() {
  useOutletContext<TeacherSession>();
  const { hierarchy, isLoading } = useCurriculum();

  if (isLoading) {
    return <div className="space-y-4"><Skeleton className="h-8 w-48" /><Skeleton className="h-64" /></div>;
  }

  const totalTopics = hierarchy.flatMap((program) =>
    program.levels.flatMap((level) =>
      level.modules.flatMap((module) => module.topics.filter((topic) => topic.is_published !== false)),
    ),
  ).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Teaching Topics</h1>
        <p className="text-muted-foreground mt-1">{totalTopics} curriculum topics in the normalized hierarchy</p>
      </div>

      {hierarchy.length === 0 ? (
        <Card className="rounded-2xl border-border/60">
          <CardContent className="py-16 text-center text-muted-foreground">
            <BookOpen className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p>No curriculum available.</p>
          </CardContent>
        </Card>
      ) : (
        hierarchy.map((program) => (
          <Card key={program.id} className="rounded-2xl border-border/60">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-primary" />
                {getCurriculumEntityDisplayName(program)}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {program.levels.map((level) => (
                <div key={level.id} className="rounded-xl border p-4 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-medium">Level {level.level_code}</p>
                    <Badge variant="outline">{level.modules.length} module{level.modules.length === 1 ? "" : "s"}</Badge>
                  </div>
                  {level.modules.map((module) => (
                    <div key={module.id} className="rounded-lg bg-muted/30 p-3 space-y-2">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{getCurriculumEntityDisplayName(module)}</span>
                      </div>
                      <div className="space-y-2">
                        {module.topics.length === 0 ? (
                          <p className="text-sm text-muted-foreground">No topics yet.</p>
                        ) : (
                          module.topics.map((topic) => (
                            <div key={topic.id} className="rounded-md bg-background p-3 border">
                              <p className="font-medium text-sm">{getCurriculumEntityDisplayName(topic)}</p>
                              <p className="text-xs text-muted-foreground">
                                {topic.key || "No key"}
                              </p>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
