import { useState, useMemo } from "react";
import { Pencil, Trash2, Search, UserPlus } from "lucide-react";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Teacher, useTeachers } from "@/hooks/useTeachers";
import { Student } from "@/hooks/useStudents";
import { AddEditTeacherDialog } from "./AddEditTeacherDialog";

interface TeacherManagementTableProps {
  students: Student[];
}

export function TeacherManagementTable({ students }: TeacherManagementTableProps) {
  const { teachers, isLoading, addTeacher, updateTeacher, deleteTeacher } = useTeachers();
  const [searchQuery, setSearchQuery] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<Teacher | undefined>();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [teacherToDelete, setTeacherToDelete] = useState<Teacher | null>(null);

  const getStudentCount = (teacherId: string) => students.filter((s) => s.teacher_id === teacherId).length;

  const filteredTeachers = useMemo(() => {
    return teachers.filter((teacher) =>
      teacher.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [teachers, searchQuery]);

  const handleAddClick = () => { setEditingTeacher(undefined); setDialogOpen(true); };
  const handleEditClick = (teacher: Teacher) => { setEditingTeacher(teacher); setDialogOpen(true); };
  const handleDeleteClick = (teacher: Teacher) => { setTeacherToDelete(teacher); setDeleteDialogOpen(true); };

  const handleSave = async (data: any) => {
    if (editingTeacher) {
      await updateTeacher({ id: editingTeacher.id, ...data });
    } else {
      await addTeacher(data);
    }
  };

  const handleConfirmDelete = async () => {
    if (teacherToDelete) {
      await deleteTeacher(teacherToDelete.id);
      setDeleteDialogOpen(false);
      setTeacherToDelete(null);
    }
  };

  const getInitials = (name: string) => name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);
  const assignedStudentsCount = teacherToDelete ? getStudentCount(teacherToDelete.id) : 0;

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

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search teachers..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-10" />
        </div>
        <Button onClick={handleAddClick}>
          <UserPlus className="mr-2 h-4 w-4" />
          Add Teacher
        </Button>
      </div>

      <div className="rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-16"></TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Gender</TableHead>
              <TableHead>Contact</TableHead>
              <TableHead>Assigned Students</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredTeachers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-32 text-center">
                  <div className="flex flex-col items-center justify-center text-muted-foreground">
                    <UserPlus className="h-8 w-8 mb-2" />
                    <p>No teachers found</p>
                    <p className="text-sm">{searchQuery ? "Try a different search" : "Add your first teacher to get started"}</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              filteredTeachers.map((teacher) => (
                <TableRow key={teacher.id}>
                  <TableCell>
                    <Avatar className="h-9 w-9">
                      <AvatarImage src={teacher.photo_url || undefined} alt={teacher.name} className="object-cover" />
                      <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">
                        {getInitials(teacher.name)}
                      </AvatarFallback>
                    </Avatar>
                  </TableCell>
                  <TableCell className="font-medium">{teacher.name}</TableCell>
                  <TableCell className="capitalize">{teacher.gender || "-"}</TableCell>
                  <TableCell>{teacher.contact || "-"}</TableCell>
                  <TableCell><Badge variant="secondary">{getStudentCount(teacher.id)}</Badge></TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button variant="ghost" size="icon" onClick={() => handleEditClick(teacher)}><Pencil className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDeleteClick(teacher)}><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <AddEditTeacherDialog open={dialogOpen} onOpenChange={setDialogOpen} onSave={handleSave} teacher={editingTeacher} />

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Teacher</AlertDialogTitle>
            <AlertDialogDescription>
              {assignedStudentsCount > 0 ? (
                <>This teacher has <strong>{assignedStudentsCount}</strong> assigned student{assignedStudentsCount > 1 ? "s" : ""}. They will be marked as "Unassigned". Are you sure you want to continue?</>
              ) : "Are you sure you want to delete this teacher? This action cannot be undone."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmDelete}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
