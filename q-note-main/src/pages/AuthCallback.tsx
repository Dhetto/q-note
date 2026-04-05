import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { authService } from "@/services/authService";
import { useToast } from "@/hooks/use-toast";

const AuthCallback = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { toast } = useToast();

  useEffect(() => {
    let isMounted = true;

    authService.handleAuthCallback().then((result) => {
      if (!isMounted) return;

      if (result.success && result.data?.session) {
        navigate("/dashboard", { replace: true });
        return;
      }

      if (result.error) {
        toast({
          title: t("auth.errorTitle"),
          description: result.error,
          variant: "destructive",
        });
        navigate("/", { replace: true });
        return;
      }

      authService.getSession().then((sessionResult) => {
        if (!isMounted) return;
        const session = sessionResult.data?.session;
        navigate(session ? "/dashboard" : "/", { replace: true });
      });
    });

    return () => {
      isMounted = false;
    };
  }, [navigate, t, toast]);

  return (
    <div className="flex items-center justify-center min-h-screen bg-background">
      <div className="animate-pulse text-muted-foreground">{t("auth.verifying")}</div>
    </div>
  );
};

export default AuthCallback;
