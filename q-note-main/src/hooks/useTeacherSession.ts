import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

export interface TeacherSession {
  teacherId: string;
  teacherName: string;
  userId: string;
  photoUrl?: string;
}

export function useTeacherSession() {
  const [session, setSession] = useState<TeacherSession | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const loginType = sessionStorage.getItem("login_type");
    const teacherId = sessionStorage.getItem("teacher_id");
    const teacherName = sessionStorage.getItem("teacher_name");
    const userId = sessionStorage.getItem("teacher_user_id") || "";
    const photoUrl = sessionStorage.getItem("teacher_photo_url");

    if (loginType === "teacher" && teacherId && teacherName) {
      setSession({ teacherId, teacherName, userId, photoUrl: photoUrl || undefined });
    } else {
      navigate("/");
    }
    setLoading(false);
  }, [navigate]);

  const signOut = () => {
    sessionStorage.removeItem("teacher_id");
    sessionStorage.removeItem("teacher_name");
    sessionStorage.removeItem("teacher_user_id");
    sessionStorage.removeItem("teacher_photo_url");
    sessionStorage.removeItem("login_type");
    navigate("/");
  };

  return { session, loading, signOut };
}
