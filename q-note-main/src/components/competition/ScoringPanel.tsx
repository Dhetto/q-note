import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import type { CompetitionParticipant, PromptScore } from "@/hooks/useCompetitionDetail";

interface JudgeInfo {
  id: string;
  display_name: string | null;
  username: string;
}

interface Props {
  promptId: string;
  participants: CompetitionParticipant[];
  criteria: { id: string; name: string; weight_percentage: number }[];
  scores: PromptScore[];
  onScore: (s: { prompt_id: string; participant_id: string; criterion_id: string; score: number }) => Promise<void>;
  isEditable: boolean;
  judges?: JudgeInfo[];
}

export function ScoringPanel({ promptId, participants, criteria, scores, onScore, isEditable, judges }: Props) {
  const getScore = (participantId: string, criterionId: string) => {
    const s = scores.find(
      (sc) => sc.participant_id === participantId && sc.criterion_id === criterionId
    );
    return s?.score ?? 0;
  };

  const getWeightedTotal = (participantId: string) => {
    return criteria.reduce((total, c) => {
      const score = getScore(participantId, c.id);
      return total + (score * Number(c.weight_percentage)) / 100;
    }, 0);
  };

  // Group scores by judge
  const judgeIds = [...new Set(scores.map((s) => s.judge_user_id))];

  const getJudgeScore = (judgeId: string, participantId: string, criterionId: string) => {
    const s = scores.find(
      (sc) =>
        sc.judge_user_id === judgeId &&
        sc.participant_id === participantId &&
        sc.criterion_id === criterionId
    );
    return s?.score ?? null;
  };

  const getJudgeTotal = (judgeId: string, participantId: string) => {
    return criteria.reduce((total, c) => {
      const score = getJudgeScore(judgeId, participantId, c.id);
      return total + (score ?? 0);
    }, 0);
  };

  const getJudgeName = (judgeId: string) => {
    const judge = judges?.find((j) => j.id === judgeId);
    return judge?.display_name || judge?.username || judgeId.slice(0, 6);
  };

  return (
    <div className="space-y-3">
      <Label className="text-xs font-semibold">Scoring</Label>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b">
              <th className="text-left py-2 pr-2 text-xs font-medium text-muted-foreground">Participant</th>
              {criteria.map((c) => (
                <th key={c.id} className="text-center py-2 px-2 text-xs font-medium text-muted-foreground">
                  {c.name}
                  <div className="text-[10px] font-normal">({c.weight_percentage}%)</div>
                </th>
              ))}
              <th className="text-center py-2 pl-2 text-xs font-medium text-muted-foreground">Total</th>
            </tr>
          </thead>
          <tbody>
            {participants.map((p) => (
              <tr key={p.id} className="border-b last:border-0">
                <td className="py-2 pr-2 font-medium text-xs">{p.name}</td>
                {criteria.map((c) => (
                  <td key={c.id} className="py-2 px-2 text-center">
                    {isEditable ? (
                      <Input
                        type="number"
                        min={0}
                        max={100}
                        value={getScore(p.id, c.id)}
                        onChange={(e) =>
                          onScore({
                            prompt_id: promptId,
                            participant_id: p.id,
                            criterion_id: c.id,
                            score: parseFloat(e.target.value) || 0,
                          })
                        }
                        className="w-16 h-7 text-xs text-center mx-auto"
                      />
                    ) : (
                      <span className="text-xs">{getScore(p.id, c.id)}</span>
                    )}
                  </td>
                ))}
                <td className="py-2 pl-2 text-center">
                  <span className="font-bold text-sm">{getWeightedTotal(p.id).toFixed(1)}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Per-judge score breakdown */}
      {judgeIds.length > 0 && (
        <div className="space-y-2 pt-2">
          <Separator />
          <Label className="text-xs font-semibold">Judge Scores</Label>
          {judgeIds.map((jId) => (
            <div key={jId} className="border rounded-lg p-3 space-y-2">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-xs">
                  {getJudgeName(jId)}
                </Badge>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-1 pr-2 font-medium text-muted-foreground">Participant</th>
                      {criteria.map((c) => (
                        <th key={c.id} className="text-center py-1 px-1 font-medium text-muted-foreground">
                          {c.name}
                        </th>
                      ))}
                      <th className="text-center py-1 pl-1 font-medium text-muted-foreground">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {participants.map((p) => (
                      <tr key={p.id} className="border-b last:border-0">
                        <td className="py-1 pr-2 font-medium">{p.name}</td>
                        {criteria.map((c) => {
                          const score = getJudgeScore(jId, p.id, c.id);
                          return (
                            <td key={c.id} className="py-1 px-1 text-center">
                              {score !== null ? score : <span className="text-muted-foreground">–</span>}
                            </td>
                          );
                        })}
                        <td className="py-1 pl-1 text-center font-bold">
                          {getJudgeTotal(jId, p.id).toFixed(1)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
