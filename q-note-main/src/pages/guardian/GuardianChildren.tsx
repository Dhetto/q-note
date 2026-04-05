import { useOutletContext } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, FileText, Calendar } from "lucide-react";
import type { GuardianSession } from "@/hooks/useGuardianSession";
import { userService } from "@/services/userService";

export default function GuardianChildren() {
  const session = useOutletContext<GuardianSession>();

  const { data: children = [], isLoading } = useQuery({
    queryKey: ["guardian-children", session.guardianId],
    queryFn: async () => {
      const { data } = await userService.getGuardianChildren(session.guardianId);
      const parsed = typeof data === "string" ? JSON.parse(data) : data;
      return (parsed as any[]) || [];
    },
  });

  if (isLoading) {
    return <div className="space-y-4"><Skeleton className="h-8 w-48" />{[1,2].map(i => <Skeleton key={i} className="h-24" />)}</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">My Children</h1>
        <p className="text-muted-foreground mt-1">{children.length} children linked to your account</p>
      </div>

      {children.length === 0 ? (
        <Card className="rounded-2xl border-border/60">
          <CardContent className="py-16 text-center text-muted-foreground">
            <Users className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p>No children linked to your account yet.</p>
            <p className="text-xs mt-1">Ask an administrator to link your children.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {children.map((c: any) => {
            const initials = c.name?.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2);
            return (
              <Card key={c.id} className="rounded-2xl border-border/60 shadow-sm">
                <CardContent className="p-5 flex items-center gap-4">
                  <Avatar className="h-14 w-14 border-2 border-primary/10">
                    <AvatarImage src={c.photo_url || undefined} />
                    <AvatarFallback className="bg-primary/10 text-primary font-bold text-lg">{initials}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <p className="font-semibold text-foreground text-lg">{c.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {c.age ? `Age ${c.age}` : ""}{c.level ? ` • Level: ${c.level}` : ""}
                    </p>
                    {c.teacher_name && <p className="text-xs text-muted-foreground mt-0.5">Teacher: {c.teacher_name}</p>}
                  </div>
                  <div className="flex flex-col gap-1.5 items-end">
                    <Badge variant="secondary" className="rounded-lg gap-1"><FileText className="h-3 w-3" />{c.notes_count || 0} notes</Badge>
                    <Badge variant="secondary" className="rounded-lg gap-1"><Calendar className="h-3 w-3" />{c.sessions_count || 0} sessions</Badge>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
