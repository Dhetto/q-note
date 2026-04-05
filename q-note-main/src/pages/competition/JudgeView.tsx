import { useParams, Link, useNavigate } from "react-router-dom";
import { Trophy, Users, Layers, BookOpen, ChevronRight, LogOut, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useJudgeData } from "@/hooks/useJudgeData";
import { surahs } from "@/data/surahs";
import { useState } from "react";

const statusColors: Record<string, string> = {
  planned: "bg-muted text-muted-foreground",
  live: "bg-destructive text-destructive-foreground",
  completed: "bg-primary/20 text-primary",
};

export default function JudgeView() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { competition, categories, rounds, participants, isLoading } = useJudgeData(id!);
  const judgeName = sessionStorage.getItem("judge_name") || "Judge";
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());

  const toggleCategory = (catId: string) => {
    setExpandedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(catId)) next.delete(catId);
      else next.add(catId);
      return next;
    });
  };

  const handleLogout = () => {
    sessionStorage.clear();
    window.location.href = "/";
  };

  if (isLoading || !competition) {
    return <div className="flex items-center justify-center h-64 text-muted-foreground">Loading...</div>;
  }

  const getRoundsForCategory = (catId: string) =>
    rounds.filter((r: any) => r.category_id === catId);

  const getParticipantsForCategory = (catId: string) =>
    participants.filter((p: any) => p.category_id === catId);

  return (
    <div className="space-y-6 max-w-4xl mx-auto p-4 sm:p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Trophy className="h-6 w-6 text-primary" />
          <div>
            <h1 className="text-xl font-bold">{competition.title}</h1>
            <div className="flex items-center gap-2 mt-1">
              <Badge className={statusColors[competition.status] || ""}>
                {competition.status === "live" ? "🔴 LIVE" : competition.status.toUpperCase()}
              </Badge>
              <span className="text-xs text-muted-foreground">Welcome, {judgeName}</span>
            </div>
          </div>
        </div>
        <Button variant="ghost" size="sm" onClick={handleLogout}>
          <LogOut className="h-4 w-4 mr-1" /> Logout
        </Button>
      </div>

      {/* Categories */}
      {categories.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-muted-foreground">
            No categories configured for this competition yet.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {categories.map((cat: any) => {
            const catRounds = getRoundsForCategory(cat.id);
            const catParticipants = getParticipantsForCategory(cat.id);
            const isExpanded = expandedCategories.has(cat.id);

            return (
              <Collapsible key={cat.id} open={isExpanded} onOpenChange={() => toggleCategory(cat.id)}>
                <Card>
                  <CollapsibleTrigger asChild>
                    <CardHeader className="cursor-pointer hover:bg-accent/50 transition-colors pb-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <Layers className="h-5 w-5 text-muted-foreground" />
                          <CardTitle className="text-base">{cat.name}</CardTitle>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-xs">
                            <Users className="h-3 w-3 mr-1" /> {catParticipants.length}
                          </Badge>
                          <Badge variant="outline" className="text-xs">
                            {catRounds.length} round{catRounds.length !== 1 ? "s" : ""}
                          </Badge>
                          <ChevronRight className={`h-4 w-4 transition-transform ${isExpanded ? "rotate-90" : ""}`} />
                        </div>
                      </div>
                    </CardHeader>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <CardContent className="pt-0 space-y-3">
                      {/* Participants */}
                      {catParticipants.length > 0 && (
                        <div>
                          <h4 className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wide">Participants</h4>
                          <div className="flex flex-wrap gap-1.5">
                            {catParticipants.map((p: any) => (
                              <Badge key={p.id} variant="secondary" className="text-xs">
                                {p.name}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Rounds */}
                      {catRounds.length === 0 ? (
                        <p className="text-sm text-muted-foreground">No rounds yet.</p>
                      ) : (
                        <div className="space-y-2">
                          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Rounds</h4>
                          {catRounds.map((round: any) => (
                            <div
                              key={round.id}
                              className="flex items-center justify-between p-3 rounded-lg border bg-card"
                            >
                              <div className="flex items-center gap-3">
                                <div>
                                  <div className="font-medium text-sm">{round.title}</div>
                                  <div className="text-xs text-muted-foreground">
                                    {round.round_type} · {round.prompts_per_participant} cycle{round.prompts_per_participant !== 1 ? "s" : ""} · {round.verses_per_prompt} verse{round.verses_per_prompt !== 1 ? "s" : ""}
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <Badge className={statusColors[round.status] || ""}>
                                  {round.status === "live" ? "🔴 LIVE" : round.status.toUpperCase()}
                                </Badge>
                                {(round.status === "live" || competition.status === "live") && round.status !== "completed" && (
                                  <Button
                                    size="sm"
                                    onClick={() => navigate(`/competition/${id}/judge/round/${round.id}`)}
                                    className="gap-1"
                                  >
                                    <Play className="h-3 w-3" /> Join
                                  </Button>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </CollapsibleContent>
                </Card>
              </Collapsible>
            );
          })}
        </div>
      )}
    </div>
  );
}
