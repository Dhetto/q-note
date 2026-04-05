import { Button } from "@/components/ui/button";
import { BookOpen, LayoutDashboard, ListChecks, LogOut } from "lucide-react";
import { authService } from "@/services/authService";
import { useToast } from "@/hooks/use-toast";

interface NavigationProps {
  activeView: "hero" | "dashboard" | "surahs" | "surah-detail";
  onViewChange: (view: "hero" | "dashboard" | "surahs" | "surah-detail") => void;
}

export const Navigation = ({ activeView, onViewChange }: NavigationProps) => {
  const { toast } = useToast();

  const handleSignOut = async () => {
    const { error } = await authService.signOut();
    if (error) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  return (
    <nav className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center px-4">
        <button 
          onClick={() => onViewChange("hero")}
          className="flex items-center gap-2 font-bold text-xl hover:opacity-80 transition-opacity"
        >
          <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center">
            <BookOpen className="h-5 w-5 text-primary-foreground" />
          </div>
          <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            Q Note
          </span>
        </button>
        
        <div className="ml-auto flex items-center gap-2">
          <Button
            variant={activeView === "dashboard" ? "default" : "ghost"}
            onClick={() => onViewChange("dashboard")}
            className="gap-2"
          >
            <LayoutDashboard className="h-4 w-4" />
            <span className="hidden sm:inline">Dashboard</span>
          </Button>
          <Button
            variant={activeView === "surahs" || activeView === "surah-detail" ? "default" : "ghost"}
            onClick={() => onViewChange("surahs")}
            className="gap-2"
          >
            <ListChecks className="h-4 w-4" />
            <span className="hidden sm:inline">Surahs</span>
          </Button>
          <Button
            variant="ghost"
            onClick={handleSignOut}
            className="gap-2"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Sign Out</span>
          </Button>
        </div>
      </div>
    </nav>
  );
};
