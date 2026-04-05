import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  BookMarked,
  BookOpen,
  FileCheck,
  FolderTree,
  Layers,
  Library,
  Shapes,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BookManagementTable } from "@/components/BookManagementTable";
import { CorrectionNotesTable } from "@/components/CorrectionNotesTable";
import { LevelManagementTable } from "@/components/LevelManagementTable";
import { ModuleManagementTable } from "@/components/ModuleManagementTable";
import { ProgramManagementTable } from "@/components/ProgramManagementTable";
import { SubTopicManagementTable } from "@/components/SubTopicManagementTable";
import { TopicManagementTable } from "@/components/TopicManagementTable";
import { UserManagementModule } from "@/components/UserManagementModule";
import { useCorrectionNotes } from "@/hooks/useCorrectionNotes";
import { useCurriculum } from "@/hooks/useCurriculum";

function MetricCard({
  title,
  value,
  description,
  icon: Icon,
}: {
  title: string;
  value: number;
  description: string;
  icon: typeof Shapes;
}) {
  return (
    <Card className="border-border/60 bg-card/70">
      <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-3">
        <div className="space-y-1">
          <CardDescription>{title}</CardDescription>
          <CardTitle className="text-3xl">{value}</CardTitle>
        </div>
        <div className="rounded-lg bg-muted p-2 text-muted-foreground">
          <Icon className="h-4 w-4" />
        </div>
      </CardHeader>
      <CardContent className="pt-0 text-sm text-muted-foreground">{description}</CardContent>
    </Card>
  );
}

function SectionCard({
  title,
  description,
  badge,
  children,
}: {
  title: string;
  description: string;
  badge?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Card className="border-border/60">
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div className="space-y-1.5">
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
        {badge}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function FlowPill({
  label,
  count,
  icon: Icon,
}: {
  label: string;
  count: number;
  icon: typeof Shapes;
}) {
  return (
    <div className="flex min-w-[150px] items-center gap-3 rounded-2xl border border-border/60 bg-background/80 px-4 py-3 shadow-sm">
      <div className="rounded-xl bg-muted p-2 text-muted-foreground">
        <Icon className="h-4 w-4" />
      </div>
      <div>
        <p className="text-sm font-medium">{label}</p>
        <p className="text-xs text-muted-foreground">{count} records</p>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { programs, levels, modules, topics, subTopics } = useCurriculum();
  const { correctionNotes } = useCorrectionNotes();
  const sectionRefs = {
    programs: useRef<HTMLDivElement | null>(null),
    modules: useRef<HTMLDivElement | null>(null),
    topics: useRef<HTMLDivElement | null>(null),
    "sub-topics": useRef<HTMLDivElement | null>(null),
    levels: useRef<HTMLDivElement | null>(null),
  };

  const rawTab = searchParams.get("tab") || "curriculum";
  const activeCurriculumSection =
    rawTab === "programs" || rawTab === "modules" || rawTab === "topics" || rawTab === "sub-topics" || rawTab === "levels"
      ? rawTab
      : null;
  const normalizedTab = useMemo(() => {
    if (["programs", "levels", "modules", "topics", "sub-topics"].includes(rawTab)) {
      return "curriculum";
    }

    if (rawTab === "books") return "resources";
    if (rawTab === "corrections") return "operations";
    return rawTab;
  }, [rawTab]);

  const [activeTab, setActiveTab] = useState(normalizedTab);

  useEffect(() => {
    setActiveTab(normalizedTab);
  }, [normalizedTab]);

  useEffect(() => {
    if (normalizedTab !== "curriculum" || !activeCurriculumSection) return;

    const targetRef = sectionRefs[activeCurriculumSection];
    if (!targetRef.current) return;

    window.requestAnimationFrame(() => {
      targetRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }, [activeCurriculumSection, normalizedTab]);

  const handleTabChange = (value: string) => {
    setActiveTab(value);
    setSearchParams({ tab: value });
  };

  const handleCurriculumSectionChange = (section: keyof typeof sectionRefs) => {
    setSearchParams({ tab: section });
  };

  return (
    <div className="space-y-6">
      <div className="overflow-hidden rounded-3xl border border-border/60 bg-gradient-to-br from-background via-muted/30 to-background">
        <div className="space-y-6 p-6 md:p-8">
          <div className="max-w-3xl space-y-2">
            <p className="text-sm font-medium uppercase tracking-[0.2em] text-muted-foreground">Administration</p>
            <h1 className="text-3xl font-bold tracking-tight md:text-4xl">Settings Workspace</h1>
            <p className="text-sm leading-6 text-muted-foreground md:text-base">
              Manage curriculum as a business hierarchy, with supporting resources and operational rules grouped separately.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              title="Programs"
              value={programs.length}
              description="Top-level learning tracks in the curriculum."
              icon={Shapes}
            />
            <MetricCard
              title="Modules"
              value={modules.length}
              description="Modules nested under each program."
              icon={BookOpen}
            />
            <MetricCard
              title="Topics"
              value={topics.length}
              description="Learning topics delivered inside modules."
              icon={BookMarked}
            />
            <MetricCard
              title="Correction Rules"
              value={correctionNotes.length}
              description="Operational notes used during teaching and review."
              icon={FileCheck}
            />
          </div>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-6">
        <TabsList className="grid h-auto w-full max-w-3xl grid-cols-2 gap-2 rounded-2xl bg-muted/60 p-1 md:grid-cols-4">
          <TabsTrigger value="users" className="flex items-center gap-2 rounded-xl">
            <Users className="h-4 w-4" />
            Users
          </TabsTrigger>
          <TabsTrigger value="curriculum" className="flex items-center gap-2 rounded-xl">
            <FolderTree className="h-4 w-4" />
            Curriculum
          </TabsTrigger>
          <TabsTrigger value="resources" className="flex items-center gap-2 rounded-xl">
            <Library className="h-4 w-4" />
            Resources
          </TabsTrigger>
          <TabsTrigger value="operations" className="flex items-center gap-2 rounded-xl">
            <FileCheck className="h-4 w-4" />
            Operations
          </TabsTrigger>
        </TabsList>

        <TabsContent value="users">
          <SectionCard
            title="User Administration"
            description="Manage user access and role assignments separately from curriculum structure."
          >
            <UserManagementModule />
          </SectionCard>
        </TabsContent>

        <TabsContent value="curriculum" className="space-y-6">
          <Card className="border-border/60 bg-muted/20">
            <CardHeader>
              <CardTitle>Curriculum Hierarchy</CardTitle>
              <CardDescription>
                The primary business flow is Program to Module to Topic to Sub-Topic. Levels are retained as an internal mapping layer.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="flex flex-wrap items-center gap-3">
                <FlowPill label="Programs" count={programs.length} icon={Shapes} />
                <span className="text-muted-foreground" aria-hidden="true">{"->"}</span>
                <FlowPill label="Modules" count={modules.length} icon={BookOpen} />
                <span className="text-muted-foreground" aria-hidden="true">{"->"}</span>
                <FlowPill label="Topics" count={topics.length} icon={BookMarked} />
                <span className="text-muted-foreground" aria-hidden="true">{"->"}</span>
                <FlowPill label="Sub-Topics" count={subTopics.length} icon={Layers} />
              </div>
              <div className="rounded-2xl border border-dashed border-border/70 bg-background/70 p-4 text-sm text-muted-foreground">
                Use the sections below in order when setting up a new curriculum. Start with Programs, then define Modules under each Program, then Topics, then Sub-Topics.
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant={activeCurriculumSection === "programs" ? "default" : "outline"}
                  size="sm"
                  onClick={() => handleCurriculumSectionChange("programs")}
                >
                  Programs
                </Button>
                <Button
                  variant={activeCurriculumSection === "modules" ? "default" : "outline"}
                  size="sm"
                  onClick={() => handleCurriculumSectionChange("modules")}
                >
                  Modules
                </Button>
                <Button
                  variant={activeCurriculumSection === "topics" ? "default" : "outline"}
                  size="sm"
                  onClick={() => handleCurriculumSectionChange("topics")}
                >
                  Topics
                </Button>
                <Button
                  variant={activeCurriculumSection === "sub-topics" ? "default" : "outline"}
                  size="sm"
                  onClick={() => handleCurriculumSectionChange("sub-topics")}
                >
                  Sub-Topics
                </Button>
                <Button
                  variant={activeCurriculumSection === "levels" ? "default" : "outline"}
                  size="sm"
                  onClick={() => handleCurriculumSectionChange("levels")}
                >
                  Technical Mapping
                </Button>
              </div>
            </CardContent>
          </Card>

          <div ref={sectionRefs.programs}>
            <SectionCard
              title="1. Programs"
              description="Define the top-level tracks such as STUDY, IMPROVEMENT, and MEMORIZE."
              badge={<Badge variant="secondary">{programs.length}</Badge>}
            >
              <ProgramManagementTable />
            </SectionCard>
          </div>

          <div ref={sectionRefs.modules}>
            <SectionCard
              title="2. Modules"
              description="Define modules under each program. This is where the curriculum starts branching."
              badge={<Badge variant="secondary">{modules.length}</Badge>}
            >
              <ModuleManagementTable />
            </SectionCard>
          </div>

          <div ref={sectionRefs.topics}>
            <SectionCard
              title="3. Topics"
              description="Define the teaching topics inside each module."
              badge={<Badge variant="secondary">{topics.length}</Badge>}
            >
              <TopicManagementTable />
            </SectionCard>
          </div>

          <div ref={sectionRefs["sub-topics"]}>
            <SectionCard
              title="4. Sub-Topics"
              description="Break complex topics into smaller teachable parts when needed."
              badge={<Badge variant="secondary">{subTopics.length}</Badge>}
            >
              <SubTopicManagementTable />
            </SectionCard>
          </div>

          <div ref={sectionRefs.levels}>
            <SectionCard
              title="Technical Mapping"
              description="Levels are kept for compatibility with scheduling, books, and existing records. Treat this as a supporting layer, not the main business hierarchy."
              badge={<Badge variant="outline">{levels.length} levels</Badge>}
            >
              <div className="space-y-4">
                <div className="rounded-2xl bg-muted/40 p-4 text-sm text-muted-foreground">
                  Recommendation: only adjust this section when you need to reconcile internal level mappings or legacy data.
                </div>
                <Separator />
                <LevelManagementTable />
              </div>
            </SectionCard>
          </div>
        </TabsContent>

        <TabsContent value="resources">
          <SectionCard
            title="Curriculum Resources"
            description="Attach books and supporting material to the curriculum after the structure is defined."
            badge={<Badge variant="secondary">Books</Badge>}
          >
            <BookManagementTable />
          </SectionCard>
        </TabsContent>

        <TabsContent value="operations">
          <SectionCard
            title="Operational Rules"
            description="Manage correction standards and teaching rules separately from the curriculum structure."
            badge={<Badge variant="secondary">{correctionNotes.length}</Badge>}
          >
            <CorrectionNotesTable />
          </SectionCard>
        </TabsContent>
      </Tabs>
    </div>
  );
}
