import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { authService } from "@/services/authService";
import { normalizeProgramLanguage, type ProgramLanguage } from "@/services/programService";
import { userManagementService } from "@/services/userManagementService";

export function useProgramLanguage() {
  const { i18n } = useTranslation();
  const activeLanguage = normalizeProgramLanguage(i18n.resolvedLanguage ?? i18n.language);

  const query = useQuery({
    queryKey: ["program-language"],
    queryFn: async () => {
      const currentUserResult = await authService.getCurrentUser();
      const currentUserId = currentUserResult.data?.user?.id;

      if (!currentUserId) {
        return activeLanguage satisfies ProgramLanguage;
      }

      const managedUserResult = await userManagementService.getUser(currentUserId);

      if (!managedUserResult.success || !managedUserResult.data) {
        return activeLanguage satisfies ProgramLanguage;
      }

      return normalizeProgramLanguage(managedUserResult.data.language) satisfies ProgramLanguage;
    },
    staleTime: 60_000,
  });

  return activeLanguage ?? query.data ?? "id";
}
