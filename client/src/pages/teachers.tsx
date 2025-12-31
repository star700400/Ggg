import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLocation } from "wouter";
import Layout from "@/components/layout/Layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { 
  Search, Plus, Filter, MoreHorizontal, Trash2, X, Check, Loader,
  Users, BookOpen, Calendar, DollarSign, TrendingUp, Clock, GraduationCap, CheckCircle2
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import type { Teacher, InsertTeacher } from "@shared/schema";
import { egyptianPhoneSchema } from "@shared/schema";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

function validateEgyptianPhone(phone: string): { isValid: boolean; error?: string } {
  const result = egyptianPhoneSchema.safeParse(phone);
  if (!result.success) {
    return { isValid: false, error: result.error.errors[0].message };
  }
  return { isValid: true };
}

const formatEGP = (value: number) => {
  return new Intl.NumberFormat('ar-EG', {
    style: 'currency',
    currency: 'EGP',
    minimumFractionDigits: 0,
  }).format(value);
};

const mockTeacherStats = {
  totalTeachers: 24,
  activeTeachers: 22,
  onLeave: 2,
  avgAttendance: 96,
  totalSalary: 480000,
  paidThisMonth: 440000,
};

const mockAttendanceData = [
  { month: "يناير", attendance: 98 },
  { month: "فبراير", attendance: 96 },
  { month: "مارس", attendance: 97 },
  { month: "أبريل", attendance: 95 },
  { month: "مايو", attendance: 98 },
  { month: "يونيو", attendance: 96 },
];

const mockPaymentData = [
  { month: "يناير", paid: 480000, pending: 0 },
  { month: "فبراير", paid: 460000, pending: 20000 },
  { month: "مارس", paid: 480000, pending: 0 },
  { month: "أبريل", paid: 470000, pending: 10000 },
  { month: "مايو", paid: 480000, pending: 0 },
  { month: "يونيو", paid: 440000, pending: 40000 },
];

const subjectOptions = [
  "اللغة العربية",
  "اللغة الإنجليزية",
  "الرياضيات",
  "العلوم",
  "الفيزياء",
  "الكيمياء",
  "الأحياء",
  "التاريخ",
  "الجغرافيا",
  "التربية الإسلامية",
  "التربية البدنية",
  "الحاسب الآلي",
  "الفنون",
];

export default function Teachers() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTeacher, setSelectedTeacher] = useState<Teacher | null>(null);
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [subjectsWithLevels, setSubjectsWithLevels] = useState<any[]>([]);
  const [selectedSubjectLevels, setSelectedSubjectLevels] = useState<Record<string, string[]>>({});
  const [selectedSubject, setSelectedSubject] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState<Partial<InsertTeacher>>({
    firstName: "",
    secondName: "",
    thirdName: "",
    fourthName: "",
    gender: "",
  });
  const [teacherPhones, setTeacherPhones] = useState<string[]>([]);
  const [phoneInput, setPhoneInput] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [phoneValidation, setPhoneValidation] = useState<{ isValid: boolean; message: string } | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [teacherPhonesMap, setTeacherPhonesMap] = useState<Record<string, string[]>>({});
  const [teacherLevelsMap, setTeacherLevelsMap] = useState<Record<string, Array<{subjectId: string; levelId: string; levelName: string; subjectName: string}>>>({});

  const { data: teachers = [] } = useQuery({
    queryKey: ["teachers"],
    queryFn: async () => {
      const response = await fetch("/api/teachers");
      if (!response.ok) throw new Error("Failed to fetch teachers");
      return response.json();
    },
    staleTime: 60000,
  });

  useEffect(() => {
    const fetchSubjectsWithLevels = async () => {
      try {
        const response = await fetch("/api/subjects-with-levels");
        if (response.ok) {
          const data = await response.json();
          setSubjectsWithLevels(data);
        }
      } catch (error) {
        console.error("Error fetching subjects with levels:", error);
      }
    };
    fetchSubjectsWithLevels();
  }, []);

  useEffect(() => {
    const fetchAllTeacherData = async () => {
      const phonesMap: Record<string, string[]> = {};
      const levelsMap: Record<string, Array<{subjectId: string; levelId: string; levelName: string; subjectName: string}>> = {};
      
      const phonePromises = teachers.map((teacher: Teacher) =>
        fetch(`/api/teachers/${teacher.id}/phones`)
          .then(response => response.ok ? response.json() : [])
          .then(phones => {
            phonesMap[teacher.id] = phones.map((p: any) => p.phoneNumber);
          })
          .catch(error => console.error(`Error fetching phones for teacher ${teacher.id}:`, error))
      );

      const levelPromises = teachers.map((teacher: Teacher) =>
        fetch(`/api/teachers/${teacher.id}/levels`)
          .then(response => response.ok ? response.json() : [])
          .then(levels => {
            levelsMap[teacher.id] = levels.map((l: any) => ({
              subjectId: l.subjectId,
              levelId: l.levelId,
              levelName: l.levelName || '',
              subjectName: l.subjectName || ''
            }));
          })
          .catch(error => console.error(`Error fetching levels for teacher ${teacher.id}:`, error))
      );

      await Promise.all([...phonePromises, ...levelPromises]);
      setTeacherPhonesMap(phonesMap);
      setTeacherLevelsMap(levelsMap);
    };
    
    if (teachers.length > 0) {
      fetchAllTeacherData();
    }
  }, [teachers]);

  const resetForm = () => {
    setFormData({
      firstName: "",
      secondName: "",
      thirdName: "",
      fourthName: "",
      gender: "",
    });
    setTeacherPhones([]);
    setPhoneInput("");
    setPhoneError("");
    setPhoneValidation(null);
    setImagePreview(null);
    setSelectedSubject("");
    setSelectedSubjectLevels({});
  };

  const handlePhoneInputChange = (value: string) => {
    setPhoneInput(value);
    if (!value.trim()) {
      setPhoneValidation(null);
      setPhoneError("");
      return;
    }
    const validation = validateEgyptianPhone(value);
    if (validation.isValid) {
      setPhoneValidation({ isValid: true, message: "رقم صحيح ✓" });
      setPhoneError("");
    } else {
      setPhoneValidation({ isValid: false, message: validation.error || "رقم غير صحيح" });
    }
  };

  const handleAddPhone = () => {
    if (!phoneInput.trim()) {
      setPhoneError("يرجى إدخال رقم هاتف");
      return;
    }
    const validation = validateEgyptianPhone(phoneInput);
    if (!validation.isValid) {
      setPhoneError(validation.error || "رقم هاتف غير صحيح");
      return;
    }
    if (teacherPhones.includes(phoneInput)) {
      setPhoneError("هذا الرقم موجود بالفعل");
      return;
    }
    setTeacherPhones([...teacherPhones, phoneInput]);
    setPhoneInput("");
    setPhoneValidation(null);
    setPhoneError("");
  };

  const handleRemovePhone = (index: number) => {
    setTeacherPhones(teacherPhones.filter((_, i) => i !== index));
  };

  const handleImageUpload = (file: File) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      setImagePreview(result);
      setFormData({ ...formData, imageUrl: result });
    };
    reader.readAsDataURL(file);
  };


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.firstName || !formData.secondName || !formData.thirdName || !formData.fourthName) {
      toast({
        title: "خطأ",
        description: "يرجى ملء جميع الحقول المطلوبة",
        variant: "destructive",
      });
      return;
    }
    
    setIsSubmitting(true);
    try {
      // Create teacher
      const createResponse = await fetch("/api/teachers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: formData.firstName,
          secondName: formData.secondName,
          thirdName: formData.thirdName,
          fourthName: formData.fourthName,
          gender: formData.gender || undefined,
          dateOfBirth: formData.dateOfBirth || undefined,
          salary: formData.salary || undefined,
          imageUrl: formData.imageUrl || undefined,
          qualification: formData.qualification || undefined,
          experience: formData.experience || undefined,
        }),
      });

      if (!createResponse.ok) {
        throw new Error("فشل في إنشاء المعلم");
      }

      const newTeacher = await createResponse.json();

      // Add phone numbers in parallel
      const phonePromises = teacherPhones.map(phone =>
        fetch(`/api/teachers/${newTeacher.id}/phones`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ phoneNumber: phone }),
        }).catch(error => console.error("Error adding phone:", error))
      );

      // Add subject-level pairs in parallel
      const levelPromises = [];
      for (const [subjectId, levels] of Object.entries(selectedSubjectLevels)) {
        for (const levelName of (levels as string[])) {
          const subject = subjectsWithLevels.find(s => s.subjectId === subjectId);
          const level = subject?.levels.find((l: any) => l.levelName === levelName);
          
          if (level) {
            levelPromises.push(
              fetch(`/api/teachers/${newTeacher.id}/levels`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ 
                  subjectId: subjectId,
                  levelId: level.levelId
                }),
              }).catch(error => console.error("Error adding level:", error))
            );
          }
        }
      }

      // Wait for all phone and level additions to complete
      await Promise.all([...phonePromises, ...levelPromises]);

      // Refresh teachers list
      queryClient.invalidateQueries({ queryKey: ["teachers"] });
      
      setIsDialogOpen(false);
      resetForm();
      toast({
        title: "تم بنجاح",
        description: "تمت إضافة المعلم بنجاح",
      });
    } catch (error) {
      console.error("Error submitting form:", error);
      toast({
        title: "خطأ",
        description: error instanceof Error ? error.message : "فشل في إضافة المعلم",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteTeacher = async (id: string) => {
    try {
      const response = await fetch(`/api/teachers/${id}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error("Failed to delete teacher");
      
      queryClient.invalidateQueries({ queryKey: ["teachers"] });
      toast({
        title: "تم الحذف",
        description: "تم حذف المعلم بنجاح",
      });
    } catch (error) {
      console.error("Error deleting teacher:", error);
      toast({
        title: "خطأ",
        description: "فشل في حذف المعلم",
        variant: "destructive",
      });
    }
  };


  const filteredTeachers = teachers.filter((teacher: Teacher) => {
    const fullName = `${teacher.firstName} ${teacher.secondName} ${teacher.thirdName} ${teacher.fourthName}`.toLowerCase();
    return fullName.includes(searchQuery.toLowerCase());
  });

  return (
    <Layout title="المعلمين">
      <Tabs defaultValue="list" className="space-y-6">
        <TabsList className="bg-secondary/30 border-b border-border/50">
          <TabsTrigger value="list" className="gap-2">
            <Users className="h-4 w-4" /> قائمة المعلمين
          </TabsTrigger>
          <TabsTrigger value="stats" className="gap-2">
            <TrendingUp className="h-4 w-4" /> الإحصائيات
          </TabsTrigger>
          <TabsTrigger value="attendance" className="gap-2">
            <Calendar className="h-4 w-4" /> الحضور
          </TabsTrigger>
          <TabsTrigger value="payments" className="gap-2">
            <DollarSign className="h-4 w-4" /> المرتبات
          </TabsTrigger>
        </TabsList>

        <TabsContent value="list" className="space-y-4">
          <Card className="border-none shadow-sm mb-6">
            <CardContent className="p-4 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="relative w-full md:w-96">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input 
                  placeholder="البحث عن معلم..." 
                  className="pr-10 bg-secondary/30 border-none"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  data-testid="input-search-teachers"
                />
              </div>
              <div className="flex items-center gap-2 w-full md:w-auto">
                <Button variant="outline" className="gap-2 bg-background border-border/50" data-testid="button-filter">
                  <Filter className="h-4 w-4" /> فلتر
                </Button>
                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                  <DialogTrigger asChild>
                    <Button className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90" data-testid="button-add-teacher">
                      <Plus className="h-4 w-4" /> إضافة معلم
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[900px] max-h-[90vh] flex flex-col">
                    <DialogHeader className="text-center flex-shrink-0">
                      <DialogTitle className="text-center">إضافة معلم جديد</DialogTitle>
                      <DialogDescription className="text-center">أدخل بيانات المعلم الجديد</DialogDescription>
                    </DialogHeader>
                    <form id="teacher-form" onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
                      <div className="grid grid-cols-3 gap-6 flex-1 min-h-0 py-4">
                        {/* Left Column - Form Fields */}
                        <div className="col-span-2 space-y-6 overflow-y-auto pr-4">
                          {/* Personal Information Section */}
                          <div className="space-y-4">
                            <h3 className="font-semibold text-foreground">البيانات الشخصية</h3>
                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <Input
                                  id="firstName"
                                  value={formData.firstName}
                                  onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                                  placeholder="الاسم الأول *"
                                  data-testid="input-teacher-first-name"
                                />
                              </div>
                              <div>
                                <Input
                                  id="secondName"
                                  value={formData.secondName}
                                  onChange={(e) => setFormData({ ...formData, secondName: e.target.value })}
                                  placeholder="الاسم الثاني *"
                                  data-testid="input-teacher-second-name"
                                />
                              </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <Input
                                  id="thirdName"
                                  value={formData.thirdName}
                                  onChange={(e) => setFormData({ ...formData, thirdName: e.target.value })}
                                  placeholder="الاسم الثالث *"
                                  data-testid="input-teacher-third-name"
                                />
                              </div>
                              <div>
                                <Input
                                  id="fourthName"
                                  value={formData.fourthName}
                                  onChange={(e) => setFormData({ ...formData, fourthName: e.target.value })}
                                  placeholder="الاسم الرابع *"
                                  data-testid="input-teacher-fourth-name"
                                />
                              </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <Select value={formData.gender || ""} onValueChange={(v) => setFormData({ ...formData, gender: v })}>
                                  <SelectTrigger data-testid="select-teacher-gender">
                                    <SelectValue placeholder="اختر الجنس" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="male">ذكر</SelectItem>
                                    <SelectItem value="female">أنثى</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                              <div>
                                <Input
                                  id="dateOfBirth"
                                  type="date"
                                  value={formData.dateOfBirth || ""}
                                  onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                                  data-testid="input-teacher-date-of-birth"
                                />
                              </div>
                            </div>
                          </div>
                          <Separator />
                          {/* Contact Information Section */}
                          <div className="space-y-4">
                            <h3 className="font-semibold text-foreground">معلومات الاتصال</h3>
                            <div className="space-y-2">
                              <div className="flex gap-2">
                                <div className="flex-1">
                                  <Input
                                    value={phoneInput}
                                    onChange={(e) => handlePhoneInputChange(e.target.value)}
                                    onKeyPress={(e) => {
                                      if (e.key === "Enter") {
                                        e.preventDefault();
                                        handleAddPhone();
                                      }
                                    }}
                                    placeholder="01X XXXXXXXX (مثال: 01012345678)"
                                    data-testid="input-teacher-phone"
                                    className={phoneInput && phoneValidation ? (phoneValidation.isValid ? "border-emerald-500" : "border-destructive") : ""}
                                  />
                                  {phoneInput && phoneValidation && (
                                    <p className={`text-xs mt-1 ${phoneValidation.isValid ? "text-emerald-600" : "text-destructive"}`}>
                                      {phoneValidation.message}
                                    </p>
                                  )}
                                </div>
                                <Button
                                  type="button"
                                  onClick={handleAddPhone}
                                  className="gap-2"
                                  data-testid="button-add-phone"
                                  disabled={!!(phoneInput && !phoneValidation?.isValid)}
                                >
                                  <Plus className="h-4 w-4" /> إضافة
                                </Button>
                              </div>
                              {phoneError && (
                                <p className="text-sm text-destructive">{phoneError}</p>
                              )}
                              <div className="space-y-2">
                                {teacherPhones && teacherPhones.length > 0 ? (
                                  teacherPhones.map((phone, index) => (
                                    <div
                                      key={index}
                                      className="flex items-center justify-between p-2 rounded-lg bg-secondary/30 border border-border/50"
                                    >
                                      <div className="flex items-center gap-2">
                                        <Check className="h-4 w-4 text-emerald-600" />
                                        <span className="text-sm font-medium">{phone}</span>
                                      </div>
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => handleRemovePhone(index)}
                                      >
                                        <X className="h-4 w-4" />
                                      </Button>
                                    </div>
                                  ))
                                ) : (
                                  <p className="text-xs text-muted-foreground">لم تضف أرقام هاتف بعد</p>
                                )}
                              </div>
                            </div>
                          </div>
                          <Separator />
                          {/* Professional Information Section */}
                          <div className="space-y-4">
                            <h3 className="font-semibold text-foreground">المعلومات المهنية</h3>
                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <Input
                                  id="qualification"
                                  value={formData.qualification || ""}
                                  onChange={(e) => setFormData({ ...formData, qualification: e.target.value })}
                                  placeholder="المؤهل (مثال: ليسانس آداب)"
                                  data-testid="input-teacher-qualification"
                                />
                              </div>
                              <div>
                                <Input
                                  id="experience"
                                  type="number"
                                  value={formData.experience || ""}
                                  onChange={(e) => setFormData({ ...formData, experience: parseInt(e.target.value) || undefined })}
                                  placeholder="سنوات الخبرة"
                                  data-testid="input-teacher-experience"
                                />
                              </div>
                            </div>
                            <div>
                              <Input
                                id="salary"
                                type="number"
                                value={formData.salary || ""}
                                onChange={(e) => setFormData({ ...formData, salary: parseInt(e.target.value) || undefined })}
                                placeholder="المرتب الشهري (جنيه)"
                                data-testid="input-teacher-salary"
                              />
                            </div>
                          <Separator />
                          {/* Teacher Subjects Section */}
                          <div className="space-y-4">
                            <h3 className="font-semibold text-foreground">المواد التي يدرسها المعلم</h3>
                            <label className="text-sm font-medium">اختر المادة والمستوى</label>
                            <div className="flex overflow-x-auto gap-3 py-3 px-2 scrollbar-thin">
                              {subjectsWithLevels.map((item) => {
                                const Icon = BookOpen;
                                const isSelected = selectedSubject === item.subjectId;
                                const hasLevel = !!selectedSubjectLevels[item.subjectId];
                                const levelValue = selectedSubjectLevels[item.subjectId];
                                return (
                                  <button
                                    key={item.subjectId}
                                    type="button"
                                    onClick={() => {
                                      setSelectedSubject(isSelected ? "" : item.subjectId);
                                    }}
                                    className="flex flex-col items-center gap-2 group flex-shrink-0"
                                  >
                                    <div className={`relative w-14 h-14 rounded-full flex items-center justify-center transition-all duration-300 ${
                                      isSelected
                                        ? "bg-gradient-to-br from-blue-400 to-blue-600 shadow-lg shadow-blue-500/30 scale-110"
                                        : hasLevel
                                          ? "bg-gradient-to-br from-emerald-400 to-emerald-600 shadow-md shadow-emerald-500/20 ring-2 ring-emerald-300 dark:ring-emerald-700"
                                          : "bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-700 dark:to-slate-800 hover:from-slate-200 hover:to-slate-300 dark:hover:from-slate-600 dark:hover:to-slate-700 hover:scale-105"
                                    }`}>
                                      <Icon className={`h-6 w-6 transition-colors ${isSelected ? "text-white" : hasLevel ? "text-white" : "text-slate-600 dark:text-slate-300 group-hover:text-slate-800 dark:group-hover:text-white"}`} />
                                      {hasLevel && !isSelected && (
                                        <div className="absolute -top-1 -right-1 bg-white dark:bg-slate-900 rounded-full p-0.5 shadow-md">
                                          <CheckCircle2 className="h-4 w-4 text-emerald-500 fill-emerald-500" />
                                        </div>
                                      )}
                                      {isSelected && (
                                        <div className="absolute -top-1 -right-1 bg-white dark:bg-slate-900 rounded-full p-0.5 shadow-md">
                                          <div className="h-4 w-4 rounded-full bg-blue-500 flex items-center justify-center">
                                            <span className="text-[8px] text-white font-bold">...</span>
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                    <span className={`text-xs font-medium text-center transition-colors max-w-[60px] leading-tight ${
                                      isSelected 
                                        ? "text-blue-600 dark:text-blue-400 font-semibold" 
                                        : hasLevel
                                          ? "text-emerald-600 dark:text-emerald-400 font-semibold"
                                          : "text-muted-foreground group-hover:text-foreground"
                                    }`}>
                                      {item.subjectName}
                                      {hasLevel && <div className="text-[10px] text-emerald-500 mt-0.5">+{(levelValue as string[]).length}</div>}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <AnimatePresence>
                            {selectedSubject && (
                              <motion.div
                                initial={{ opacity: 0, height: 0, marginBottom: 0 }}
                                animate={{ opacity: 1, height: "auto", marginBottom: 16 }}
                                exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                                transition={{ duration: 0.3, ease: "easeInOut" }}
                                className="space-y-3 p-3 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 overflow-hidden"
                              >
                                <label className="text-sm font-medium text-blue-700 dark:text-blue-300">
                                  اختر مستويات التدريس (يمكن اختيار أكثر من مستوى)
                                </label>
                                <div className="flex flex-wrap gap-2">
                                  {(subjectsWithLevels.find(s => s.subjectId === selectedSubject)?.levels || []).map((level: any) => {
                                    const isLevelSelected = (selectedSubjectLevels[selectedSubject] || []).includes(level.levelName);
                                    return (
                                      <motion.button
                                        key={level.levelId}
                                        type="button"
                                        initial={{ opacity: 0, scale: 0.8 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0, scale: 0.8 }}
                                        transition={{ duration: 0.2 }}
                                        whileHover={{ scale: 1.05 }}
                                        whileTap={{ scale: 0.95 }}
                                        onClick={() => {
                                          setSelectedSubjectLevels(prev => {
                                            const currentLevels = prev[selectedSubject] || [];
                                            let newLevels;
                                            if (isLevelSelected) {
                                              newLevels = currentLevels.filter(l => l !== level.levelName);
                                            } else {
                                              newLevels = [...currentLevels, level.levelName];
                                            }
                                            
                                            // If no levels remain, unselect the subject too
                                            if (newLevels.length === 0) {
                                              const result = { ...prev };
                                              delete result[selectedSubject];
                                              setSelectedSubject("");
                                              return result;
                                            }
                                            
                                            return {
                                              ...prev,
                                              [selectedSubject]: newLevels
                                            };
                                          });
                                        }}
                                        className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                                          isLevelSelected
                                            ? "bg-emerald-500 text-white shadow-md"
                                            : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700"
                                        }`}
                                      >
                                        {level.levelName}
                                      </motion.button>
                                    );
                                  })}
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                          </div>
                        </div>

                        {/* Right Column - Image Upload */}
                        <div className="col-span-1 space-y-4 flex flex-col items-center justify-start">
                          <h3 className="font-semibold text-foreground">الصورة الشخصية</h3>
                          <div className="space-y-4 w-full flex flex-col items-center">
                            {imagePreview ? (
                              <div className="relative">
                                <div className="relative w-32 h-32 rounded-full overflow-hidden shadow-xl ring-4 ring-slate-100 dark:ring-slate-800">
                                  <img src={imagePreview} alt="معاينة الصورة" className="w-full h-full object-cover" />
                                </div>
                                <Button
                                  type="button"
                                  variant="destructive"
                                  size="icon"
                                  className="absolute -top-1 -right-1 rounded-full w-8 h-8 p-0 shadow-lg"
                                  onClick={() => {
                                    setImagePreview(null);
                                    setFormData({ ...formData, imageUrl: undefined });
                                  }}
                                  data-testid="button-remove-image"
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                                <label className="absolute -bottom-1 -left-1 cursor-pointer">
                                  <Input
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      if (file) handleImageUpload(file);
                                    }}
                                    className="hidden"
                                    data-testid="input-change-image"
                                  />
                                  <div className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center shadow-lg hover:bg-primary/90 transition-colors">
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                    </svg>
                                  </div>
                                </label>
                              </div>
                            ) : (
                              <label className="cursor-pointer group">
                                <Input
                                  type="file"
                                  accept="image/*"
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) handleImageUpload(file);
                                  }}
                                  className="hidden"
                                  data-testid="input-upload-image"
                                />
                                <div className="w-32 h-32 rounded-full border-2 border-dashed border-slate-300 dark:border-slate-600 bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-800 dark:to-slate-900 flex flex-col items-center justify-center gap-2 transition-all duration-300 group-hover:border-primary group-hover:bg-primary/5 group-hover:scale-105 group-hover:shadow-lg">
                                  <div className="w-10 h-10 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                                    <svg className="w-5 h-5 text-slate-400 dark:text-slate-500 group-hover:text-primary transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                                    </svg>
                                  </div>
                                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 group-hover:text-primary transition-colors">رفع صورة</p>
                                </div>
                              </label>
                            )}
                          </div>
                        </div>
                      </div>
                    </form>
                    <DialogFooter className="flex-shrink-0 pt-4 border-t">
                      <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                        إلغاء
                      </Button>
                      <Button type="submit" form="teacher-form" data-testid="button-submit-teacher" disabled={isSubmitting}>
                        {isSubmitting ? (
                          <>
                            <Loader className="h-4 w-4 mr-2 animate-spin" />
                            جاري الإضافة...
                          </>
                        ) : (
                          "إضافة المعلم"
                        )}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            </CardContent>
          </Card>

          <Card className="border-none shadow-md overflow-hidden">
            {filteredTeachers.length === 0 ? (
              <div className="text-center p-8 text-muted-foreground">
                {searchQuery ? "لا توجد نتائج للبحث" : "لا يوجد معلمين مسجلين بعد. أضف معلمًا جديدًا للبدء."}
              </div>
            ) : (
              <Table>
                <TableHeader className="bg-secondary/30">
                  <TableRow className="hover:bg-transparent border-border/50">
                    <TableHead className="w-[300px]">المعلم</TableHead>
                    <TableHead>المادة</TableHead>
                    <TableHead>الحالة</TableHead>
                    <TableHead>الهاتف</TableHead>
                    <TableHead>المرتب</TableHead>
                    <TableHead className="text-left">الإجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredTeachers.map((teacher: Teacher) => (
                    <TableRow 
                      key={teacher.id} 
                      className="hover:bg-secondary/10 border-border/30 cursor-pointer"
                      onClick={() => navigate(`/teachers/${teacher.id}`)}
                      data-testid={`row-teacher-${teacher.id}`}
                    >
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-3">
                          <Avatar className="h-10 w-10 border border-border">
                            <AvatarImage src={teacher.imageUrl || ""} alt={teacher.firstName} />
                            <AvatarFallback className="bg-primary/10 text-primary text-sm font-semibold">
                              {teacher.firstName.substring(0, 2)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium text-foreground">{teacher.firstName} {teacher.secondName} {teacher.thirdName} {teacher.fourthName}</p>
                            <p className="text-xs text-muted-foreground">{teacher.dateOfBirth || "-"}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {teacherLevelsMap[teacher.id] && teacherLevelsMap[teacher.id].length > 0 ? (
                            teacherLevelsMap[teacher.id].slice(0, 2).map((level, idx) => (
                              <Badge key={idx} variant="secondary" className="bg-primary/10 text-primary text-xs" data-testid={`badge-subject-${teacher.id}-${idx}`}>
                                {level.subjectName}
                              </Badge>
                            ))
                          ) : (
                            <Badge variant="secondary" className="bg-primary/10 text-primary">
                              -
                            </Badge>
                          )}
                          {teacherLevelsMap[teacher.id] && teacherLevelsMap[teacher.id].length > 2 && (
                            <Badge variant="secondary" className="bg-primary/10 text-primary text-xs">
                              +{teacherLevelsMap[teacher.id].length - 2}
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="default" className="bg-emerald-500/10 text-emerald-600">
                          نشط
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm text-muted-foreground">
                          {teacherPhonesMap[teacher.id] && teacherPhonesMap[teacher.id].length > 0 ? (
                            <div className="space-y-1">
                              {teacherPhonesMap[teacher.id].map((phone: string, idx: number) => (
                                <div key={idx} data-testid={`text-phone-${teacher.id}-${idx}`}>{phone}</div>
                              ))}
                            </div>
                          ) : (
                            <span>-</span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="font-medium">
                          {teacher.salary ? formatEGP(teacher.salary) : "-"}
                        </span>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                            <Button variant="ghost" className="h-8 w-8 p-0" data-testid={`button-actions-${teacher.id}`}>
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>الإجراءات</DropdownMenuLabel>
                            <DropdownMenuItem onClick={(e) => { e.stopPropagation(); navigate(`/teachers/${teacher.id}`); }}>
                              عرض التفاصيل
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem 
                              className="text-destructive focus:text-destructive"
                              onClick={(e) => { e.stopPropagation(); handleDeleteTeacher(teacher.id); }}
                              data-testid={`button-delete-${teacher.id}`}
                            >
                              <Trash2 className="h-4 w-4 ml-2" />
                              حذف المعلم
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
        </TabsContent>

        <TabsContent value="stats" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="border-none shadow-md">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">إجمالي المعلمين</p>
                    <p className="text-3xl font-bold text-primary">{teachers.length || mockTeacherStats.totalTeachers}</p>
                  </div>
                  <div className="p-3 rounded-full bg-primary/10">
                    <Users className="h-6 w-6 text-primary" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-none shadow-md">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">المعلمين النشطين</p>
                    <p className="text-3xl font-bold text-emerald-600">{teachers.length || mockTeacherStats.activeTeachers}</p>
                  </div>
                  <div className="p-3 rounded-full bg-emerald-500/10">
                    <GraduationCap className="h-6 w-6 text-emerald-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-none shadow-md">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">متوسط الحضور</p>
                    <p className="text-3xl font-bold text-blue-600">{mockTeacherStats.avgAttendance}%</p>
                  </div>
                  <div className="p-3 rounded-full bg-blue-500/10">
                    <Calendar className="h-6 w-6 text-blue-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-none shadow-md">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">إجمالي المرتبات</p>
                    <p className="text-3xl font-bold text-orange-600">{formatEGP(mockTeacherStats.totalSalary)}</p>
                  </div>
                  <div className="p-3 rounded-full bg-orange-500/10">
                    <DollarSign className="h-6 w-6 text-orange-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="border-none shadow-md">
            <CardHeader>
              <CardTitle>توزيع المعلمين حسب المادة</CardTitle>
              <CardDescription>عدد المعلمين في كل مادة دراسية</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {subjectOptions.slice(0, 8).map((subject, idx) => {
                  const count = Math.floor(Math.random() * 5) + 1;
                  return (
                    <div key={subject} className="p-4 rounded-lg border border-border/50 bg-secondary/20">
                      <p className="text-sm font-medium text-muted-foreground">{subject}</p>
                      <p className="text-2xl font-bold text-foreground mt-1">{count}</p>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="attendance" className="space-y-4">
          <Card className="border-none shadow-md">
            <CardHeader>
              <CardTitle>نسبة حضور المعلمين</CardTitle>
              <CardDescription>متوسط نسبة الحضور الشهرية للمعلمين</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={mockAttendanceData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                    <YAxis domain={[90, 100]} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="attendance" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="border-none shadow-md">
              <CardHeader>
                <CardTitle className="text-lg">المعلمين الأكثر حضوراً</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {teachers.slice(0, 5).map((teacher: Teacher, idx: number) => (
                    <div key={teacher.id} className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback className="bg-primary/10 text-primary text-xs">
                            {teacher.firstName.substring(0, 1)}{teacher.secondName.substring(0, 1)}
                          </AvatarFallback>
                        </Avatar>
                        <span className="text-sm font-medium">{teacher.firstName} {teacher.secondName}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Progress value={98 - idx * 2} className="w-20 h-2" />
                        <span className="text-sm text-muted-foreground">{98 - idx * 2}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="border-none shadow-md">
              <CardHeader>
                <CardTitle className="text-lg">المعلمين</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {teachers.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">لا يوجد معلمين بعد</p>
                  ) : (
                    teachers.slice(0, 5).map((teacher: Teacher) => (
                      <div key={teacher.id} className="flex items-center justify-between p-3 rounded-lg bg-slate-500/10">
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8">
                            <AvatarFallback className="bg-slate-500/20 text-slate-600 text-xs">
                              {teacher.firstName.substring(0, 1)}{teacher.secondName.substring(0, 1)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <span className="text-sm font-medium">{teacher.firstName} {teacher.secondName}</span>
                            <p className="text-xs text-muted-foreground">معلم</p>
                          </div>
                        </div>
                        <Badge variant="outline" className="bg-slate-500/10 text-slate-600 border-slate-200">
                          معلم
                        </Badge>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="payments" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="border-none shadow-md">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">إجمالي المرتبات</p>
                    <p className="text-2xl font-bold text-foreground">{formatEGP(mockTeacherStats.totalSalary)}</p>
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
                    <p className="text-sm text-muted-foreground">المدفوع هذا الشهر</p>
                    <p className="text-2xl font-bold text-emerald-600">{formatEGP(mockTeacherStats.paidThisMonth)}</p>
                  </div>
                  <div className="p-3 rounded-full bg-emerald-500/10">
                    <Check className="h-6 w-6 text-emerald-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-none shadow-md">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">المتبقي</p>
                    <p className="text-2xl font-bold text-orange-600">{formatEGP(mockTeacherStats.totalSalary - mockTeacherStats.paidThisMonth)}</p>
                  </div>
                  <div className="p-3 rounded-full bg-orange-500/10">
                    <Clock className="h-6 w-6 text-orange-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="border-none shadow-md">
            <CardHeader>
              <CardTitle>سجل المرتبات الشهرية</CardTitle>
              <CardDescription>المبالغ المدفوعة والمعلقة شهرياً</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={mockPaymentData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} tickFormatter={(value) => `${value / 1000}k`} />
                    <Tooltip formatter={(value: number) => formatEGP(value)} />
                    <Bar dataKey="paid" name="مدفوع" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="pending" name="معلق" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card className="border-none shadow-md">
            <CardHeader>
              <CardTitle>تفاصيل المرتبات</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>المعلم</TableHead>
                    <TableHead>المادة</TableHead>
                    <TableHead>المرتب</TableHead>
                    <TableHead>الحالة</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {teachers.map((teacher: Teacher) => (
                    <TableRow key={teacher.id}>
                      <TableCell className="font-medium">
                        {teacher.firstName} {teacher.secondName}
                      </TableCell>
                      <TableCell>-</TableCell>
                      <TableCell>{teacher.salary ? formatEGP(teacher.salary) : "-"}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 border-emerald-200">
                          مدفوع
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

    </Layout>
  );
}
