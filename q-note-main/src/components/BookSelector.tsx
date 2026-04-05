import { Check, ChevronsUpDown, Plus, BookX } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useBooks, Book } from "@/hooks/useBooks";
import { AddEditBookDialog } from "./AddEditBookDialog";

interface BookSelectorProps {
  selectedBook: Book | null;
  onSelectBook: (book: Book | null) => void;
}

export function BookSelector({ selectedBook, onSelectBook }: BookSelectorProps) {
  const [open, setOpen] = useState(false);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const { books, isLoading, addBook } = useBooks();

  const handleSelect = (book: Book | null) => {
    onSelectBook(book);
    setOpen(false);
  };

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="w-full justify-between"
          >
            {selectedBook ? selectedBook.title : "Select book (optional)"}
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-full p-0" align="start">
          <Command>
            <CommandInput placeholder="Search books..." />
            <CommandList>
              <CommandEmpty>
                {isLoading ? "Loading..." : "No books found."}
              </CommandEmpty>
              <CommandGroup>
                <CommandItem
                  onSelect={() => handleSelect(null)}
                  className="cursor-pointer"
                >
                  <BookX className="mr-2 h-4 w-4" />
                  <span>No Book (Optional)</span>
                  {!selectedBook && (
                    <Check className="ml-auto h-4 w-4" />
                  )}
                </CommandItem>
                {books.map((book) => (
                  <CommandItem
                    key={book.id}
                    value={book.title}
                    onSelect={() => handleSelect(book)}
                    className="cursor-pointer"
                  >
                    <span>{book.title}</span>
                    {selectedBook?.id === book.id && (
                      <Check className="ml-auto h-4 w-4" />
                    )}
                  </CommandItem>
                ))}
              </CommandGroup>
              <CommandSeparator />
              <CommandGroup>
                <CommandItem
                  onSelect={() => {
                    setOpen(false);
                    setShowAddDialog(true);
                  }}
                  className="cursor-pointer"
                >
                  <Plus className="mr-2 h-4 w-4" />
                  <span>Add New Book</span>
                </CommandItem>
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      <AddEditBookDialog
        open={showAddDialog}
        onOpenChange={setShowAddDialog}
        onSave={async (bookData) => {
          const newBook = await addBook({
            title: bookData.title || "",
            chapters: bookData.chapters,
            total_pages: bookData.total_pages,
            description: bookData.description,
          }) as any;
          onSelectBook(newBook);
          setShowAddDialog(false);
        }}
      />
    </>
  );
}
