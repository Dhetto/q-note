import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import * as z from "zod";
import { KeyRound } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Teacher } from "@/hooks/useTeachers";
import { AvatarUpload } from "./AvatarUpload";

const formSchema = z.object({
  name: z.string().min(1, "Name is required"),
  gender: z.enum(["male", "female", "other"]).optional(),
  contact: z.string().optional(),
  notes: z.string().optional(),
  username: z.string().optional(),
  password: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

interface AddEditTeacherDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave?: (data: FormValues & { photo_url?: string | null }) => Promise<void>;
  onSuccess?: (teacher: any) => void;
  teacher?: Teacher;
}

export function AddEditTeacherDialog({
  open,
  onOpenChange,
  onSave,
  onSuccess,
  teacher,
}: AddEditTeacherDialogProps) {
  const { t } = useTranslation();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      gender: undefined,
      contact: "",
      notes: "",
      username: "",
      password: "",
    },
  });

  useEffect(() => {
    if (teacher) {
      form.reset({
        name: teacher.name,
        gender: teacher.gender,
        contact: teacher.contact || "",
        notes: teacher.notes || "",
        username: teacher.username || "",
        password: "",
      });
      setPhotoUrl(teacher.photo_url || null);
      return;
    }

    form.reset({
      name: "",
      gender: undefined,
      contact: "",
      notes: "",
      username: "",
      password: "",
    });
    setPhotoUrl(null);
  }, [teacher, form]);

  const handleSubmit = async (data: FormValues) => {
    setIsSubmitting(true);
    try {
      if (onSave) await onSave({ ...data, photo_url: photoUrl });
      if (onSuccess) onSuccess({ ...data, photo_url: photoUrl });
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
          <DialogTitle>{teacher ? t("teacher.editTeacher") : t("teacher.addTeacher")}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <div className="flex justify-center">
              <AvatarUpload
                photoUrl={photoUrl}
                name={currentName || "T"}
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
                    <Input placeholder={t("teacher.enterTeacherName")} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="gender"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("teacher.gender")}</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={t("teacher.selectGender")} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="male">{t("teacher.genderMale")}</SelectItem>
                      <SelectItem value="female">{t("teacher.genderFemale")}</SelectItem>
                      <SelectItem value="other">{t("teacher.genderOther")}</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="contact"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("teacher.contact")}</FormLabel>
                  <FormControl>
                    <Input placeholder={t("teacher.contactPlaceholder")} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("teacher.notes")}</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder={t("teacher.notesPlaceholder")}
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
                {t("teacher.loginCredentials")}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="username"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t("auth.username")}</FormLabel>
                      <FormControl>
                        <Input placeholder={t("teacher.usernamePlaceholder")} {...field} />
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
                      <FormLabel>{teacher ? t("teacher.newPassword") : t("auth.password")}</FormLabel>
                      <FormControl>
                        <Input
                          type="password"
                          placeholder={teacher ? t("teacher.leaveBlankToKeep") : "••••••••"}
                          {...field}
                        />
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
                {isSubmitting ? t("common.saving") : teacher ? t("common.update") : t("common.add")}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
