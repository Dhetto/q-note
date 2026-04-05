import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Trash2, ChevronDown, ChevronRight, Pencil, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { RoundDetail } from "@/components/competition/RoundDetail";
import type { useCompetitionDetail, CompetitionRound } from "@/hooks/useCompetitionDetail";

interface Props {
  detail: ReturnType<typeof useCompetitionDetail>;
  isEditable: boolean;
  competitionId: string;
  categoryId: string;
  categoryName: string;
}

const statusColors: Record<string, string> = {
  planned: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  live: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  completed: "bg-muted text-muted-foreground",
};

export function RoundManager({ detail, isEditable, competitionId, categoryId, categoryName }: Props) {
  const navigate = useNavigate();
  const { getRoundsForCategory, getParticipantsForCategory, addRound, updateRound, deleteRound } = detail;
  const rounds = getRoundsForCategory(categoryId);
  const categoryParticipants = getParticipantsForCategory(categoryId);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRound, setEditingRound] = useState<CompetitionRound | null>(null);
  const [form, setForm] = useState({
    title: "",
    round_type: "memorizing" as "reading" | "memorizing",
    prompts_per_participant: 1,
    verses_per_prompt: 3,
  });
  const [expandedRound, setExpandedRound] = useState<string | null>(null);

  // Only one round per category can be live
  const hasLiveRound = rounds.some((r) => r.status === "live");

  const handleAdd = async () => {
    if (!form.title.trim()) return;
    await addRound({
      title: form.title.trim(),
      round_type: form.round_type,
      category_id: categoryId,
      prompts_per_participant: form.prompts_per_participant,
      verses_per_prompt: form.verses_per_prompt,
    });
    closeDialog();
  };

  const handleEdit = async () => {
    if (!editingRound || !form.title.trim()) return;
    await updateRound({
      id: editingRound.id,
      title: form.title.trim(),
      round_type: form.round_type,
      prompts_per_participant: form.prompts_per_participant,
      verses_per_prompt: form.verses_per_prompt,
    });
    closeDialog();
  };

  const openEditDialog = (round: CompetitionRound) => {
    setEditingRound(round);
    setForm({
      title: round.title,
      round_type: round.round_type,
      prompts_per_participant: (round as any).prompts_per_participant || 1,
      verses_per_prompt: (round as any).verses_per_prompt || 3,
    });
    setDialogOpen(true);
  };

  const closeDialog = () => {
    setDialogOpen(false);
    setEditingRound(null);
    setForm({ title: "", round_type: "memorizing", prompts_per_participant: 1, verses_per_prompt: 3 });
  };

  const handleStatusChange = async (roundId: string, newStatus: "planned" | "live" | "completed") => {
    if (newStatus === "live" && hasLiveRound) {
      const liveRound = rounds.find((r) => r.status === "live");
      if (liveRound && liveRound.id !== roundId) {
        return; // Block: only one live round per category
      }
    }
    await updateRound({ id: roundId, status: newStatus });
  };

  return (
    <>
      <div className="space-y-2">
        <div className="flex items-center justify-between mb-2">
          <div className="text-sm font-medium text-muted-foreground">
            Rounds in {categoryName} ({rounds.length})
          </div>
          {isEditable && (
            <Button size="sm" variant="outline" onClick={() => setDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-1" /> Add Round
            </Button>
          )}
        </div>

        {rounds.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">
            No rounds yet. Add a round to configure assessment criteria and prompts.
          </p>
        ) : (
          rounds.map((round) => (
            <Collapsible
              key={round.id}
              open={expandedRound === round.id}
              onOpenChange={(open) => setExpandedRound(open ? round.id : null)}
            >
              <div className="border rounded-lg">
                <CollapsibleTrigger asChild>
                  <div className="flex items-center justify-between p-3 cursor-pointer hover:bg-muted/30 transition-colors">
                    <div className="flex items-center gap-3">
                      {expandedRound === round.id ? (
                        <ChevronDown className="h-4 w-4" />
                      ) : (
                        <ChevronRight className="h-4 w-4" />
                      )}
                      <div>
                        <div className="font-medium">
                          Round {round.round_number}: {round.title}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {round.round_type === "reading" ? "Reading" : "Memorizing"} · {(round as any).prompts_per_participant || 1} cycle{((round as any).prompts_per_participant || 1) > 1 ? "s" : ""} · {(round as any).verses_per_prompt || 3} verse{((round as any).verses_per_prompt || 3) > 1 ? "s" : ""}/prompt
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                      <Badge className={statusColors[round.status]} variant="secondary">
                        {round.status}
                      </Badge>
                      {isEditable && (
                        <Select
                          value={round.status}
                          onValueChange={(v) => handleStatusChange(round.id, v as "planned" | "live" | "completed")}
                        >
                          <SelectTrigger className="w-28 h-7 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="planned">Planned</SelectItem>
                            <SelectItem value="live" disabled={hasLiveRound && round.status !== "live"}>
                              Live {hasLiveRound && round.status !== "live" ? "(blocked)" : ""}
                            </SelectItem>
                            <SelectItem value="completed">Completed</SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                      {isEditable && round.status !== "completed" && (
                        <Button size="icon" variant="ghost" onClick={() => openEditDialog(round)}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                      )}
                      {round.status !== "completed" && (
                        <Button
                          size="sm"
                          variant="default"
                          className="h-7 text-xs"
                          onClick={() => navigate(`/competition/${competitionId}/category/${categoryId}/round/${round.id}/host`)}
                        >
                          <Play className="h-3 w-3 mr-1" /> Start
                        </Button>
                      )}
                      {isEditable && round.status === "planned" && (
                        <Button size="icon" variant="ghost" onClick={() => deleteRound(round.id)}>
                          <Trash2 className="h-3.5 w-3.5 text-destructive" />
                        </Button>
                      )}
                    </div>
                  </div>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div className="border-t p-4">
                    <RoundDetail
                      roundId={round.id}
                      competitionId={competitionId}
                      participants={categoryParticipants}
                      isEditable={isEditable && round.status !== "completed"}
                      inheritedCriteria={
                        detail.getCriteriaForCategory(categoryId).length > 0
                          ? detail.getCriteriaForCategory(categoryId)
                          : detail.competitionCriteria
                      }
                      inheritedLabel={
                        detail.getCriteriaForCategory(categoryId).length > 0
                          ? "category-level"
                          : "competition-level"
                      }
                    />
                  </div>
                </CollapsibleContent>
              </div>
            </Collapsible>
          ))
        )}
      </div>

      <Dialog open={dialogOpen} onOpenChange={(open) => { if (!open) closeDialog(); else setDialogOpen(true); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingRound ? "Edit Round" : `Add Round to ${categoryName}`}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="p-3 rounded-lg bg-muted/30 border text-sm">
              <span className="text-muted-foreground">Category:</span>{" "}
              <span className="font-medium">{categoryName}</span>
            </div>
            <div className="space-y-2">
              <Label>Title *</Label>
              <Input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Memorization Round 1"
              />
            </div>
            <div className="space-y-2">
              <Label>Type</Label>
              <Select
                value={form.round_type}
                onValueChange={(v) => setForm({ ...form, round_type: v as "reading" | "memorizing" })}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="memorizing">Memorizing</SelectItem>
                  <SelectItem value="reading">Reading</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Cycles</Label>
                <Input
                  type="number"
                  min={1}
                  max={20}
                  value={form.prompts_per_participant}
                  onChange={(e) => setForm({ ...form, prompts_per_participant: parseInt(e.target.value) || 1 })}
                />
                <p className="text-xs text-muted-foreground">Each cycle gives every participant one prompt turn</p>
              </div>
              <div className="space-y-2">
                <Label>Verses per Prompt</Label>
                <Input
                  type="number"
                  min={1}
                  max={30}
                  value={form.verses_per_prompt}
                  onChange={(e) => setForm({ ...form, verses_per_prompt: parseInt(e.target.value) || 3 })}
                />
                <p className="text-xs text-muted-foreground">Number of verses in each prompt</p>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={closeDialog}>Cancel</Button>
            <Button onClick={editingRound ? handleEdit : handleAdd} disabled={!form.title.trim()}>
              {editingRound ? "Save Changes" : "Add Round"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
