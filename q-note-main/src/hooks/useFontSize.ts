import { useState, useEffect } from "react";

const STORAGE_KEY = "qnote_book_font_size";
const DEFAULT_SIZE = 24;
const MIN_SIZE = 12;
const MAX_SIZE = 32;
const STEP = 2;

export const useFontSize = () => {
  const [fontSize, setFontSize] = useState<number>(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? parseInt(stored, 10) : DEFAULT_SIZE;
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, fontSize.toString());
  }, [fontSize]);

  const increase = () => {
    setFontSize((prev) => Math.min(prev + STEP, MAX_SIZE));
  };

  const decrease = () => {
    setFontSize((prev) => Math.max(prev - STEP, MIN_SIZE));
  };

  const reset = () => {
    setFontSize(DEFAULT_SIZE);
  };

  const canIncrease = fontSize < MAX_SIZE;
  const canDecrease = fontSize > MIN_SIZE;

  return {
    fontSize,
    increase,
    decrease,
    reset,
    canIncrease,
    canDecrease,
  };
};
