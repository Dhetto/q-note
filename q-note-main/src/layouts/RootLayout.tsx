import { useEffect, useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { UnifiedSidebar } from "@/components/UnifiedSidebar";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { useTranslation } from "react-i18next";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { authService } from "@/services/authService";

export const RootLayout = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [session, setSession] = useState<any>(undefined);

  useEffect(() => {
    const authStateResult = authService.onAuthStateChange((_event, session) => {
      setSession(session);
      if (!session) navigate("/");
    });
    const subscription = authStateResult.data?.subscription;

    authService.getSession().then((result) => {
      const session = result.data?.session;
      setSession(session);
      if (!session) navigate("/");
    });
    return () => subscription?.unsubscribe();
  }, [navigate]);

  const handleSignOut = async () => {
    await authService.signOut();
    navigate("/");
  };

  if (session === undefined) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-pulse text-muted-foreground">{t("app.loading")}</div>
      </div>
    );
  }

  if (!session) return null;

  const userName = session.user?.email?.split("@")[0] || "Admin";

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background">
        <UnifiedSidebar role="admin" userName={userName} onSignOut={handleSignOut} />
        <main className="flex-1 flex flex-col">
          <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-xl border-b">
            <div className="flex h-14 items-center px-4 gap-4">
              <SidebarTrigger />
              <Breadcrumbs />
              <div className="ml-auto"><LanguageSwitcher variant="full" /></div>
            </div>
          </header>
          <div className="flex-1 p-6 lg:p-8">
            <Outlet />
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
};
