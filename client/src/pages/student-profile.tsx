import React, { useState, useEffect } from "react";
import Layout from "@/components/layout/Layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { ArrowLeft, Mail, Phone, MapPin, User, BookOpen, TrendingUp, Calendar, DollarSign, Clock, ChevronLeft, ChevronRight, MessageSquare, PhoneCall, Edit2, ChevronDown, Download, Share2, Loader2 } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useLocation, useParams } from "wouter";
import { AddStudentDialog } from "@/components/AddStudentDialog";
import { useQuery } from "@tanstack/react-query";

const monthNamesAr: Record<string, string> = {
  "Jan": "يناير",
  "Feb": "فبراير",
  "Mar": "مارس",
  "Apr": "أبريل",
  "May": "مايو",
  "Jun": "يونيو",
  "Jul": "يوليو",
  "Aug": "أغسطس",
  "Sep": "سبتمبر",
  "Oct": "أكتوبر",
  "Nov": "نوفمبر",
  "Dec": "ديسمبر",
};

const arabicToMonthNumber: Record<string, number> = {
  "يناير": 1,
  "فبراير": 2,
  "مارس": 3,
  "أبريل": 4,
  "مايو": 5,
  "يونيو": 6,
  "يوليو": 7,
  "أغسطس": 8,
  "سبتمبر": 9,
  "أكتوبر": 10,
  "نوفمبر": 11,
  "ديسمبر": 12,
};

const formatEGP = (value: number) => {
  return new Intl.NumberFormat('ar-EG', {
    style: 'currency',
    currency: 'EGP',
    minimumFractionDigits: 0,
  }).format(value);
};

const formatDateAr = (dateStr: string) => {
  try {
    const date = new Date(dateStr);
    return new Intl.DateTimeFormat('ar-EG', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(date);
  } catch {
    return dateStr;
  }
};

const calculateAge = (dateOfBirth: string): number => {
  try {
    const birthDate = new Date(dateOfBirth);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  } catch {
    return 0;
  }
};

interface Student {
  id: string;
  firstName: string;
  secondName: string;
  thirdName: string;
  fourthName: string;
  dateOfBirth: string;
  enrollmentDate: string;
  profilePicture: string | null;
  qrCode: string | null;
  gender: string | null;
}

interface PhoneNumber {
  id: string;
  studentId: string;
  phoneNumber: string;
  type: string;
}

interface FamilyMember {
  id: string;
  studentId: string;
  name: string;
  relationship: string;
  phoneNumber: string | null;
  email: string | null;
}

interface StudentClass {
  id: string;
  studentId: string;
  classId: string;
}

interface ClassData {
  id: string;
  name: string;
  description: string | null;
}

interface AttendanceRecord {
  id: string;
  studentId: string;
  classId: string;
  date: string;
  status: string;
}

async function fetchStudent(id: string): Promise<Student> {
  const response = await fetch(`/api/students/${id}`);
  if (!response.ok) throw new Error("فشل في جلب بيانات الطالب");
  return response.json();
}

async function fetchPhoneNumbers(studentId: string): Promise<PhoneNumber[]> {
  const response = await fetch(`/api/students/${studentId}/phone-numbers`);
  if (!response.ok) throw new Error("فشل في جلب أرقام الهاتف");
  return response.json();
}

async function fetchFamilyMembers(studentId: string): Promise<FamilyMember[]> {
  const response = await fetch(`/api/students/${studentId}/family-members`);
  if (!response.ok) throw new Error("فشل في جلب بيانات العائلة");
  return response.json();
}

async function fetchStudentCurrentClass(studentId: string): Promise<StudentClass | null> {
  const response = await fetch(`/api/students/${studentId}/class/current`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("فشل في جلب الفصل");
  return response.json();
}

async function fetchClasses(): Promise<ClassData[]> {
  const response = await fetch("/api/classes");
  if (!response.ok) throw new Error("فشل في جلب الفصول");
  return response.json();
}

async function fetchAttendanceHistory(studentId: string): Promise<AttendanceRecord[]> {
  const response = await fetch(`/api/attendance/student/${studentId}/history`);
  if (!response.ok) throw new Error("فشل في جلب سجل الحضور");
  return response.json();
}

interface StudentLevel {
  id: string;
  studentId: string;
  subjectId: string;
  levelId: string;
}

interface Subject {
  id: string;
  name: string;
}

interface Level {
  id: string;
  levelName: string;
}

async function fetchStudentLevels(studentId: string): Promise<StudentLevel[]> {
  const response = await fetch(`/api/students/${studentId}/levels`);
  if (!response.ok) throw new Error("فشل في جلب مستويات الطالب");
  return response.json();
}

async function fetchSubjects(): Promise<Subject[]> {
  const response = await fetch("/api/subjects");
  if (!response.ok) throw new Error("فشل في جلب المواد");
  return response.json();
}

async function fetchLevels(): Promise<Level[]> {
  const response = await fetch("/api/levels");
  if (!response.ok) throw new Error("فشل في جلب المستويات");
  return response.json();
}

export default function StudentProfile() {
  const params = useParams<{ id: string }>();
  const studentId = params.id;
  const [, setLocation] = useLocation();
  const [isEditStudentOpen, setIsEditStudentOpen] = useState(false);

  const { data: student, isLoading: studentLoading, error: studentError } = useQuery({
    queryKey: ["student", studentId],
    queryFn: () => fetchStudent(studentId!),
    enabled: !!studentId,
  });

  const { data: phoneNumbers = [] } = useQuery({
    queryKey: ["phoneNumbers", studentId],
    queryFn: () => fetchPhoneNumbers(studentId!),
    enabled: !!studentId,
  });

  const { data: familyMembers = [] } = useQuery({
    queryKey: ["familyMembers", studentId],
    queryFn: () => fetchFamilyMembers(studentId!),
    enabled: !!studentId,
  });

  const { data: studentCurrentClass } = useQuery({
    queryKey: ["studentCurrentClass", studentId],
    queryFn: () => fetchStudentCurrentClass(studentId!),
    enabled: !!studentId,
  });

  const { data: classes = [] } = useQuery({
    queryKey: ["classes"],
    queryFn: fetchClasses,
  });

  const { data: attendanceHistory = [] } = useQuery({
    queryKey: ["attendanceHistory", studentId],
    queryFn: () => fetchAttendanceHistory(studentId!),
    enabled: !!studentId,
  });

  const { data: studentLevels = [] } = useQuery({
    queryKey: ["studentLevels", studentId],
    queryFn: () => fetchStudentLevels(studentId!),
    enabled: !!studentId,
  });

  const { data: allSubjects = [] } = useQuery({
    queryKey: ["subjects"],
    queryFn: fetchSubjects,
  });

  const { data: allLevels = [] } = useQuery({
    queryKey: ["levels"],
    queryFn: fetchLevels,
  });

  if (studentLoading) {
    return (
      <Layout title="ملف الطالب">
        <div className="flex items-center justify-center h-[50vh]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  if (studentError || !student) {
    return (
      <Layout title="ملف الطالب">
        <div className="flex flex-col items-center justify-center h-[50vh] space-y-4">
          <p className="text-muted-foreground">لم يتم العثور على الطالب</p>
          <Button variant="outline" onClick={() => setLocation("/students")}>
            <ArrowLeft className="h-4 w-4 ml-2" />
            العودة إلى الطلاب
          </Button>
        </div>
      </Layout>
    );
  }

  const fullName = `${student.firstName} ${student.secondName} ${student.thirdName} ${student.fourthName}`.trim();
  const initials = `${student.firstName.charAt(0)}${student.secondName.charAt(0)}`.toUpperCase();

  const currentClassName = studentCurrentClass 
    ? classes.find(c => c.id === studentCurrentClass.classId)?.name || "غير محدد"
    : "غير محدد";

  const totalAttendance = attendanceHistory.length;
  const presentCount = attendanceHistory.filter(a => a.status === "present").length;
  const absentCount = attendanceHistory.filter(a => a.status === "absent").length;
  const attendancePercentage = totalAttendance > 0 ? Math.round((presentCount / totalAttendance) * 100) : 0;

  const attendanceByMonth = attendanceHistory.reduce((acc: Record<string, { present: number; total: number }>, record) => {
    const date = new Date(record.date);
    const key = `${date.getFullYear()}-${date.getMonth() + 1}`;
    if (!acc[key]) acc[key] = { present: 0, total: 0 };
    acc[key].total++;
    if (record.status === "present") acc[key].present++;
    return acc;
  }, {});

  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const attendanceChartData = Object.entries(attendanceByMonth).map(([key, value]) => {
    const [year, month] = key.split("-").map(Number);
    return {
      month: monthNames[month - 1],
      year,
      attendance: value.total > 0 ? Math.round((value.present / value.total) * 100) : 0,
    };
  }).sort((a, b) => a.year - b.year || monthNames.indexOf(a.month) - monthNames.indexOf(b.month));

  const allPhones = [
    ...phoneNumbers.map(p => ({ number: p.phoneNumber, owner: p.type })),
    ...familyMembers.filter(f => f.phoneNumber).map(f => ({ number: f.phoneNumber!, owner: f.relationship })),
  ];

  return (
    <Layout title={`${fullName} - ملف الطالب`}>
      <div className="mb-6">
        <Button
          variant="ghost"
          onClick={() => setLocation("/students")}
          className="gap-2 text-muted-foreground hover:text-foreground mb-4"
        >
          <ArrowLeft className="h-4 w-4" /> العودة إلى الطلاب
        </Button>

        <Card className="border-none shadow-md bg-gradient-to-br from-primary/5 via-card to-card overflow-hidden relative">
          <div className="absolute inset-0 backdrop-blur-sm pointer-events-none" />
          <CardContent className="p-6 relative z-10">
            <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
              <Avatar className="h-24 w-24 border-2 border-primary shadow-lg">
                <AvatarImage src={student.profilePicture || undefined} className="object-cover" />
                <AvatarFallback className="bg-primary/20 text-primary text-xl font-bold">
                  {initials}
                </AvatarFallback>
              </Avatar>

              <div className="flex-1">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-3">
                  <div>
                    <h1 className="text-3xl font-bold text-foreground">{fullName}</h1>
                    <p className="text-sm text-muted-foreground">المعرّف: #{student.id.slice(0, 8)}</p>
                  </div>
                  <div className="flex gap-2 mt-3 md:mt-0">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setIsEditStudentOpen(true)}
                      className="gap-2"
                      data-testid="button-edit-student"
                    >
                      <Edit2 className="h-4 w-4" /> تعديل
                    </Button>
                    <Badge className="bg-emerald-500/20 text-emerald-700 border-emerald-200">
                      نشط
                    </Badge>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                  <div>
                    <p className="text-xs text-muted-foreground font-medium">الفصل</p>
                    <p className="text-sm font-semibold">{currentClassName}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground font-medium">الحضور</p>
                    <p className="text-sm font-semibold text-emerald-600">{attendancePercentage}%</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground font-medium">التسجيل</p>
                    <p className="text-sm font-semibold">{formatDateAr(student.enrollmentDate)}</p>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4" dir="rtl">
        <Tabs defaultValue="overview" className="space-y-4">
          <div className="flex justify-end">
            <TabsList className="bg-secondary/30 border-b border-border/50 flex-row-reverse">
              <TabsTrigger value="overview" className="gap-2 flex-row-reverse">
                نظرة عامة <User className="h-4 w-4" />
              </TabsTrigger>
              <TabsTrigger value="attendance" className="gap-2 flex-row-reverse">
                الحضور <Calendar className="h-4 w-4" />
              </TabsTrigger>
              <TabsTrigger value="academic" className="gap-2 flex-row-reverse">
                المستوى الدراسي <BookOpen className="h-4 w-4" />
              </TabsTrigger>
              <TabsTrigger value="fees" className="gap-2 flex-row-reverse">
                الرسوم <DollarSign className="h-4 w-4" />
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="overview" className="space-y-4">
            <Card className="border-none shadow-md">
              <CardContent className="space-y-4 pt-6 text-right" dir="rtl">
                <h3 className="text-lg font-semibold">المعلومات الشخصية</h3>
                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground">الاسم الكامل</p>
                  <p className="text-sm font-semibold">{fullName}</p>
                </div>
                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground">تاريخ الميلاد</p>
                  <p className="text-sm font-semibold">
                    {student.dateOfBirth} 
                    <span className="text-xs text-muted-foreground"> ({calculateAge(student.dateOfBirth)} سنة)</span>
                  </p>
                </div>
                {student.gender && (
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-muted-foreground">الجنس</p>
                    <p className="text-sm font-semibold">{student.gender === "male" ? "ذكر" : "أنثى"}</p>
                  </div>
                )}
                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground">الهاتف</p>
                  <div className="space-y-2">
                    {allPhones.length > 0 ? (
                      allPhones.map((phoneObj, idx) => (
                        <Popover key={idx}>
                          <PopoverTrigger asChild>
                            <div className="flex items-center gap-2 p-2 rounded-lg border border-border/50 hover:bg-secondary/30 cursor-pointer transition-colors">
                              <Phone className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                              <p className="text-sm flex-1 text-right">{phoneObj.number}</p>
                              {phoneObj.owner && <span className="text-xs text-primary font-medium bg-primary/10 px-2 py-0.5 rounded">{phoneObj.owner}</span>}
                            </div>
                          </PopoverTrigger>
                          <PopoverContent side="left" className="w-40 p-2">
                            <div className="space-y-1">
                              <button
                                onClick={() => window.location.href = `tel:${phoneObj.number}`}
                                className="w-full flex items-center gap-2 px-3 py-2 text-sm rounded-lg hover:bg-secondary/50 transition-colors text-right"
                              >
                                <PhoneCall className="h-4 w-4 flex-shrink-0" />
                                <span>اتصال</span>
                              </button>
                              <button
                                onClick={() => window.location.href = `sms:${phoneObj.number}`}
                                className="w-full flex items-center gap-2 px-3 py-2 text-sm rounded-lg hover:bg-secondary/50 transition-colors text-right"
                              >
                                <MessageSquare className="h-4 w-4 flex-shrink-0" />
                                <span>رسالة</span>
                              </button>
                              <button
                                onClick={() => navigator.clipboard.writeText(phoneObj.number)}
                                className="w-full flex items-center gap-2 px-3 py-2 text-sm rounded-lg hover:bg-secondary/50 transition-colors text-right"
                              >
                                <Mail className="h-4 w-4 flex-shrink-0" />
                                <span>نسخ الرقم</span>
                              </button>
                            </div>
                          </PopoverContent>
                        </Popover>
                      ))
                    ) : (
                      <p className="text-sm text-muted-foreground">لا توجد أرقام هاتف</p>
                    )}
                  </div>
                </div>

                {familyMembers.length > 0 && (
                  <div className="space-y-2 mt-6">
                    <h3 className="text-lg font-semibold">أفراد العائلة</h3>
                    {familyMembers.map((member, idx) => (
                      <div key={idx} className="p-3 rounded-lg border border-border/50">
                        <p className="text-sm font-semibold">{member.name}</p>
                        <p className="text-xs text-muted-foreground">{member.relationship}</p>
                        {member.email && <p className="text-xs text-muted-foreground">{member.email}</p>}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="attendance" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card className="border-none shadow-md">
                <CardContent className="pt-6">
                  <div className="text-center">
                    <div className="text-4xl font-bold text-primary mb-2">{attendancePercentage}%</div>
                    <p className="text-sm text-muted-foreground">الحضور الكلي</p>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-none shadow-md">
                <CardContent className="pt-6">
                  <div className="text-center">
                    <div className="text-4xl font-bold text-emerald-600 mb-2">{presentCount}</div>
                    <p className="text-sm text-muted-foreground">الأيام الحاضر</p>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-none shadow-md">
                <CardContent className="pt-6">
                  <div className="text-center">
                    <div className="text-4xl font-bold text-orange-600 mb-2">{absentCount}</div>
                    <p className="text-sm text-muted-foreground">أيام الغياب</p>
                  </div>
                </CardContent>
              </Card>
            </div>

            {attendanceChartData.length > 0 && (
              <Card className="border-none shadow-md">
                <CardHeader>
                  <CardTitle className="text-right">اتجاه الحضور</CardTitle>
                  <CardDescription className="text-right">الحضور الشهري</CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={attendanceChartData.map(d => ({ ...d, month: monthNamesAr[d.month] || d.month }))}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.1)" />
                      <XAxis dataKey="month" fontSize={12} />
                      <YAxis fontSize={12} domain={[0, 100]} />
                      <Tooltip />
                      <Bar dataKey="attendance" fill="currentColor" className="text-primary" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="academic" className="space-y-4">
            <Card className="border-none shadow-md">
              <CardHeader>
                <CardTitle className="text-right">المستوى الدراسي</CardTitle>
                <CardDescription className="text-right">المواد المسجلة والمستويات الحالية</CardDescription>
              </CardHeader>
              <CardContent>
                {studentLevels.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    لا توجد مواد مسجلة لهذا الطالب حالياً.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4" dir="rtl">
                    {studentLevels.map((sl) => {
                      const subject = allSubjects.find(s => s.id === sl.subjectId);
                      const level = allLevels.find(l => l.id === sl.levelId);
                      return (
                        <div key={sl.id} className="flex items-center justify-between p-4 rounded-lg border border-border/50 bg-secondary/10">
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                              <BookOpen className="h-5 w-5" />
                            </div>
                            <div className="text-right">
                              <p className="font-semibold text-foreground">{subject?.name || "مادة غير معروفة"}</p>
                              <p className="text-xs text-muted-foreground">المادة الدراسية</p>
                            </div>
                          </div>
                          <Badge variant="outline" className="bg-background border-primary/20 text-primary px-3 py-1">
                            {level?.levelName || "غير محدد"}
                          </Badge>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="fees" className="space-y-4">
            <Card className="border-none shadow-md">
              <CardContent className="flex flex-col items-center justify-center py-12">
                <DollarSign className="h-16 w-16 text-muted-foreground opacity-30 mb-4" />
                <h3 className="text-lg font-semibold text-center">سجل الرسوم</h3>
                <p className="text-muted-foreground text-center mt-2">
                  لا توجد بيانات رسوم متاحة
                </p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      <AddStudentDialog 
        open={isEditStudentOpen} 
        onOpenChange={setIsEditStudentOpen}
        studentToEdit={student}
        phoneNumbersToEdit={phoneNumbers}
        studentLevelsToEdit={studentLevels}
        currentClassToEdit={studentCurrentClass}
      />
    </Layout>
  );
}
