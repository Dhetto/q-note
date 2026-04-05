import { useState, useMemo } from "react";
import { Pencil, Trash2, Search, BookPlus } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Book, useBooks } from "@/hooks/useBooks";
import { useCurriculum } from "@/hooks/useCurriculum";
import { getCurriculumEntityDisplayName } from "@/services/curriculumService";
import { AddEditBookDialog } from "./AddEditBookDialog";

export function BookManagementTable() {
  const { t } = useTranslation();
  const { books, isLoading, addBook, updateBook, deleteBook } = useBooks();
  const { modules } = useCurriculum();
  const [searchQuery, setSearchQuery] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | undefined>();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [bookToDelete, setBookToDelete] = useState<Book | null>(null);

  const filteredBooks = useMemo(() => {
    return books.filter((book) => book.title.toLowerCase().includes(searchQuery.toLowerCase()));
  }, [books, searchQuery]);

  const handleAddClick = () => { setEditingBook(undefined); setDialogOpen(true); };
  const handleEditClick = (book: Book) => { setEditingBook(book); setDialogOpen(true); };
  const handleDeleteClick = (book: Book) => { setBookToDelete(book); setDeleteDialogOpen(true); };

  const handleSave = async (data: any) => {
    const selectedModule =
      data.module_id && data.module_id !== "none"
        ? modules.find((module) => module.id === data.module_id)
        : null;

    const cleanData = {
      ...data,
      module_id: selectedModule?.id ?? null,
      module_key: selectedModule?.module_key || selectedModule?.key || getCurriculumEntityDisplayName(selectedModule) || null,
    };
    if (editingBook) {
      await updateBook({ id: editingBook.id, ...cleanData });
    } else {
      await addBook(cleanData);
    }
  };

  const handleConfirmDelete = async () => {
    if (bookToDelete) {
      await deleteBook(bookToDelete.id);
      setDeleteDialogOpen(false);
      setBookToDelete(null);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-4">
          <Skeleton className="h-10 flex-1" />
          <Skeleton className="h-10 w-32" />
        </div>
        <Skeleton className="h-[400px] w-full" />
      </div>
    );
  }

  const getModuleLabel = (book: Book) => {
    const module = modules.find((entry) => entry.id === book.module_id)
      ?? modules.find((entry) => entry.module_key && entry.module_key === book.module_key)
      ?? modules.find((entry) => getCurriculumEntityDisplayName(entry) === book.module_key);

    return getCurriculumEntityDisplayName(module) || book.module_key || null;
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={t("common.search") + "..."}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <Button onClick={handleAddClick} className="w-full sm:w-auto">
          <BookPlus className="mr-2 h-4 w-4" />
          {t("admin.addBook", "Add Book")}
        </Button>
      </div>

      <div className="rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("admin.bookTitle", "Title")}</TableHead>
              <TableHead>{t("admin.moduleTopicLabel", "Module / Topic")}</TableHead>
              <TableHead>{t("admin.chapters", "Chapters")}</TableHead>
              <TableHead>{t("admin.totalPages", "Total Pages")}</TableHead>
              <TableHead className="text-right">{t("common.actions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredBooks.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="h-32 text-center">
                  <div className="flex flex-col items-center justify-center text-muted-foreground">
                    <BookPlus className="h-8 w-8 mb-2" />
                    <p>{t("admin.noBooks", "No books found")}</p>
                    <p className="text-sm">
                      {searchQuery
                        ? t("admin.tryAdjustingSearch", "Try adjusting your search")
                        : t("admin.addFirstBook", "Add your first book to get started")}
                    </p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              filteredBooks.map((book) => (
                <TableRow key={book.id}>
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      {book.title}
                      {book.is_default && (
                        <Badge variant="secondary" className="text-xs">
                          {t("admin.default", "Default")}
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    {getModuleLabel(book) ? (
                      <Badge variant="outline" className="text-xs">
                        {getModuleLabel(book)}
                      </Badge>
                    ) : (
                      <span className="text-muted-foreground text-sm">-</span>
                    )}
                  </TableCell>
                  <TableCell>{book.chapters || "-"}</TableCell>
                  <TableCell>{book.total_pages || "-"}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button variant="ghost" size="icon" onClick={() => handleEditClick(book)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDeleteClick(book)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <AddEditBookDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSave={handleSave}
        book={editingBook}
      />

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("admin.deleteBook", "Delete Book")}</AlertDialogTitle>
            <AlertDialogDescription>
              {bookToDelete?.is_default
                ? t("admin.deleteDefaultBookDesc", "Are you sure you want to delete this default book? A new default book may be recreated automatically later if the app requires one.")
                : t("admin.deleteBookDesc", "Are you sure you want to delete this book? This action cannot be undone.")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmDelete}>{t("common.delete")}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
