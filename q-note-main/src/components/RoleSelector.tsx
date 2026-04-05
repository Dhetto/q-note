import { ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { APP_ROLES, type AppRole } from "@/services/userManagementService";

interface RoleSelectorProps {
  value: AppRole[];
  onChange: (roles: AppRole[]) => void;
  disabled?: boolean;
}

const roleCopy: Record<AppRole, { label: string; description: string }> = {
  admin: {
    label: "Admin",
    description: "Full administrative access to users and system settings.",
  },
  guardian: {
    label: "Guardian",
    description: "View linked children, reports, and communication tools.",
  },
  student: {
    label: "Student",
    description: "Access learning sessions, notes, and progress views.",
  },
  teacher: {
    label: "Teacher",
    description: "Manage sessions, students, corrections, and reports.",
  },
};

export function RoleSelector({ value, onChange, disabled = false }: RoleSelectorProps) {
  const toggleRole = (role: AppRole, checked: boolean) => {
    if (checked) {
      onChange([...new Set([...value, role])]);
      return;
    }

    onChange(value.filter((item) => item !== role));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <Label className="text-sm font-medium">Roles</Label>
        <Badge variant="secondary" className="rounded-full px-3 py-1 text-xs">
          {value.length} selected
        </Badge>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {APP_ROLES.map((role) => {
          const checked = value.includes(role);

          return (
            <label
              key={role}
              className="flex cursor-pointer items-start gap-3 rounded-2xl border border-border/70 bg-background p-4 transition-colors hover:border-primary/40 hover:bg-muted/30"
            >
              <Checkbox
                checked={checked}
                disabled={disabled}
                onCheckedChange={(nextChecked) => toggleRole(role, Boolean(nextChecked))}
                className="mt-0.5"
              />
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-primary" />
                  <span className="text-sm font-semibold text-foreground">{roleCopy[role].label}</span>
                </div>
                <p className="text-sm leading-5 text-muted-foreground">{roleCopy[role].description}</p>
              </div>
            </label>
          );
        })}
      </div>
    </div>
  );
}
