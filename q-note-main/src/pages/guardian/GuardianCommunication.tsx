import { useOutletContext } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { MessageSquare } from "lucide-react";
import type { GuardianSession } from "@/hooks/useGuardianSession";

export default function GuardianCommunication() {
  useOutletContext<GuardianSession>();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Communication</h1>
        <p className="text-muted-foreground mt-1">Message teachers and receive announcements</p>
      </div>

      <Card className="rounded-2xl border-border/60">
        <CardContent className="py-16 text-center text-muted-foreground">
          <MessageSquare className="h-10 w-10 mx-auto mb-3 opacity-50" />
          <p className="font-medium">Messaging Coming Soon</p>
          <p className="text-sm mt-1">You'll be able to communicate with your children's teachers here.</p>
        </CardContent>
      </Card>
    </div>
  );
}
