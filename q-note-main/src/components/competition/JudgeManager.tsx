import { useState } from "react";
import { Plus, Trash2, Gavel, Eye, EyeOff, Copy, Pencil, X, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { useCompetitionJudges, CompetitionJudge } from "@/hooks/useCompetitionJudges";
import { toast } from "sonner";

interface Props {
  competitionId: string;
  isEditable: boolean;
}

export function JudgeManager({ competitionId, isEditable }: Props) {
  const { judges, isLoading, addJudge, updateJudge, deleteJudge } = useCompetitionJudges(competitionId);
  const [adding, setAdding] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editUsername, setEditUsername] = useState("");
  const [editDisplayName, setEditDisplayName] = useState("");
  const [editPassword, setEditPassword] = useState("");
  const [showEditPassword, setShowEditPassword] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleAdd = async () => {
    if (!username.trim() || !password.trim()) {
      toast.error("Username and password are required");
      return;
    }
    if (password.length < 4) {
      toast.error("Password must be at least 4 characters");
      return;
    }
    setSubmitting(true);
    try {
      await addJudge({
        username: username.trim(),
        password: password.trim(),
        display_name: displayName.trim() || undefined,
      });
      setUsername("");
      setPassword("");
      setDisplayName("");
      setAdding(false);
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (judge: CompetitionJudge) => {
    setEditingId(judge.id);
    setEditUsername(judge.username);
    setEditDisplayName(judge.display_name || "");
    setEditPassword("");
    setShowEditPassword(false);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditPassword("");
  };

  const handleUpdate = async () => {
    if (!editUsername.trim()) {
      toast.error("Username is required");
      return;
    }
    if (editPassword && editPassword.length < 4) {
      toast.error("Password must be at least 4 characters");
      return;
    }
    setSaving(true);
    try {
      await updateJudge({
        judgeId: editingId!,
        username: editUsername.trim(),
        display_name: editDisplayName.trim() || undefined,
        password: editPassword || undefined,
      });
      setEditingId(null);
      setEditPassword("");
    } finally {
      setSaving(false);
    }
  };

  const copyUsername = (uname: string) => {
    navigator.clipboard.writeText(uname);
    toast.success("Username copied");
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="text-lg">Judges ({judges.length})</CardTitle>
          <p className="text-sm text-muted-foreground mt-1">
            Create judge accounts with username & password for scoring.
          </p>
        </div>
        {isEditable && (
          <Button size="sm" variant="outline" onClick={() => setAdding(true)}>
            <Plus className="h-4 w-4 mr-1" /> Add Judge
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-3">
        {adding && (
          <div className="p-4 border rounded-lg bg-muted/30 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Display Name</Label>
                <Input
                  placeholder="e.g. Ustaz Ahmad"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Username *</Label>
                <Input
                  placeholder="e.g. judge1"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Password *</Label>
                <div className="relative">
                  <Input
                    type={showPassword ? "text" : "password"}
                    placeholder="Min 4 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="absolute right-0 top-0 h-full px-3"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </Button>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button size="sm" variant="ghost" onClick={() => { setAdding(false); setUsername(""); setPassword(""); setDisplayName(""); }}>
                Cancel
              </Button>
              <Button size="sm" onClick={handleAdd} disabled={submitting}>
                {submitting ? "Creating..." : "Create Judge"}
              </Button>
            </div>
          </div>
        )}

        {isLoading ? (
          <p className="text-sm text-muted-foreground text-center py-6">Loading judges...</p>
        ) : judges.length === 0 && !adding ? (
          <p className="text-sm text-muted-foreground text-center py-6">
            No judges yet. Add judge accounts so they can score participants.
          </p>
        ) : (
          judges.map((judge) =>
            editingId === judge.id ? (
              <div key={judge.id} className="p-4 border rounded-lg bg-muted/30 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Display Name</Label>
                    <Input
                      value={editDisplayName}
                      onChange={(e) => setEditDisplayName(e.target.value)}
                      placeholder="e.g. Ustaz Ahmad"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Username *</Label>
                    <Input
                      value={editUsername}
                      onChange={(e) => setEditUsername(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">New Password (leave blank to keep)</Label>
                    <div className="relative">
                      <Input
                        type={showEditPassword ? "text" : "password"}
                        placeholder="Leave blank to keep"
                        value={editPassword}
                        onChange={(e) => setEditPassword(e.target.value)}
                      />
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="absolute right-0 top-0 h-full px-3"
                        onClick={() => setShowEditPassword(!showEditPassword)}
                      >
                        {showEditPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      </Button>
                    </div>
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <Button size="sm" variant="ghost" onClick={cancelEdit}>
                    <X className="h-3.5 w-3.5 mr-1" /> Cancel
                  </Button>
                  <Button size="sm" onClick={handleUpdate} disabled={saving}>
                    <Check className="h-3.5 w-3.5 mr-1" /> {saving ? "Saving..." : "Save"}
                  </Button>
                </div>
              </div>
            ) : (
              <div key={judge.id} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center gap-3">
                  <Badge className="bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200" variant="secondary">
                    <span className="flex items-center gap-1">
                      <Gavel className="h-3.5 w-3.5" />
                      Judge
                    </span>
                  </Badge>
                  <div>
                    <span className="text-sm font-medium">
                      {judge.display_name || judge.username}
                    </span>
                    <div className="flex items-center gap-1">
                      <span className="text-xs text-muted-foreground font-mono">@{judge.username}</span>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-5 w-5"
                        onClick={() => copyUsername(judge.username)}
                      >
                        <Copy className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                </div>
                {isEditable && (
                  <div className="flex items-center gap-1">
                    <Button size="icon" variant="ghost" onClick={() => startEdit(judge)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button size="icon" variant="ghost" onClick={() => deleteJudge(judge.id)}>
                      <Trash2 className="h-3.5 w-3.5 text-destructive" />
                    </Button>
                  </div>
                )}
              </div>
            )
          )
        )}
      </CardContent>
    </Card>
  );
}
