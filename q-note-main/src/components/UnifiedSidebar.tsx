import {
  Home, CalendarDays, ScrollText, Library, Dumbbell, BarChart3, User,
  Users, FileCheck, Settings, MessageSquare, Baby, Trophy, BookOpen
} from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarMenu,
  SidebarMenuButton, SidebarMenuItem, SidebarFooter, SidebarHeader,
} from "@/components/ui/sidebar";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { LogOut } from "lucide-react";

export type AppRole = "admin" | "teacher" | "student" | "guardian";

interface MenuItem {
  title: string;
  url: string;
  icon: React.ElementType;
}

interface UnifiedSidebarProps {
  role: AppRole;
  userName: string;
  photoUrl?: string | null;
  onSignOut: () => void;
}

function getMenuItems(role: AppRole, t: any): MenuItem[] {
  switch (role) {
    case "student":
      return [
        { title: t("nav.dashboard", "Dashboard"), url: "/student", icon: Home },
        { title: t("nav.sessions", "Sessions"), url: "/student/sessions", icon: CalendarDays },
        { title: t("nav.myNotes", "My Notes"), url: "/student/notes", icon: ScrollText },
        { title: t("nav.topics", "Topics"), url: "/student/topics", icon: Library },
        { title: t("nav.practice", "Practice"), url: "/student/practice", icon: Dumbbell },
        { title: t("nav.reports", "Reports"), url: "/student/reports", icon: BarChart3 },
        { title: t("nav.profile", "Profile"), url: "/student/profile", icon: User },
      ];
    case "teacher":
      return [
        { title: t("nav.dashboard", "Dashboard"), url: "/teacher", icon: Home },
        { title: t("nav.sessions", "Sessions"), url: "/teacher/sessions", icon: CalendarDays },
        { title: t("nav.students", "Students"), url: "/teacher/students", icon: Users },
        { title: t("nav.corrections", "Corrections"), url: "/teacher/corrections", icon: FileCheck },
        { title: t("nav.topics", "Topics"), url: "/teacher/modules", icon: Library },
        { title: t("nav.practice", "Practice"), url: "/teacher/practice", icon: Dumbbell },
        { title: t("nav.reports", "Reports"), url: "/teacher/reports", icon: BarChart3 },
        { title: t("nav.profile", "Profile"), url: "/teacher/profile", icon: User },
      ];
    case "guardian":
      return [
        { title: t("nav.dashboard", "Dashboard"), url: "/guardian", icon: Home },
        { title: t("nav.children", "Children"), url: "/guardian/children", icon: Baby },
        { title: t("nav.sessions", "Sessions"), url: "/guardian/sessions", icon: CalendarDays },
        { title: t("nav.reports", "Reports"), url: "/guardian/reports", icon: BarChart3 },
        { title: t("nav.communication", "Communication"), url: "/guardian/communication", icon: MessageSquare },
        { title: t("nav.profile", "Profile"), url: "/guardian/profile", icon: User },
      ];
    case "admin":
      return [
        { title: t("nav.dashboard", "Dashboard"), url: "/dashboard", icon: Home },
        { title: t("nav.sessions", "Sessions"), url: "/sessions", icon: CalendarDays },
        { title: t("nav.practice", "Practice"), url: "/practice", icon: Dumbbell },
        { title: t("nav.reports", "Reports"), url: "/reports", icon: BarChart3 },
        { title: t("nav.settings", "Settings"), url: "/settings", icon: Settings },
      ];
    default:
      return [];
  }
}

function getRoleLabel(role: AppRole): string {
  switch (role) {
    case "admin": return "admin";
    case "teacher": return "teacher";
    case "student": return "student";
    case "guardian": return "guardian";
  }
}

export function UnifiedSidebar({ role, userName, photoUrl, onSignOut }: UnifiedSidebarProps) {
  const location = useLocation();
  const { t } = useTranslation();
  const menuItems = getMenuItems(role, t);

  const isActive = (path: string) => {
    // Exact match for dashboard/home routes
    const dashboardPaths = ["/student", "/teacher", "/guardian", "/dashboard"];
    if (dashboardPaths.includes(path)) return location.pathname === path;
    return location.pathname.startsWith(path);
  };

  const initials = userName
    ? userName.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)
    : "?";

  return (
    <Sidebar collapsible="icon" className="border-r-0">
      <SidebarHeader className="p-5 pb-6">
        <Link to={role === "admin" ? "/dashboard" : `/${role}`} className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-primary flex items-center justify-center shadow-md">
            <BookOpen className="h-5 w-5 text-primary-foreground" />
          </div>
          <span className="text-xl font-bold tracking-tight text-foreground group-data-[collapsible=icon]:hidden">
            Q-Note
          </span>
        </Link>
      </SidebarHeader>

      <SidebarContent className="px-3">
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu className="space-y-1">
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.url}>
                  <SidebarMenuButton
                    asChild
                    isActive={isActive(item.url)}
                    className="h-11 rounded-xl text-[15px] font-medium transition-all data-[active=true]:bg-primary data-[active=true]:text-primary-foreground data-[active=true]:shadow-md hover:bg-accent"
                  >
                    <Link to={item.url}>
                      <item.icon className="h-[18px] w-[18px]" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="p-4 pb-5">
        <div className="flex items-center gap-3 group-data-[collapsible=icon]:justify-center">
          <Avatar className="h-10 w-10 border-2 border-primary/20 shadow-sm">
            <AvatarImage src={photoUrl || undefined} alt={userName} className="object-cover" />
            <AvatarFallback className="bg-primary/10 text-primary text-sm font-bold">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0 group-data-[collapsible=icon]:hidden">
            <p className="text-sm font-semibold truncate">{userName}</p>
            <p className="text-xs text-muted-foreground">{t(`roles.${getRoleLabel(role)}`)}</p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={onSignOut}
            className="h-8 w-8 rounded-lg text-muted-foreground hover:text-destructive group-data-[collapsible=icon]:hidden"
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
