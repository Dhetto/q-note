import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { BookMarked, BookOpen, FileCheck, GraduationCap, Layers, Shapes, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { useTeachers } from "@/hooks/useTeachers";
import { useStudents } from "@/hooks/useStudents";
import { useCorrectionNotes } from "@/hooks/useCorrectionNotes";
import { useCurriculum } from "@/hooks/useCurriculum";
import { TeacherManagementTable } from "@/components/TeacherManagementTable";
import { StudentManagementTable } from "@/components/StudentManagementTable";
import { LevelManagementTable } from "@/components/LevelManagementTable";
import { CorrectionNotesTable } from "@/components/CorrectionNotesTable";
import { ProgramManagementTable } from "@/components/ProgramManagementTable";
import { ModuleManagementTable } from "@/components/ModuleManagementTable";
import { TopicManagementTable } from "@/components/TopicManagementTable";
import { BookManagementTable } from "@/components/BookManagementTable";

export default function People() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { teachers } = useTeachers();
  const { students } = useStudents();
  const { correctionNotes } = useCorrectionNotes();
  const { programs, levels, modules, topics } = useCurriculum();

  const tabFromUrl = searchParams.get("tab") || "students";
  const [activeTab, setActiveTab] = useState(tabFromUrl);

  useEffect(() => {
    setActiveTab(tabFromUrl);
  }, [tabFromUrl]);

  const handleTabChange = (value: string) => {
    setActiveTab(value);
    setSearchParams({ tab: value });
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="mb-2 text-3xl font-bold">People & Curriculum</h1>
        <p className="text-muted-foreground">Manage teachers, students, and the Program → Level → Module → Topic hierarchy.</p>
      </div>

      <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-6">
        <TabsList className="grid w-full max-w-6xl grid-cols-8">
          <TabsTrigger value="students" className="flex items-center gap-2">
            <GraduationCap className="h-4 w-4" />
            <span className="hidden sm:inline">Students</span>
            <Badge variant="secondary" className="ml-1">{students.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="teachers" className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            <span className="hidden sm:inline">Teachers</span>
            <Badge variant="secondary" className="ml-1">{teachers.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="programs" className="flex items-center gap-2">
            <Shapes className="h-4 w-4" />
            <span className="hidden sm:inline">Programs</span>
            <Badge variant="secondary" className="ml-1">{programs.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="levels" className="flex items-center gap-2">
            <Layers className="h-4 w-4" />
            <span className="hidden sm:inline">Levels</span>
            <Badge variant="secondary" className="ml-1">{levels.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="modules" className="flex items-center gap-2">
            <BookOpen className="h-4 w-4" />
            <span className="hidden sm:inline">Modules</span>
            <Badge variant="secondary" className="ml-1">{modules.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="topics" className="flex items-center gap-2">
            <BookMarked className="h-4 w-4" />
            <span className="hidden sm:inline">Topics</span>
            <Badge variant="secondary" className="ml-1">{topics.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="books" className="flex items-center gap-2">
            <BookMarked className="h-4 w-4" />
            <span className="hidden sm:inline">Books</span>
          </TabsTrigger>
          <TabsTrigger value="corrections" className="flex items-center gap-2">
            <FileCheck className="h-4 w-4" />
            <span className="hidden sm:inline">Corrections</span>
            <Badge variant="secondary" className="ml-1">{correctionNotes.length}</Badge>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="students">
          <Card>
            <CardHeader><CardTitle>Student Management</CardTitle></CardHeader>
            <CardContent><StudentManagementTable teachers={teachers} /></CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="teachers">
          <Card>
            <CardHeader><CardTitle>Teacher Management</CardTitle></CardHeader>
            <CardContent><TeacherManagementTable students={students} /></CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="programs">
          <Card>
            <CardHeader><CardTitle>Programs</CardTitle></CardHeader>
            <CardContent><ProgramManagementTable /></CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="levels">
          <Card>
            <CardHeader><CardTitle>Levels</CardTitle></CardHeader>
            <CardContent><LevelManagementTable /></CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="modules">
          <Card>
            <CardHeader><CardTitle>Modules</CardTitle></CardHeader>
            <CardContent><ModuleManagementTable /></CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="topics">
          <Card>
            <CardHeader><CardTitle>Topics</CardTitle></CardHeader>
            <CardContent><TopicManagementTable /></CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="books">
          <Card>
            <CardHeader><CardTitle>Books</CardTitle></CardHeader>
            <CardContent><BookManagementTable /></CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="corrections">
          <Card>
            <CardHeader><CardTitle>Corrections</CardTitle></CardHeader>
            <CardContent><CorrectionNotesTable /></CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
