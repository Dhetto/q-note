import i18n from "@/i18n";
import type { ProgramRecord } from "@/services/curriculumService";

export type ProgramLanguage = "id" | "en" | "ar";

export function normalizeProgramLanguage(language?: string | null): ProgramLanguage {
  if (language === "ar" || language === "en") {
    return language;
  }

  return "id";
}

export function getDisplayName(
  program: ProgramRecord,
  userLanguage = i18n.resolvedLanguage,
  showAlias = true,
) {
  if (showAlias && program.alias?.trim()) {
    return program.alias.trim();
  }

  const normalizedLanguage = normalizeProgramLanguage(userLanguage);
  const baseName =
    normalizedLanguage === "ar"
      ? program.name_ar
      : normalizedLanguage === "en"
        ? program.name_en
        : program.name_id;

  return baseName;
}
