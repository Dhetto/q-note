import { createContext, useContext, useState, ReactNode, useEffect } from "react";

interface Teacher {
  id: string;
  user_id: string;
  name: string;
  gender?: 'male' | 'female' | 'other';
  contact?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

interface TeacherContextType {
  selectedTeacher: Teacher | null;
  setSelectedTeacher: (teacher: Teacher | null) => void;
}

const TeacherContext = createContext<TeacherContextType | undefined>(undefined);

const STORAGE_KEY = "lovable_selected_teacher";

export function TeacherProvider({ children }: { children: ReactNode }) {
  const [selectedTeacher, setSelectedTeacher] = useState<Teacher | null>(() => {
    // Load from localStorage on initial mount
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : null;
  });

  // Save to localStorage whenever selectedTeacher changes
  useEffect(() => {
    if (selectedTeacher) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(selectedTeacher));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  }, [selectedTeacher]);

  return (
    <TeacherContext.Provider value={{ selectedTeacher, setSelectedTeacher }}>
      {children}
    </TeacherContext.Provider>
  );
}

export function useTeacher() {
  const context = useContext(TeacherContext);
  if (context === undefined) {
    throw new Error("useTeacher must be used within a TeacherProvider");
  }
  return context;
}

export type { Teacher };
