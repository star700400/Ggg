import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Layout from "@/components/layout/Layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useLocation } from "wouter";
import { Search, Loader2 } from "lucide-react";
import type { Student } from "@shared/schema";

async function fetchStudents(): Promise<Student[]> {
  const response = await fetch("/api/students");
  if (!response.ok) {
    throw new Error("فشل في جلب الطلاب");
  }
  return response.json();
}

export default function SearchPage() {
  const [, setLocation] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  
  const { data: students = [], isLoading } = useQuery({
    queryKey: ["students"],
    queryFn: fetchStudents,
  });

  const filteredStudents = students.filter(student => {
    const fullName = `${student.firstName} ${student.secondName} ${student.thirdName} ${student.fourthName}`.toLowerCase();
    const phoneMatch = student.phone && Array.isArray(student.phone) 
      ? student.phone.some(p => p.includes(searchQuery))
      : false;
    
    return fullName.includes(searchQuery.toLowerCase()) || phoneMatch;
  });

  const handleStudentClick = (studentId: string) => {
    setLocation(`/student-profile?id=${studentId}`);
  };

  return (
    <Layout title="بحث عن الطلاب">
      <div className="space-y-6">
        {/* Search Card */}
        <Card className="border-none shadow-md">
          <CardContent className="p-6">
            <div className="relative">
              <Search className="absolute right-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                placeholder="ابحث عن الطالب باسمه أو رقم الهاتف..."
                className="pr-12 text-base h-12 bg-secondary/30 border-border/50"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                data-testid="input-search-students-page"
              />
            </div>
            <p className="text-xs text-muted-foreground mt-3">
              {searchQuery && `عدد النتائج: ${filteredStudents.length}`}
            </p>
          </CardContent>
        </Card>

        {/* Results Card */}
        <Card className="border-none shadow-md overflow-hidden">
          {isLoading ? (
            <div className="flex items-center justify-center p-8">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <span className="mr-2">جاري البحث...</span>
            </div>
          ) : searchQuery && filteredStudents.length === 0 ? (
            <div className="text-center p-8 text-muted-foreground">
              <p className="text-lg font-medium mb-2">لم يتم العثور على نتائج</p>
              <p className="text-sm">حاول البحث باسم مختلف أو رقم هاتف آخر</p>
            </div>
          ) : !searchQuery ? (
            <div className="text-center p-8 text-muted-foreground">
              <p className="text-lg font-medium mb-2">ابدأ البحث</p>
              <p className="text-sm">أدخل اسم الطالب أو رقم هاتفه للبحث</p>
            </div>
          ) : (
            <Table>
              <TableHeader className="bg-secondary/30">
                <TableRow className="hover:bg-transparent border-border/50">
                  <TableHead className="w-[300px]">الطالب</TableHead>
                  <TableHead>الصف</TableHead>
                  <TableHead>الهاتف</TableHead>
                  <TableHead className="text-left">الإجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredStudents.map((student) => (
                  <TableRow 
                    key={student.id} 
                    className="hover:bg-secondary/20 border-border/50 transition-colors cursor-pointer"
                    data-testid={`row-search-result-${student.id}`}
                  >
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-10 w-10 border border-border">
                          <AvatarImage src={student.imageUrl || ""} className="object-cover" />
                          <AvatarFallback className="bg-primary/10 text-primary">
                            {student.firstName.substring(0, 1)}{student.secondName.substring(0, 1)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-semibold text-foreground">
                            {student.firstName} {student.secondName} {student.thirdName} {student.fourthName}
                          </p>
                          <p className="text-xs text-muted-foreground">معرّف: #{student.id.slice(0, 8)}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>{student.grade}</TableCell>
                    <TableCell>
                      {student.phone && Array.isArray(student.phone) ? (
                        <div className="space-y-1">
                          {student.phone.map((phone, idx) => (
                            <p key={idx} className="text-sm">{phone}</p>
                          ))}
                        </div>
                      ) : (
                        <span className="text-muted-foreground text-sm">-</span>
                      )}
                    </TableCell>
                    <TableCell className="text-left">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleStudentClick(student.id)}
                        data-testid={`button-view-student-${student.id}`}
                      >
                        عرض الملف
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      </div>
    </Layout>
  );
}
