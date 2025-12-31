import React, { useState } from "react";
import Layout from "@/components/layout/Layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { 
  ArrowLeft, Mail, Phone, BookOpen, TrendingUp, Calendar, DollarSign, Clock, Users, GraduationCap
} from "lucide-react";
import { useParams, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import type { Teacher } from "@shared/schema";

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

export default function TeacherProfile() {
  const params = useParams();
  const [, navigate] = useLocation();
  const teacherId = params?.id;

  // Fetch teacher data
  const { data: teacher, isLoading, error } = useQuery({
    queryKey: ["teacher", teacherId],
    queryFn: async () => {
      const response = await fetch(`/api/teachers/${teacherId}`);
      if (!response.ok) throw new Error("Failed to fetch teacher");
      return response.json() as Promise<Teacher>;
    },
    enabled: !!teacherId,
  });

  // Fetch teacher phones
  const { data: phones } = useQuery({
    queryKey: ["teacher-phones", teacherId],
    queryFn: async () => {
      const response = await fetch(`/api/teachers/${teacherId}/phones`);
      if (!response.ok) return [];
      const phoneData = await response.json();
      // Extract just the phone numbers from the objects
      return Array.isArray(phoneData) ? phoneData.map((p: any) => p.phoneNumber || p) : [];
    },
    enabled: !!teacherId,
  });

  // Fetch teacher subjects/levels
  const { data: subjects } = useQuery({
    queryKey: ["teacher-subjects", teacherId],
    queryFn: async () => {
      try {
        const response = await fetch(`/api/teachers/${teacherId}/subjects`);
        if (!response.ok) return [];
        const data = await response.json();
        return Array.isArray(data) ? data : [];
      } catch {
        return [];
      }
    },
    enabled: !!teacherId,
  });

  if (isLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-screen">
          <p className="text-muted-foreground">جاري التحميل...</p>
        </div>
      </Layout>
    );
  }

  if (error || !teacher) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center min-h-screen gap-4">
          <p className="text-destructive">حدث خطأ في تحميل بيانات المعلم</p>
          <Button variant="outline" onClick={() => navigate("/teachers")}>
            <ArrowLeft className="h-4 w-4 ml-2" />
            العودة إلى المعلمين
          </Button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6 pb-8">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button 
            variant="ghost" 
            size="icon"
            onClick={() => navigate("/teachers")}
            data-testid="button-back"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-foreground" data-testid="text-name">
              {teacher.firstName} {teacher.secondName} {teacher.thirdName} {teacher.fourthName}
            </h1>
            <p className="text-muted-foreground">ملف تعريفي للمعلم</p>
          </div>
        </div>

        {/* Profile Card */}
        <Card className="border-none shadow-md">
          <CardContent className="pt-8">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
              {/* Avatar and Basic Info */}
              <div className="md:col-span-1 flex flex-col items-center">
                <Avatar className="h-32 w-32 border-4 border-primary/10 mb-4">
                  <AvatarImage src={teacher.imageUrl || ""} alt={teacher.firstName} />
                  <AvatarFallback className="bg-primary/10 text-primary text-4xl font-semibold">
                    {teacher.firstName.substring(0, 1)}{teacher.secondName.substring(0, 1)}
                  </AvatarFallback>
                </Avatar>
                <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-200 mb-4" variant="outline">
                  نشط
                </Badge>
              </div>

              {/* Details */}
              <div className="md:col-span-3 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">الجنس</p>
                    <p className="font-medium text-foreground" data-testid="text-gender">
                      {teacher.gender || "-"}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">تاريخ الميلاد</p>
                    <p className="font-medium text-foreground" data-testid="text-dob">
                      {teacher.dateOfBirth || "-"}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">المؤهل</p>
                    <p className="font-medium text-foreground" data-testid="text-qualification">
                      {teacher.qualification || "-"}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">سنوات الخبرة</p>
                    <p className="font-medium text-foreground" data-testid="text-experience">
                      {teacher.experience ? `${teacher.experience} سنة` : "-"}
                    </p>
                  </div>
                </div>

                {/* Phone Numbers */}
                <div className="border-t pt-4">
                  <p className="text-sm text-muted-foreground mb-2 flex items-center gap-2">
                    <Phone className="h-4 w-4" />
                    أرقام الهاتف
                  </p>
                  {phones && phones.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {phones.map((phone, idx) => (
                        <Badge key={idx} variant="secondary" className="bg-blue-500/10 text-blue-600" data-testid={`badge-phone-${idx}`}>
                          {phone}
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">-</p>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="border-none shadow-md">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">المرتب</p>
                  <p className="text-2xl font-bold text-primary mt-1" data-testid="text-salary">
                    {teacher.salary ? formatEGP(teacher.salary) : "-"}
                  </p>
                </div>
                <div className="p-3 rounded-full bg-primary/10">
                  <DollarSign className="h-6 w-6 text-primary" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-none shadow-md">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">المواد والمستويات</p>
                  <p className="text-2xl font-bold text-blue-600 mt-1">
                    {subjects ? subjects.length : 0}
                  </p>
                </div>
                <div className="p-3 rounded-full bg-blue-500/10">
                  <BookOpen className="h-6 w-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-none shadow-md">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">متوسط الحضور</p>
                  <p className="text-2xl font-bold text-emerald-600 mt-1">96%</p>
                </div>
                <div className="p-3 rounded-full bg-emerald-500/10">
                  <GraduationCap className="h-6 w-6 text-emerald-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Details Tabs */}
        <Tabs defaultValue="subjects" className="space-y-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="subjects">المواد والمستويات</TabsTrigger>
            <TabsTrigger value="performance">الأداء</TabsTrigger>
            <TabsTrigger value="attendance">الحضور</TabsTrigger>
          </TabsList>

          <TabsContent value="subjects" className="space-y-4">
            <Card className="border-none shadow-md">
              <CardHeader>
                <CardTitle>المواد التي يدرسها</CardTitle>
                <CardDescription>المواد والمستويات المعينة للمعلم</CardDescription>
              </CardHeader>
              <CardContent>
                {subjects && subjects.length > 0 ? (
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                    {subjects.map((subject, idx) => (
                      <Badge 
                        key={idx} 
                        variant="secondary" 
                        className="bg-primary/10 text-primary text-center justify-center h-fit py-2"
                        data-testid={`badge-subject-${idx}`}
                      >
                        <div className="text-xs">
                          <div className="font-semibold">{subject.subjectName}</div>
                          <div className="text-xs opacity-80">{subject.levelName}</div>
                        </div>
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-8">لم يتم تعيين مواد للمعلم بعد</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="performance" className="space-y-4">
            <Card className="border-none shadow-md">
              <CardHeader>
                <CardTitle>تقييم الأداء</CardTitle>
                <CardDescription>درجات الأداء والملاحظات</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-sm font-medium">جودة التدريس</p>
                      <span className="text-sm text-primary font-semibold">92%</span>
                    </div>
                    <Progress value={92} className="h-2" data-testid="progress-teaching" />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-sm font-medium">التفاعل مع الطلاب</p>
                      <span className="text-sm text-primary font-semibold">88%</span>
                    </div>
                    <Progress value={88} className="h-2" data-testid="progress-interaction" />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-sm font-medium">الالتزام والمسؤولية</p>
                      <span className="text-sm text-primary font-semibold">95%</span>
                    </div>
                    <Progress value={95} className="h-2" data-testid="progress-responsibility" />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-sm font-medium">الابتكار والإبداع</p>
                      <span className="text-sm text-primary font-semibold">85%</span>
                    </div>
                    <Progress value={85} className="h-2" data-testid="progress-innovation" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="attendance" className="space-y-4">
            <Card className="border-none shadow-md">
              <CardHeader>
                <CardTitle>سجل الحضور</CardTitle>
                <CardDescription>متوسط الحضور الشهري</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {[
                    { month: "يناير", attendance: 98 },
                    { month: "فبراير", attendance: 96 },
                    { month: "مارس", attendance: 97 },
                    { month: "أبريل", attendance: 95 },
                    { month: "مايو", attendance: 98 },
                    { month: "يونيو", attendance: 96 },
                  ].map((item, idx) => (
                    <div key={idx}>
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-sm font-medium">{item.month}</p>
                        <span className="text-sm text-primary font-semibold">{item.attendance}%</span>
                      </div>
                      <Progress value={item.attendance} className="h-2" data-testid={`progress-attendance-${idx}`} />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}
