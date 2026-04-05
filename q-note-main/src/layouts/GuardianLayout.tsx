import { Outlet } from "react-router-dom";
import { UnifiedSidebar } from "@/components/UnifiedSidebar";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { useGuardianSession } from "@/hooks/useGuardianSession";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useTranslation } from "react-i18next";

export function GuardianLayout() {
  const { session, loading, signOut } = useGuardianSession();
  const { t } = useTranslation();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <div className="animate-pulse text-muted-foreground">{t("app.loading")}</div>
      </div>
    );
  }

  if (!session) return null;

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background">
        <UnifiedSidebar
          role="guardian"
          userName={session.guardianName}
          photoUrl={session.photoUrl}
          onSignOut={signOut}
        />
        <main className="flex-1 flex flex-col">
          <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-xl">
            <div className="flex h-14 items-center px-4">
              <SidebarTrigger className="md:hidden" />
              <div className="ml-auto"><LanguageSwitcher variant="full" /></div>
            </div>
          </header>
          <div className="flex-1 p-6 lg:p-8">
            <Outlet context={session} />
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
}
