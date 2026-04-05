import { useEffect, useMemo, useState } from "react";
import { Check, ChevronDown, Plus, ShieldCheck, Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ACCOUNT_STATUSES,
  USER_LANGUAGES,
  type AccountStatus,
  type AppRole,
  type ManagedUser,
  type StudentConfig,
  type StudentPayload,
  type UserLanguage,
} from "@/services/userManagementService";
import { getCurriculumEntityDisplayName } from "@/services/curriculumService";
import { useCurriculum } from "@/hooks/useCurriculum";

interface StudentProgramDraft {
  programId: string;
  levelId: string;
  orderIndex: number;
}

interface UserFormValues {
  email: string;
  password: string;
  user_name: string;
  display_name: string;
  account_status: AccountStatus;
  language: UserLanguage;
  roles: AppRole[];
  student_programs: StudentProgramDraft[];
  student_module_ids: string[];
  student_enrollment_date: string;
  student_status: string;
}

interface UserFormSubmitValues {
  email: string;
  password: string;
  user_name: string;
  display_name: string;
  account_status: AccountStatus;
  language: UserLanguage;
  roles: AppRole[];
  student: StudentPayload | null;
}

interface UserFormProps {
  open: boolean;
  mode: "create" | "edit";
  user?: ManagedUser | null;
  initialRoles?: AppRole[];
  initialStudentConfig?: StudentConfig | null;
  submitting?: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: UserFormSubmitValues) => Promise<void>;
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
    description: "Assign one or more programs with student-specific configuration.",
  },
  teacher: {
    label: "Teacher",
    description: "Manage programs, students, corrections, and reports.",
  },
};

const roleOrder: AppRole[] = ["student", "teacher", "guardian", "admin"];

function createEmptyStudentProgram(orderIndex: number): StudentProgramDraft {
  return {
    programId: "",
    levelId: "",
    orderIndex,
  };
}

const defaultValues: UserFormValues = {
  email: "",
  password: "",
  user_name: "",
  display_name: "",
  account_status: "active",
  language: "id",
  roles: [],
  student_programs: [createEmptyStudentProgram(0)],
  student_module_ids: [],
  student_enrollment_date: "",
  student_status: "active",
};

export function UserForm({
  open,
  mode,
  user,
  initialRoles,
  initialStudentConfig,
  submitting = false,
  onOpenChange,
  onSubmit,
}: UserFormProps) {
  const [values, setValues] = useState<UserFormValues>(defaultValues);
  const [additionalInfoOpen, setAdditionalInfoOpen] = useState(false);
  const [expandedRoles, setExpandedRoles] = useState<AppRole[]>([]);
  const [addRoleOpen, setAddRoleOpen] = useState(false);
  const { programs, levels, modules } = useCurriculum();

  const resolvedRoles = useMemo(() => initialRoles ?? user?.roles ?? [], [initialRoles, user?.roles]);
  const isCreate = mode === "create";

  useEffect(() => {
    if (!open) return;

    if (mode === "edit" && user) {
      const incomingPrograms =
        initialStudentConfig?.programs
          ?.slice()
          .sort((left, right) => left.order_index - right.order_index)
          .map((program, index) => ({
            programId: program.program_id ?? "",
            levelId: program.level_id ?? "",
            orderIndex: index,
          })) ?? [];

      setValues({
        email: user.email,
        password: "",
        user_name: user.user_name,
        display_name: user.display_name,
        account_status: user.account_status,
        language: user.language,
        roles: resolvedRoles,
        student_programs: incomingPrograms.length ? incomingPrograms : [createEmptyStudentProgram(0)],
        student_module_ids: initialStudentConfig?.module_ids ?? [],
        student_enrollment_date: initialStudentConfig?.enrollment_date ?? "",
        student_status: initialStudentConfig?.status ?? "active",
      });
      setExpandedRoles(resolvedRoles);
      setAdditionalInfoOpen(false);
      setAddRoleOpen(false);
      return;
    }

    setValues(defaultValues);
    setExpandedRoles([]);
    setAdditionalInfoOpen(false);
    setAddRoleOpen(false);
  }, [initialStudentConfig, mode, open, resolvedRoles, user]);

  const title = isCreate ? "Create user" : "Edit user";
  const description = isCreate
    ? "Create a user account and assign active roles in one flow."
    : "Update user details, assigned roles, and student program configuration.";

  const assignedRoles = roleOrder.filter((role) => values.roles.includes(role));
  const addableRoles = roleOrder.filter((role) => !values.roles.includes(role));
  const hasStudentRole = values.roles.includes("student");
  const selectedProgramIds = values.student_programs.map((program) => program.programId).filter(Boolean);

  const availableModules = modules.filter((module) => selectedProgramIds.includes(module.program_id));

  const studentValidationMessage = useMemo(() => {
    if (!hasStudentRole) {
      return null;
    }

    if (values.student_programs.length === 0) {
      return "Add at least one program for the student role.";
    }

    const seenProgramIds = new Set<string>();

    for (let index = 0; index < values.student_programs.length; index += 1) {
      const program = values.student_programs[index];

      if (!program.programId) {
        return `Choose a program for row ${index + 1}.`;
      }

      if (seenProgramIds.has(program.programId)) {
        return "Each student program must be unique.";
      }

      seenProgramIds.add(program.programId);

      if (!program.levelId) {
        return `Choose a level for row ${index + 1}.`;
      }
    }

    return null;
  }, [hasStudentRole, values.student_programs]);

  const canSubmit =
    values.user_name.trim().length > 0 &&
    values.roles.length > 0 &&
    values.email.trim().length > 0 &&
    (!isCreate || values.password.length >= 8) &&
    !studentValidationMessage;

  const toggleExpandedRole = (role: AppRole) => {
    setExpandedRoles((current) =>
      current.includes(role) ? current.filter((item) => item !== role) : [...current, role],
    );
  };

  const addRole = (role: AppRole) => {
    setValues((current) => ({
      ...current,
      roles: [...current.roles, role],
      student_programs:
        role === "student" && current.student_programs.length === 0
          ? [createEmptyStudentProgram(0)]
          : current.student_programs,
    }));
    setExpandedRoles((current) => [...new Set([...current, role])]);
    setAddRoleOpen(false);
  };

  const removeRole = (role: AppRole) => {
    setValues((current) => ({
      ...current,
      roles: current.roles.filter((item) => item !== role),
    }));
    setExpandedRoles((current) => current.filter((item) => item !== role));
    setAddRoleOpen(false);
  };

  const updateStudentProgram = (index: number, updater: (current: StudentProgramDraft) => StudentProgramDraft) => {
    setValues((current) => ({
      ...current,
      student_programs: current.student_programs.map((program, programIndex) =>
        programIndex === index ? updater(program) : programIndex === 0 && index !== 0
          ? { ...program, orderIndex: 0 }
          : program,
      ),
    }));
  };

  const addStudentProgram = () => {
    setValues((current) => ({
      ...current,
      student_programs: [...current.student_programs, createEmptyStudentProgram(current.student_programs.length)],
    }));
  };

  const removeStudentProgram = (index: number) => {
    setValues((current) => {
      const nextPrograms = current.student_programs
        .filter((_, programIndex) => programIndex !== index)
        .map((program, programIndex) => ({
          ...program,
          orderIndex: programIndex,
          levelId: programIndex === 0 ? program.levelId : "",
        }));

      return {
        ...current,
        student_programs: nextPrograms.length ? nextPrograms : [createEmptyStudentProgram(0)],
      };
    });
  };

  const toggleStudentModule = (moduleId: string, checked: boolean) => {
    setValues((current) => ({
      ...current,
      student_module_ids: checked
        ? [...new Set([...current.student_module_ids, moduleId])]
        : current.student_module_ids.filter((id) => id !== moduleId),
    }));
  };

  const handleSubmit = async () => {
    if (!canSubmit) return;

    const normalizedStudent =
      hasStudentRole
        ? {
            programs: values.student_programs.map((program, index) => ({
              programId: program.programId,
              levelId: index === 0 ? program.levelId || null : null,
              orderIndex: index,
            })),
            moduleIds: values.student_module_ids,
            enrollmentDate: values.student_enrollment_date || null,
            status: values.student_status,
          }
        : null;

    await onSubmit({
      email: values.email.trim(),
      password: values.password,
      user_name: values.user_name.trim(),
      display_name: values.display_name.trim(),
      account_status: values.account_status,
      language: values.language,
      roles: values.roles,
      student: normalizedStudent,
    });
  };

  const renderStudentPrograms = () => (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <Label className="text-sm font-medium">Programs</Label>
          <p className="text-xs text-muted-foreground">Each program assignment must include a level from that program.</p>
        </div>
        <Button type="button" variant="outline" size="sm" className="rounded-xl" onClick={addStudentProgram}>
          <Plus className="mr-2 h-4 w-4" />
          Add program
        </Button>
      </div>

      <div className="space-y-3">
        {values.student_programs.map((program, index) => {
          const availableLevels = program.programId
            ? levels.filter((level) => level.program_id === program.programId)
            : [];

          return (
            <div key={`${program.orderIndex}-${index}`} className="grid gap-3 rounded-2xl border border-border/70 p-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_48px]">
              <div className="space-y-2">
                <Label className="text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
                  Program
                </Label>
                <Select
                  value={program.programId || undefined}
                  onValueChange={(nextValue) =>
                    updateStudentProgram(index, (current) => ({
                      ...current,
                      programId: nextValue,
                      levelId: "",
                    }))
                  }
                >
                  <SelectTrigger className="h-11 rounded-xl text-base">
                    <SelectValue placeholder="Select program" />
                  </SelectTrigger>
                  <SelectContent>
                    {programs.map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {getCurriculumEntityDisplayName(item)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
                  Level
                </Label>
                <Select
                  value={program.levelId || undefined}
                  onValueChange={(nextValue) =>
                    updateStudentProgram(index, (current) => ({
                      ...current,
                      levelId: nextValue,
                    }))
                  }
                >
                  <SelectTrigger className="h-11 rounded-xl text-base">
                    <SelectValue placeholder="Select level" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableLevels.map((level) => (
                      <SelectItem key={level.id} value={level.id}>
                        {level.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-end justify-end">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-11 w-11 rounded-xl text-muted-foreground"
                  onClick={() => removeStudentProgram(index)}
                  disabled={values.student_programs.length === 1}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  const renderStudentCard = () => {
    const expanded = expandedRoles.includes("student");

    return (
      <div className="rounded-2xl border border-primary/40 bg-primary/5">
        <div className="flex items-center justify-between gap-4 px-4 py-4">
          <button
            type="button"
            onClick={() => toggleExpandedRole("student")}
            className="flex min-w-0 flex-1 items-center gap-3 text-left"
          >
            <span className="flex h-5 w-5 items-center justify-center rounded-full border border-primary bg-primary text-primary-foreground">
              <Check className="h-3.5 w-3.5" />
            </span>
            <span className="text-lg font-semibold text-foreground">Student</span>
          </button>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-full"
              onClick={() => toggleExpandedRole("student")}
            >
              <ChevronDown className={`h-4 w-4 transition-transform ${expanded ? "rotate-180" : ""}`} />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-full text-muted-foreground"
              onClick={() => removeRole("student")}
            >
              <Plus className="h-4 w-4 rotate-45" />
            </Button>
          </div>
        </div>

        {expanded && (
          <div className="space-y-5 border-t border-border/60 px-4 pb-4 pt-4">
            {renderStudentPrograms()}

            <div className="grid gap-5 md:grid-cols-2">
              <div className="space-y-3">
                <div>
                  <Label className="text-sm font-medium">Modules</Label>
                  <p className="text-xs text-muted-foreground">Select the modules that apply to this student.</p>
                </div>
                <div className="max-h-52 space-y-2 overflow-auto rounded-2xl border border-border/70 p-3">
                  {availableModules.length === 0 ? (
                    <p className="text-sm text-muted-foreground">Choose one or more programs to enable module selection.</p>
                  ) : (
                    availableModules.map((module) => (
                      <label key={module.id} className="flex items-start gap-3 rounded-xl px-2 py-2 hover:bg-muted/40">
                        <Checkbox
                          checked={values.student_module_ids.includes(module.id)}
                          onCheckedChange={(checked) => toggleStudentModule(module.id, Boolean(checked))}
                        />
                        <span className="text-sm text-foreground">{module.name}</span>
                      </label>
                    ))
                  )}
                </div>
              </div>

              <div className="grid gap-5 content-start">
                <div className="space-y-2">
                  <Label htmlFor="student_enrollment_date" className="text-sm font-medium">
                    Enrollment date
                  </Label>
                  <Input
                    id="student_enrollment_date"
                    type="date"
                    value={values.student_enrollment_date}
                    onChange={(event) =>
                      setValues((current) => ({ ...current, student_enrollment_date: event.target.value }))
                    }
                    className="h-11 rounded-xl text-base"
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-medium">Status</Label>
                  <Select
                    value={values.student_status}
                    onValueChange={(nextValue) =>
                      setValues((current) => ({ ...current, student_status: nextValue }))
                    }
                  >
                    <SelectTrigger className="h-11 rounded-xl text-base">
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                      <SelectItem value="paused">Paused</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {studentValidationMessage ? (
              <div className="rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                {studentValidationMessage}
              </div>
            ) : null}
          </div>
        )}
      </div>
    );
  };

  const renderSimpleRoleCard = (role: AppRole) => {
    const expanded = expandedRoles.includes(role);
    const copy = roleCopy[role];

    return (
      <div key={role} className="rounded-2xl border border-border/70 bg-background">
        <div className="flex items-center justify-between gap-4 px-4 py-4">
          <button
            type="button"
            onClick={() => toggleExpandedRole(role)}
            className="flex min-w-0 flex-1 items-center gap-3 text-left"
          >
            <ShieldCheck className="h-4 w-4 text-primary" />
            <div className="min-w-0">
              <div className="text-base font-semibold text-foreground">{copy.label}</div>
              <p className="text-sm leading-5 text-muted-foreground">{copy.description}</p>
            </div>
          </button>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-full"
              onClick={() => toggleExpandedRole(role)}
            >
              <ChevronDown className={`h-4 w-4 transition-transform ${expanded ? "rotate-180" : ""}`} />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-full text-muted-foreground"
              onClick={() => removeRole(role)}
            >
              <Plus className="h-4 w-4 rotate-45" />
            </Button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl rounded-3xl border-border/70 p-0">
        <div className="border-b border-border/60 bg-muted/20 px-6 py-5">
          <DialogHeader>
            <DialogTitle className="text-2xl font-semibold">{title}</DialogTitle>
            <DialogDescription className="text-base">{description}</DialogDescription>
          </DialogHeader>
        </div>

        <div className="space-y-8 px-6 py-6">
          <section className="space-y-4">
            <div className="space-y-1">
              <h2 className="text-2xl font-semibold tracking-tight text-foreground">User Info</h2>
              <p className="text-sm text-muted-foreground">Core account fields stay visible. Less-used settings stay tucked away.</p>
            </div>

            <div className="grid gap-5 md:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="user_name" className="text-sm font-medium">
                  Username
                </Label>
                <Input
                  id="user_name"
                  value={values.user_name}
                  onChange={(event) => setValues((current) => ({ ...current, user_name: event.target.value }))}
                  placeholder="Enter username"
                  className="h-11 rounded-xl text-base"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email" className="text-sm font-medium">
                  Email
                </Label>
                <Input
                  id="email"
                  type="email"
                  value={values.email}
                  disabled={!isCreate}
                  onChange={(event) => setValues((current) => ({ ...current, email: event.target.value }))}
                  placeholder="name@example.com"
                  className="h-11 rounded-xl text-base"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="text-sm font-medium">
                  Password
                </Label>
                <Input
                  id="password"
                  type="password"
                  value={values.password}
                  onChange={(event) => setValues((current) => ({ ...current, password: event.target.value }))}
                  placeholder={isCreate ? "Minimum 8 characters" : "Leave blank to keep current password"}
                  className="h-11 rounded-xl text-base"
                />
              </div>
            </div>

            <div className="rounded-2xl border border-border/70 bg-background">
              <button
                type="button"
                onClick={() => setAdditionalInfoOpen((current) => !current)}
                className="flex w-full items-center justify-between gap-4 px-4 py-4 text-left"
              >
                <div className="flex items-center gap-3">
                  <ChevronDown className={`h-4 w-4 transition-transform ${additionalInfoOpen ? "rotate-180" : "-rotate-90"}`} />
                  <span className="text-base font-medium text-foreground">Additional user info</span>
                </div>
              </button>

              {additionalInfoOpen && (
                <div className="border-t border-border/60 px-4 pb-4 pt-4">
                  <div className="grid gap-5 md:grid-cols-3">
                    <div className="space-y-2">
                      <Label htmlFor="display_name" className="text-sm font-medium">
                        Display name
                      </Label>
                      <Input
                        id="display_name"
                        value={values.display_name}
                        onChange={(event) => setValues((current) => ({ ...current, display_name: event.target.value }))}
                        placeholder="Enter display name"
                        className="h-11 rounded-xl text-base"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="language" className="text-sm font-medium">
                        Language
                      </Label>
                      <Select
                        value={values.language}
                        onValueChange={(nextValue) =>
                          setValues((current) => ({ ...current, language: nextValue as UserLanguage }))
                        }
                      >
                        <SelectTrigger id="language" className="h-11 rounded-xl text-base">
                          <SelectValue placeholder="Select language" />
                        </SelectTrigger>
                        <SelectContent>
                          {USER_LANGUAGES.map((language) => (
                            <SelectItem key={language} value={language} className="uppercase">
                              {language}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="account_status" className="text-sm font-medium">
                        Account status
                      </Label>
                      <Select
                        value={values.account_status}
                        onValueChange={(nextValue) =>
                          setValues((current) => ({ ...current, account_status: nextValue as AccountStatus }))
                        }
                      >
                        <SelectTrigger id="account_status" className="h-11 rounded-xl text-base">
                          <SelectValue placeholder="Select account status" />
                        </SelectTrigger>
                        <SelectContent>
                          {ACCOUNT_STATUSES.map((status) => (
                            <SelectItem key={status} value={status} className="capitalize">
                              {status}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>

          <section className="space-y-4">
            <div className="space-y-1">
              <h2 className="text-2xl font-semibold tracking-tight text-foreground">Roles</h2>
              <p className="text-sm text-muted-foreground">Only assigned roles are shown here. Expand a role card to configure it.</p>
            </div>

            <div className="space-y-3">
              {assignedRoles.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border/70 bg-muted/10 px-4 py-6 text-sm text-muted-foreground">
                  No roles assigned yet.
                </div>
              ) : (
                assignedRoles.map((role) => (role === "student" ? renderStudentCard() : renderSimpleRoleCard(role)))
              )}

              <div className="rounded-2xl border border-border/70 bg-background">
                <button
                  type="button"
                  onClick={() => setAddRoleOpen((current) => !current)}
                  className="flex w-full items-center justify-between gap-4 px-4 py-4 text-left"
                >
                  <div className="flex items-center gap-3">
                    <Plus className="h-4 w-4 text-primary" />
                    <span className="text-base font-medium text-foreground">Add role</span>
                  </div>
                  <ChevronDown className={`h-4 w-4 transition-transform ${addRoleOpen ? "rotate-180" : ""}`} />
                </button>

                {addRoleOpen && (
                  <div className="border-t border-border/60 px-4 pb-4 pt-4">
                    {addableRoles.length === 0 ? (
                      <p className="text-sm text-muted-foreground">All available roles are already assigned.</p>
                    ) : (
                      <div className="grid gap-2 sm:grid-cols-2">
                        {addableRoles.map((role) => (
                          <button
                            key={role}
                            type="button"
                            onClick={() => addRole(role)}
                            className="flex items-start gap-3 rounded-xl border border-border/70 px-4 py-3 text-left transition-colors hover:border-primary/40 hover:bg-muted/30"
                          >
                            <Plus className="mt-0.5 h-4 w-4 text-primary" />
                            <div>
                              <div className="text-sm font-semibold text-foreground">{roleCopy[role].label}</div>
                              <p className="text-sm leading-5 text-muted-foreground">{roleCopy[role].description}</p>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>

        <DialogFooter className="border-t border-border/60 bg-muted/10 px-6 py-5">
          {studentValidationMessage ? (
            <div className="mr-auto text-sm text-destructive">{studentValidationMessage}</div>
          ) : null}
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="rounded-xl"
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button onClick={handleSubmit} className="rounded-xl" disabled={!canSubmit || submitting}>
            {submitting ? "Saving..." : isCreate ? "Create user" : "Save changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
