import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

export interface GuardianSession {
  guardianId: string;
  guardianName: string;
  userId: string;
  photoUrl?: string;
}

export function useGuardianSession() {
  const [session, setSession] = useState<GuardianSession | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const loginType = sessionStorage.getItem("login_type");
    const guardianId = sessionStorage.getItem("guardian_id");
    const guardianName = sessionStorage.getItem("guardian_name");
    const userId = sessionStorage.getItem("guardian_user_id");
    const photoUrl = sessionStorage.getItem("guardian_photo_url");

    if (loginType === "guardian" && guardianId && guardianName) {
      setSession({ guardianId, guardianName, userId: userId || "", photoUrl: photoUrl || undefined });
    } else {
      navigate("/");
    }
    setLoading(false);
  }, [navigate]);

  const signOut = () => {
    sessionStorage.removeItem("guardian_id");
    sessionStorage.removeItem("guardian_name");
    sessionStorage.removeItem("guardian_user_id");
    sessionStorage.removeItem("guardian_photo_url");
    sessionStorage.removeItem("login_type");
    navigate("/");
  };

  return { session, loading, signOut };
}
