import { useEffect, useMemo, useState } from "react";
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
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useCurriculum } from "@/hooks/useCurriculum";
import { getCurriculumEntityDisplayName, type ModuleRecord } from "@/services/curriculumService";

export function ModuleManagementTable() {
  const { programs, modules, isLoading, createModule, updateModule, deleteModule } = useCurriculum();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingModule, setEditingModule] = useState<ModuleRecord | null>(null);
  const [moduleToDelete, setModuleToDelete] = useState<ModuleRecord | null>(null);
  const [programId, setProgramId] = useState("");
  const [nameId, setNameId] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [alias, setAlias] = useState("");
  const [level, setLevel] = useState("");

  useEffect(() => {
    if (!dialogOpen) return;
    setProgramId(editingModule?.program_id ?? programs[0]?.id ?? "");
    setNameId(editingModule?.name_id ?? "");
    setNameEn(editingModule?.name_en ?? "");
    setAlias(editingModule?.alias ?? "");
    setLevel(editingModule?.level != null ? String(editingModule.level) : "");
  }, [dialogOpen, editingModule, programs]);

  const programNames = useMemo(
    () =>
      new Map(
        programs.map((program) => [program.id, getCurriculumEntityDisplayName(program)]),
      ),
    [programs],
  );

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-40" />
        <Skeleton className="h-[260px] w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={() => { setEditingModule(null); setDialogOpen(true); }} disabled={programs.length === 0}>
          <Plus className="mr-2 h-4 w-4" />
          Add module
        </Button>
      </div>

      <div className="rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Program_Name</TableHead>
              <TableHead>Name_En</TableHead>
              <TableHead>Name_Id</TableHead>
              <TableHead>Alias</TableHead>
              <TableHead>Level</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {modules.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                  {programs.length === 0 ? "No programs defined" : "No modules defined"}
                </TableCell>
              </TableRow>
            ) : (
              modules.map((module) => (
                <TableRow key={module.id}>
                  <TableCell>{programNames.get(module.program_id ?? "") ?? "-"}</TableCell>
                  <TableCell className="font-medium">{module.name_en}</TableCell>
                  <TableCell>{module.name_id}</TableCell>
                  <TableCell>{module.alias || "-"}</TableCell>
                  <TableCell>{module.level ?? module.level_code ?? "-"}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button variant="ghost" size="icon" onClick={() => { setEditingModule(module); setDialogOpen(true); }}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => setModuleToDelete(module)}>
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

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingModule ? "Edit Module" : "Add Module"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Program_Name</Label>
              <Select value={programId} onValueChange={setProgramId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select program" />
                </SelectTrigger>
                <SelectContent>
                  {programs.map((program) => (
                    <SelectItem key={program.id} value={program.id}>
                      {getCurriculumEntityDisplayName(program)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Name_En</Label>
              <Input value={nameEn} onChange={(event) => setNameEn(event.target.value)} placeholder="Letter's Recognition" />
            </div>

            <div className="space-y-2">
              <Label>Name_Id</Label>
              <Input value={nameId} onChange={(event) => setNameId(event.target.value)} placeholder="Pengenalan Huruf" />
            </div>

            <div className="space-y-2">
              <Label>Alias</Label>
              <Input value={alias} onChange={(event) => setAlias(event.target.value)} placeholder="Iqro" />
            </div>

            <div className="space-y-2">
              <Label>Level</Label>
              <Input value={level} onChange={(event) => setLevel(event.target.value)} placeholder="1" inputMode="decimal" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={async () => {
                const numericLevel = Number(level);
                if (!programId || !nameId.trim() || !nameEn.trim() || !alias.trim() || !Number.isFinite(numericLevel) || numericLevel <= 0) {
                  return;
                }

                const payload = {
                  program_id: programId,
                  name_id: nameId.trim(),
                  name_en: nameEn.trim(),
                  alias: alias.trim(),
                  level: numericLevel,
                };

                if (editingModule) {
                  await updateModule({ id: editingModule.id, ...payload });
                } else {
                  await createModule(payload);
                }

                setDialogOpen(false);
              }}
              disabled={!programId || !nameId.trim() || !nameEn.trim() || !alias.trim() || !level.trim()}
            >
              {editingModule ? "Save changes" : "Create module"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!moduleToDelete} onOpenChange={(open) => !open && setModuleToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete module?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the module and all topics attached to it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (moduleToDelete) {
                  await deleteModule(moduleToDelete.id);
                  setModuleToDelete(null);
                }
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
