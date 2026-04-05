import { useState } from "react";
import { Plus, Trash2, Edit2, Check, X, ChevronDown, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

export interface CriterionItem {
  id: string;
  name: string;
  weight_percentage: number;
}

interface Props {
  title: string;
  criteria: CriterionItem[];
  isEditable: boolean;
  onAdd: (c: { name: string; weight_percentage: number }) => Promise<void>;
  onUpdate: (c: { id: string; name?: string; weight_percentage?: number }) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  defaultCollapsed?: boolean;
  inheritedCriteria?: CriterionItem[];
  inheritedLabel?: string;
  /** Handlers for editing/deleting inherited criteria (at the parent level) */
  onInheritedUpdate?: (c: { id: string; name?: string; weight_percentage?: number }) => Promise<void>;
  onInheritedDelete?: (id: string) => Promise<void>;
}

export function CriteriaManager({
  title,
  criteria,
  isEditable,
  onAdd,
  onUpdate,
  onDelete,
  defaultCollapsed = false,
  inheritedCriteria,
  inheritedLabel,
  onInheritedUpdate,
  onInheritedDelete,
}: Props) {
  const [isOpen, setIsOpen] = useState(!defaultCollapsed);
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [newWeight, setNewWeight] = useState("25");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editWeight, setEditWeight] = useState("");

  const hasOwnCriteria = criteria.length > 0;
  const displayCriteria = hasOwnCriteria ? criteria : (inheritedCriteria || []);
  const isInherited = !hasOwnCriteria && (inheritedCriteria?.length || 0) > 0;
  const displayTotalWeight = displayCriteria.reduce((sum, c) => sum + Number(c.weight_percentage), 0);

  // Determine which handlers to use for displayed criteria
  const activeUpdate = isInherited ? onInheritedUpdate : onUpdate;
  const activeDelete = isInherited ? onInheritedDelete : onDelete;
  const canEditDisplayed = isEditable && !!activeUpdate && !!activeDelete;

  const handleAdd = async () => {
    if (!newName.trim()) return;
    await onAdd({ name: newName.trim(), weight_percentage: parseFloat(newWeight) || 25 });
    setNewName("");
    setNewWeight("25");
    setAdding(false);
  };

  const startEdit = (c: CriterionItem) => {
    setEditingId(c.id);
    setEditName(c.name);
    setEditWeight(String(c.weight_percentage));
  };

  const handleSaveEdit = async () => {
    if (!editingId || !editName.trim() || !activeUpdate) return;
    await activeUpdate({ id: editingId, name: editName.trim(), weight_percentage: parseFloat(editWeight) || 0 });
    setEditingId(null);
  };

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <CollapsibleTrigger asChild>
        <div className="flex items-center justify-between cursor-pointer hover:bg-muted/30 rounded-lg p-2 -mx-2 transition-colors">
          <div className="flex items-center gap-2">
            {isOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            <h4 className="font-semibold text-sm">{title}</h4>
            {isInherited && (
              <Badge variant="outline" className="text-xs">
                {inheritedLabel || "Inherited"}
              </Badge>
            )}
            {hasOwnCriteria && (
              <Badge variant="outline" className="text-xs">
                {criteria.length} criteria
              </Badge>
            )}
          </div>
          <Badge variant={displayTotalWeight === 100 ? "default" : "destructive"} className="text-xs">
            {displayTotalWeight}%
          </Badge>
        </div>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="space-y-2 pt-2">
          {displayCriteria.map((c) => (
            <div key={c.id} className={`flex items-center gap-2 p-2 border rounded ${isInherited ? "bg-muted/20" : ""}`}>
              {editingId === c.id ? (
                <>
                  <Input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleSaveEdit()}
                    className="flex-1 h-7 text-sm"
                    autoFocus
                  />
                  <Input
                    type="number"
                    value={editWeight}
                    onChange={(e) => setEditWeight(e.target.value)}
                    className="w-20 h-7 text-sm"
                    min={0}
                    max={100}
                  />
                  <span className="text-xs text-muted-foreground">%</span>
                  <Button size="icon" variant="ghost" className="h-7 w-7" onClick={handleSaveEdit}>
                    <Check className="h-3 w-3" />
                  </Button>
                  <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setEditingId(null)}>
                    <X className="h-3 w-3" />
                  </Button>
                </>
              ) : (
                <>
                  <span className="flex-1 text-sm font-medium">{c.name}</span>
                  {canEditDisplayed ? (
                    <>
                      <span className="text-sm text-muted-foreground">{c.weight_percentage}%</span>
                      <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => startEdit(c)}>
                        <Edit2 className="h-3 w-3" />
                      </Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => activeDelete!(c.id)}>
                        <Trash2 className="h-3 w-3 text-destructive" />
                      </Button>
                    </>
                  ) : (
                    <span className="text-sm text-muted-foreground">{c.weight_percentage}%</span>
                  )}
                </>
              )}
            </div>
          ))}

          {isInherited && isEditable && (
            <p className="text-xs text-muted-foreground italic px-2">
              Using {inheritedLabel || "inherited"} criteria. Add criteria here to override.
            </p>
          )}

          {adding && (
            <div className="flex items-center gap-2 p-2 border rounded bg-muted/30">
              <Input
                placeholder="Criterion name"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="flex-1 h-7 text-sm"
                onKeyDown={(e) => e.key === "Enter" && handleAdd()}
                autoFocus
              />
              <Input
                type="number"
                value={newWeight}
                onChange={(e) => setNewWeight(e.target.value)}
                className="w-20 h-7 text-sm"
              />
              <span className="text-xs">%</span>
              <Button size="sm" variant="ghost" onClick={handleAdd}>Save</Button>
              <Button size="sm" variant="ghost" onClick={() => setAdding(false)}>Cancel</Button>
            </div>
          )}

          {isEditable && !adding && (
            <Button size="sm" variant="outline" onClick={() => setAdding(true)} className="w-full">
              <Plus className="h-3.5 w-3.5 mr-1" /> Add Criterion
            </Button>
          )}
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}
