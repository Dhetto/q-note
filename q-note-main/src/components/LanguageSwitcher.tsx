import { useTranslation } from "react-i18next";
import { Globe } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";

const languages = [
  { code: "en", label: "English", badge: "EN" },
  { code: "id", label: "Bahasa Indonesia", badge: "ID" },
  { code: "ar", label: "Arabic", badge: "AR" },
];

export function LanguageSwitcher({ variant = "icon" }: { variant?: "icon" | "full" }) {
  const { i18n } = useTranslation();
  const currentCode = i18n.resolvedLanguage ?? i18n.language;
  const currentLang = languages.find((language) => language.code === currentCode) || languages[0];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size={variant === "icon" ? "icon" : "sm"} className="gap-2">
          <Globe className="h-4 w-4" />
          {variant === "full" ? <span>{currentLang.badge} {currentLang.label}</span> : null}
        </Button>
      </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {languages.map((language) => (
            <DropdownMenuItem
              key={language.code}
              onClick={() => i18n.changeLanguage(language.code)}
              className={currentCode === language.code ? "bg-accent" : ""}
            >
              <span className="mr-2 text-xs font-semibold">{language.badge}</span>
              {language.label}
            </DropdownMenuItem>
          ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
