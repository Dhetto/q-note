import { useTranslation } from "react-i18next";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Pencil, Volume2 } from "lucide-react";
import { TheoryEntry, THEORY_MODULES } from "@/hooks/useTheory";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entry: TheoryEntry | null;
  onEdit?: (entry: TheoryEntry) => void;
}

export function TheoryPreviewDialog({ open, onOpenChange, entry, onEdit }: Props) {
  const { t } = useTranslation();

  if (!entry) return null;

  const moduleLabel = THEORY_MODULES.find((m) => m.key === entry.module);

  const renderMarkdown = (text: string) => {
    return text.split("\n").map((line, i) => {
      if (!line.trim()) return <br key={i} />;
      return <p key={i} className="mb-1">{line}</p>;
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1.5">
              <DialogTitle className="text-xl">{entry.title}</DialogTitle>
              <div className="flex gap-2 flex-wrap">
                <Badge variant="secondary">
                  {moduleLabel ? t(moduleLabel.labelKey) : entry.module}
                </Badge>
                {entry.category && (
                  <Badge variant="outline">{entry.category}</Badge>
                )}
                {!entry.is_published && (
                  <Badge variant="destructive">{t("common.draft") || "Draft"}</Badge>
                )}
              </div>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-5 mt-2">
          {/* Main content */}
          <div className="prose prose-sm max-w-none text-foreground leading-relaxed">
            {renderMarkdown(entry.content)}
          </div>

          {/* Example */}
          {entry.example && (
            <>
              <Separator />
              <div>
                <h4 className="text-sm font-semibold text-primary mb-2">
                  {t("theory.fields.example")}
                </h4>
                <div className="bg-muted/50 rounded-lg p-3 text-sm leading-relaxed">
                  {renderMarkdown(entry.example)}
                </div>
              </div>
            </>
          )}

          {/* Common Mistakes */}
          {entry.common_mistakes && (
            <>
              <Separator />
              <div>
                <h4 className="text-sm font-semibold text-destructive mb-2">
                  {t("theory.fields.commonMistakes")}
                </h4>
                <div className="bg-destructive/5 border border-destructive/20 rounded-lg p-3 text-sm leading-relaxed">
                  {renderMarkdown(entry.common_mistakes)}
                </div>
              </div>
            </>
          )}

          {/* Correction Tips */}
          {entry.correction_tips && (
            <>
              <Separator />
              <div>
                <h4 className="text-sm font-semibold text-emerald-600 mb-2">
                  {t("theory.fields.correctionTips")}
                </h4>
                <div className="bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800 rounded-lg p-3 text-sm leading-relaxed">
                  {renderMarkdown(entry.correction_tips)}
                </div>
              </div>
            </>
          )}

          {/* Media */}
          {(entry.audio_url || entry.image_url) && (
            <>
              <Separator />
              <div className="space-y-3">
                <h4 className="text-sm font-semibold mb-2">
                  {t("theory.tabs.media")}
                </h4>
                {entry.audio_url && (
                  <div className="flex items-center gap-2">
                    <Volume2 className="h-4 w-4 text-muted-foreground" />
                    <audio controls src={entry.audio_url} className="h-8 flex-1" />
                  </div>
                )}
                {entry.image_url && (
                  <img
                    src={entry.image_url}
                    alt={entry.title}
                    className="max-h-60 rounded-lg border object-contain"
                  />
                )}
              </div>
            </>
          )}
        </div>

        <DialogFooter className="mt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t("common.close") || "Close"}
          </Button>
          {onEdit && (
            <Button onClick={() => { onOpenChange(false); onEdit(entry); }}>
              <Pencil className="h-4 w-4 mr-2" />
              {t("common.edit") || "Edit"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
