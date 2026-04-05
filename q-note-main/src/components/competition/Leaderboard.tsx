import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Trophy, Medal, Award } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import type { CompetitionParticipant, CompetitionRound, CompetitionCategory } from "@/hooks/useCompetitionDetail";
import { competitionService } from "@/services/competitionService";

interface Props {
  competitionId: string;
  participants: CompetitionParticipant[];
  rounds: CompetitionRound[];
  categories: CompetitionCategory[];
}

interface ParticipantScore {
  participant: CompetitionParticipant;
  totalWeighted: number;
  details: Record<string, number>;
}

export function Leaderboard({ competitionId, participants, rounds, categories }: Props) {
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("all");

  // Filter rounds and participants by selected category
  const filteredRounds = useMemo(() => {
    if (selectedCategoryId === "all") return rounds;
    return rounds.filter((r) => r.category_id === selectedCategoryId);
  }, [rounds, selectedCategoryId]);

  const filteredParticipants = useMemo(() => {
    if (selectedCategoryId === "all") return participants;
    return participants.filter((p) => p.category_id === selectedCategoryId);
  }, [participants, selectedCategoryId]);

  const selectedCategory = categories.find((c) => c.id === selectedCategoryId);

  const { data: allData } = useQuery({
    queryKey: ["leaderboard", competitionId, selectedCategoryId],
    queryFn: async () => {
      const roundIds = filteredRounds.map((r) => r.id);
      if (roundIds.length === 0) return { criteria: [], prompts: [], scores: [] };

      const [criteriaRes, promptsRes] = await Promise.all([
        competitionService.listRoundCriteriaByRoundIds(roundIds),
        competitionService.listCompetitionPromptsByRoundIds(roundIds),
      ]);

      if (criteriaRes.error) throw criteriaRes.error;
      if (promptsRes.error) throw promptsRes.error;

      const promptIds = promptsRes.data.map((p) => p.id);
      if (promptIds.length === 0) return { criteria: criteriaRes.data, prompts: promptsRes.data, scores: [] };

      const scoresRes = await competitionService.listPromptScores(promptIds);
      if (scoresRes.error) throw scoresRes.error;

      return { criteria: criteriaRes.data, prompts: promptsRes.data, scores: scoresRes.data };
    },
    enabled: filteredRounds.length > 0,
  });

  const rankings = useMemo(() => {
    if (!allData || !allData.scores.length) return [];

    const { criteria, scores } = allData;
    const criteriaMap = new Map(criteria.map((c) => [c.id, c]));

    const participantScores: Map<string, ParticipantScore> = new Map();

    for (const score of scores) {
      const criterion = criteriaMap.get(score.criterion_id);
      if (!criterion) continue;

      const p = filteredParticipants.find((p) => p.id === score.participant_id);
      if (!p) continue;

      if (!participantScores.has(p.id)) {
        participantScores.set(p.id, { participant: p, totalWeighted: 0, details: {} });
      }

      const entry = participantScores.get(p.id)!;
      const weighted = (Number(score.score) * Number(criterion.weight_percentage)) / 100;
      entry.totalWeighted += weighted;
      entry.details[criterion.name] = (entry.details[criterion.name] || 0) + weighted;
    }

    return Array.from(participantScores.values()).sort((a, b) => b.totalWeighted - a.totalWeighted);
  }, [allData, filteredParticipants]);

  const rankIcon = (index: number) => {
    if (index === 0) return <Trophy className="h-5 w-5 text-primary" />;
    if (index === 1) return <Medal className="h-5 w-5 text-muted-foreground" />;
    if (index === 2) return <Award className="h-5 w-5 text-accent-foreground" />;
    return <span className="text-sm font-medium text-muted-foreground w-5 text-center">{index + 1}</span>;
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <Trophy className="h-5 w-5" />
            Leaderboard
            {selectedCategory && (
              <span className="text-sm font-normal text-muted-foreground">
                – {selectedCategory.name}
              </span>
            )}
          </CardTitle>
          <Select value={selectedCategoryId} onValueChange={setSelectedCategoryId}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Filter by category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories.map((c) => (
                <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent>
        {rankings.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">
            No scores recorded yet. Start a round and score prompts to see rankings.
          </p>
        ) : (
          <div className="space-y-2">
            {rankings.map((r, i) => (
              <div
                key={r.participant.id}
                className={`flex items-center gap-3 p-3 rounded-lg border ${
                  i === 0 ? "bg-primary/5 border-primary/20" : ""
                }`}
              >
                {rankIcon(i)}
                <div className="flex-1 min-w-0">
                  <div className="font-medium">{r.participant.name}</div>
                  <div className="text-xs text-muted-foreground">
                    Age {r.participant.age} · {r.participant.sex === "male" ? "M" : "F"}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-bold">{r.totalWeighted.toFixed(1)}</div>
                  <div className="text-[10px] text-muted-foreground">weighted score</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
