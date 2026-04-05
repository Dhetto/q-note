import { useState } from "react";
import { Plus, Trash2, Shield, Eye, Gavel } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import type { useCompetitionDetail } from "@/hooks/useCompetitionDetail";

interface Props {
  detail: ReturnType<typeof useCompetitionDetail>;
  isEditable: boolean;
}

const roleIcons: Record<string, React.ReactNode> = {
  admin: <Shield className="h-3.5 w-3.5" />,
  judge: <Gavel className="h-3.5 w-3.5" />,
  viewer: <Eye className="h-3.5 w-3.5" />,
};

const roleColors: Record<string, string> = {
  admin: "bg-primary/10 text-primary",
  judge: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  viewer: "bg-muted text-muted-foreground",
};

export function MemberManager({ detail, isEditable }: Props) {
  const { members, addMember, deleteMember } = detail;
  const [adding, setAdding] = useState(false);
  const [userId, setUserId] = useState("");
  const [role, setRole] = useState<"admin" | "judge" | "viewer">("judge");

  const handleAdd = async () => {
    if (!userId.trim()) return;
    await addMember({ user_id: userId.trim(), role });
    setUserId("");
    setAdding(false);
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-lg">Team Members ({members.length})</CardTitle>
        {isEditable && (
          <Button size="sm" variant="outline" onClick={() => setAdding(true)}>
            <Plus className="h-4 w-4 mr-1" /> Add Member
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-3">
        {adding && (
          <div className="flex items-center gap-2 p-3 border rounded-lg bg-muted/30">
            <div className="flex-1 space-y-2">
              <Label className="text-xs">User ID (share this with judges to get their ID)</Label>
              <Input
                placeholder="Enter user ID..."
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
              />
            </div>
            <Select value={role} onValueChange={(v) => setRole(v as "admin" | "judge" | "viewer")}>
              <SelectTrigger className="w-28">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="admin">Admin</SelectItem>
                <SelectItem value="judge">Judge</SelectItem>
                <SelectItem value="viewer">Viewer</SelectItem>
              </SelectContent>
            </Select>
            <Button size="sm" onClick={handleAdd}>Add</Button>
            <Button size="sm" variant="ghost" onClick={() => setAdding(false)}>Cancel</Button>
          </div>
        )}

        {members.length === 0 && !adding ? (
          <p className="text-sm text-muted-foreground text-center py-6">
            No team members. Add judges and viewers to manage scoring.
          </p>
        ) : (
          members.map((m) => (
            <div key={m.id} className="flex items-center justify-between p-3 border rounded-lg">
              <div className="flex items-center gap-3">
                <Badge className={roleColors[m.role]} variant="secondary">
                  <span className="flex items-center gap-1">
                    {roleIcons[m.role]}
                    {m.role.charAt(0).toUpperCase() + m.role.slice(1)}
                  </span>
                </Badge>
                <span className="text-sm text-muted-foreground font-mono">{m.user_id.slice(0, 8)}...</span>
              </div>
              {isEditable && (
                <Button size="icon" variant="ghost" onClick={() => deleteMember(m.id)}>
                  <Trash2 className="h-3.5 w-3.5 text-destructive" />
                </Button>
              )}
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
