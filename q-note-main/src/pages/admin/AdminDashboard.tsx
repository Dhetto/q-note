import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, CalendarDays, BookOpen, BarChart3 } from "lucide-react";
import { useStudents } from "@/hooks/useStudents";
import { useTeachers } from "@/hooks/useTeachers";
import { useTranslation } from "react-i18next";

export default function AdminDashboard() {
  const { students } = useStudents();
  const { teachers } = useTeachers();
  const { t } = useTranslation();

  const stats = [
    { title: t("nav.students", "Students"), value: students.length, icon: Users, color: "text-blue-600" },
    { title: t("nav.teachers", "Teachers"), value: teachers.length, icon: Users, color: "text-green-600" },
    { title: t("nav.sessions", "Sessions"), value: "—", icon: CalendarDays, color: "text-orange-600" },
    { title: t("nav.modules", "Modules"), value: "—", icon: BookOpen, color: "text-purple-600" },
  ];

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold">{t("nav.dashboard", "Dashboard")}</h1>
        <p className="text-muted-foreground mt-1">System overview and quick actions</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <Card key={stat.title} className="rounded-2xl border-border/60 shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{stat.title}</CardTitle>
              <stat.icon className={`h-5 w-5 ${stat.color}`} />
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{stat.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
