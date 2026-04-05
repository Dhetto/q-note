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
import { useToast } from "@/hooks/use-toast";
import { useCurriculum } from "@/hooks/useCurriculum";
import { useTopics } from "@/hooks/useTopics";
import { getCurriculumEntityDisplayName, type SubTopicRecord } from "@/services/curriculumService";

export function SubTopicManagementTable() {
  const { subTopics, isLoading, createSubTopic, updateSubTopic, deleteSubTopic } = useCurriculum();
  const { topics, isLoading: topicsLoading } = useTopics();
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingSubTopic, setEditingSubTopic] = useState<SubTopicRecord | null>(null);
  const [subTopicToDelete, setSubTopicToDelete] = useState<SubTopicRecord | null>(null);
  const [topicId, setTopicId] = useState("");
  const [key, setKey] = useState("");
  const [nameId, setNameId] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [nameAr, setNameAr] = useState("");
  const [alias, setAlias] = useState("");

  useEffect(() => {
    if (!dialogOpen) return;
    setTopicId(editingSubTopic?.topic_id ?? topics[0]?.id ?? "");
    setKey(editingSubTopic?.key ?? "");
    setNameId(editingSubTopic?.name_id ?? "");
    setNameEn(editingSubTopic?.name_en ?? "");
    setNameAr(editingSubTopic?.name_ar ?? "");
    setAlias(editingSubTopic?.alias ?? "");
  }, [dialogOpen, editingSubTopic, topics]);

  const rows = useMemo(
    () =>
      subTopics.map((subTopic) => ({
        ...subTopic,
        topicName:
          getCurriculumEntityDisplayName(topics.find((topic) => topic.id === subTopic.topic_id)) || "Unknown topic",
      })),
    [subTopics, topics],
  );

  if (isLoading || topicsLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-40" />
        <Skeleton className="h-[240px] w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button
          onClick={() => {
            if (topics.length === 0) {
              toast({
                title: "Unable to create sub-topic",
                description: "Create at least one topic first, then try again.",
                variant: "destructive",
              });
              return;
            }

            setEditingSubTopic(null);
            setDialogOpen(true);
          }}
        >
          <Plus className="mr-2 h-4 w-4" />
          Add sub-topic
        </Button>
      </div>

      <div className="rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Sub-topic</TableHead>
              <TableHead>Alias</TableHead>
              <TableHead>Topic</TableHead>
              <TableHead>Key</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="h-32 text-center text-muted-foreground">
                  {topics.length === 0 ? "No topics defined" : "No sub-topics defined"}
                </TableCell>
              </TableRow>
            ) : (
              rows.map((subTopic) => (
                <TableRow key={subTopic.id}>
                  <TableCell className="font-medium">{subTopic.name_en}</TableCell>
                  <TableCell>{subTopic.alias || "-"}</TableCell>
                  <TableCell>{subTopic.topicName}</TableCell>
                  <TableCell className="text-muted-foreground">{subTopic.key || "-"}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button variant="ghost" size="icon" onClick={() => { setEditingSubTopic(subTopic); setDialogOpen(true); }}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => setSubTopicToDelete(subTopic)}>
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
            <DialogTitle>{editingSubTopic ? "Edit Sub-Topic" : "Add Sub-Topic"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Topic</Label>
              <Select value={topicId} onValueChange={setTopicId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select topic" />
                </SelectTrigger>
                <SelectContent>
                  {topics.map((topic) => (
                    <SelectItem key={topic.id} value={topic.id}>
                      {getCurriculumEntityDisplayName(topic)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Key</Label>
              <Input value={key} onChange={(event) => setKey(event.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Name (ID)</Label>
              <Input value={nameId} onChange={(event) => setNameId(event.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Name (EN)</Label>
              <Input value={nameEn} onChange={(event) => setNameEn(event.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Name (AR)</Label>
              <Input value={nameAr} onChange={(event) => setNameAr(event.target.value)} dir="rtl" />
            </div>
            <div className="space-y-2">
              <Label>Alias</Label>
              <Input value={alias} onChange={(event) => setAlias(event.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button
              onClick={async () => {
                if (!topicId || !key.trim() || !nameId.trim() || !nameEn.trim() || !nameAr.trim() || !alias.trim()) {
                  toast({
                    title: "Unable to create sub-topic",
                    description: "Complete Topic, Key, Name (ID), Name (EN), Name (AR), and Alias before continuing.",
                    variant: "destructive",
                  });
                  return;
                }

                const payload = {
                  topic_id: topicId,
                  key: key.trim(),
                  name_id: nameId.trim(),
                  name_en: nameEn.trim(),
                  name_ar: nameAr.trim(),
                  alias: alias.trim(),
                  order_index: editingSubTopic?.order_index ?? rows.length,
                };

                if (editingSubTopic) {
                  await updateSubTopic({ id: editingSubTopic.id, ...payload });
                } else {
                  await createSubTopic(payload);
                }
                setDialogOpen(false);
              }}
            >
              {editingSubTopic ? "Save changes" : "Create sub-topic"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!subTopicToDelete} onOpenChange={(open) => !open && setSubTopicToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete sub-topic?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the sub-topic from the curriculum.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (subTopicToDelete) {
                  await deleteSubTopic(subTopicToDelete.id);
                  setSubTopicToDelete(null);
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
