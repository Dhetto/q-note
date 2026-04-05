import { Home, BookOpen, FileText, BookMarked, ScrollText, User, LogOut, Settings, GraduationCap, Library } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarMenu,
  SidebarMenuButton, SidebarMenuItem, SidebarFooter, SidebarHeader,
} from "@/components/ui/sidebar";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";

interface StudentSidebarProps {
  studentName: string;
  photoUrl?: string | null;
  onSignOut: () => void;
}

export function StudentSidebar({ studentName, photoUrl, onSignOut }: StudentSidebarProps) {
  const location = useLocation();
  const { t } = useTranslation();

  const menuItems = [
    { title: t("nav.home"), url: "/student", icon: Home },
    { title: t("nav.sessions"), url: "/student/sessions", icon: GraduationCap },
    { title: t("nav.tahsin"), url: "/student/tahsin", icon: BookOpen },
    { title: t("nav.tajweed"), url: "/student/tajweed", icon: FileText },
    { title: t("nav.tahfidz"), url: "/student/tahfidz", icon: BookMarked },
    { title: t("nav.topics"), url: "/student/topics", icon: Library },
    { title: t("nav.notes"), url: "/student/notes", icon: ScrollText },
    { title: t("nav.profile"), url: "/student/profile", icon: User },
  ];

  const isActive = (path: string) => {
    if (path === "/student") return location.pathname === "/student";
    return location.pathname.startsWith(path);
  };

  const initials = studentName.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);

  return (
    <Sidebar collapsible="icon" className="border-r-0">
      <SidebarHeader className="p-5 pb-6">
        <Link to="/student" className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-primary flex items-center justify-center shadow-md">
            <BookOpen className="h-5 w-5 text-primary-foreground" />
          </div>
          <span className="text-xl font-bold tracking-tight text-foreground group-data-[collapsible=icon]:hidden">Q-Note</span>
        </Link>
      </SidebarHeader>
      <SidebarContent className="px-3">
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu className="space-y-1">
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.url}>
                  <SidebarMenuButton
                    asChild isActive={isActive(item.url)}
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
            <AvatarImage src={photoUrl || undefined} alt={studentName} className="object-cover" />
            <AvatarFallback className="bg-primary/10 text-primary text-sm font-bold">{initials}</AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0 group-data-[collapsible=icon]:hidden">
            <p className="text-sm font-semibold truncate">{studentName}</p>
          </div>
          <div className="flex items-center gap-1 group-data-[collapsible=icon]:hidden">
            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground">
              <Settings className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={onSignOut} className="h-8 w-8 rounded-lg text-muted-foreground hover:text-destructive">
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
