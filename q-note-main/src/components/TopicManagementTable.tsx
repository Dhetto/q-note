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
import { getCurriculumEntityDisplayName } from "@/services/curriculumService";
import { useTopics, type TopicInput } from "@/hooks/useTopics";
import type { TopicRecord } from "@/services/topicService";

export function TopicManagementTable() {
  const { programs, modules, isLoading: curriculumLoading } = useCurriculum();
  const { topics, isLoading: topicsLoading, createTopic, updateTopic, deleteTopic } = useTopics();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTopic, setEditingTopic] = useState<TopicRecord | null>(null);
  const [topicToDelete, setTopicToDelete] = useState<TopicRecord | null>(null);

  const [programId, setProgramId] = useState("");
  const [moduleId, setModuleId] = useState("");
  const [moduleFilter, setModuleFilter] = useState("all");
  const [nameId, setNameId] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [alias, setAlias] = useState("");

  const programNames = useMemo(
    () =>
      new Map(
        programs.map((program) => [program.id, getCurriculumEntityDisplayName(program)]),
      ),
    [programs],
  );

  const modulesByProgram = useMemo(
    () => modules.filter((module) => module.program_id === programId),
    [modules, programId],
  );

  const topicsWithRelations = useMemo(
    () => {
      const seen = new Set<string>();

      return topics
        .map((topic) => {
        const module = modules.find((entry) => entry.id === topic.module_id);
          return {
            ...topic,
            moduleName: getCurriculumEntityDisplayName(module) || "-",
            programName: programNames.get(module?.program_id ?? "") ?? "-",
          };
        })
        .filter((topic) => {
          const dedupeKey = [
            topic.programName,
            topic.moduleName,
            topic.name_en ?? topic.topic_name ?? "",
            topic.name_id ?? "",
          ].join("::");

          if (seen.has(dedupeKey)) {
            return false;
          }

          seen.add(dedupeKey);
          return true;
        });
    },
    [modules, programNames, topics],
  );

  const filteredTopics = useMemo(
    () =>
      moduleFilter === "all"
        ? topicsWithRelations
        : topicsWithRelations.filter((topic) => topic.module_id === moduleFilter),
    [moduleFilter, topicsWithRelations],
  );

  useEffect(() => {
    if (!dialogOpen) return;

    const selectedModule = modules.find((module) => module.id === editingTopic?.module_id);
    const nextProgramId = selectedModule?.program_id ?? programs[0]?.id ?? "";
    const nextModuleId =
      editingTopic?.module_id ??
      modules.find((module) => module.program_id === nextProgramId)?.id ??
      "";

    setProgramId(nextProgramId);
    setModuleId(nextModuleId);
    setNameId(editingTopic?.name_id ?? "");
    setNameEn(editingTopic?.name_en ?? "");
    setAlias(editingTopic?.alias ?? "");
  }, [dialogOpen, editingTopic, modules, programs]);

  const buildPayload = (): TopicInput => ({
    module_id: moduleId,
    name_id: nameId.trim(),
    name_en: nameEn.trim(),
    alias: alias.trim() || null,
  });

  if (curriculumLoading || topicsLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-40" />
        <Skeleton className="h-[280px] w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="w-full max-w-xs space-y-2">
          <Label>Filter by module</Label>
          <Select value={moduleFilter} onValueChange={setModuleFilter}>
            <SelectTrigger>
              <SelectValue placeholder="All modules" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All modules</SelectItem>
              {modules.map((module) => (
                <SelectItem key={module.id} value={module.id}>
                  {getCurriculumEntityDisplayName(module)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button onClick={() => { setEditingTopic(null); setDialogOpen(true); }} disabled={modules.length === 0}>
          <Plus className="mr-2 h-4 w-4" />
          Add topic
        </Button>
      </div>

      <div className="rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Program_Name</TableHead>
              <TableHead>Module_Name</TableHead>
              <TableHead>Name_En</TableHead>
              <TableHead>Name_Id</TableHead>
              <TableHead>Alias</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredTopics.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                  {modules.length === 0 ? "No modules defined" : "No topics found for the selected module"}
                </TableCell>
              </TableRow>
            ) : (
              filteredTopics.map((topic) => (
                <TableRow key={topic.id}>
                  <TableCell>{topic.programName}</TableCell>
                  <TableCell>{topic.moduleName}</TableCell>
                  <TableCell className="font-medium">{topic.name_en}</TableCell>
                  <TableCell>{topic.name_id}</TableCell>
                  <TableCell>{topic.alias || "-"}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button variant="ghost" size="icon" onClick={() => { setEditingTopic(topic); setDialogOpen(true); }}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => setTopicToDelete(topic)}>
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
            <DialogTitle>{editingTopic ? "Edit Topic" : "Add Topic"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Program_Name</Label>
              <Select
                value={programId}
                onValueChange={(value) => {
                  setProgramId(value);
                  setModuleId(modules.find((module) => module.program_id === value)?.id ?? "");
                }}
              >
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
              <Label>Module_Name</Label>
              <Select value={moduleId} onValueChange={setModuleId} disabled={!programId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select module" />
                </SelectTrigger>
                <SelectContent>
                  {modulesByProgram.map((module) => (
                    <SelectItem key={module.id} value={module.id}>
                      {getCurriculumEntityDisplayName(module)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Name_En</Label>
              <Input value={nameEn} onChange={(event) => setNameEn(event.target.value)} placeholder="Individual Letters" />
            </div>

            <div className="space-y-2">
              <Label>Name_Id</Label>
              <Input value={nameId} onChange={(event) => setNameId(event.target.value)} placeholder="Huruf Tunggal" />
            </div>

            <div className="space-y-2">
              <Label>Alias</Label>
              <Input value={alias} onChange={(event) => setAlias(event.target.value)} placeholder="Harakat" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={async () => {
                if (!moduleId || !nameId.trim() || !nameEn.trim()) return;

                const payload = buildPayload();

                if (editingTopic) {
                  await updateTopic({ id: editingTopic.id, ...payload });
                } else {
                  await createTopic(payload);
                }

                setDialogOpen(false);
              }}
              disabled={!moduleId || !nameId.trim() || !nameEn.trim()}
            >
              {editingTopic ? "Save changes" : "Create topic"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!topicToDelete} onOpenChange={(open) => !open && setTopicToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete topic?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the topic from the curriculum.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (topicToDelete) {
                  await deleteTopic(topicToDelete.id);
                  setTopicToDelete(null);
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
