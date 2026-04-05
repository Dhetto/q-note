import { useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { BookOpen, ChevronRight, FolderOpen, Search } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCurriculum } from "@/hooks/useCurriculum";
import { useStudentTopics } from "@/hooks/useTopics";
import { getCurriculumEntityDisplayName } from "@/services/curriculumService";
import { topicService } from "@/services/topicService";

interface StudentSession {
  studentId: string;
  studentName: string;
  ownerId: string;
}

export default function StudentTheory() {
  const session = useOutletContext<StudentSession>();
  const { t } = useTranslation();
  const { data: topics = [], isLoading } = useStudentTopics(session?.studentId || null);
  const { modules } = useCurriculum();
  const [selectedModule, setSelectedModule] = useState<string>("all");
  const [search, setSearch] = useState("");

  const topicView = topicService.buildStudentTopicView(
    topics,
    selectedModule,
    search,
    t("theory.uncategorized"),
    modules,
  ).data;

  const topicsByModule = topicView?.topicsByModule || {};
  const availableModules = topicView?.availableModules || [];
  const groupedByCategory = topicView?.groupedByCategory || {};

  const getModuleLabel = (id: string) => {
    const module = modules.find((entry) => entry.id === id);
    if (!module) return id;
    return `${getCurriculumEntityDisplayName(module)}${module.level_code ? ` • ${t("levels.levelCode")} ${module.level_code}` : ""}`;
  };

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="text-muted-foreground">{t("app.loading")}</div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold">
          <BookOpen className="h-6 w-6 text-primary" />
          {t("theory.studentTitle")}
        </h1>
        <p className="mt-1 text-muted-foreground">{t("theory.studentDescription")}</p>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder={t("theory.searchTopics")}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="pl-9"
        />
      </div>

      {topics.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <BookOpen className="mx-auto mb-4 h-12 w-12 text-muted-foreground/50" />
            <h3 className="mb-2 text-lg font-medium">{t("theory.noMaterials")}</h3>
            <p className="text-muted-foreground">{t("theory.noMaterialsDescription")}</p>
          </CardContent>
        </Card>
      ) : (
        <Tabs value={selectedModule} onValueChange={setSelectedModule} className="space-y-6">
          <TabsList className="h-auto flex-wrap gap-1">
            <TabsTrigger value="all">{t("theory.allTopics")}</TabsTrigger>
            {availableModules.map((mod) => (
              <TabsTrigger key={mod.id} value={mod.id}>
                {getCurriculumEntityDisplayName(mod)}
                <Badge variant="secondary" className="ml-2 text-xs">
                  {topicsByModule[mod.id]?.length || 0}
                </Badge>
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value={selectedModule} className="space-y-6">
            {Object.keys(groupedByCategory).length === 0 ? (
              <Card>
                <CardContent className="py-8 text-center text-muted-foreground">
                  {t("theory.noResults")}
                </CardContent>
              </Card>
            ) : (
              Object.entries(groupedByCategory).map(([category, items]) => (
                <Card key={category}>
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <FolderOpen className="h-5 w-5 text-primary" />
                      {category}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="divide-y">
                      {items.map((entry) => (
                        <Link
                          key={entry.id}
                          to={`/student/topics/${entry.id}`}
                          className="-mx-4 flex items-center justify-between rounded-lg px-4 py-3 transition-colors hover:bg-accent/50"
                        >
                          <div className="min-w-0 flex-1">
                            <h4 className="truncate font-medium">{getCurriculumEntityDisplayName(entry)}</h4>
                            <p className="line-clamp-1 text-sm text-muted-foreground">
                              {entry.content || entry.key || t("theory.curriculumTopic")}
                            </p>
                          </div>
                          <div className="ml-4 flex items-center gap-2">
                            {selectedModule === "all" && (
                              <Badge variant="outline" className="text-xs">
                                {getModuleLabel(entry.module_id)}
                              </Badge>
                            )}
                            <ChevronRight className="h-4 w-4 text-muted-foreground" />
                          </div>
                        </Link>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
