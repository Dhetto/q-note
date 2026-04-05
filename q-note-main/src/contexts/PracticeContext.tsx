import { createContext, useContext, useState, ReactNode, useEffect } from "react";

interface PracticeContextType {
  practiceDate: string;
  setPracticeDate: (date: string) => void;
}

const PracticeContext = createContext<PracticeContextType | undefined>(undefined);

export function PracticeProvider({ children }: { children: ReactNode }) {
  const [practiceDate, setPracticeDateState] = useState<string>(() => {
    const today = new Date().toISOString().split("T")[0];
    const stored = localStorage.getItem("lovable_practice_date");
    const storedDate = localStorage.getItem("lovable_practice_date_set");
    
    // Check if stored date is from today
    if (stored && storedDate === today) {
      return stored;
    }
    
    // Otherwise, use today's date
    return today;
  });

  const setPracticeDate = (date: string) => {
    setPracticeDateState(date);
    localStorage.setItem("lovable_practice_date", date);
    localStorage.setItem("lovable_practice_date_set", new Date().toISOString().split("T")[0]);
  };

  // Reset to today's date if it's a new day
  useEffect(() => {
    const today = new Date().toISOString().split("T")[0];
    const storedDate = localStorage.getItem("lovable_practice_date_set");
    
    if (storedDate !== today) {
      setPracticeDate(today);
    }
  }, []);

  return (
    <PracticeContext.Provider value={{ practiceDate, setPracticeDate }}>
      {children}
    </PracticeContext.Provider>
  );
}

export function usePractice() {
  const context = useContext(PracticeContext);
  if (context === undefined) {
    throw new Error("usePractice must be used within a PracticeProvider");
  }
  return context;
}

