import { Play, Pause, Square } from "lucide-react";
import { MemorizationMode } from "@/hooks/useMemorization";

interface MemorizationButtonProps {
  mode: MemorizationMode;
  onPressStart: () => void;
  onPressEnd: () => void;
  onStop: () => void;
}

export const MemorizationButton = ({
  mode,
  onPressStart,
  onPressEnd,
  onStop,
}: MemorizationButtonProps) => {
  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    onPressStart();
  };

  const handleMouseUp = (e: React.MouseEvent) => {
    e.preventDefault();
    onPressEnd();
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    e.preventDefault();
    onPressStart();
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    e.preventDefault();
    onPressEnd();
  };

  const handleStopClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onStop();
  };

  const getIcon = () => {
    switch (mode) {
      case "PLAY":
        return <div className="w-4 h-4 rounded-full bg-white" />;
      case "PAUSE":
        return <Pause className="h-6 w-6" />;
      case "STOPPED":
      default:
        return <Play className="h-6 w-6" />;
    }
  };

  const getButtonStyle = () => {
    switch (mode) {
      case "PLAY":
        return "bg-primary text-primary-foreground shadow-lg shadow-primary/30";
      case "PAUSE":
        return "bg-muted-foreground text-white shadow-lg";
      case "STOPPED":
      default:
        return "bg-primary text-primary-foreground shadow-lg shadow-primary/30";
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-center gap-2">
      {/* Stop button - only show when not in STOPPED mode */}
      {mode !== "STOPPED" && (
        <button
          onClick={handleStopClick}
          className="w-10 h-10 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center shadow-lg transition-transform hover:scale-105 active:scale-95"
        >
          <Square className="h-4 w-4" />
        </button>
      )}
      
      {/* Main memorization button */}
      <button
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        onMouseLeave={onPressEnd}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className={`w-14 h-14 rounded-full flex items-center justify-center transition-all duration-200 hover:scale-105 active:scale-95 select-none ${getButtonStyle()}`}
      >
        {getIcon()}
      </button>
    </div>
  );
};
