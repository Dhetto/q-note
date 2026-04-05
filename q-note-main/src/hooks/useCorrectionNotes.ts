import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";
import { noteService } from "@/services/noteService";

export interface CorrectionNote {
  id: string;
  user_id: string;
  level: number;
  module: string | null;
  letter_text: string;
  category: string;
  subcategory?: string | null;
  mistake_type: string;
  note_text?: string | null;
  created_at: string;
  updated_at: string;
}

function normalizeModuleValue(value: string | null | undefined) {
  return (value || "")
    .trim()
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[\s-]+/g, "_");
}

export const CORRECTION_MODULE_ALIASES: Record<string, string[]> = {
  letter_recognition: ["letter_recognition", "iqro_qaida", "iqro", "iqra", "huruf"],
  iqro_qaida: ["iqro_qaida", "iqro", "iqra", "letter_recognition", "huruf"],
  iqro: ["iqro", "iqra", "iqro_qaida", "letter_recognition", "huruf"],
  recitation_rules: ["recitation_rules", "tajwid"],
  tajwid: ["tajwid", "recitation_rules"],
  quran_recitation_improvement: ["quran_recitation_improvement", "recitation_improvement"],
  recitation_improvement: ["recitation_improvement", "quran_recitation_improvement"],
  quran_memorization: ["quran_memorization"],
};

export function getCorrectionModuleAliases(module: string | null) {
  if (!module) return [];
  const normalizedModule = normalizeModuleValue(module);
  const directMatch = CORRECTION_MODULE_ALIASES[normalizedModule];
  return (directMatch || [normalizedModule]).map(normalizeModuleValue);
}

export function getCanonicalCorrectionModuleAlias(module: string | null) {
  if (!module) return null;
  const normalizedModule = normalizeModuleValue(module);

  if (CORRECTION_MODULE_ALIASES[normalizedModule]) {
    return CORRECTION_MODULE_ALIASES[normalizedModule][0];
  }

  const matchedEntry = Object.entries(CORRECTION_MODULE_ALIASES).find(([, aliases]) =>
    aliases.map(normalizeModuleValue).includes(normalizedModule),
  );

  return matchedEntry?.[1][0] || normalizedModule;
}

export function useCorrectionNotes(userId?: string | null) {
  const { toast } = useToast();
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const { data: correctionNotes = [], isLoading } = useQuery({
    queryKey: ["correction-notes", userId || null],
    queryFn: async () => {
      const { data, error } = await noteService.listCorrectionNotes(userId);
      if (error) throw error;
      return ((data || []) as unknown as CorrectionNote[]).sort((a, b) =>
        a.level - b.level ||
        (a.module || "").localeCompare(b.module || "") ||
        a.letter_text.localeCompare(b.letter_text) ||
        a.category.localeCompare(b.category),
      );
    },
  });

  const createNote = useMutation({
    mutationFn: async (note: Omit<CorrectionNote, "id" | "created_at" | "updated_at">) => {
      const { error } = await noteService.createCorrectionNote(note as any);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["correction-notes"] });
      toast({ title: t("common.save"), description: t("corrections.noteAdded") });
    },
    onError: (error: any) => {
      toast({ title: t("auth.errorTitle"), description: error.message, variant: "destructive" });
    },
  });

  const updateNote = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<CorrectionNote> & { id: string }) => {
      const { error } = await noteService.updateCorrectionNote(id, updates as any);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["correction-notes"] });
      toast({ title: t("common.save"), description: t("corrections.noteUpdated") });
    },
    onError: (error: any) => {
      toast({ title: t("auth.errorTitle"), description: error.message, variant: "destructive" });
    },
  });

  const deleteNote = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await noteService.deleteCorrectionNote(id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["correction-notes"] });
      toast({ title: t("common.delete"), description: t("corrections.noteDeleted") });
    },
    onError: (error: any) => {
      toast({ title: t("auth.errorTitle"), description: error.message, variant: "destructive" });
    },
  });

  const bulkInsertFn = async (
    notes: Omit<CorrectionNote, "id" | "created_at" | "updated_at">[],
    onProgress?: (current: number, total: number) => void
  ) => {
    let imported = 0;
    let skipped = 0;
    let errors = 0;
    const total = notes.length;

    for (let i = 0; i < notes.length; i++) {
      const { error } = await noteService.createCorrectionNote(notes[i] as any);
      if (error) {
        if (error.code === "23505") {
          skipped++;
        } else {
          errors++;
        }
      } else {
        imported++;
      }
      onProgress?.(i + 1, total);
    }
    queryClient.invalidateQueries({ queryKey: ["correction-notes"] });
    return { imported, skipped, errors };
  };

  return { correctionNotes, isLoading, createNote, updateNote, deleteNote, bulkInsert: bulkInsertFn };
}

// Hook to fetch distinct categories from correction_notes for a given module/level
export function useCorrectionMasterCategories(module: string | null, level: number | null, userId?: string | null) {
  return useQuery({
    queryKey: ["correction-master-categories", module, level, userId || null],
    queryFn: async () => {
      if (!level) return [];
      const moduleAliases = getCorrectionModuleAliases(module);
      const { data, error } = await noteService.listCorrectionNotes(userId);
      if (error) throw error;
      const filtered = (data || []).filter(
        (d: any) =>
          d.level === level &&
          (
            !d.module ||
            !module ||
            moduleAliases.includes(normalizeModuleValue(d.module))
          ),
      );
      const unique = [...new Set(filtered.map((d: any) => d.category as string))];
      unique.sort();
      return unique;
    },
    enabled: !!level,
  });
}

// Hook for teacher UI - fetch correction notes for a specific module/level/letter
export function useCorrectionLookup(module: string | null, level: number | null, letterText: string | null, userId?: string | null) {
  return useQuery({
    queryKey: ["correction-lookup", module, level, letterText, userId || null],
    queryFn: async () => {
      if (!level || !letterText) return [];
      const moduleAliases = getCorrectionModuleAliases(module);
      const { data, error } = await noteService.listCorrectionNotes(userId);
      if (error) throw error;
      return ((data || []) as any[])
        .filter(
          (item) =>
            item.level === level &&
            item.letter_text === letterText &&
            (
              !item.module ||
              !module ||
              moduleAliases.includes(normalizeModuleValue(item.module))
            ),
        )
        .sort((a, b) => a.category.localeCompare(b.category))
        .map((item) => ({ category: item.category, mistake_type: item.mistake_type }));
    },
    enabled: !!level && !!letterText,
  });
}
