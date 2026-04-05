import { useState, useRef, useCallback, useEffect } from "react";

export type MemorizationMode = "STOPPED" | "PLAY" | "PAUSE";

interface MemorizationState {
  mode: MemorizationMode;
  currentVerseIndex: number;
  currentCharIndex: number;
  startTime: number | null;
  totalLettersRevealed: number;
}

interface UseMemorizationProps {
  filteredVerses: { numberInSurah: number; text: string }[];
  surahNumber: number;
  onSessionEnd?: (sessionData: {
    surahNumber: number;
    verseIds: number[];
    startTime: number;
    endTime: number;
    durationMs: number;
    totalLettersRevealed: number;
  }) => void;
}

export const useMemorization = ({ filteredVerses, surahNumber, onSessionEnd }: UseMemorizationProps) => {
  const [state, setState] = useState<MemorizationState>({
    mode: "STOPPED",
    currentVerseIndex: 0,
    currentCharIndex: 0,
    startTime: null,
    totalLettersRevealed: 0,
  });

  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  const REVEAL_SPEED_MS = 150;

  const clearRevealInterval = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const endSession = useCallback(() => {
    clearRevealInterval();
    
    const currentState = stateRef.current;
    if (currentState.startTime && currentState.totalLettersRevealed > 0) {
      const endTime = Date.now();
      onSessionEnd?.({
        surahNumber,
        verseIds: filteredVerses.map(v => v.numberInSurah),
        startTime: currentState.startTime,
        endTime,
        durationMs: endTime - currentState.startTime,
        totalLettersRevealed: currentState.totalLettersRevealed,
      });
    }

    setState({
      mode: "STOPPED",
      currentVerseIndex: 0,
      currentCharIndex: 0,
      startTime: null,
      totalLettersRevealed: 0,
    });
  }, [clearRevealInterval, filteredVerses, surahNumber, onSessionEnd]);

  const startReveal = useCallback(() => {
    if (filteredVerses.length === 0) return;

    clearRevealInterval();

    setState(prev => ({
      ...prev,
      mode: "PLAY",
      startTime: prev.startTime ?? Date.now(),
    }));

    intervalRef.current = setInterval(() => {
      setState(prev => {
        const currentVerse = filteredVerses[prev.currentVerseIndex];
        if (!currentVerse) {
          // All verses revealed
          clearRevealInterval();
          return { ...prev, mode: "PAUSE" };
        }

        const verseLength = currentVerse.text.length;
        const nextCharIndex = prev.currentCharIndex + 1;

        if (nextCharIndex >= verseLength) {
          // Move to next verse
          const nextVerseIndex = prev.currentVerseIndex + 1;
          if (nextVerseIndex >= filteredVerses.length) {
            // All verses done
            clearRevealInterval();
            return {
              ...prev,
              currentCharIndex: verseLength,
              totalLettersRevealed: prev.totalLettersRevealed + 1,
              mode: "PAUSE",
            };
          }
          return {
            ...prev,
            currentVerseIndex: nextVerseIndex,
            currentCharIndex: 0,
            totalLettersRevealed: prev.totalLettersRevealed + 1,
          };
        }

        return {
          ...prev,
          currentCharIndex: nextCharIndex,
          totalLettersRevealed: prev.totalLettersRevealed + 1,
        };
      });
    }, REVEAL_SPEED_MS);
  }, [filteredVerses, clearRevealInterval]);

  const pauseReveal = useCallback(() => {
    clearRevealInterval();
    setState(prev => ({ ...prev, mode: "PAUSE" }));
  }, [clearRevealInterval]);

  const handlePressStart = useCallback(() => {
    if (state.mode === "STOPPED" || state.mode === "PAUSE") {
      startReveal();
    }
  }, [state.mode, startReveal]);

  const handlePressEnd = useCallback(() => {
    if (state.mode === "PLAY") {
      pauseReveal();
    }
  }, [state.mode, pauseReveal]);

  const stopMemorization = useCallback(() => {
    endSession();
  }, [endSession]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearRevealInterval();
    };
  }, [clearRevealInterval]);

  // Get revealed text for a specific verse
  const getRevealedText = useCallback((verseIndex: number, fullText: string): string => {
    if (state.mode === "STOPPED") {
      return fullText;
    }

    if (verseIndex < state.currentVerseIndex) {
      // Already fully revealed
      return fullText;
    }

    if (verseIndex > state.currentVerseIndex) {
      // Not yet revealed
      return "";
    }

    // Current verse being revealed
    return fullText.substring(0, state.currentCharIndex);
  }, [state.mode, state.currentVerseIndex, state.currentCharIndex]);

  const isVerseHidden = useCallback((verseIndex: number): boolean => {
    if (state.mode === "STOPPED") return false;
    return verseIndex > state.currentVerseIndex;
  }, [state.mode, state.currentVerseIndex]);

  const isVerseRevealing = useCallback((verseIndex: number): boolean => {
    if (state.mode === "STOPPED") return false;
    return verseIndex === state.currentVerseIndex;
  }, [state.mode, state.currentVerseIndex]);

  return {
    mode: state.mode,
    currentVerseIndex: state.currentVerseIndex,
    currentCharIndex: state.currentCharIndex,
    handlePressStart,
    handlePressEnd,
    stopMemorization,
    getRevealedText,
    isVerseHidden,
    isVerseRevealing,
  };
};
