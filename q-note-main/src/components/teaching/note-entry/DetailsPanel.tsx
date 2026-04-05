import { useEffect, useRef, useState } from "react";
import { ChevronDown, Mic, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { AudioRecorder } from "@/utils/audioRecorder";
import { cn } from "@/lib/utils";

interface DetailsPanelProps {
  detail: string;
  onDetailChange: (value: string) => void;
  audioBlob: Blob | null;
  onAudioChange: (blob: Blob | null) => void;
}

export function DetailsPanel({ detail, onDetailChange, audioBlob, onAudioChange }: DetailsPanelProps) {
  const [open, setOpen] = useState(true);
  const [isRecording, setIsRecording] = useState(false);
  const recorderRef = useRef(new AudioRecorder());

  useEffect(() => {
    return () => {
      if (isRecording) {
        recorderRef.current.stop().catch(() => undefined);
      }
    };
  }, [isRecording]);

  const handleRecordToggle = async () => {
    if (isRecording) {
      const blob = await recorderRef.current.stop();
      onAudioChange(blob);
      setIsRecording(false);
      return;
    }

    await recorderRef.current.start();
    setIsRecording(true);
  };

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <div className="rounded-3xl border bg-white shadow-sm">
        <CollapsibleTrigger asChild>
          <button type="button" className="flex w-full items-center justify-between px-4 py-3 text-left">
            <span className="text-sm font-semibold">Detail</span>
            <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} />
          </button>
        </CollapsibleTrigger>
        <CollapsibleContent className="space-y-3 px-4 pb-4">
          <Input
            value={detail}
            onChange={(event) => onDetailChange(event.target.value)}
            placeholder="Add detail..."
            className="rounded-2xl"
          />
          <div className="flex flex-wrap gap-3">
            <Button
              type="button"
              variant={isRecording ? "destructive" : "outline"}
              onClick={handleRecordToggle}
              className="rounded-2xl"
            >
              {isRecording ? <Square className="mr-2 h-4 w-4" /> : <Mic className="mr-2 h-4 w-4" />}
              {isRecording ? "Stop Recording" : audioBlob ? "Replace Audio" : "Record Audio"}
            </Button>
            {audioBlob && !isRecording && (
              <Button type="button" variant="ghost" onClick={() => onAudioChange(null)} className="rounded-2xl">
                Remove Audio
              </Button>
            )}
          </div>
        </CollapsibleContent>
      </div>
    </Collapsible>
  );
}
