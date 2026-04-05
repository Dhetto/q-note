import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, Users, Layers, Trophy, Settings, Play, Monitor, Scale, ClipboardList, Gavel } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useCompetitionDetail } from "@/hooks/useCompetitionDetail";
import { useCompetitions } from "@/hooks/useCompetitions";
import { CategoryManager } from "@/components/competition/CategoryManager";
import { ParticipantManager } from "@/components/competition/ParticipantManager";
import { CriteriaManager } from "@/components/competition/CriteriaManager";
import { Leaderboard } from "@/components/competition/Leaderboard";
import { MemberManager } from "@/components/competition/MemberManager";
import { JudgeManager } from "@/components/competition/JudgeManager";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const statusColors: Record<string, string> = {
  planned: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  live: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  completed: "bg-muted text-muted-foreground",
};

export default function CompetitionDetail() {
  const { id } = useParams<{ id: string }>();
  const detail = useCompetitionDetail(id!);
  const { updateCompetition } = useCompetitions();
  const { competition, categories, participants, rounds, members } = detail;

  if (!competition) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-pulse text-muted-foreground">Loading competition...</div>
      </div>
    );
  }

  const isEditable = competition.status !== "completed";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link to="/competition"><ArrowLeft className="h-4 w-4" /></Link>
        </Button>
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl font-bold tracking-tight truncate">{competition.title}</h1>
          <div className="flex items-center gap-3 mt-2">
            <Badge className={statusColors[competition.status]} variant="secondary">
              {competition.status.charAt(0).toUpperCase() + competition.status.slice(1)}
            </Badge>
            <span className="text-sm text-muted-foreground">
              {participants.length} participants · {rounds.length} rounds · {members.length} members
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="default" size="sm" asChild>
            <Link to={`/competition/${id}/live`}>
              <Play className="h-3.5 w-3.5 mr-1" /> Host Panel
            </Link>
          </Button>
          <Button variant="outline" size="sm" asChild>
            <Link to={`/competition/${id}/judge`}>
              <Scale className="h-3.5 w-3.5 mr-1" /> Judge
            </Link>
          </Button>
          <Button variant="outline" size="sm" asChild>
            <Link to={`/competition/${id}/projector`} target="_blank">
              <Monitor className="h-3.5 w-3.5 mr-1" /> Projector
            </Link>
          </Button>
          {isEditable && (
            <Select
              value={competition.status}
              onValueChange={(v) =>
                updateCompetition({ id: competition.id, status: v as "planned" | "live" | "completed" })
              }
            >
              <SelectTrigger className="w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="planned">Planned</SelectItem>
                <SelectItem value="live">Live</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
              </SelectContent>
            </Select>
          )}
        </div>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="participants">
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="participants" className="flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5" /> Participants
          </TabsTrigger>
          <TabsTrigger value="criteria" className="flex items-center gap-1.5">
            <ClipboardList className="h-3.5 w-3.5" /> Criteria
          </TabsTrigger>
          <TabsTrigger value="categories" className="flex items-center gap-1.5">
            <Layers className="h-3.5 w-3.5" /> Categories & Rounds
          </TabsTrigger>
          <TabsTrigger value="leaderboard" className="flex items-center gap-1.5">
            <Trophy className="h-3.5 w-3.5" /> Leaderboard
          </TabsTrigger>
          <TabsTrigger value="judges" className="flex items-center gap-1.5">
            <Gavel className="h-3.5 w-3.5" /> Judges
          </TabsTrigger>
          <TabsTrigger value="members" className="flex items-center gap-1.5">
            <Settings className="h-3.5 w-3.5" /> Team
          </TabsTrigger>
        </TabsList>

        <TabsContent value="participants" className="mt-4">
          <ParticipantManager detail={detail} isEditable={isEditable} />
        </TabsContent>
        <TabsContent value="criteria" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Assessment Criteria</CardTitle>
              <p className="text-sm text-muted-foreground">
                Set default assessment criteria for all rounds. These can be overridden at the category or round level.
              </p>
            </CardHeader>
            <CardContent>
              <CriteriaManager
                title="Competition Default Criteria"
                criteria={detail.competitionCriteria}
                isEditable={isEditable}
                onAdd={detail.addCompetitionCriterion}
                onUpdate={detail.updateCompetitionCriterion}
                onDelete={detail.deleteCompetitionCriterion}
                defaultCollapsed={false}
              />
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="categories" className="mt-4">
          <CategoryManager detail={detail} isEditable={isEditable} competitionId={id!} />
        </TabsContent>
        <TabsContent value="leaderboard" className="mt-4">
          <Leaderboard competitionId={id!} participants={participants} rounds={rounds} categories={categories} />
        </TabsContent>
        <TabsContent value="judges" className="mt-4">
          <JudgeManager competitionId={id!} isEditable={isEditable} />
        </TabsContent>
        <TabsContent value="members" className="mt-4">
          <MemberManager detail={detail} isEditable={isEditable} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
