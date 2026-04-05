import { useParams } from "react-router-dom";
import { Trophy, BookOpen, Users, Layers } from "lucide-react";
import { useLiveCompetition } from "@/hooks/useLiveCompetition";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { competitionService } from "@/services/competitionService";

export default function ProjectorView() {
  const { id } = useParams<{ id: string }>();
  const live = useLiveCompetition(id!);
  const { competition, currentRound, currentPrompt, currentSurah, currentParticipant, currentCategory, rounds, participants } = live;

  // Leaderboard scoped to current category
  const { data: leaderboardData } = useQuery({
    queryKey: ["projector-leaderboard", id, currentCategory?.id],
    queryFn: async () => {
      const roundIds = rounds.map((r) => r.id);
      if (roundIds.length === 0) return { criteria: [], prompts: [], scores: [] };
      const [criteriaRes, promptsRes] = await Promise.all([
        competitionService.listRoundCriteriaByRoundIds(roundIds),
        competitionService.listCompetitionPromptsByRoundIds(roundIds),
      ]);
      const promptIds = (promptsRes.data || []).map((p) => p.id);
      const scoresRes = promptIds.length > 0
        ? await competitionService.listPromptScores(promptIds)
        : { data: [] };
      return {
        criteria: criteriaRes.data || [],
        prompts: promptsRes.data || [],
        scores: scoresRes.data || [],
      };
    },
    enabled: rounds.length > 0,
    refetchInterval: 5000,
  });

  const rankings = useMemo(() => {
    if (!leaderboardData || !participants.length) return [];
    const { criteria, scores } = leaderboardData;
    const criteriaMap = new Map(criteria.map((c) => [c.id, c.weight_percentage]));
    
    const totals = new Map<string, number>();
    scores.forEach((s) => {
      const weight = criteriaMap.get(s.criterion_id) || 0;
      const prev = totals.get(s.participant_id) || 0;
      totals.set(s.participant_id, prev + (s.score * weight) / 100);
    });

    return participants
      .map((p) => ({ participant: p, total: totals.get(p.id) || 0 }))
      .filter((r) => r.total > 0)
      .sort((a, b) => b.total - a.total);
  }, [leaderboardData, participants]);

  if (!competition) {
    return <div className="min-h-screen flex items-center justify-center bg-black text-white text-2xl">Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-white p-8 flex flex-col">
      {/* Header */}
      <div className="text-center mb-8">
        <h1 className="text-4xl font-bold tracking-tight">{competition.title}</h1>
        <div className="flex items-center justify-center gap-4 mt-2">
          {currentCategory && (
            <p className="text-lg text-emerald-400 flex items-center gap-2">
              <Layers className="h-4 w-4" /> {currentCategory.name}
            </p>
          )}
          {currentRound && (
            <p className="text-lg text-slate-400">
              Round {currentRound.round_number}: {currentRound.title}
            </p>
          )}
        </div>
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main display area */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          {/* Participant Card */}
          <div className="rounded-2xl bg-gradient-to-r from-emerald-600/20 to-teal-600/20 border border-emerald-500/30 p-8 text-center">
            <Users className="h-8 w-8 mx-auto mb-3 text-emerald-400" />
            <div className="text-sm uppercase tracking-widest text-emerald-400 mb-2">Participant</div>
            <div className="text-5xl font-bold mb-2">
              {currentParticipant?.name || "—"}
            </div>
            {currentParticipant && (
              <div className="text-lg text-slate-400">
                Age {currentParticipant.age}
              </div>
            )}
          </div>

          {/* Surah Card */}
          <div className="rounded-2xl bg-gradient-to-r from-amber-600/20 to-orange-600/20 border border-amber-500/30 p-8 text-center">
            <BookOpen className="h-8 w-8 mx-auto mb-3 text-amber-400" />
            <div className="text-sm uppercase tracking-widest text-amber-400 mb-2">Surah</div>
            <div className="text-4xl font-bold mb-1">
              {currentSurah?.arabicName || "—"}
            </div>
            {currentSurah && (
              <div className="text-xl text-slate-400">
                {currentSurah.name}
              </div>
            )}
            {currentPrompt?.start_verse && (
              <div className="text-lg text-slate-500 mt-2">
                Ayah {currentPrompt.start_verse} – {currentPrompt.end_verse}
              </div>
            )}
          </div>
        </div>

        {/* Leaderboard scoped to category */}
        <div className="rounded-2xl bg-slate-800/50 border border-slate-700 p-6">
          <div className="flex items-center gap-2 mb-6">
            <Trophy className="h-5 w-5 text-yellow-400" />
            <h2 className="text-lg font-semibold">
              Leaderboard
              {currentCategory && (
                <span className="text-sm font-normal text-slate-400 ml-2">– {currentCategory.name}</span>
              )}
            </h2>
          </div>
          {rankings.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-8">No scores yet</p>
          ) : (
            <div className="space-y-2">
              {rankings.slice(0, 10).map((r, i) => (
                <div
                  key={r.participant.id}
                  className={`flex items-center justify-between p-3 rounded-lg ${
                    i === 0
                      ? "bg-yellow-500/10 border border-yellow-500/30"
                      : i === 1
                      ? "bg-slate-400/10 border border-slate-400/20"
                      : i === 2
                      ? "bg-amber-700/10 border border-amber-700/20"
                      : "bg-slate-800/30"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className={`text-lg font-bold w-8 ${
                      i === 0 ? "text-yellow-400" : i === 1 ? "text-slate-300" : i === 2 ? "text-amber-600" : "text-slate-500"
                    }`}>
                      #{i + 1}
                    </span>
                    <span className="font-medium">{r.participant.name}</span>
                  </div>
                  <span className="font-bold text-lg">{r.total.toFixed(1)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
