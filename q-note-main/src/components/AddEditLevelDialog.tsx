import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { StudentLevel } from "@/hooks/useLevels";
import { useProgramLanguage } from "@/hooks/useProgramLanguage";
import { getDisplayName } from "@/services/programService";
import type { ProgramRecord } from "@/services/curriculumService";
import { useTranslation } from "react-i18next";

interface AddEditLevelDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (data: { level_code: string; program_id: string; order_index?: number }) => Promise<void>;
  level?: StudentLevel;
  programs: ProgramRecord[];
}

export function AddEditLevelDialog({ open, onOpenChange, onSave, level, programs }: AddEditLevelDialogProps) {
  const language = useProgramLanguage();
  const { t } = useTranslation();
  const [levelCode, setLevelCode] = useState("");
  const [programId, setProgramId] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;

    setLevelCode(level?.level_code ?? "");
    setProgramId(level?.program_id ?? programs[0]?.id ?? "");
  }, [level, open, programs]);

  const handleSubmit = async () => {
    if (!levelCode.trim() || !programId) return;

    setIsSubmitting(true);
    try {
      await onSave({
        level_code: levelCode.trim(),
        program_id: programId,
        order_index: level?.order_index,
      });
      onOpenChange(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{level ? t("levels.editLevel") : t("levels.addLevel")}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>{t("levels.program")}</Label>
            <Select value={programId} onValueChange={setProgramId}>
              <SelectTrigger>
                <SelectValue placeholder={t("levels.selectProgram")} />
              </SelectTrigger>
              <SelectContent>
                {programs.map((program) => (
                  <SelectItem key={program.id} value={program.id}>
                    {getDisplayName(program, language)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>{t("levels.levelCode")}</Label>
            <Input
              value={levelCode}
              onChange={(event) => setLevelCode(event.target.value)}
              placeholder={t("levels.levelCodePlaceholder")}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
            {t("common.cancel")}
          </Button>
          <Button onClick={handleSubmit} disabled={isSubmitting || !levelCode.trim() || !programId}>
            {isSubmitting ? t("common.saving") : level ? t("common.saveChanges") : t("levels.createLevel")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
