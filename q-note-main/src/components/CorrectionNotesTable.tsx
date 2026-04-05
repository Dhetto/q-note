import { useState, useRef, useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
  useCorrectionNotes,
  CorrectionNote,
  getCanonicalCorrectionModuleAlias,
  getCorrectionModuleAliases,
} from "@/hooks/useCorrectionNotes";
import { useLevels } from "@/hooks/useLevels";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Plus, Upload, Download, Pencil, Trash2, Search, Trash, ArrowRight } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { authService } from "@/services/authService";

const CATEGORIES = [
  "Huruf", "Harakat", "Sukun & Tasydid", "Panjang Pendek", "Makhraj", "Kelancaran", "Lainnya"
];
const ANY_MODULE_VALUE = "__any_module__";

interface PendingImport {
  rows: Omit<CorrectionNote, "id" | "created_at" | "updated_at">[];
  unmatchedLevels: number[];
  levelMapping: Record<number, number>;
  unmatchedModules: string[];
  moduleMapping: Record<string, string>;
  userId: string;
}

export function CorrectionNotesTable() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const { correctionNotes, isLoading, createNote, updateNote, deleteNote, bulkInsert } = useCorrectionNotes();
  const { levels } = useLevels();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Derive level options from admin-defined levels
  const levelOptions = useMemo(
    () => levels.map((l) => ({ value: l.sort_order + 1, label: l.name })),
    [levels],
  );
  const validLevelValues = useMemo(() => new Set(levelOptions.map((l) => l.value)), [levelOptions]);

  // Derive valid modules from all levels' assigned modules
  const validModules = useMemo(() => {
    const moduleSet = new Set<string>();
    levels.forEach((l) => l.modules.forEach((m) => moduleSet.add(m.module_key)));
    return [...moduleSet];
  }, [levels]);

  const moduleFilterOptions = useMemo(() => {
    const canonicalModules = new Set<string>();

    validModules.forEach((moduleKey) => {
      const canonicalModule = getCanonicalCorrectionModuleAlias(moduleKey);
      if (canonicalModule) {
        canonicalModules.add(canonicalModule);
      }
    });

    correctionNotes.forEach((note) => {
      const canonicalModule = getCanonicalCorrectionModuleAlias(note.module);
      if (canonicalModule) {
        canonicalModules.add(canonicalModule);
      }
    });

    return [...canonicalModules].sort((a, b) =>
      t(`levels.module_${a}`).localeCompare(t(`levels.module_${b}`)),
    );
  }, [correctionNotes, t, validModules]);

  const getModuleLabel = (module: string | null) => {
    if (!module) {
      return t("corrections.anyModule");
    }

    const canonicalModule = getCanonicalCorrectionModuleAlias(module) || module;
    const translated = t(`levels.module_${canonicalModule}`);
    return translated === `levels.module_${canonicalModule}` ? module : translated;
  };

  // Filters
  const [searchText, setSearchText] = useState("");
  const [filterModule, setFilterModule] = useState<string>("all");

  // Dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<CorrectionNote | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [noteToDelete, setNoteToDelete] = useState<string | null>(null);
  const [clearAllConfirmOpen, setClearAllConfirmOpen] = useState(false);
  const [bulkProgress, setBulkProgress] = useState<{ current: number; total: number; mode: "delete" | "import" } | null>(null);
  // Level mapping dialog state
  const [mappingDialogOpen, setMappingDialogOpen] = useState(false);
  const [pendingImport, setPendingImport] = useState<PendingImport | null>(null);

  // Form state
  const [formLevel, setFormLevel] = useState(levelOptions[0]?.value ?? 1);
  const [formModule, setFormModule] = useState(ANY_MODULE_VALUE);
  const [formLetterText, setFormLetterText] = useState("");
  const [formCategory, setFormCategory] = useState("Huruf");
  const [formSubcategory, setFormSubcategory] = useState("");
  const [formMistakeType, setFormMistakeType] = useState("");

  const filtered = correctionNotes.filter((n) => {
    if (
      searchText &&
      !n.letter_text.includes(searchText) &&
      !n.mistake_type.toLowerCase().includes(searchText.toLowerCase()) &&
      !(n.subcategory || "").toLowerCase().includes(searchText.toLowerCase())
    ) return false;
    if (filterModule === ANY_MODULE_VALUE && n.module) return false;
    if (filterModule !== "all" && filterModule !== ANY_MODULE_VALUE) {
      if (!n.module) return false;
      if (!getCorrectionModuleAliases(filterModule).includes(n.module)) return false;
    }
    return true;
  });

  const openAdd = () => {
    setEditingNote(null);
    setFormLevel(1);
    setFormModule(ANY_MODULE_VALUE);
    setFormLetterText("");
    setFormCategory("Huruf");
    setFormSubcategory("");
    setFormMistakeType("");
    setDialogOpen(true);
  };

  const openEdit = (note: CorrectionNote) => {
    setEditingNote(note);
    setFormLevel(note.level);
    setFormModule(note.module || ANY_MODULE_VALUE);
    setFormLetterText(note.letter_text);
    setFormCategory(note.category);
    setFormSubcategory(note.subcategory || "");
    setFormMistakeType(note.mistake_type);
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!formLetterText.trim() || !formMistakeType.trim()) {
      toast({ title: t("auth.errorTitle"), description: t("corrections.fillAllFields"), variant: "destructive" });
      return;
    }

    const { data: sessionData } = await authService.getSession();
    const userId = sessionData?.session?.user?.id;
    if (!userId) return;
    const normalizedModule = formModule === ANY_MODULE_VALUE ? null : formModule;

    if (editingNote) {
      updateNote.mutate({
        id: editingNote.id,
        level: formLevel,
        module: normalizedModule,
        letter_text: formLetterText.trim(),
        category: formCategory,
        subcategory: formSubcategory.trim() || null,
        mistake_type: formMistakeType.trim(),
      });
    } else {
      createNote.mutate({
        user_id: userId,
        level: formLevel,
        module: normalizedModule,
        letter_text: formLetterText.trim(),
        category: formCategory,
        subcategory: formSubcategory.trim() || null,
        mistake_type: formMistakeType.trim(),
      });
    }
    setDialogOpen(false);
  };

  const handleDelete = (id: string) => {
    setNoteToDelete(id);
    setDeleteConfirmOpen(true);
  };

  const confirmDelete = () => {
    if (noteToDelete) {
      deleteNote.mutate(noteToDelete);
      setNoteToDelete(null);
      setDeleteConfirmOpen(false);
    }
  };

  const confirmClearAll = async () => {
    setClearAllConfirmOpen(false);
    const total = filtered.length;
    setBulkProgress({ current: 0, total, mode: "delete" });
    let deleted = 0;
    for (const note of filtered) {
      await deleteNote.mutateAsync(note.id);
      deleted++;
      setBulkProgress({ current: deleted, total, mode: "delete" });
    }
    setBulkProgress(null);
    toast({
      title: t("corrections.clearAllComplete"),
      description: `${deleted} ${t("corrections.records")} ${t("common.delete").toLowerCase()}`,
    });
  };

  const handleCsvImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const { data: sessionData } = await authService.getSession();
    const userId = sessionData?.session?.user?.id;
    if (!userId) return;

    const text = await file.text();
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) {
      toast({ title: t("auth.errorTitle"), description: t("corrections.csvEmpty"), variant: "destructive" });
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    const header = lines[0].split(",").map((h) => h.trim().toLowerCase());
    const requiredCols = ["level", "letter_text", "category", "mistake_type"];
    const missing = requiredCols.filter((c) => !header.includes(c));
    if (missing.length > 0) {
      toast({ title: t("auth.errorTitle"), description: `${t("corrections.csvMissingColumns")}: ${missing.join(", ")}`, variant: "destructive" });
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    const colIdx = Object.fromEntries(header.map((c) => [c, header.indexOf(c)]));
    const rows = lines.slice(1).map((line) => {
      const cols = line.split(",").map((c) => c.trim());
      return {
        user_id: userId,
        level: parseInt(cols[colIdx.level], 10),
        module: header.includes("module") ? (cols[colIdx.module] || null) : null,
        letter_text: cols[colIdx.letter_text],
        category: cols[colIdx.category],
        subcategory: header.includes("subcategory") ? cols[header.indexOf("subcategory")] : "",
        mistake_type: cols[colIdx.mistake_type],
      };
    }).filter((r) => !isNaN(r.level) && r.letter_text && r.category && r.mistake_type);

    // Check which CSV levels and modules don't match existing admin-defined ones
    const csvLevels = [...new Set(rows.map((r) => r.level))];
    const unmatchedLevels = csvLevels.filter((l) => !validLevelValues.has(l));

    const csvModules = [...new Set(rows.map((r) => r.module).filter((m): m is string => !!m))];
    const unmatchedModules = csvModules.filter((m) => !validModules.includes(m));

    if (unmatchedLevels.length > 0 || unmatchedModules.length > 0) {
      const defaultLevelMapping: Record<number, number> = {};
      unmatchedLevels.forEach((l) => { defaultLevelMapping[l] = 0; });
      const defaultModuleMapping: Record<string, string> = {};
      unmatchedModules.forEach((m) => { defaultModuleMapping[m] = ""; });
      setPendingImport({
        rows,
        unmatchedLevels,
        levelMapping: defaultLevelMapping,
        unmatchedModules,
        moduleMapping: defaultModuleMapping,
        userId,
      });
      setMappingDialogOpen(true);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    // All match, proceed directly
    await executeImport(rows);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const executeImport = async (rows: Omit<CorrectionNote, "id" | "created_at" | "updated_at">[]) => {
    setBulkProgress({ current: 0, total: rows.length, mode: "import" });
    const result = await bulkInsert(rows, (current, total) => {
      setBulkProgress({ current, total, mode: "import" });
    });
    setBulkProgress(null);
    toast({
      title: t("corrections.importComplete"),
      description: `${t("corrections.imported")}: ${result.imported}, ${t("corrections.skipped")}: ${result.skipped}, ${t("corrections.errorsCount")}: ${result.errors}`,
    });
  };

  const handleMappingChange = (csvLevel: number, targetLevel: number) => {
    if (!pendingImport) return;
    setPendingImport({
      ...pendingImport,
      levelMapping: { ...pendingImport.levelMapping, [csvLevel]: targetLevel },
    });
  };

  const handleModuleMappingChange = (csvModule: string, targetModule: string) => {
    if (!pendingImport) return;
    setPendingImport({
      ...pendingImport,
      moduleMapping: { ...pendingImport.moduleMapping, [csvModule]: targetModule },
    });
  };

  const isMappingComplete = pendingImport
    ? pendingImport.unmatchedLevels.every((l) => pendingImport.levelMapping[l] > 0) &&
      pendingImport.unmatchedModules.every((m) => pendingImport.moduleMapping[m] !== "")
    : false;

  const confirmMapping = async () => {
    if (!pendingImport || !isMappingComplete) return;

    const mappedRows = pendingImport.rows.map((row) => {
      let mapped = { ...row };
      if (pendingImport.unmatchedLevels.includes(row.level)) {
        mapped.level = pendingImport.levelMapping[row.level];
      }
      if (row.module && pendingImport.unmatchedModules.includes(row.module)) {
        mapped.module = pendingImport.moduleMapping[row.module];
      }
      return mapped;
    });

    setMappingDialogOpen(false);
    setPendingImport(null);
    await executeImport(mappedRows);
  };

  const downloadTemplate = () => {
    const csv = "level,module,letter_text,category,subcategory,mistake_type\n1,,ا,Huruf,Makhraj,Huruf dibaca salah\n1,letter_recognition,ب,Huruf,Makhraj,Huruf dibaca salah";
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "correction_notes_template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap gap-2 items-center">
        <Button onClick={openAdd} size="sm">
          <Plus className="h-4 w-4 mr-1" /> {t("corrections.addCorrection")}
        </Button>
        <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
          <Upload className="h-4 w-4 mr-1" /> {t("corrections.importCsv")}
        </Button>
        <input ref={fileInputRef} type="file" accept=".csv" className="hidden" onChange={handleCsvImport} />
        <Button variant="outline" size="sm" onClick={downloadTemplate}>
          <Download className="h-4 w-4 mr-1" /> {t("corrections.downloadTemplate")}
        </Button>
        {filtered.length > 0 && (
          <Button variant="destructive" size="sm" onClick={() => setClearAllConfirmOpen(true)}>
            <Trash className="h-4 w-4 mr-1" /> {t("corrections.clearAll")} ({filtered.length})
          </Button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={t("corrections.searchPlaceholder")}
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            className="pl-8 w-48"
          />
        </div>
        <Select value={filterModule} onValueChange={setFilterModule}>
          <SelectTrigger className="w-40"><SelectValue placeholder="Module" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("common.all")}</SelectItem>
            <SelectItem value={ANY_MODULE_VALUE}>{t("corrections.anyModule")}</SelectItem>
            {moduleFilterOptions.map((m) => (
              <SelectItem key={m} value={m}>{getModuleLabel(m)}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Badge variant="secondary">{filtered.length} {t("corrections.records")}</Badge>
      </div>

      {/* Table */}
      {isLoading ? (
        <p className="text-muted-foreground">{t("common.loading")}</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Level</TableHead>
              <TableHead>Module</TableHead>
              <TableHead>{t("corrections.letterText")}</TableHead>
              <TableHead>{t("noteDialog.category")}</TableHead>
              <TableHead>{t("corrections.subcategory")}</TableHead>
              <TableHead>{t("corrections.description")}</TableHead>
              <TableHead>{t("common.actions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                  {t("corrections.noRecords")}
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((note) => (
                <TableRow key={note.id}>
                  <TableCell>{note.level}</TableCell>
                  <TableCell>{getModuleLabel(note.module)}</TableCell>
                  <TableCell className="text-xl font-arabic">{note.letter_text}</TableCell>
                  <TableCell><Badge variant="outline">{note.category}</Badge></TableCell>
                  <TableCell>{note.subcategory || "—"}</TableCell>
                  <TableCell>{note.mistake_type}</TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" onClick={() => openEdit(note)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(note.id)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingNote ? t("corrections.editCorrection") : t("corrections.addCorrection")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Level</Label>
              <Select value={String(formLevel)} onValueChange={(v) => setFormLevel(Number(v))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {levelOptions.map((l) => <SelectItem key={l.value} value={String(l.value)}>{l.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Module</Label>
              <Select value={formModule} onValueChange={setFormModule}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={ANY_MODULE_VALUE}>{t("corrections.anyModule")}</SelectItem>
                  {validModules.map((m) => <SelectItem key={m} value={m}>{getModuleLabel(m)}</SelectItem>)}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">{t("corrections.anyModuleHelp")}</p>
            </div>
            <div className="space-y-2">
              <Label>{t("corrections.letterText")}</Label>
              <Input value={formLetterText} onChange={(e) => setFormLetterText(e.target.value)} placeholder="e.g., ا" />
            </div>
            <div className="space-y-2">
              <Label>{t("noteDialog.category")}</Label>
              <Select value={formCategory} onValueChange={setFormCategory}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t("corrections.subcategory")}</Label>
              <Input
                value={formSubcategory}
                onChange={(e) => setFormSubcategory(e.target.value)}
                placeholder={t("corrections.subcategoryPlaceholder")}
              />
            </div>
            <div className="space-y-2">
              <Label>{t("corrections.description")}</Label>
              <Input value={formMistakeType} onChange={(e) => setFormMistakeType(e.target.value)} placeholder={t("corrections.descriptionPlaceholder")} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>{t("common.cancel")}</Button>
            <Button onClick={handleSave}>{t("common.save")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("corrections.deleteConfirmTitle")}</AlertDialogTitle>
            <AlertDialogDescription>{t("corrections.deleteConfirmDesc")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>{t("common.delete")}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Clear all confirmation */}
      <AlertDialog open={clearAllConfirmOpen} onOpenChange={setClearAllConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("corrections.clearAllConfirmTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("corrections.clearAllConfirmDesc", { count: filtered.length })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={confirmClearAll} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              {t("corrections.clearAll")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bulk progress dialog */}
      <Dialog open={!!bulkProgress} onOpenChange={() => {}}>
        <DialogContent className="sm:max-w-sm" onPointerDownOutside={(e) => e.preventDefault()}>
          <DialogHeader>
            <DialogTitle>
              {bulkProgress?.mode === "delete" ? t("corrections.clearAll") : t("corrections.importCsv")}
            </DialogTitle>
            <DialogDescription>
              {bulkProgress?.mode === "delete"
                ? t("corrections.deletingProgress", { current: bulkProgress?.current ?? 0, total: bulkProgress?.total ?? 0 })
                : t("corrections.importingProgress", { current: bulkProgress?.current ?? 0, total: bulkProgress?.total ?? 0 })}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Progress value={bulkProgress ? (bulkProgress.current / bulkProgress.total) * 100 : 0} className="h-3" />
            <p className="text-xs text-muted-foreground text-center">
              {bulkProgress?.current} / {bulkProgress?.total}
            </p>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={mappingDialogOpen} onOpenChange={(open) => {
        setMappingDialogOpen(open);
        if (!open) setPendingImport(null);
      }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("corrections.mappingTitle")}</DialogTitle>
            <DialogDescription>{t("corrections.mappingDesc")}</DialogDescription>
          </DialogHeader>
          {pendingImport && (
            <div className="space-y-4">
              {pendingImport.unmatchedLevels.length > 0 && (
                <div className="space-y-2">
                  <Label className="text-sm font-medium">{t("corrections.unmatchedLevels")}</Label>
                  {pendingImport.unmatchedLevels.map((csvLevel) => (
                    <div key={csvLevel} className="flex items-center gap-3">
                      <Badge variant="secondary" className="text-sm px-3 py-1 whitespace-nowrap">
                        CSV: {csvLevel}
                      </Badge>
                      <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />
                      <Select
                        value={String(pendingImport.levelMapping[csvLevel] || "")}
                        onValueChange={(v) => handleMappingChange(csvLevel, Number(v))}
                      >
                        <SelectTrigger className="flex-1">
                          <SelectValue placeholder={t("corrections.selectLevel")} />
                        </SelectTrigger>
                        <SelectContent>
                          {levelOptions.map((l) => (
                            <SelectItem key={l.value} value={String(l.value)}>{l.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  ))}
                </div>
              )}
              {pendingImport.unmatchedModules.length > 0 && (
                <div className="space-y-2">
                  <Label className="text-sm font-medium">{t("corrections.unmatchedModules")}</Label>
                  {pendingImport.unmatchedModules.map((csvModule) => (
                    <div key={csvModule} className="flex items-center gap-3">
                      <Badge variant="secondary" className="text-sm px-3 py-1 whitespace-nowrap">
                        CSV: {csvModule}
                      </Badge>
                      <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />
                      <Select
                        value={pendingImport.moduleMapping[csvModule] || ""}
                        onValueChange={(v) => handleModuleMappingChange(csvModule, v)}
                      >
                        <SelectTrigger className="flex-1">
                          <SelectValue placeholder={t("corrections.selectModule")} />
                        </SelectTrigger>
                        <SelectContent>
                          {validModules.map((m) => (
                            <SelectItem key={m} value={m}>{t(`levels.module_${m}`)}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  ))}
                </div>
              )}
              <p className="text-xs text-muted-foreground">
                {t("corrections.levelMappingHint", { total: pendingImport.rows.length })}
              </p>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => { setMappingDialogOpen(false); setPendingImport(null); }}>
              {t("common.cancel")}
            </Button>
            <Button onClick={confirmMapping} disabled={!isMappingComplete}>
              {t("corrections.importCsv")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
