import { Check, ChevronsUpDown, Plus, UserX } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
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
import { useTeacher } from "@/contexts/TeacherContext";
import { useTeachers } from "@/hooks/useTeachers";
import { AddEditTeacherDialog } from "./AddEditTeacherDialog";

export function TeacherSelector() {
  const [open, setOpen] = useState(false);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const { selectedTeacher, setSelectedTeacher } = useTeacher();
  const { teachers, isLoading, addTeacher } = useTeachers();

  const handleSelect = (teacher: typeof teachers[0] | null) => {
    setSelectedTeacher(teacher);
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
            {selectedTeacher ? selectedTeacher.name : "Select teacher (optional)"}
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-full p-0" align="start">
          <Command>
            <CommandInput placeholder="Search teachers..." />
            <CommandList>
              <CommandEmpty>
                {isLoading ? "Loading..." : "No teachers found."}
              </CommandEmpty>
              <CommandGroup>
                <CommandItem
                  onSelect={() => handleSelect(null)}
                  className="cursor-pointer"
                >
                  <UserX className="mr-2 h-4 w-4" />
                  <span>No Teacher (Optional)</span>
                  {!selectedTeacher && (
                    <Check className="ml-auto h-4 w-4" />
                  )}
                </CommandItem>
                {teachers.map((teacher) => (
                  <CommandItem
                    key={teacher.id}
                    value={teacher.name}
                    onSelect={() => handleSelect(teacher)}
                    className="cursor-pointer"
                  >
                    <span>{teacher.name}</span>
                    {selectedTeacher?.id === teacher.id && (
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
                  <span>Add New Teacher</span>
                </CommandItem>
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      <AddEditTeacherDialog
        open={showAddDialog}
        onOpenChange={setShowAddDialog}
        onSuccess={async (teacherData) => {
          const newTeacher = await addTeacher(teacherData) as any;
          setSelectedTeacher(newTeacher);
          setShowAddDialog(false);
        }}
      />
    </>
  );
}
