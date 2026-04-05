import { useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";
import { MAKHARIJUL_HURUF_SEED } from "@/data/makharijulHurufSeed";
import { authService } from "@/services/authService";
import { theoryService } from "@/services/theoryService";

export interface TheoryEntry {
  id: string;
  user_id: string;
  title: string;
  module: string;
  category: string | null;
  content: string;
  example: string | null;
  common_mistakes: string | null;
  correction_tips: string | null;
  audio_url: string | null;
  image_url: string | null;
  metadata: Record<string, unknown>;
  sort_order: number;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export type TheoryEntryInput = Omit<TheoryEntry, "id" | "user_id" | "created_at" | "updated_at">;

export const THEORY_MODULES = [
  { key: "makharijul_huruf", labelKey: "theory.modules.makharijulHuruf" },
  { key: "sifat_huruf", labelKey: "theory.modules.sifatHuruf" },
  { key: "tajwid", labelKey: "theory.modules.tajwid" },
  { key: "tahseen", labelKey: "theory.modules.tahseen" },
  { key: "other", labelKey: "theory.modules.other" },
] as const;

export function useTheory() {
  const { toast } = useToast();
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const seededRef = useRef(false);

  const { data: entries = [], isLoading } = useQuery({
    queryKey: ["theory-entries"],
    queryFn: async () => {
      const { data, error } = await theoryService.listEntries();
      if (error) throw error;
      return (data || []) as unknown as TheoryEntry[];
    },
  });

  // Auto-seed Makharijul Huruf defaults if none exist (server-side check to prevent duplicates)
  useEffect(() => {
    if (isLoading || seededRef.current) return;
    seededRef.current = true;

    const hasMakhraj = entries.some((e) => e.module === "makharijul_huruf");
    if (hasMakhraj) return;

    (async () => {
      try {
        const userResult = await authService.getCurrentUser();
        const user = userResult.data?.user;
        if (!userResult.success || !user) return;

        // Double-check on the server to prevent duplicates across mounts/sessions
        const countResult = await theoryService.countEntriesByModule("makharijul_huruf");
        if (!countResult.success) return;

        if ((countResult.data ?? 0) > 0) return;

        const rows = MAKHARIJUL_HURUF_SEED.map((entry) => ({
          ...entry,
          user_id: user.id,
        }));

        const results = await theoryService.bulkInsertEntries(rows as any);
        if (results.success) {
          queryClient.invalidateQueries({ queryKey: ["theory-entries"] });
          toast({
            title: t("theory.seedComplete"),
            description: t("theory.seedDescription"),
          });
        }
      } catch {
        // silently ignore seed errors
      }
    })();
  }, [isLoading, entries]);

  const createEntry = useMutation({
    mutationFn: async (entry: TheoryEntryInput) => {
      const { error } = await theoryService.createEntry(entry as any);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["theory-entries"] });
      toast({ title: t("common.save"), description: t("theory.entryCreated") });
    },
    onError: (error: any) => {
      toast({ title: t("auth.errorTitle"), description: error.message, variant: "destructive" });
    },
  });

  const updateEntry = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<TheoryEntry> & { id: string }) => {
      const { error } = await theoryService.updateEntry(id, updates as any);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["theory-entries"] });
      toast({ title: t("common.save"), description: t("theory.entryUpdated") });
    },
    onError: (error: any) => {
      toast({ title: t("auth.errorTitle"), description: error.message, variant: "destructive" });
    },
  });

  const deleteEntry = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await theoryService.deleteEntry(id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["theory-entries"] });
      toast({ title: t("common.delete"), description: t("theory.entryDeleted") });
    },
    onError: (error: any) => {
      toast({ title: t("auth.errorTitle"), description: error.message, variant: "destructive" });
    },
  });

  const bulkInsert = async (
    entries: TheoryEntryInput[],
    onProgress?: (current: number, total: number) => void
  ) => {
    let imported = 0;
    let skipped = 0;
    let errors = 0;
    const total = entries.length;

    for (let i = 0; i < entries.length; i++) {
      const result = await theoryService.createEntry(entries[i] as any);
      const error = result.error;

      if (!result.success) {
        if ((error || "").includes("23505")) {
          skipped++;
        } else {
          errors++;
        }
      } else {
        imported++;
      }
      onProgress?.(i + 1, total);
    }

    queryClient.invalidateQueries({ queryKey: ["theory-entries"] });
    return { imported, skipped, errors };
  };

  // Get unique categories for a module
  const getCategories = (moduleKey: string) => {
    const moduleEntries = entries.filter((e) => e.module === moduleKey);
    const categories = [...new Set(moduleEntries.map((e) => e.category).filter(Boolean))];
    return categories.sort() as string[];
  };

  return {
    entries,
    isLoading,
    createEntry,
    updateEntry,
    deleteEntry,
    bulkInsert,
    getCategories,
  };
}

// Hook for student to read theory entries
export function useStudentTheory(studentId: string | null) {
  return useQuery({
    queryKey: ["student-theory-entries", studentId],
    queryFn: async () => {
      if (!studentId) return [];
      const { data, error } = await theoryService.getStudentTheoryEntries(studentId);
      if (error) throw error;
      return (data || []) as unknown as TheoryEntry[];
    },
    enabled: !!studentId,
  });
}

// Hook to get related corrections for a theory topic
export function useTheoryRelatedCorrections(
  studentId: string | null,
  module: string | null,
  category: string | null
) {
  return useQuery({
    queryKey: ["theory-related-corrections", studentId, module, category],
    queryFn: async () => {
      if (!studentId || !module) return [];
      const { data, error } = await theoryService.getTheoryRelatedCorrections(studentId, module, category);
      if (error) throw error;
      return (data || []) as unknown as { letter_text: string; category: string; mistake_type: string }[];
    },
    enabled: !!studentId && !!module,
  });
}
