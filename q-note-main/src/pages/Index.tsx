import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Auth } from "@/components/Auth";
import { authService } from "@/services/authService";

const Index = () => {
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    authService.getSession().then((result) => {
      const session = result.data?.session;
      setSession(session);
      setLoading(false);
      if (session) {
        navigate("/dashboard");
      }
    });

    const authStateResult = authService.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) {
        navigate("/dashboard");
      }
    });
    const subscription = authStateResult.data?.subscription;

    return () => subscription?.unsubscribe();
  }, [navigate]);

  if (loading) {
    return null;
  }

  if (!session) {
    return <Auth />;
  }

  return null;
};

export default Index;
