import { useState, useMemo } from "react";
import { Pencil, Trash2, Search, UserPlus } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Student, useStudents } from "@/hooks/useStudents";
import { Teacher } from "@/hooks/useTeachers";
import { useLevels } from "@/hooks/useLevels";
import { AddEditStudentDialog } from "./AddEditStudentDialog";

interface StudentManagementTableProps {
  teachers: Teacher[];
}

export function StudentManagementTable({ teachers }: StudentManagementTableProps) {
  const { t } = useTranslation();
  const { students, isLoading, addStudent, updateStudent, deleteStudent } = useStudents();
  const { levels } = useLevels();
  const [searchQuery, setSearchQuery] = useState("");
  const [teacherFilter, setTeacherFilter] = useState<string>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | undefined>();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [studentToDelete, setStudentToDelete] = useState<Student | null>(null);

  const getTeacherName = (teacherId?: string) => {
    if (!teacherId) return t("admin.unassigned", "Unassigned");
    const teacher = teachers.find((t) => t.id === teacherId);
    return teacher?.name || t("admin.unassigned", "Unassigned");
  };

  const getLevelName = (student: any) => {
    if (student.level_id) {
      const level = levels.find((l) => l.id === student.level_id);
      return level?.name || "-";
    }
    return student.level || "-";
  };

  const filteredStudents = useMemo(() => {
    return students.filter((student) => {
      const matchesSearch = student.name.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesTeacher =
        teacherFilter === "all" ||
        (teacherFilter === "unassigned" && !student.teacher_id) ||
        student.teacher_id === teacherFilter;
      return matchesSearch && matchesTeacher;
    });
  }, [students, searchQuery, teacherFilter]);

  const handleAddClick = () => { setEditingStudent(undefined); setDialogOpen(true); };
  const handleEditClick = (student: Student) => { setEditingStudent(student); setDialogOpen(true); };
  const handleDeleteClick = (student: Student) => { setStudentToDelete(student); setDeleteDialogOpen(true); };

  const handleSave = async (data: any) => {
    const cleanData = {
      ...data,
      teacher_id: data.teacher_id === "unassigned" ? null : data.teacher_id,
      level_id: data.level_id === "none" ? null : data.level_id || null,
    };

    if (editingStudent) {
      await updateStudent({ id: editingStudent.id, ...cleanData });
    } else {
      await addStudent(cleanData);
    }
  };

  const handleConfirmDelete = async () => {
    if (studentToDelete) {
      await deleteStudent(studentToDelete.id);
      setDeleteDialogOpen(false);
      setStudentToDelete(null);
    }
  };

  const getInitials = (name: string) => name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-4">
          <Skeleton className="h-10 flex-1" />
          <Skeleton className="h-10 w-40" />
          <Skeleton className="h-10 w-32" />
        </div>
        <Skeleton className="h-[400px] w-full" />
      </div>
    );
  }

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
        <Select value={teacherFilter} onValueChange={setTeacherFilter}>
          <SelectTrigger className="w-full sm:w-[200px]">
            <SelectValue placeholder={t("admin.filterByTeacher", "Filter by teacher")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("report.allTeachers")}</SelectItem>
            <SelectItem value="unassigned">{t("admin.unassigned", "Unassigned")}</SelectItem>
            {teachers.map((teacher) => (
              <SelectItem key={teacher.id} value={teacher.id}>{teacher.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button onClick={handleAddClick} className="w-full sm:w-auto">
          <UserPlus className="mr-2 h-4 w-4" />
          {t("admin.addStudent", "Add Student")}
        </Button>
      </div>

      <div className="rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-16"></TableHead>
              <TableHead>{t("common.name")}</TableHead>
              <TableHead>{t("admin.age", "Age")}</TableHead>
              <TableHead>{t("admin.level", "Level")}</TableHead>
              <TableHead>{t("admin.assignedTeacher", "Assigned Teacher")}</TableHead>
              <TableHead className="text-right">{t("common.actions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredStudents.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-32 text-center">
                  <div className="flex flex-col items-center justify-center text-muted-foreground">
                    <UserPlus className="h-8 w-8 mb-2" />
                    <p>{t("admin.noStudents", "No students found")}</p>
                    <p className="text-sm">
                      {searchQuery || teacherFilter !== "all"
                        ? t("admin.tryAdjustingFilters", "Try adjusting your filters")
                        : t("admin.addFirstStudent", "Add your first student to get started")}
                    </p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              filteredStudents.map((student) => (
                <TableRow key={student.id}>
                  <TableCell>
                    <Avatar className="h-9 w-9">
                      <AvatarImage src={student.photo_url || undefined} alt={student.name} className="object-cover" />
                      <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">
                        {getInitials(student.name)}
                      </AvatarFallback>
                    </Avatar>
                  </TableCell>
                  <TableCell className="font-medium">{student.name}</TableCell>
                  <TableCell>{student.age || "-"}</TableCell>
                  <TableCell>{getLevelName(student)}</TableCell>
                  <TableCell>{getTeacherName(student.teacher_id)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button variant="ghost" size="icon" onClick={() => handleEditClick(student)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDeleteClick(student)}>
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

      <AddEditStudentDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSave={handleSave}
        student={editingStudent}
        teachers={teachers}
      />

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("admin.deleteStudent", "Delete Student")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("admin.deleteStudentDesc", "Are you sure you want to delete this student? This action cannot be undone.")}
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
