import { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useBooks } from "@/hooks/useBooks";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  bookId: string | null;
  startPage?: number | null;
  startChapter?: string | null;
  onConfirm: (data: { end_chapter?: string; end_page?: number }) => void;
  isSubmitting?: boolean;
}

export function EndSessionDialog({ open, onOpenChange, bookId, startPage, startChapter, onConfirm, isSubmitting }: Props) {
  const { t } = useTranslation();
  const { books } = useBooks();
  const [endChapter, setEndChapter] = useState("");
  const [endPage, setEndPage] = useState("");

  const book = useMemo(() => books.find(b => b.id === bookId), [books, bookId]);

  const chapterError = useMemo(() => {
    if (!endChapter) return "";
    const ch = parseInt(endChapter);
    if (isNaN(ch) || ch < 1) return t("session.pageMinError");
    if (startChapter) {
      const startCh = parseInt(startChapter);
      if (!isNaN(startCh) && ch < startCh) {
        return t("session.endChapterMinError", { min: startCh });
      }
    }
    if (book?.chapters) {
      const maxCh = parseInt(book.chapters);
      if (!isNaN(maxCh) && ch > maxCh) return t("session.chapterMaxError", { max: maxCh });
    }
    return "";
  }, [endChapter, book, startChapter, t]);

  const pageError = useMemo(() => {
    if (!endPage) return "";
    const page = parseInt(endPage);
    if (isNaN(page) || page < 1) return t("session.pageMinError");
    if (startPage && page < startPage) {
      return t("session.endPageMinError", { min: startPage });
    }
    if (book?.total_pages && page > book.total_pages) {
      return t("session.pageMaxError", { max: book.total_pages });
    }
    return "";
  }, [endPage, book, startPage, t]);

  const handleConfirm = () => {
    if (pageError || chapterError) return;
    onConfirm({
      end_chapter: endChapter || undefined,
      end_page: endPage ? parseInt(endPage) : undefined,
    });
    setEndChapter("");
    setEndPage("");
  };

  const handleClose = (value: boolean) => {
    if (!value) {
      setEndChapter("");
      setEndPage("");
    }
    onOpenChange(value);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{t("session.endSession")}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label>{t("session.endChapter")}</Label>
            <Input
              type="number"
              min={startChapter ? parseInt(startChapter) || 1 : 1}
              max={book?.chapters ? parseInt(book.chapters) || undefined : undefined}
              placeholder={startChapter ? `${startChapter} - ${book?.chapters || '...'}` : book?.chapters || "e.g., 5"}
              value={endChapter}
              onChange={(e) => setEndChapter(e.target.value)}
            />
            {chapterError && <p className="text-xs text-destructive">{chapterError}</p>}
          </div>
          <div className="space-y-2">
            <Label>{t("session.endPage")}</Label>
            <Input
              type="number"
              min={startPage || 1}
              max={book?.total_pages || undefined}
              placeholder={startPage ? `${startPage} - ${book?.total_pages || '...'}` : book?.total_pages ? `1 - ${book.total_pages}` : "e.g., 25"}
              value={endPage}
              onChange={(e) => setEndPage(e.target.value)}
            />
            {pageError && <p className="text-xs text-destructive">{pageError}</p>}
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => handleClose(false)}>{t("common.cancel")}</Button>
          <Button onClick={handleConfirm} disabled={isSubmitting || !!pageError || !!chapterError}>
            {isSubmitting ? t("session.ending") : t("session.endSession")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
