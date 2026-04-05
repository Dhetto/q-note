import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface MemorizationVerseDisplayProps {
  verseNumber: number;
  text: string;
  revealedText: string;
  fontSize?: number;
  isHidden: boolean;
  isRevealing: boolean;
  isActive: boolean; // memorization mode is active
}

export const MemorizationVerseDisplay = ({
  verseNumber,
  text,
  revealedText,
  fontSize = 24,
  isHidden,
  isRevealing,
  isActive,
}: MemorizationVerseDisplayProps) => {
  // If memorization is not active, show full text
  if (!isActive) {
    return null; // Will use regular VerseDisplay
  }

  const isFullyRevealed = revealedText.length >= text.length;

  return (
    <Card className={isRevealing ? "ring-2 ring-primary/50" : ""}>
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <div className="flex flex-col gap-1 shrink-0">
            <Badge 
              variant={isFullyRevealed ? "default" : isRevealing ? "secondary" : "outline"} 
              className="font-mono"
            >
              {verseNumber}
            </Badge>
          </div>
          <div className="flex-1 min-w-0">
            <div
              className="leading-loose quran-text"
              style={{ fontSize: `${fontSize}px` }}
              dir="rtl"
            >
              {isHidden ? (
                <span className="text-muted-foreground/30 select-none">
                  {"•".repeat(Math.min(text.length, 50))}
                </span>
              ) : (
                <>
                  <span className="text-foreground">{revealedText}</span>
                  {!isFullyRevealed && (
                    <span className="text-muted-foreground/30 select-none">
                      {text.substring(revealedText.length)}
                    </span>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
