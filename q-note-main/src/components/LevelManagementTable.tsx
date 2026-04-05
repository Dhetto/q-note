import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AddEditLevelDialog } from "@/components/AddEditLevelDialog";
import { useLevels, type StudentLevel } from "@/hooks/useLevels";
import { useProgramLanguage } from "@/hooks/useProgramLanguage";
import { getDisplayName } from "@/services/programService";
import { useTranslation } from "react-i18next";

export function LevelManagementTable() {
  const { t } = useTranslation();
  const { levels, programs, isLoading, addLevel, updateLevel, deleteLevel } = useLevels();
  const language = useProgramLanguage();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingLevel, setEditingLevel] = useState<StudentLevel | undefined>();
  const [levelToDelete, setLevelToDelete] = useState<StudentLevel | null>(null);

  const getProgramName = (programId: string) => {
    const program = programs.find((entry) => entry.id === programId);
    return program ? getDisplayName(program, language) : t("levels.unknownProgram");
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-32" />
        <Skeleton className="h-[280px] w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={() => { setEditingLevel(undefined); setDialogOpen(true); }} disabled={programs.length === 0}>
          <Plus className="mr-2 h-4 w-4" />
          {t("levels.addLevel")}
        </Button>
      </div>

      <div className="rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("levels.levelCode")}</TableHead>
              <TableHead>{t("levels.program")}</TableHead>
              <TableHead>{t("levels.modules")}</TableHead>
              <TableHead>{t("levels.order")}</TableHead>
              <TableHead className="text-right">{t("common.actions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {levels.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="h-32 text-center text-muted-foreground">
                  {programs.length === 0 ? t("levels.noPrograms") : t("levels.noLevels")}
                </TableCell>
              </TableRow>
            ) : (
              levels.map((level) => (
                <TableRow key={level.id}>
                  <TableCell className="font-medium">{level.level_code}</TableCell>
                  <TableCell>{getProgramName(level.program_id)}</TableCell>
                  <TableCell>
                    <Badge variant="secondary">{t("levels.moduleCount", { count: level.modules.length })}</Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{level.order_index}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button variant="ghost" size="icon" onClick={() => { setEditingLevel(level); setDialogOpen(true); }}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => setLevelToDelete(level)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <AddEditLevelDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        level={editingLevel}
        programs={programs}
        onSave={async (data) => {
          if (editingLevel) {
            await updateLevel({ id: editingLevel.id, ...data, order_index: editingLevel.order_index });
            return;
          }

          await addLevel(data);
        }}
      />

      <AlertDialog open={!!levelToDelete} onOpenChange={(open) => !open && setLevelToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("levels.deleteLevel")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("levels.deleteLevelDesc")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (levelToDelete) {
                  await deleteLevel(levelToDelete.id);
                  setLevelToDelete(null);
                }
              }}
            >
              {t("common.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
