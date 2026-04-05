import { useState, useEffect, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { surahs } from "@/data/surahs";

interface Props {
  open: boolean;
  onClose: () => void;
  onSelect: (surahNumber: number) => void;
}

export function RandomSurahSelector({ open, onClose, onSelect }: Props) {
  const [rolling, setRolling] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const startRolling = () => {
    setRolling(true);
    setSelected(null);
    let i = 0;
    intervalRef.current = setInterval(() => {
      i = (i + 1) % surahs.length;
      setCurrentIndex(i);
    }, 60);
  };

  const stopRolling = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    // Slow down effect
    let delay = 60;
    let remaining = 10 + Math.floor(Math.random() * 10);
    const slowDown = () => {
      remaining--;
      if (remaining <= 0) {
        setRolling(false);
        setSelected(surahs[currentIndex].number);
        return;
      }
      delay += 30;
      setCurrentIndex((prev) => (prev + 1) % surahs.length);
      setTimeout(slowDown, delay);
    };
    slowDown();
  };

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  const currentSurah = surahs[currentIndex];

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Random Surah Selection</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col items-center gap-6 py-6">
          <div className={`text-center transition-all duration-100 ${rolling ? "scale-110" : "scale-100"}`}>
            <div className="text-5xl font-bold text-primary mb-2">{currentSurah.number}</div>
            <div className="text-xl font-semibold quran-text" dir="rtl">{currentSurah.name}</div>
            <div className="text-sm text-muted-foreground mt-1">{currentSurah.name}</div>
            <div className="text-xs text-muted-foreground">{currentSurah.numberOfAyahs} verses</div>
          </div>

          {!selected ? (
            <Button
              size="lg"
              onClick={rolling ? stopRolling : startRolling}
              className={rolling ? "animate-pulse" : ""}
            >
              {rolling ? "Stop" : "Roll"}
            </Button>
          ) : (
            <div className="flex gap-2">
              <Button variant="outline" onClick={startRolling}>Roll Again</Button>
              <Button onClick={() => onSelect(selected)}>
                Confirm Selection
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
