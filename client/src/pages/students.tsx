import { useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "@/components/layout/Layout";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Search, Plus, Filter, MoreHorizontal, Trash2, Loader2 } from "lucide-react";
import { t } from "@/lib/i18n";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { AddStudentDialog } from "@/components/AddStudentDialog";
import type { Student } from "@shared/schema";

export default function Students() {
  const [, setLocation] = useLocation();
  const [isAddStudentOpen, setIsAddStudentOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: students = [], isLoading } = useQuery<Student[]>({
    queryKey: ["students"],
    queryFn: async () => {
      const response = await fetch("/api/students");
      if (!response.ok) throw new Error("Failed to fetch students");
      return response.json();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`/api/students/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Failed to delete student");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["students"] });
      toast({
        title: "تم بنجاح",
        description: "تم حذف الطالب بنجاح",
      });
    },
    onError: () => {
      toast({
        title: "خطأ",
        description: "فشل في حذف الطالب",
        variant: "destructive",
      });
    },
  });

  const handleDeleteStudent = (id: string) => {
    deleteMutation.mutate(id);
  };

  const getStatusLabel = (status: string) => {
    const statusMap: Record<string, string> = {
      active: "نشط",
      inactive: "غير نشط",
      suspended: "معلق",
      absent: "غائب",
    };
    return statusMap[status] || status;
  };

  const filteredStudents = students.filter(student => {
    const fullName = `${student.firstName} ${student.secondName} ${student.thirdName} ${student.fourthName}`.toLowerCase();
    return fullName.includes(searchQuery.toLowerCase()) ||
    (student.grade?.toLowerCase() || "").includes(searchQuery.toLowerCase());
  });

  if (isLoading) {
    return (
      <Layout title={t("studentsDirectory")}>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout title={t("studentsDirectory")}>
      <Card className="border-none shadow-sm mb-6">
        <CardContent className="p-4 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="relative w-full md:w-96">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder={t("searchStudents")} 
              className="pr-10 bg-secondary/30 border-none"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              data-testid="input-search-students"
            />
          </div>
          <div className="flex items-center gap-2 w-full md:w-auto">
            <Button variant="outline" className="gap-2 bg-background border-border/50" data-testid="button-filter">
              <Filter className="h-4 w-4" /> {t("filter")}
            </Button>
            <Button 
              className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90" 
              data-testid="button-add-student"
              onClick={() => setIsAddStudentOpen(true)}
            >
              <Plus className="h-4 w-4" /> {t("addStudent")}
            </Button>
          </div>
          <AddStudentDialog open={isAddStudentOpen} onOpenChange={setIsAddStudentOpen} existingStudents={students} />
        </CardContent>
      </Card>

      <Card className="border-none shadow-md overflow-hidden">
        {filteredStudents.length === 0 ? (
          <div className="text-center p-8 text-muted-foreground">
            {searchQuery ? "لا توجد نتائج للبحث" : "لا يوجد طلاب مسجلين بعد. أضف طالبًا جديدًا للبدء."}
          </div>
        ) : (
          <Table>
            <TableHeader className="bg-secondary/30">
              <TableRow className="hover:bg-transparent border-border/50">
                <TableHead className="w-[300px]">{t("student")}</TableHead>
                <TableHead>{t("gradeAndSection")}</TableHead>
                <TableHead>{t("status")}</TableHead>
                <TableHead>الجنس</TableHead>
                <TableHead className="text-left">{t("actions")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredStudents.map((student) => (
                <TableRow 
                  key={student.id} 
                  className="hover:bg-secondary/10 border-border/30 cursor-pointer"
                  onClick={() => setLocation(`/students/${student.id}`)}
                  data-testid={`row-student-${student.id}`}
                >
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-10 w-10 border border-border">
                        <AvatarImage src={student.profilePicture || undefined} alt={student.firstName} />
                        <AvatarFallback className="bg-primary/10 text-primary text-sm font-semibold">
                          {student.firstName.substring(0, 2)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium text-foreground">
                          {student.firstName} {student.secondName} {student.thirdName} {student.fourthName}
                        </p>
                        <p className="text-xs text-muted-foreground">{student.dateOfBirth}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="font-medium">{student.grade || "-"}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge 
                      variant={student.status === "active" ? "default" : "secondary"}
                      className={student.status === "active" ? "bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20" : ""}
                    >
                      {getStatusLabel(student.status)}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <span className="text-sm">{student.gender === "male" ? "ذكر" : student.gender === "female" ? "أنثى" : "-"}</span>
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                        <Button variant="ghost" className="h-8 w-8 p-0" data-testid={`button-actions-${student.id}`}>
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuLabel>الإجراءات</DropdownMenuLabel>
                        <DropdownMenuItem onClick={(e) => { e.stopPropagation(); setLocation(`/students/${student.id}`); }}>
                          عرض الملف الشخصي
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem 
                          className="text-destructive focus:text-destructive"
                          onClick={(e) => { e.stopPropagation(); handleDeleteStudent(student.id); }}
                          data-testid={`button-delete-${student.id}`}
                        >
                          <Trash2 className="h-4 w-4 ml-2" />
                          حذف الطالب
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </Layout>
  );
}
