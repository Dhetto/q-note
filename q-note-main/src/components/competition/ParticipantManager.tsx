import { useState, useRef } from "react";
import { Plus, Trash2, Edit2, Search, UserPlus, Camera, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useStudents } from "@/hooks/useStudents";
import { toast } from "sonner";
import type { useCompetitionDetail } from "@/hooks/useCompetitionDetail";
import { storageService } from "@/services/storageService";

interface Props {
  detail: ReturnType<typeof useCompetitionDetail>;
  isEditable: boolean;
}

export function ParticipantManager({ detail, isEditable }: Props) {
  const { participants, categories, addParticipant, updateParticipant, deleteParticipant } = detail;
  const { students } = useStudents();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({
    name: "",
    age: "",
    sex: "male" as "male" | "female",
    category_id: "" as string,
    student_id: null as string | null,
  });
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [editId, setEditId] = useState<string | null>(null);

  const filtered = participants.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase())
  );

  const openAdd = () => {
    setEditId(null);
    setForm({ name: "", age: "", sex: "male", category_id: "", student_id: null });
    setPhotoFile(null);
    setPhotoPreview(null);
    setDialogOpen(true);
  };

  const openEdit = (p: typeof participants[0]) => {
    setEditId(p.id);
    setForm({
      name: p.name,
      age: String(p.age),
      sex: p.sex,
      category_id: p.category_id || "",
      student_id: p.student_id || null,
    });
    setPhotoFile(null);
    setPhotoPreview(p.photo_url || null);
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!form.name.trim() || !form.age) return;
    setUploading(true);
    try {
      let photo_url: string | null = photoPreview && !photoFile ? photoPreview : null;

      if (photoFile) {
        const ext = photoFile.name.split(".").pop();
        const path = `participants/${crypto.randomUUID()}.${ext}`;
        const { error: uploadError } = await storageService.uploadFile(
          "competition-assets",
          path,
          photoFile,
          { upsert: true },
        );
        if (uploadError) throw uploadError;
        const { data: urlData } = storageService.getPublicUrl("competition-assets", path);
        photo_url = urlData.publicUrl;
      }

      const data = {
        name: form.name.trim(),
        age: parseInt(form.age),
        sex: form.sex as "male" | "female",
        category_id: form.category_id || null,
        student_id: form.student_id,
        photo_url,
      };
      if (editId) {
        await updateParticipant({ id: editId, ...data });
      } else {
        await addParticipant(data);
      }
      setDialogOpen(false);
    } catch (err: any) {
      toast.error("Failed to save: " + err.message);
    } finally {
      setUploading(false);
    }
  };

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Photo must be under 5MB");
      return;
    }
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const clearPhoto = () => {
    setPhotoFile(null);
    setPhotoPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const importStudent = (s: { id: string; name: string; age?: number | null }) => {
    setForm({
      ...form,
      name: s.name,
      age: s.age ? String(s.age) : "",
      student_id: s.id,
    });
  };

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <CardTitle className="text-lg">Participants ({participants.length})</CardTitle>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 w-48"
              />
            </div>
            {isEditable && (
              <Button size="sm" onClick={openAdd}>
                <Plus className="h-4 w-4 mr-1" /> Add
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {filtered.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              No participants yet. Add participants to get started.
            </p>
          ) : (
            <div className="space-y-2">
              {filtered.map((p) => (
                <div key={p.id} className="flex items-center gap-3 p-3 border rounded-lg hover:bg-muted/30 transition-colors">
                  <Avatar className="h-9 w-9">
                    {p.photo_url && <AvatarImage src={p.photo_url} alt={p.name} />}
                    <AvatarFallback className="text-xs">
                      {p.name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium truncate">{p.name}</div>
                    <div className="text-xs text-muted-foreground">
                      Age {p.age} · {p.sex === "male" ? "Male" : "Female"}
                      {(p as any).category?.name && ` · ${(p as any).category.name}`}
                    </div>
                  </div>
                  {isEditable && (
                    <div className="flex items-center gap-1">
                      <Button size="icon" variant="ghost" onClick={() => openEdit(p)}>
                        <Edit2 className="h-3.5 w-3.5" />
                      </Button>
                      <Button size="icon" variant="ghost" onClick={() => deleteParticipant(p.id)}>
                        <Trash2 className="h-3.5 w-3.5 text-destructive" />
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editId ? "Edit Participant" : "Add Participant"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            {/* Import from students */}
            {!editId && students.length > 0 && (
              <div className="space-y-2">
                <Label>Import from Students</Label>
                <Select onValueChange={(v) => {
                  const s = students.find((st) => st.id === v);
                  if (s) importStudent(s);
                }}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a student to import..." />
                  </SelectTrigger>
                  <SelectContent>
                    {students.map((s) => (
                      <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            {/* Photo upload */}
            <div className="space-y-2">
              <Label>Photo</Label>
              <div className="flex items-center gap-3">
                <Avatar className="h-16 w-16 border">
                  {photoPreview && <AvatarImage src={photoPreview} alt="Preview" />}
                  <AvatarFallback className="text-lg">
                    <Camera className="h-6 w-6 text-muted-foreground" />
                  </AvatarFallback>
                </Avatar>
                <div className="flex flex-col gap-1">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handlePhotoSelect}
                  />
                  <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                    <Camera className="h-3.5 w-3.5 mr-1" /> {photoPreview ? "Change" : "Upload"}
                  </Button>
                  {photoPreview && (
                    <Button type="button" variant="ghost" size="sm" onClick={clearPhoto} className="text-destructive">
                      <X className="h-3.5 w-3.5 mr-1" /> Remove
                    </Button>
                  )}
                </div>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Full Name *</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Age *</Label>
                <Input type="number" value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Sex</Label>
                <RadioGroup
                  value={form.sex}
                  onValueChange={(v) => setForm({ ...form, sex: v as "male" | "female" })}
                  className="flex gap-4 pt-2"
                >
                  <div className="flex items-center gap-1.5">
                    <RadioGroupItem value="male" id="male" />
                    <Label htmlFor="male" className="font-normal">Male</Label>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <RadioGroupItem value="female" id="female" />
                    <Label htmlFor="female" className="font-normal">Female</Label>
                  </div>
                </RadioGroup>
              </div>
            </div>
            {categories.length > 0 && (
              <div className="space-y-2">
                <Label>Category</Label>
                <Select value={form.category_id} onValueChange={(v) => setForm({ ...form, category_id: v })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select category..." />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={uploading}>Cancel</Button>
            <Button onClick={handleSave} disabled={!form.name.trim() || !form.age || uploading}>
              {uploading ? "Uploading..." : editId ? "Update" : "Add"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
