import { useState, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Plus, Pencil, Trash2, Upload, Search, BookOpen, Eye, EyeOff, FileArchive, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Tooltip, TooltipContent, TooltipProvider, TooltipTrigger,
} from "@/components/ui/tooltip";
import { useTheory, TheoryEntry, THEORY_MODULES, TheoryEntryInput } from "@/hooks/useTheory";
import { AddEditTheoryDialog } from "./AddEditTheoryDialog";
import { TheoryPreviewDialog } from "./TheoryPreviewDialog";
import { useToast } from "@/hooks/use-toast";
import JSZip from "jszip";
import { storageService } from "@/services/storageService";

const SUPPORTED_MEDIA_EXT = ["mp3", "wav", "png", "jpg", "jpeg", "webp", "mp4"];

export function TheoryManagementTable() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const { entries, isLoading, deleteEntry, bulkInsert } = useTheory();

  const [search, setSearch] = useState("");
  const [moduleFilter, setModuleFilter] = useState<string>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<TheoryEntry | null>(null);
  const [previewEntry, setPreviewEntry] = useState<TheoryEntry | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const [importing, setImporting] = useState(false);
  const [importProgress, setImportProgress] = useState({ current: 0, total: 0, phase: "" });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filtered = entries.filter((e) => {
    const matchesSearch =
      e.title.toLowerCase().includes(search.toLowerCase()) ||
      (e.category?.toLowerCase().includes(search.toLowerCase()) ?? false);
    const matchesModule = moduleFilter === "all" || e.module === moduleFilter;
    return matchesSearch && matchesModule;
  });

  const handleEdit = (entry: TheoryEntry) => {
    setEditingEntry(entry);
    setDialogOpen(true);
  };

  const handleAdd = () => {
    setEditingEntry(null);
    setDialogOpen(true);
  };

  const handleDelete = async () => {
    if (deleteId) {
      await deleteEntry.mutateAsync(deleteId);
      setDeleteId(null);
    }
  };

  // Simple CSV line parser that handles quoted fields
  const parseCSVLine = (line: string): string[] => {
    const result: string[] = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === "," && !inQuotes) {
        result.push(current.trim());
        current = "";
      } else {
        current += char;
      }
    }
    result.push(current.trim());
    return result;
  };

  const uploadMediaFile = async (
    filename: string,
    fileData: Uint8Array
  ): Promise<string | null> => {
    const ext = filename.split(".").pop()?.toLowerCase() || "";
    const contentTypeMap: Record<string, string> = {
      mp3: "audio/mpeg", wav: "audio/wav",
      png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp",
      mp4: "video/mp4",
    };
    const contentType = contentTypeMap[ext] || "application/octet-stream";
    const storagePath = `imports/${Date.now()}_${filename}`;

    const { error } = await storageService.uploadFile("theory-media", storagePath, fileData, { contentType, upsert: false });

    if (error) {
      console.error(`Failed to upload ${filename}:`, error.message);
      return null;
    }

    const { data: urlData } = storageService.getPublicUrl("theory-media", storagePath);

    return urlData.publicUrl;
  };

  const handleImportZIP = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImporting(true);
    try {
      let zip: JSZip;
      try {
        zip = await JSZip.loadAsync(file);
      } catch {
        toast({ title: t("theory.import.error"), description: t("theory.import.invalidZip"), variant: "destructive" });
        return;
      }

      // Find the CSV file (any .csv file in the root or nested)
      let csvFile: JSZip.JSZipObject | null = null;
      zip.forEach((relativePath, zipEntry) => {
        if (!zipEntry.dir && relativePath.toLowerCase().endsWith(".csv") && !csvFile) {
          csvFile = zipEntry;
        }
      });

      if (!csvFile) {
        toast({ title: t("theory.import.error"), description: t("theory.import.noCSVFound"), variant: "destructive" });
        return;
      }

      // Build a map of media files (case-insensitive filename lookup)
      const mediaFiles = new Map<string, JSZip.JSZipObject>();
      zip.forEach((relativePath, zipEntry) => {
        if (!zipEntry.dir) {
          const fname = relativePath.split("/").pop()?.toLowerCase() || "";
          const ext = fname.split(".").pop() || "";
          if (SUPPORTED_MEDIA_EXT.includes(ext)) {
            mediaFiles.set(fname, zipEntry);
          }
        }
      });

      // Parse CSV
      const csvText = await (csvFile as JSZip.JSZipObject).async("text");
      const lines = csvText.split("\n").filter((l) => l.trim());
      if (lines.length < 2) {
        toast({ title: t("theory.import.error"), description: t("theory.import.emptyFile"), variant: "destructive" });
        return;
      }

      const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());
      const requiredHeaders = ["title", "module", "content"];
      const missingHeaders = requiredHeaders.filter((h) => !headers.includes(h));
      if (missingHeaders.length > 0) {
        toast({
          title: t("theory.import.error"),
          description: t("theory.import.missingHeaders", { headers: missingHeaders.join(", ") }),
          variant: "destructive",
        });
        return;
      }

      // Parse rows and collect media references
      interface RowData {
        entry: TheoryEntryInput;
        audioFile?: string;
        imageFile?: string;
      }

      const rows: RowData[] = [];
      for (let i = 1; i < lines.length; i++) {
        const values = parseCSVLine(lines[i]);
        if (values.length < headers.length) continue;

        const row: Record<string, string> = {};
        headers.forEach((h, idx) => {
          row[h] = values[idx] || "";
        });

        rows.push({
          entry: {
            title: row.title,
            module: row.module,
            category: row.category || null,
            content: row.content,
            example: row.example || null,
            common_mistakes: row.common_mistakes || row["common mistakes"] || null,
            correction_tips: row.correction_tips || row["correction tips"] || null,
            audio_url: row.audio_url || row["audio url"] || null,
            image_url: row.image_url || row["image url"] || null,
            metadata: {},
            sort_order: parseInt(row.sort_order || row["sort order"] || "0") || 0,
            is_published: row.is_published !== "false" && row.published !== "false",
          },
          audioFile: (row.audio_file || row["audio file"] || "").trim() || undefined,
          imageFile: (row.image_file || row["image file"] || "").trim() || undefined,
        });
      }

      if (rows.length === 0) {
        toast({ title: t("theory.import.error"), description: t("theory.import.noValidRows"), variant: "destructive" });
        return;
      }

      const total = rows.length;
      let mediaAttached = 0;
      let mediaMissing = 0;

      // Phase 1: Upload media files and resolve URLs
      setImportProgress({ current: 0, total, phase: t("theory.import.uploadingMedia") });

      for (let i = 0; i < rows.length; i++) {
        const r = rows[i];

        // Handle audio_file
        if (r.audioFile) {
          const key = r.audioFile.toLowerCase();
          const mediaEntry = mediaFiles.get(key);
          if (mediaEntry) {
            const data = await mediaEntry.async("uint8array");
            const url = await uploadMediaFile(r.audioFile, data);
            if (url) {
              r.entry.audio_url = url;
              mediaAttached++;
            } else {
              mediaMissing++;
            }
          } else {
            console.warn(`Media file not found in ZIP: ${r.audioFile}`);
            mediaMissing++;
          }
        }

        // Handle image_file
        if (r.imageFile) {
          const key = r.imageFile.toLowerCase();
          const mediaEntry = mediaFiles.get(key);
          if (mediaEntry) {
            const data = await mediaEntry.async("uint8array");
            const url = await uploadMediaFile(r.imageFile, data);
            if (url) {
              r.entry.image_url = url;
              mediaAttached++;
            } else {
              mediaMissing++;
            }
          } else {
            console.warn(`Media file not found in ZIP: ${r.imageFile}`);
            mediaMissing++;
          }
        }

        setImportProgress({ current: i + 1, total, phase: t("theory.import.uploadingMedia") });
      }

      // Phase 2: Insert theory entries
      setImportProgress({ current: 0, total, phase: t("theory.import.importing") });
      const entriesData = rows.map((r) => r.entry);
      const result = await bulkInsert(entriesData, (current, totalCount) => {
        setImportProgress({ current, total: totalCount, phase: t("theory.import.importing") });
      });

      toast({
        title: t("theory.import.complete"),
        description: t("theory.import.summary", {
          imported: result.imported,
          skipped: result.skipped,
          errors: result.errors,
          media: mediaAttached,
          mediaMissing,
        }),
      });
    } catch (error: any) {
      toast({ title: t("theory.import.error"), description: error.message, variant: "destructive" });
    } finally {
      setImporting(false);
      setImportProgress({ current: 0, total: 0, phase: "" });
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const getModuleLabel = (moduleKey: string) => {
    const mod = THEORY_MODULES.find((m) => m.key === moduleKey);
    return mod ? t(mod.labelKey) : moduleKey;
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div className="flex flex-1 gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={t("theory.searchPlaceholder")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={moduleFilter} onValueChange={setModuleFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("theory.allModules")}</SelectItem>
              {THEORY_MODULES.map((m) => (
                <SelectItem key={m.key} value={m.key}>
                  {t(m.labelKey)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex gap-2 items-center">
          <input
            ref={fileInputRef}
            type="file"
            accept=".zip"
            onChange={handleImportZIP}
            className="hidden"
          />
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={importing}
                >
                  <FileArchive className="h-4 w-4 mr-2" />
                  {t("theory.importZIP")}
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="max-w-xs text-left space-y-2 p-3">
                <p className="font-semibold">{t("theory.import.zipStructureTitle")}</p>
                <p className="text-xs text-muted-foreground">{t("theory.import.zipStructureDesc")}</p>
                <pre className="text-xs bg-muted p-2 rounded">
{`my-import.zip
├── theory.csv
└── media/
    ├── audio_file.mp3
    └── diagram.png`}
                </pre>
                <p className="text-xs text-muted-foreground">{t("theory.import.supportedFormats")}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          <Button onClick={handleAdd}>
            <Plus className="h-4 w-4 mr-2" />
            {t("theory.addEntry")}
          </Button>
        </div>
      </div>

      {/* Import Progress */}
      {importing && importProgress.total > 0 && (
        <div className="space-y-2 p-4 border rounded-lg bg-muted/50">
          <div className="flex justify-between text-sm">
            <span>{importProgress.phase}</span>
            <span>
              {importProgress.current} / {importProgress.total}
            </span>
          </div>
          <Progress value={(importProgress.current / importProgress.total) * 100} />
        </div>
      )}

      {/* Table */}
      <div className="border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("theory.fields.title")}</TableHead>
              <TableHead>{t("theory.fields.module")}</TableHead>
              <TableHead>{t("theory.fields.category")}</TableHead>
              <TableHead className="text-center">{t("theory.fields.published")}</TableHead>
              <TableHead className="w-[100px]">{t("common.actions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8">
                  {t("app.loading")}
                </TableCell>
              </TableRow>
            ) : filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                  <BookOpen className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  {t("theory.noEntries")}
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell className="font-medium">{entry.title}</TableCell>
                  <TableCell>
                    <Badge variant="secondary">{getModuleLabel(entry.module)}</Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {entry.category || "-"}
                  </TableCell>
                  <TableCell className="text-center">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setPreviewEntry(entry)}
                      title={entry.is_published ? t("theory.fields.published") : "Draft"}
                    >
                      {entry.is_published ? (
                        <Eye className="h-4 w-4 text-primary" />
                      ) : (
                        <EyeOff className="h-4 w-4 text-muted-foreground" />
                      )}
                    </Button>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" onClick={() => handleEdit(entry)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeleteId(entry.id)}
                        className="text-destructive hover:text-destructive"
                      >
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

      {/* Preview Dialog */}
      <TheoryPreviewDialog
        open={!!previewEntry}
        onOpenChange={(open) => !open && setPreviewEntry(null)}
        entry={previewEntry}
        onEdit={(entry) => handleEdit(entry)}
      />

      {/* Add/Edit Dialog */}
      <AddEditTheoryDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        entry={editingEntry}
      />

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("theory.deleteConfirm.title")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("theory.deleteConfirm.description")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground">
              {t("common.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
