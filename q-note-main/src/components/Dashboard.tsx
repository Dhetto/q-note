import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { BookOpen, CheckCircle2, Clock, Target } from "lucide-react";

export const Dashboard = () => {
  const stats = {
    totalVerses: 6236,
    memorized: 847,
    inProgress: 156,
    reviewsDue: 23,
  };

  const todayGoal = {
    target: 10,
    completed: 7,
  };

  const recentActivity = [
    { surah: "Al-Baqarah", ayah: "255", date: "Today", status: "memorized" },
    { surah: "Al-Mulk", ayah: "1-5", date: "Today", status: "reviewed" },
    { surah: "Ya-Sin", ayah: "1-12", date: "Yesterday", status: "in-progress" },
  ];

  const progressPercentage = (stats.memorized / stats.totalVerses) * 100;
  const todayProgress = (todayGoal.completed / todayGoal.target) * 100;

  return (
    <section className="container px-4 py-12">
      <div className="space-y-8">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Dashboard</h2>
          <p className="text-muted-foreground mt-2">Track your Quran memorization journey</p>
        </div>

        {/* Stats Grid */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card className="border-primary/20">
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2">
                <BookOpen className="h-4 w-4" />
                Total Progress
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.memorized}</div>
              <p className="text-xs text-muted-foreground">
                of {stats.totalVerses} verses
              </p>
              <Progress value={progressPercentage} className="mt-2" />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2">
                <Target className="h-4 w-4" />
                In Progress
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.inProgress}</div>
              <p className="text-xs text-muted-foreground">verses being learned</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2">
                <Clock className="h-4 w-4" />
                Reviews Due
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-secondary">{stats.reviewsDue}</div>
              <p className="text-xs text-muted-foreground">verses to review</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4" />
                Daily Goal
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {todayGoal.completed}/{todayGoal.target}
              </div>
              <p className="text-xs text-muted-foreground">verses today</p>
              <Progress value={todayProgress} className="mt-2" />
            </CardContent>
          </Card>
        </div>

        {/* Recent Activity */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>Your latest memorization sessions</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentActivity.map((activity, idx) => (
                <div key={idx} className="flex items-center justify-between border-b last:border-0 pb-4 last:pb-0">
                  <div className="space-y-1">
                    <div className="font-medium">{activity.surah}</div>
                    <div className="text-sm text-muted-foreground">
                      Ayah {activity.ayah} • {activity.date}
                    </div>
                  </div>
                  <Badge 
                    variant={
                      activity.status === "memorized" 
                        ? "default" 
                        : activity.status === "reviewed" 
                        ? "secondary" 
                        : "outline"
                    }
                  >
                    {activity.status}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
};
