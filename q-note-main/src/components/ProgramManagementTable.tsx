import { useEffect, useState } from "react";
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
import type { ProgramRecord } from "@/services/curriculumService";

export function ProgramManagementTable() {
  const { programs, isLoading, createProgram, updateProgram, deleteProgram } = useCurriculum();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProgram, setEditingProgram] = useState<ProgramRecord | null>(null);
  const [programToDelete, setProgramToDelete] = useState<ProgramRecord | null>(null);
  const [nameId, setNameId] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [level, setLevel] = useState("");

  useEffect(() => {
    if (!dialogOpen) return;
    setNameId(editingProgram?.name_id ?? "");
    setNameEn(editingProgram?.name_en ?? "");
    setLevel(editingProgram?.level != null ? String(editingProgram.level) : "");
  }, [dialogOpen, editingProgram]);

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
        <Button
          onClick={() => {
            setEditingProgram(null);
            setDialogOpen(true);
          }}
        >
          <Plus className="mr-2 h-4 w-4" />
          Add program
        </Button>
      </div>

      <div className="rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name_En</TableHead>
              <TableHead>Name_Id</TableHead>
              <TableHead>Level</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {programs.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="h-32 text-center text-muted-foreground">
                  No programs defined
                </TableCell>
              </TableRow>
            ) : (
              programs.map((program) => (
                <TableRow key={program.id}>
                  <TableCell className="font-medium">{program.name_en}</TableCell>
                  <TableCell>{program.name_id}</TableCell>
                  <TableCell>{program.level ?? "-"}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          setEditingProgram(program);
                          setDialogOpen(true);
                        }}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => setProgramToDelete(program)}>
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
            <DialogTitle>{editingProgram ? "Edit Program" : "Add Program"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Name_En</Label>
              <Input value={nameEn} onChange={(event) => setNameEn(event.target.value)} placeholder="STUDY" />
            </div>
            <div className="space-y-2">
              <Label>Name_Id</Label>
              <Input value={nameId} onChange={(event) => setNameId(event.target.value)} placeholder="BELAJAR" />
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
                if (!nameId.trim() || !nameEn.trim() || !Number.isFinite(numericLevel) || numericLevel <= 0) return;

                const payload = {
                  name_id: nameId.trim(),
                  name_en: nameEn.trim(),
                  level: numericLevel,
                };

                if (editingProgram) {
                  await updateProgram({ id: editingProgram.id, ...payload });
                } else {
                  await createProgram(payload);
                }

                setDialogOpen(false);
              }}
              disabled={!nameId.trim() || !nameEn.trim() || !level.trim()}
            >
              {editingProgram ? "Save changes" : "Create program"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!programToDelete} onOpenChange={(open) => !open && setProgramToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete program?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the program and any nested levels, modules, and topics attached to it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (programToDelete) {
                  await deleteProgram(programToDelete.id);
                  setProgramToDelete(null);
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
