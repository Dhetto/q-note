import { useState } from "react";
import { Plus, Trash2, Edit2, Check, X, ChevronDown, ChevronRight, ListOrdered, Users, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { RoundManager } from "@/components/competition/RoundManager";
import { CriteriaManager } from "@/components/competition/CriteriaManager";
import { Separator } from "@/components/ui/separator";
import { surahs } from "@/data/surahs";
import type { useCompetitionDetail } from "@/hooks/useCompetitionDetail";

export interface CategorySurahConfig {
  surah_start?: number;
  surah_end?: number;
  verses_per_prompt?: number;
}

interface Props {
  detail: ReturnType<typeof useCompetitionDetail>;
  isEditable: boolean;
  competitionId: string;
}

const statusColors: Record<string, string> = {
  planned: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  live: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  completed: "bg-muted text-muted-foreground",
};

export function CategoryManager({ detail, isEditable, competitionId }: Props) {
  const { categories, addCategory, updateCategory, deleteCategory, getRoundsForCategory, getParticipantsForCategory } = detail;
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [type, setType] = useState<"age_range" | "level_based">("age_range");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const [configCatId, setConfigCatId] = useState<string | null>(null);

  const handleAdd = async () => {
    if (!name.trim()) return;
    await addCategory({ name: name.trim(), category_type: type });
    setName("");
    setAdding(false);
  };

  const handleSaveConfig = async (catId: string, config: CategorySurahConfig) => {
    await updateCategory({ id: catId, config } as any);
    setConfigCatId(null);
  };

  const handleUpdate = async (id: string) => {
    if (!editName.trim()) return;
    await updateCategory({ id, name: editName.trim() });
    setEditingId(null);
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-lg">Categories & Rounds</CardTitle>
        {isEditable && (
          <Button size="sm" variant="outline" onClick={() => setAdding(true)}>
            <Plus className="h-4 w-4 mr-1" /> Add Category
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-3">
        {adding && (
          <div className="flex items-center gap-2 p-3 border rounded-lg bg-muted/30">
            <Input
              placeholder="Category name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="flex-1"
              onKeyDown={(e) => e.key === "Enter" && handleAdd()}
            />
            <Select value={type} onValueChange={(v) => setType(v as "age_range" | "level_based")}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="age_range">Age Range</SelectItem>
                <SelectItem value="level_based">Level</SelectItem>
              </SelectContent>
            </Select>
            <Button size="icon" variant="ghost" onClick={handleAdd}><Check className="h-4 w-4" /></Button>
            <Button size="icon" variant="ghost" onClick={() => { setAdding(false); setName(""); }}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        )}

        {categories.length === 0 && !adding ? (
          <p className="text-sm text-muted-foreground text-center py-6">No categories yet. Add a category to start creating rounds.</p>
        ) : (
          categories.map((cat) => {
            const catRounds = getRoundsForCategory(cat.id);
            const catParticipants = getParticipantsForCategory(cat.id);
            const isCatEditable = isEditable && (cat as any).status !== "completed";

            return (
              <Collapsible
                key={cat.id}
                open={expandedId === cat.id}
                onOpenChange={(open) => setExpandedId(open ? cat.id : null)}
              >
                <div className="border rounded-lg">
                  <CollapsibleTrigger asChild>
                    <div className="flex items-center justify-between p-3 cursor-pointer hover:bg-muted/30 transition-colors">
                      <div className="flex items-center gap-3">
                        {expandedId === cat.id ? (
                          <ChevronDown className="h-4 w-4" />
                        ) : (
                          <ChevronRight className="h-4 w-4" />
                        )}
                        {editingId === cat.id ? (
                          <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                            <Input
                              value={editName}
                              onChange={(e) => setEditName(e.target.value)}
                              onKeyDown={(e) => e.key === "Enter" && handleUpdate(cat.id)}
                              className="h-7 w-40"
                            />
                            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => handleUpdate(cat.id)}>
                              <Check className="h-3.5 w-3.5" />
                            </Button>
                            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setEditingId(null)}>
                              <X className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        ) : (
                          <div>
                            <div className="font-medium">{cat.name}</div>
                            <div className="text-xs text-muted-foreground flex items-center gap-2">
                              <span className="flex items-center gap-1">
                                <ListOrdered className="h-3 w-3" /> {catRounds.length} rounds
                              </span>
                              <span className="flex items-center gap-1">
                                <Users className="h-3 w-3" /> {catParticipants.length} participants
                              </span>
                              {(() => {
                                const cfg = (cat.config as CategorySurahConfig) || {};
                                if (cfg.surah_start || cfg.surah_end) {
                                  const startS = cfg.surah_start ? surahs.find(s => s.number === cfg.surah_start)?.name : "1";
                                  const endS = cfg.surah_end ? surahs.find(s => s.number === cfg.surah_end)?.name : "114";
                                  return (
                                    <span className="flex items-center gap-1">
                                      <BookOpen className="h-3 w-3" /> {startS}–{endS}
                                    </span>
                                  );
                                }
                                return null;
                              })()}
                            </div>
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                        <Badge variant="outline" className="text-xs">
                          {cat.category_type === "age_range" ? "Age Range" : "Level"}
                        </Badge>
                        <Badge className={statusColors[(cat as any).status || "planned"]} variant="secondary">
                          {((cat as any).status || "planned")}
                        </Badge>
                        {isEditable && (
                          <Select
                            value={(cat as any).status || "planned"}
                            onValueChange={(v) => updateCategory({ id: cat.id, status: v } as any)}
                          >
                            <SelectTrigger className="w-28 h-7 text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="planned">Planned</SelectItem>
                              <SelectItem value="live">Live</SelectItem>
                              <SelectItem value="completed">Completed</SelectItem>
                            </SelectContent>
                          </Select>
                        )}
                        {isEditable && editingId !== cat.id && (
                          <>
                            <Button size="icon" variant="ghost" className="h-7 w-7" title="Surah Range" onClick={() => setConfigCatId(configCatId === cat.id ? null : cat.id)}>
                              <BookOpen className="h-3.5 w-3.5" />
                            </Button>
                            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => { setEditingId(cat.id); setEditName(cat.name); }}>
                              <Edit2 className="h-3.5 w-3.5" />
                            </Button>
                            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => deleteCategory(cat.id)}>
                              <Trash2 className="h-3.5 w-3.5 text-destructive" />
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  </CollapsibleTrigger>
                  {configCatId === cat.id && (
                    <SurahRangeConfig
                      config={(cat.config as CategorySurahConfig) || {}}
                      onSave={(cfg) => handleSaveConfig(cat.id, cfg)}
                      onCancel={() => setConfigCatId(null)}
                    />
                  )}
                  <CollapsibleContent>
                    <div className="border-t p-4 space-y-4">
                      <CriteriaManager
                        title="Category Criteria Override"
                        criteria={detail.getCriteriaForCategory(cat.id)}
                        isEditable={isCatEditable}
                        onAdd={(c) => detail.addCategoryCriterion({ ...c, categoryId: cat.id })}
                        onUpdate={detail.updateCategoryCriterion}
                        onDelete={detail.deleteCategoryCriterion}
                        defaultCollapsed={true}
                        inheritedCriteria={detail.competitionCriteria}
                        inheritedLabel="competition-level"
                        onInheritedUpdate={detail.updateCompetitionCriterion}
                        onInheritedDelete={detail.deleteCompetitionCriterion}
                      />
                      <Separator />
                      <RoundManager
                        detail={detail}
                        isEditable={isCatEditable}
                        competitionId={competitionId}
                        categoryId={cat.id}
                        categoryName={cat.name}
                      />
                    </div>
                  </CollapsibleContent>
                </div>
              </Collapsible>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}

function SurahRangeConfig({ config, onSave, onCancel }: {
  config: CategorySurahConfig;
  onSave: (cfg: CategorySurahConfig) => void;
  onCancel: () => void;
}) {
  const [startSurah, setStartSurah] = useState(config.surah_start?.toString() || "");
  const [endSurah, setEndSurah] = useState(config.surah_end?.toString() || "");
  const [versesPerPrompt, setVersesPerPrompt] = useState(config.verses_per_prompt?.toString() || "3");

  const startNum = startSurah ? parseInt(startSurah) : undefined;
  const endNum = endSurah ? parseInt(endSurah) : undefined;
  const startSurahData = startNum ? surahs.find(s => s.number === startNum) : null;
  const endSurahData = endNum ? surahs.find(s => s.number === endNum) : null;

  return (
    <div className="border-t bg-muted/20 p-3 space-y-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1">
        <BookOpen className="h-3 w-3" /> Prompt Settings (Optional)
      </p>
      <p className="text-xs text-muted-foreground">
        Set the boundary for prompt randomization and the number of verses per prompt.
      </p>
      <div className="grid grid-cols-3 gap-3">
        <div>
          <label className="text-xs text-muted-foreground mb-1 block">Start Surah</label>
          <Select value={startSurah} onValueChange={setStartSurah}>
            <SelectTrigger className="h-8 text-xs">
              <SelectValue placeholder="Any" />
            </SelectTrigger>
            <SelectContent className="max-h-60">
              <SelectItem value="__none">Any (no limit)</SelectItem>
              {surahs.map(s => (
                <SelectItem key={s.number} value={s.number.toString()}>
                  {s.number}. {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {startSurahData && <p className="text-xs text-muted-foreground mt-0.5">{startSurahData.arabicName}</p>}
        </div>
        <div>
          <label className="text-xs text-muted-foreground mb-1 block">End Surah</label>
          <Select value={endSurah} onValueChange={setEndSurah}>
            <SelectTrigger className="h-8 text-xs">
              <SelectValue placeholder="Any" />
            </SelectTrigger>
            <SelectContent className="max-h-60">
              <SelectItem value="__none">Any (no limit)</SelectItem>
              {surahs.map(s => (
                <SelectItem key={s.number} value={s.number.toString()}>
                  {s.number}. {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {endSurahData && <p className="text-xs text-muted-foreground mt-0.5">{endSurahData.arabicName}</p>}
        </div>
        <div>
          <label className="text-xs text-muted-foreground mb-1 block">Verses per Prompt</label>
          <Input
            type="number"
            min={1}
            max={30}
            value={versesPerPrompt}
            onChange={(e) => setVersesPerPrompt(e.target.value)}
            className="h-8 text-xs"
            placeholder="3"
          />
          <p className="text-xs text-muted-foreground mt-0.5">Default: 3 verses</p>
        </div>
      </div>
      <div className="flex gap-2 justify-end">
        <Button size="sm" variant="ghost" onClick={onCancel}>Cancel</Button>
        <Button size="sm" onClick={() => {
          const cfg: CategorySurahConfig = {};
          const s = startSurah && startSurah !== "__none" ? parseInt(startSurah) : undefined;
          const e = endSurah && endSurah !== "__none" ? parseInt(endSurah) : undefined;
          const v = versesPerPrompt ? parseInt(versesPerPrompt) : undefined;
          if (s) cfg.surah_start = s;
          if (e) cfg.surah_end = e;
          if (v && v > 0) cfg.verses_per_prompt = v;
          onSave(cfg);
        }}>Save Settings</Button>
      </div>
    </div>
  );
}
