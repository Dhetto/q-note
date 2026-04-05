import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useTranslation } from "react-i18next";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Form, FormControl, FormField, FormItem, FormLabel, FormMessage,
} from "@/components/ui/form";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { KeyRound } from "lucide-react";
import { Student } from "@/hooks/useStudents";
import { Teacher } from "@/hooks/useTeachers";
import { useLevels } from "@/hooks/useLevels";
import { AvatarUpload } from "./AvatarUpload";

const formSchema = z.object({
  name: z.string().min(1, "Name is required"),
  age: z.number().optional(),
  level: z.string().optional(),
  level_id: z.string().optional(),
  teacher_id: z.string().optional(),
  notes: z.string().optional(),
  username: z.string().optional(),
  password: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

interface AddEditStudentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (data: FormValues & { photo_url?: string | null }) => Promise<void>;
  student?: Student;
  teachers: Teacher[];
}

export function AddEditStudentDialog({
  open, onOpenChange, onSave, student, teachers,
}: AddEditStudentDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const { t } = useTranslation();
  const { levels } = useLevels();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "", age: undefined, level: "", level_id: undefined,
      teacher_id: undefined, notes: "", username: "", password: "",
    },
  });

  useEffect(() => {
    if (student) {
      form.reset({
        name: student.name,
        age: student.age,
        level: student.level || "",
        level_id: (student as any).level_id || undefined,
        teacher_id: student.teacher_id || undefined,
        notes: student.notes || "",
        username: student.username || "",
        password: "",
      });
      setPhotoUrl(student.photo_url || null);
    } else {
      form.reset({
        name: "", age: undefined, level: "", level_id: undefined,
        teacher_id: undefined, notes: "", username: "", password: "",
      });
      setPhotoUrl(null);
    }
  }, [student, form]);

  const handleSubmit = async (data: FormValues) => {
    setIsSubmitting(true);
    try {
      await onSave({ ...data, photo_url: photoUrl });
      form.reset();
      setPhotoUrl(null);
      onOpenChange(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const currentName = form.watch("name");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{student ? t("admin.editStudent", "Edit Student") : t("admin.addStudent", "Add Student")}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <div className="flex justify-center">
              <AvatarUpload
                photoUrl={photoUrl}
                name={currentName || "S"}
                onPhotoChange={setPhotoUrl}
                size="lg"
              />
            </div>

            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("common.name")} *</FormLabel>
                  <FormControl>
                    <Input placeholder={t("admin.enterStudentName", "Enter student name")} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="age"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("admin.age", "Age")}</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        placeholder={t("admin.age", "Age")}
                        {...field}
                        onChange={(e) => {
                          const value = e.target.value;
                          field.onChange(value ? parseInt(value) : undefined);
                        }}
                        value={field.value || ""}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="level_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("admin.level", "Level")}</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value || "none"}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder={t("admin.selectLevel", "Select level")} />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="none">{t("admin.noLevel", "No Level")}</SelectItem>
                        {levels.map((level) => (
                          <SelectItem key={level.id} value={level.id}>{level.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="teacher_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("admin.assignedTeacher", "Assigned Teacher")}</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value || "unassigned"}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={t("admin.selectTeacher", "Select teacher")} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="unassigned">{t("admin.unassigned", "Unassigned")}</SelectItem>
                      {teachers.map((teacher) => (
                        <SelectItem key={teacher.id} value={teacher.id}>{teacher.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("admin.notes", "Notes")}</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder={t("admin.studentNotesPlaceholder", "Additional notes about the student")}
                      className="min-h-[80px]"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Separator />
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <KeyRound className="h-4 w-4" />
                {t("admin.loginCredentials", "Login Credentials (optional)")}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="username"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t("auth.username")}</FormLabel>
                      <FormControl>
                        <Input placeholder="student_username" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{student ? t("admin.newPassword", "New Password") : t("auth.password")}</FormLabel>
                      <FormControl>
                        <Input type="password" placeholder={student ? t("admin.leaveBlankToKeep", "Leave blank to keep") : "••••••••"} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
                {t("common.cancel")}
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? t("common.saving") : student ? t("common.update") : t("common.add")}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
