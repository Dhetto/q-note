import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

export interface StudentSession {
  studentId: string;
  studentName: string;
  userId: string;
  photoUrl?: string;
}

export function useStudentSession() {
  const [session, setSession] = useState<StudentSession | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const loginType = sessionStorage.getItem("login_type");
    const studentId = sessionStorage.getItem("student_id");
    const studentName = sessionStorage.getItem("student_name");
    const userId = sessionStorage.getItem("student_user_id");
    const photoUrl = sessionStorage.getItem("student_photo_url");

    if (loginType === "student" && studentId && studentName) {
      setSession({ studentId, studentName, userId: userId || "", photoUrl: photoUrl || undefined });
    } else {
      navigate("/");
    }
    setLoading(false);
  }, [navigate]);

  const signOut = () => {
    sessionStorage.removeItem("student_id");
    sessionStorage.removeItem("student_name");
    sessionStorage.removeItem("student_user_id");
    sessionStorage.removeItem("student_photo_url");
    sessionStorage.removeItem("login_type");
    navigate("/");
  };

  return { session, loading, signOut };
}
