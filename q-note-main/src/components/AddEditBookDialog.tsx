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
import { Book } from "@/hooks/useBooks";
import { useCurriculum } from "@/hooks/useCurriculum";
import { getCurriculumEntityDisplayName } from "@/services/curriculumService";

const formSchema = z.object({
  title: z.string().min(1, "Title is required"),
  chapters: z.string().optional(),
  total_pages: z.number().optional(),
  description: z.string().optional(),
  module_id: z.string().optional(),
  module_key: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

interface AddEditBookDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (data: FormValues) => Promise<void>;
  book?: Book;
}

export function AddEditBookDialog({
  open, onOpenChange, onSave, book,
}: AddEditBookDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { t } = useTranslation();
  const { modules } = useCurriculum();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "", chapters: "", total_pages: undefined, description: "",
      module_id: undefined,
      module_key: undefined,
    },
  });

  useEffect(() => {
    if (book) {
      form.reset({
        title: book.title,
        chapters: book.chapters || "",
        total_pages: book.total_pages,
        description: book.description || "",
        module_id: book.module_id || undefined,
        module_key: book.module_key || undefined,
      });
    } else {
      form.reset({
        title: "", chapters: "", total_pages: undefined, description: "",
        module_id: undefined,
        module_key: undefined,
      });
    }
  }, [book, form]);

  const handleSubmit = async (data: FormValues) => {
    setIsSubmitting(true);
    try {
      await onSave(data);
      form.reset();
      onOpenChange(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px] max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{book ? t("admin.editBook", "Edit Book") : t("admin.addBook", "Add Book")}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("admin.bookTitle", "Title")} *</FormLabel>
                  <FormControl>
                    <Input
                      placeholder={t("admin.enterBookTitle", "Enter book title")}
                      {...field}
                      disabled={book?.is_default}
                    />
                  </FormControl>
                  {book?.is_default && (
                    <p className="text-xs text-muted-foreground">
                      {t("admin.defaultBookTitleLocked", "Title cannot be changed for default book")}
                    </p>
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="chapters"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("admin.chapters", "Chapters")}</FormLabel>
                    <FormControl>
                      <Input placeholder={t("admin.chaptersPlaceholder", "e.g., 10 chapters")} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="total_pages"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("admin.totalPages", "Total Pages")}</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        placeholder={t("admin.totalPagesPlaceholder", "e.g., 200")}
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
            </div>

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("admin.bookDescription", "Description / Notes")}</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder={t("admin.bookDescriptionPlaceholder", "Additional notes about the book")}
                      className="min-h-[80px]"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="module_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("admin.moduleTopicLabel", "Module / Topic")}</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    value={field.value || "none"}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={t("admin.selectModule", "Select module")} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="none">{t("admin.noModule", "No Module")}</SelectItem>
                      {modules.map((module) => (
                        <SelectItem key={module.id} value={module.id}>
                          {getCurriculumEntityDisplayName(module)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    {t("admin.moduleTopicDesc", "Associate this book with a learning module/topic")}
                  </p>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
                {t("common.cancel")}
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? t("common.saving") : book ? t("common.update") : t("common.add")}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
