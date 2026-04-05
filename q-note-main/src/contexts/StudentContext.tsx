import { createContext, useContext, useState, ReactNode, useEffect } from "react";

interface Student {
  id: string;
  user_id: string;
  name: string;
  created_at: string;
  updated_at: string;
}

interface StudentContextType {
  selectedStudent: Student | null;
  setSelectedStudent: (student: Student | null) => void;
}

const StudentContext = createContext<StudentContextType | undefined>(undefined);

const STORAGE_KEY = "lovable_selected_student";

export function StudentProvider({ children }: { children: ReactNode }) {
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(() => {
    // Load from localStorage on initial mount
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : null;
  });

  // Save to localStorage whenever selectedStudent changes
  useEffect(() => {
    if (selectedStudent) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(selectedStudent));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  }, [selectedStudent]);

  return (
    <StudentContext.Provider value={{ selectedStudent, setSelectedStudent }}>
      {children}
    </StudentContext.Provider>
  );
}

export function useStudent() {
  const context = useContext(StudentContext);
  if (context === undefined) {
    throw new Error("useStudent must be used within a StudentProvider");
  }
  return context;
}

export type { Student };
