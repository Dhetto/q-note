import { useEffect, useRef } from "react";
import { ToastAction } from "@/components/ui/toast";
import { useToast } from "@/hooks/use-toast";

interface ToastFeedbackProps {
  feedback: {
    id: string;
    title: string;
    description: string;
    onUndo?: () => Promise<void> | void;
  } | null;
}

export function ToastFeedback({ feedback }: ToastFeedbackProps) {
  const { toast } = useToast();
  const shownIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!feedback || shownIdRef.current === feedback.id) return;
    shownIdRef.current = feedback.id;

    toast({
      title: feedback.title,
      description: feedback.description,
      action: feedback.onUndo ? (
        <ToastAction altText="Undo" onClick={() => feedback.onUndo?.()}>
          Undo
        </ToastAction>
      ) : undefined,
    });
  }, [feedback, toast]);

  return null;
}
