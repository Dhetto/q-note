import { useState } from "react";
import { Plus, Trash2, Shuffle, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { useRoundDetail } from "@/hooks/useCompetitionDetail";
import { ScoringPanel } from "@/components/competition/ScoringPanel";
import { RandomSurahSelector } from "@/components/competition/RandomSurahSelector";
import { CriteriaManager } from "@/components/competition/CriteriaManager";
import { surahs } from "@/data/surahs";
import { useQuery } from "@tanstack/react-query";
import type { CompetitionParticipant } from "@/hooks/useCompetitionDetail";
import type { CriterionItem } from "@/components/competition/CriteriaManager";
import { competitionService } from "@/services/competitionService";

interface Props {
  roundId: string;
  competitionId: string;
  participants: CompetitionParticipant[];
  isEditable: boolean;
  /** Inherited criteria from category or competition level */
  inheritedCriteria?: CriterionItem[];
  inheritedLabel?: string;
}

export function RoundDetail({ roundId, competitionId, participants, isEditable, inheritedCriteria, inheritedLabel }: Props) {
  const {
    criteria, prompts, scores,
    updateCriterion, addCriterion, deleteCriterion,
    addPrompt, updatePrompt, deletePrompt,
    assignParticipant, upsertScore,
  } = useRoundDetail(roundId);

  // Fetch judges for this competition to display names in scoring panel
  const { data: judges = [] } = useQuery({
    queryKey: ["competition-judges", competitionId],
    queryFn: async () => {
      const { data, error } = await competitionService.getCompetitionJudgeOptions(competitionId);
      if (error) throw error;
      return data;
    },
    enabled: !!competitionId,
  });

  const [addingCriterion, setAddingCriterion] = useState(false);
  const [newCriterionName, setNewCriterionName] = useState("");
  const [newCriterionWeight, setNewCriterionWeight] = useState("25");
  const [showRandomSurah, setShowRandomSurah] = useState<string | null>(null);

  const totalWeight = criteria.reduce((sum, c) => sum + Number(c.weight_percentage), 0);

  const handleAddCriterion = async () => {
    if (!newCriterionName.trim()) return;
    await addCriterion({ name: newCriterionName.trim(), weight_percentage: parseFloat(newCriterionWeight) || 25 });
    setNewCriterionName("");
    setNewCriterionWeight("25");
    setAddingCriterion(false);
  };

  const handleAddPrompt = async () => {
    await addPrompt({});
  };

  const handleRandomSurahSelect = async (promptId: string, surahNumber: number) => {
    const surah = surahs.find((s) => s.number === surahNumber);
    if (surah) {
      await updatePrompt({
        id: promptId,
        surah_number: surahNumber,
        start_verse: 1,
        end_verse: surah.numberOfAyahs,
      });
    }
    setShowRandomSurah(null);
  };

  // Effective criteria: round-level if any, otherwise inherited
  const effectiveCriteria = criteria.length > 0 ? criteria : (inheritedCriteria || []);

  return (
    <div className="space-y-6">
      {/* Assessment Criteria - collapsed by default */}
      <CriteriaManager
        title="Round Criteria Override"
        criteria={criteria}
        isEditable={isEditable}
        onAdd={addCriterion}
        onUpdate={updateCriterion}
        onDelete={deleteCriterion}
        defaultCollapsed={true}
        inheritedCriteria={inheritedCriteria}
        inheritedLabel={inheritedLabel || "inherited"}
      />

      <Separator />

      {/* Prompts */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h4 className="font-semibold text-sm">Prompts ({prompts.length})</h4>
          {isEditable && (
            <Button size="sm" variant="outline" onClick={handleAddPrompt}>
              <Plus className="h-3.5 w-3.5 mr-1" /> Add Prompt
            </Button>
          )}
        </div>
        <div className="space-y-4">
          {prompts.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">No prompts yet.</p>
          ) : (
            prompts.map((prompt) => {
              const surah = prompt.surah_number ? surahs.find((s) => s.number === prompt.surah_number) : null;
              const promptParticipants = (prompt as any).prompt_participants || [];

              return (
                <Card key={prompt.id}>
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h5 className="font-medium text-sm">Prompt #{prompt.prompt_number}</h5>
                      <div className="flex items-center gap-2">
                        {isEditable && (
                          <Button size="sm" variant="ghost" onClick={() => deletePrompt(prompt.id)}>
                            <Trash2 className="h-3.5 w-3.5 text-destructive" />
                          </Button>
                        )}
                      </div>
                    </div>

                    {/* Surah selection */}
                    <div className="flex items-center gap-2">
                      <BookOpen className="h-4 w-4 text-muted-foreground" />
                      {surah ? (
                        <span className="text-sm">
                          {surah.name} ({surah.arabicName}) · Verses {prompt.start_verse}–{prompt.end_verse}
                        </span>
                      ) : (
                        <span className="text-sm text-muted-foreground">No surah selected</span>
                      )}
                      {isEditable && (
                        <div className="flex items-center gap-1 ml-auto">
                          <Select
                            value={prompt.surah_number?.toString() || ""}
                            onValueChange={(v) => {
                              const s = surahs.find((s) => s.number === parseInt(v));
                              if (s) updatePrompt({ id: prompt.id, surah_number: s.number, start_verse: 1, end_verse: s.numberOfAyahs });
                            }}
                          >
                            <SelectTrigger className="w-40 h-7 text-xs">
                              <SelectValue placeholder="Select surah..." />
                            </SelectTrigger>
                            <SelectContent>
                              {surahs.map((s) => (
                                <SelectItem key={s.number} value={s.number.toString()}>
                                  {s.number}. {s.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 text-xs"
                            onClick={() => setShowRandomSurah(prompt.id)}
                          >
                            <Shuffle className="h-3 w-3 mr-1" /> Random
                          </Button>
                        </div>
                      )}
                    </div>

                    {/* Verse range */}
                    {surah && isEditable && (
                      <div className="flex items-center gap-2">
                        <Label className="text-xs">Verses:</Label>
                        <Input
                          type="number"
                          value={prompt.start_verse || 1}
                          onChange={(e) => updatePrompt({ id: prompt.id, start_verse: parseInt(e.target.value) || 1 })}
                          className="w-16 h-7 text-xs"
                          min={1}
                          max={surah.numberOfAyahs}
                        />
                        <span className="text-xs">to</span>
                        <Input
                          type="number"
                          value={prompt.end_verse || surah.numberOfAyahs}
                          onChange={(e) => updatePrompt({ id: prompt.id, end_verse: parseInt(e.target.value) || surah.numberOfAyahs })}
                          className="w-16 h-7 text-xs"
                          min={1}
                          max={surah.numberOfAyahs}
                        />
                      </div>
                    )}

                    {/* Participants assigned */}
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <Label className="text-xs">Assigned Participants</Label>
                        {isEditable && (
                          <Select
                            onValueChange={(v) => assignParticipant({ promptId: prompt.id, participantId: v })}
                          >
                            <SelectTrigger className="w-40 h-7 text-xs">
                              <SelectValue placeholder="Assign..." />
                            </SelectTrigger>
                            <SelectContent>
                              {participants
                                .filter((p) => !promptParticipants.some((pp: any) => pp.participant_id === p.id))
                                .map((p) => (
                                  <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                                ))}
                            </SelectContent>
                          </Select>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {promptParticipants.length === 0 ? (
                          <span className="text-xs text-muted-foreground">No participants assigned</span>
                        ) : (
                          promptParticipants.map((pp: any) => (
                            <Badge key={pp.id} variant="outline" className="text-xs">
                              {pp.participant?.name || "Unknown"}
                            </Badge>
                          ))
                        )}
                      </div>
                    </div>

                    {/* Scoring Panel */}
                    {promptParticipants.length > 0 && effectiveCriteria.length > 0 && (
                      <>
                        <Separator />
                        <ScoringPanel
                          promptId={prompt.id}
                          participants={promptParticipants.map((pp: any) => pp.participant).filter(Boolean)}
                          criteria={effectiveCriteria}
                          scores={scores.filter((s) => s.prompt_id === prompt.id)}
                          onScore={upsertScore}
                          isEditable={isEditable}
                          judges={judges}
                        />
                      </>
                    )}
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      </div>

      {/* Random Surah Selector Modal */}
      {showRandomSurah && (
        <RandomSurahSelector
          open={!!showRandomSurah}
          onClose={() => setShowRandomSurah(null)}
          onSelect={(surahNumber) => handleRandomSurahSelect(showRandomSurah, surahNumber)}
        />
      )}
    </div>
  );
}
