import { useOutletContext } from "react-router-dom";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { LogOut } from "lucide-react";
import { useStudentSession } from "@/hooks/useStudentSession";
import type { StudentSession } from "@/hooks/useStudentSession";

export default function StudentProfile() {
  const session = useOutletContext<StudentSession>();
  const { signOut } = useStudentSession();

  const initials = session.studentName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="max-w-lg mx-auto">
      <Card className="rounded-2xl border-border/60 shadow-sm">
        <CardHeader className="items-center text-center pb-2">
          <Avatar className="h-24 w-24 mb-4 border-4 border-primary/20 shadow-md">
            <AvatarImage src={session.photoUrl || undefined} alt={session.studentName} className="object-cover" />
            <AvatarFallback className="bg-primary/10 text-primary text-3xl font-bold">
              {initials}
            </AvatarFallback>
          </Avatar>
          <h2 className="text-2xl font-bold text-foreground">{session.studentName}</h2>
          <p className="text-muted-foreground">Student</p>
        </CardHeader>
        <CardContent className="space-y-3 pt-4">
          <Button variant="outline" className="w-full gap-2 rounded-xl h-11" onClick={signOut}>
            <LogOut className="h-4 w-4" />
            Sign Out
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
