import { useState, useEffect } from "react";
import Layout from "@/components/layout/Layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from "recharts";
import { ArrowLeft, MapPin, Clock, User, Users, BookOpen, TrendingUp, AlertCircle, Plus, X, ChevronDown, Check, Trash2, Calendar, Info, MoreVertical } from "lucide-react";
import { useLocation } from "wouter";
import { t } from "@/lib/i18n";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const days = ["السبت", "الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"];
const times = ["8:00 AM", "9:00 AM", "10:00 AM", "11:00 AM", "12:00 PM", "1:00 PM", "2:00 PM"];
const initialSchedule: any[] = [];

interface InfoItemProps {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}

function InfoItem({ icon: Icon, label, value }: InfoItemProps) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-2 text-muted-foreground">
        <Icon className="h-4 w-4" />
      </div>
      <p className="font-semibold text-sm">{value}</p>
    </div>
  );
}

export default function ClassDetail() {
  const [, setLocation] = useLocation();
  const [classId, setClassId] = useState<string | null>(null);
  const [schedule, setSchedule] = useState<any[]>([]);
  const [expandedDay, setExpandedDay] = useState<string | null>(null);
  const [dayFormState, setDayFormState] = useState<Record<string, { fromTime: string; toTime: string; subject: string }>>({});
  const [openInfoTooltip, setOpenInfoTooltip] = useState(false);
  const [assignedStudents, setAssignedStudents] = useState<any[]>([]);
  const [openAddStudents, setOpenAddStudents] = useState(false);
  const [selectedNewStudents, setSelectedNewStudents] = useState<string[]>([]);
  
  const [availableSubjects, setAvailableSubjects] = useState<any[]>([]);
  const [assignedSubjects, setAssignedSubjects] = useState<any[]>([]);
  const [openAddSubjects, setOpenAddSubjects] = useState(false);
  const [selectedNewSubjects, setSelectedNewSubjects] = useState<{ name: string; teachers: string[]; level: string }[]>([]);
  const [subjectTeacherMap, setSubjectTeacherMap] = useState<Record<string, string>>({});
  const [subjectLevels, setSubjectLevels] = useState<Record<string, string[]>>({}); // levels per subject
  const [subjectLevelTeachers, setSubjectLevelTeachers] = useState<Record<string, any[]>>({}); // teachers for each subject-level
  const [subjectIdMap, setSubjectIdMap] = useState<Record<string, string>>({}); // map subject names to IDs
  const [levelIdMap, setLevelIdMap] = useState<Record<string, string>>({}); // map level names to IDs
  
  const [teachersAvailable, setTeachersAvailable] = useState<any[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(false);
  
  const [editSubject, setEditSubject] = useState<string | null>(null);
  const [editLevelValue, setEditLevelValue] = useState("");
  const [editTeacherValue, setEditTeacherValue] = useState("");
  const [openEditSubject, setOpenEditSubject] = useState(false);
  
  const [subjectToDelete, setSubjectToDelete] = useState<string | null>(null);
  const [openDeleteConfirmation, setOpenDeleteConfirmation] = useState(false);
  
  const [scheduleIdToDelete, setScheduleIdToDelete] = useState<number | null>(null);
  const [openScheduleDeleteConfirmation, setOpenScheduleDeleteConfirmation] = useState(false);
  
  const [openDayPeriod, setOpenDayPeriod] = useState(false);
  const [dayPeriodDay, setDayPeriodDay] = useState<string | null>(null);
  const [dayPeriodStart, setDayPeriodStart] = useState("8:00 AM");
  const [dayPeriodEnd, setDayPeriodEnd] = useState("2:00 PM");
  const [selectedPeriodSubjects, setSelectedPeriodSubjects] = useState<string[]>([]);
  const [subjectDurations, setSubjectDurations] = useState<Record<string, number>>({}); // duration in minutes

  // Mock data for analytics
  const classDetails = {
    attendanceData: [
      { week: "Week 1", attendance: 85 },
      { week: "Week 2", attendance: 90 },
      { week: "Week 3", attendance: 92 },
      { week: "Week 4", attendance: 88 },
    ],
    performanceData: [
      { subject: "Math", avgScore: 85 },
      { subject: "Science", avgScore: 78 },
      { subject: "Arabic", avgScore: 92 },
      { subject: "English", avgScore: 81 },
    ],
  };

  // Fetch class ID from URL and data from API
  useEffect(() => {
    const url = new URL(window.location.href);
    const pathParts = url.pathname.split('/');
    const id = pathParts[pathParts.length - 1];
    if (id && id !== 'class-detail') {
      setClassId(id);
    }
  }, []);

  // Fetch teachers, subjects, and class subjects from API
  useEffect(() => {
    fetchTeachersAndSubjects();
    if (classId) {
      fetchClassSubjects();
      fetchStudentsInClass();
    }
  }, [classId]);

  const fetchStudentsInClass = async () => {
    if (!classId) return;
    try {
      const response = await fetch(`/api/classes/${classId}/students`);
      if (!response.ok) return;
      const studentsData = await response.json();
      
      const classStudents = studentsData.map((s: any) => ({
        id: s.id,
        name: `${s.firstName} ${s.secondName} ${s.thirdName || ''} ${s.fourthName || ''}`.trim(),
        img: s.profilePicture || "",
        grade: "",
        section: ""
      }));
      
      setAssignedStudents(classStudents);
    } catch (error) {
      console.error("Error fetching students in class:", error);
    }
  };

  const fetchTeachersAndSubjects = async () => {
    try {
      setIsLoadingData(true);
      
      // Fetch ALL levels first (build master level ID map)
      const allLevelsResponse = await fetch("/api/levels");
      const masterLevelMap: Record<string, string> = {};
      if (allLevelsResponse.ok) {
        const allLevelsData = await allLevelsResponse.json();
        allLevelsData.forEach((l: any) => {
          masterLevelMap[l.levelName] = l.id;
        });
        setLevelIdMap(masterLevelMap);
      }
      
      // Fetch subjects
      const subjectsResponse = await fetch("/api/subjects");
      if (subjectsResponse.ok) {
        const subjectsData = await subjectsResponse.json();
        if (subjectsData && subjectsData.length > 0) {
          const formattedSubjects = subjectsData.map((s: any) => ({
            name: s.name,
            teacher: "",
            level: ""
          }));
          setAvailableSubjects(formattedSubjects);
          
          // Build subject ID map
          const subjectMap: Record<string, string> = {};
          subjectsData.forEach((s: any) => {
            subjectMap[s.name] = s.id;
          });
          setSubjectIdMap(subjectMap);
          
          // Fetch levels for each subject
          const levelsMap: Record<string, string[]> = {};
          for (const subject of subjectsData) {
            try {
              const levelsResponse = await fetch(`/api/subjects/${subject.id}/levels`);
              if (levelsResponse.ok) {
                const levelsData = await levelsResponse.json();
                levelsMap[subject.name] = levelsData.map((l: any) => l.levelName);
              }
            } catch (error) {
              console.error(`Error fetching levels for ${subject.name}:`, error);
              levelsMap[subject.name] = ["أساسي", "متوسط", "متقدم"];
            }
          }
          setSubjectLevels(levelsMap);
        }
      }
      
      // Fetch teachers
      const teachersResponse = await fetch("/api/teachers");
      if (teachersResponse.ok) {
        const teachersData = await teachersResponse.json();
        if (teachersData && teachersData.length > 0) {
          const formattedTeachers = teachersData.slice(0, 8).map((t: any) => ({
            name: `${t.firstName} ${t.secondName}`,
            img: t.imageUrl || ""
          }));
          setTeachersAvailable(formattedTeachers);
        }
      }
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setIsLoadingData(false);
    }
  };

  const fetchClassSubjects = async () => {
    try {
      const response = await fetch(`/api/classes/${classId}/subjects`);
      if (response.ok) {
        const data = await response.json();
        if (data && data.length > 0) {
          const formattedSubjects = data.map((cs: any) => ({
            id: cs.id,
            name: cs.subjectName,
            teacher: cs.teachers && cs.teachers.length > 0 ? cs.teachers[0].teacherName : "Unknown Teacher",
            level: cs.levelName || "متقدم",
            classSubjectId: cs.id,
            teachers: cs.teachers || [],
            subjectId: cs.subjectId,
            levelId: cs.levelId
          }));
          setAssignedSubjects(formattedSubjects);
        } else {
          setAssignedSubjects([]);
        }
      }
    } catch (error) {
      console.error("Error fetching class subjects:", error);
      setAssignedSubjects([]);
    }
  };

  const handleRemoveStudent = (studentId: string) => {
    setAssignedStudents(assignedStudents.filter(s => s.id !== studentId));
  };

  const handleAddStudents = () => {
    setSelectedNewStudents([]);
    setOpenAddStudents(false);
  };

  const handleOpenDeleteConfirmation = (subjectName: string) => {
    setSubjectToDelete(subjectName);
    setOpenDeleteConfirmation(true);
  };

  const handleConfirmDelete = async () => {
    if (subjectToDelete) {
      const subjectToRemove = assignedSubjects.find(s => s.name === subjectToDelete);
      if (subjectToRemove && subjectToRemove.classSubjectId) {
        try {
          // Delete all teacher entries for this subject-level combo
          const allToDelete = assignedSubjects.filter(s => s.name === subjectToDelete && s.level === subjectToRemove.level);
          for (const item of allToDelete) {
            const response = await fetch(`/api/class-subjects/${item.classSubjectId}`, {
              method: 'DELETE'
            });
            if (!response.ok) {
              console.error(`Failed to delete subject entry: ${item.classSubjectId}`);
            }
          }
          setAssignedSubjects(assignedSubjects.filter(s => !(s.name === subjectToDelete && s.level === subjectToRemove.level)));
        } catch (error) {
          console.error("Error deleting subject:", error);
        }
      }
      setOpenDeleteConfirmation(false);
      setSubjectToDelete(null);
    }
  };

  const handleOpenEditSubject = async (subjectName: string) => {
    const subject = assignedSubjects.find(s => s.name === subjectName);
    if (subject) {
      setEditSubject(subjectName);
      setEditLevelValue(subject.level);
      setEditTeacherValue(subject.teacher);
      // Fetch teachers for this subject-level combo
      await fetchTeachersForSubjectLevel(subjectName, subject.level);
      setOpenEditSubject(true);
    }
  };

  const handleSaveSubjectChanges = async () => {
    if (!editSubject || !editLevelValue || !editTeacherValue || !classId) return;

    try {
      const subject = assignedSubjects.find(s => s.name === editSubject);
      if (!subject) return;

      // Get teacher ID from subjectLevelTeachers
      const teachersForKey = subjectLevelTeachers[`${editSubject}-${editLevelValue}`] || [];
      const selectedTeacher = teachersForKey.find(t => t.name === editTeacherValue);
      if (!selectedTeacher) {
        console.error("Teacher not found");
        return;
      }

      const subjectId = subjectIdMap[editSubject];
      const levelId = levelIdMap[editLevelValue];
      if (!subjectId || !levelId) {
        console.error("Missing subject or level IDs");
        return;
      }

      // Delete the old entries for this subject-level combo
      const allToDelete = assignedSubjects.filter(s => s.name === editSubject && s.level === subject.level);
      for (const item of allToDelete) {
        await fetch(`/api/class-subjects/${item.classSubjectId}`, {
          method: 'DELETE'
        });
      }

      // Create new entry with updated level and teacher
      const response = await fetch(`/api/classes/${classId}/subjects`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subjectId,
          levelId,
          teacherId: selectedTeacher.id
        })
      });

      if (response.ok) {
        // Update the subject in place to preserve order
        setAssignedSubjects(prev => prev.map(s => 
          s.name === editSubject && s.level === subject.level
            ? {
                ...s,
                level: editLevelValue,
                teacher: editTeacherValue,
                teachers: [{ teacherId: selectedTeacher.id, teacherName: editTeacherValue, img: selectedTeacher.img }],
                levelId
              }
            : s
        ));
        setOpenEditSubject(false);
        setEditSubject(null);
        setEditLevelValue("");
        setEditTeacherValue("");
      } else {
        console.error("Failed to save subject changes");
      }
    } catch (error) {
      console.error("Error saving subject changes:", error);
    }
  };

  const fetchTeachersForSubjectLevel = async (subjectName: string, level: string) => {
    const subjectId = subjectIdMap[subjectName];
    const levelId = levelIdMap[level];
    
    if (!subjectId || !levelId) {
      console.warn(`Missing IDs for subject ${subjectName} or level ${level}`);
      return;
    }
    
    try {
      const response = await fetch(`/api/subjects/${subjectId}/levels/${levelId}/teachers`);
      if (response.ok) {
        const teachersData = await response.json();
        const key = `${subjectName}-${level}`;
        const formattedTeachers = teachersData.map((t: any) => ({
          id: t.id,
          name: `${t.firstName} ${t.secondName}`,
          img: t.imageUrl || ""
        }));
        setSubjectLevelTeachers(prev => ({
          ...prev,
          [key]: formattedTeachers
        }));
      }
    } catch (error) {
      console.error(`Error fetching teachers for ${subjectName} at level ${level}:`, error);
    }
  };

  const handleAddSubjects = async () => {
    if (!classId || selectedNewSubjects.length === 0) return;

    try {
      // For each selected subject, create entries in the database
      for (const subject of selectedNewSubjects) {
        // Check if this subject-level combo is already assigned
        if (assignedSubjects.find(a => a.name === subject.name && a.level === subject.level)) {
          continue; // Skip if already assigned
        }
        
        const subjectId = subjectIdMap[subject.name];
        const levelId = levelIdMap[subject.level];
        
        if (!subjectId || !levelId) {
          console.warn(`Missing IDs for subject ${subject.name} or level ${subject.level}`);
          continue;
        }
        
        // Create an entry for each selected teacher
        for (const teacherName of subject.teachers) {
          // Find teacher ID from the subject-level teachers list
          const teachersForKey = subjectLevelTeachers[`${subject.name}-${subject.level}`] || [];
          const teacher = teachersForKey.find(t => t.name === teacherName);
          
          if (!teacher) {
            console.warn(`Teacher ${teacherName} not found in the list`);
            continue;
          }
          
          // Save to database
          const response = await fetch(`/api/classes/${classId}/subjects`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              subjectId,
              levelId,
              teacherId: teacher.id
            })
          });
          
          if (!response.ok) {
            console.error(`Failed to add ${subject.name} with teacher ${teacherName}`);
          }
        }
      }
      
      // Refresh the subjects list
      await fetchClassSubjects();
      
      // Clear form
      setSelectedNewSubjects([]);
      setSubjectTeacherMap({});
      setOpenAddSubjects(false);
    } catch (error) {
      console.error("Error adding subjects:", error);
    }
  };

  const handleAddScheduleForDay = (day: string) => {
    const formData = dayFormState[day];
    if (formData && formData.subject) {
      const subject = availableSubjects.find((s: any) => s.name === formData.subject);
      const newItem = {
        id: Math.max(...schedule.map(s => s.id), 0) + Math.random(),
        day: day,
        fromTime: formData.fromTime,
        toTime: formData.toTime,
        subject: formData.subject,
        teacher: subject?.teacher || "",
      };
      setSchedule([...schedule, newItem]);
      setDayFormState(prev => ({
        ...prev,
        [day]: { fromTime: "8:00 AM", toTime: "9:00 AM", subject: "" }
      }));
      setExpandedDay(null);
    }
  };

  const handleDeleteSchedule = (id: number) => {
    setSchedule(schedule.filter(item => item.id !== id));
  };

  const getFormData = (day: string) => {
    return dayFormState[day] || { fromTime: "8:00 AM", toTime: "9:00 AM", subject: "" };
  };

  const getDayPeriod = (day: string) => {
    const daySchedules = schedule.filter(s => s.day === day);
    if (daySchedules.length === 0) return null;
    const sorted = daySchedules.sort((a, b) => times.indexOf(a.fromTime) - times.indexOf(b.fromTime));
    return { start: sorted[0].fromTime, end: sorted[sorted.length - 1].toTime };
  };

  const handleOpenDayPeriod = (day: string) => {
    setDayPeriodDay(day);
    setDayPeriodStart("8:00 AM");
    setDayPeriodEnd("2:00 PM");
    setSelectedPeriodSubjects([]);
    setOpenDayPeriod(true);
    setExpandedDay(null);
  };

  const getTimeIndex = (time: string) => times.indexOf(time);

  const handleCreateDaySchedule = () => {
    if (!dayPeriodDay || selectedPeriodSubjects.length === 0) return;
    
    const startIdx = getTimeIndex(dayPeriodStart);
    const endIdx = getTimeIndex(dayPeriodEnd);
    
    if (startIdx === -1 || endIdx === -1 || startIdx >= endIdx) return;
    
    const totalMinutes = (endIdx - startIdx) * 60; // each slot is 1 hour = 60 minutes
    
    const newScheduleItems: typeof schedule = [];
    let currentMinutes = 0;
    
    selectedPeriodSubjects.forEach((subjectName: string, index: number) => {
      const subject = availableSubjects.find((s: any) => s.name === subjectName);
      const durationMinutes = subjectDurations[subjectName] || 60;
      const durationHours = durationMinutes / 60;
      
      // Clamp to available time
      const actualDuration = Math.min(durationHours, (totalMinutes - currentMinutes) / 60);
      
      if (actualDuration > 0) {
        const startSlot = Math.round(startIdx + (currentMinutes / 60));
        const endSlot = Math.round(startIdx + ((currentMinutes + durationMinutes) / 60));
        
        // Clamp slots to available times
        const clampedStartSlot = Math.max(startIdx, Math.min(startSlot, endIdx - 1));
        const clampedEndSlot = Math.max(clampedStartSlot + 1, Math.min(endSlot, endIdx));
        
        newScheduleItems.push({
          id: Math.max(...schedule.map(s => s.id), 0) + index + 1 + Math.random(),
          day: dayPeriodDay,
          fromTime: times[clampedStartSlot],
          toTime: times[clampedEndSlot],
          subject: subjectName,
          teacher: subject?.teacher || "",
        });
        
        currentMinutes += durationMinutes;
      }
    });
    
    const filteredSchedule = schedule.filter(s => s.day !== dayPeriodDay);
    setSchedule([...filteredSchedule, ...newScheduleItems]);
    setOpenDayPeriod(false);
    setDayPeriodDay(null);
    setSelectedPeriodSubjects([]);
    setSubjectDurations({});
  };

  return (
    <Layout title={`فئة الدراسة`}>
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setLocation("/classes")}
          className="gap-2 text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> العودة إلى الفصول
        </Button>
      </div>

      {/* Class Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mb-8">
        <Card className="lg:col-span-3 border-none shadow-md bg-gradient-to-br from-primary/5 to-transparent">
          <CardHeader>
            <div className="flex items-start justify-between">
              <div>
                <CardTitle className="text-3xl">فئة الدراسة</CardTitle>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div className="flex items-center gap-3 p-3 rounded-lg bg-secondary/30">
                <div className="p-2 rounded-full bg-primary/10">
                  <Calendar className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">الأيام</p>
                  <p className="font-semibold text-sm">الأحد - الخميس</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-lg bg-secondary/30">
                <div className="p-2 rounded-full bg-primary/10">
                  <Clock className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">الوقت</p>
                  <p className="font-semibold text-sm">8:00 صباحاً - 2:30 مساءً</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-lg bg-secondary/30">
                <div className="p-2 rounded-full bg-primary/10">
                  <Users className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">إجمالي الطلاب</p>
                  <p className="font-semibold text-sm">{assignedStudents.length} طالب</p>
                </div>
              </div>
            </div>
            
            <div className="pt-4 border-t border-border/50">
              <div className="flex items-center gap-2 mb-3">
                <BookOpen className="h-4 w-4 text-primary" />
                <p className="text-sm font-medium">المواد الدراسية ({assignedSubjects.length})</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {assignedSubjects.map((subject, idx) => (
                  <Badge key={idx} variant="secondary" className="px-3 py-1.5 text-xs font-medium bg-primary/10 text-primary border-0 hover:bg-primary/20">
                    {subject.name}
                  </Badge>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-md">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium uppercase text-muted-foreground">
              مقاييس الفصل
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium">معدل الحضور</span>
                <span className="text-sm font-bold text-primary">92%</span>
              </div>
              <Progress value={92} className="h-2 bg-secondary" />
            </div>
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium">المتوسط. درجة</span>
                <span className="text-sm font-bold text-primary">81%</span>
              </div>
              <Progress value={81} className="h-2 bg-secondary" />
            </div>
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium">تحصيل الرسوم</span>
                <span className="text-sm font-bold text-primary">88%</span>
              </div>
              <Progress value={88} className="h-2 bg-secondary" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="students" className="w-full">
        <TabsList className="grid w-full grid-cols-4 bg-secondary/30 p-1 rounded-lg" dir="rtl">
          <TabsTrigger value="students" className="gap-2 flex flex-row-reverse">
            <Users className="h-4 w-4" /> الطلاب
          </TabsTrigger>
          <TabsTrigger value="subjects" className="gap-2 flex flex-row-reverse">
            <BookOpen className="h-4 w-4" /> المواد
          </TabsTrigger>
          <TabsTrigger value="timetable" className="gap-2 flex flex-row-reverse">
            <Clock className="h-4 w-4" /> الجدول الزمني
          </TabsTrigger>
          <TabsTrigger value="analytics" className="gap-2 flex flex-row-reverse">
            <TrendingUp className="h-4 w-4" /> التحليلات
          </TabsTrigger>
        </TabsList>

        {/* Students Tab */}
        <TabsContent value="students" className="space-y-4">
          <Card className="border-none shadow-md">
            <CardHeader className="flex flex-row-reverse items-center justify-between">
              <div>
                <CardTitle className="font-semibold leading-none tracking-tight text-right">الطلاب المسجلون ({assignedStudents.length})</CardTitle>
                <CardDescription>عرض وإدارة تعيين الطلاب والأداء</CardDescription>
              </div>
              <Popover open={openInfoTooltip} onOpenChange={setOpenInfoTooltip}>
                <PopoverTrigger asChild>
                  <button className="p-2 rounded-full bg-primary/10 cursor-pointer hover:bg-primary/20 transition-colors">
                    <Info className="h-4 w-4 text-primary" />
                  </button>
                </PopoverTrigger>
                <PopoverContent side="top" className="w-auto">
                  <p className="text-sm">إضافة الطلبة يتم من ملف الطالب</p>
                </PopoverContent>
              </Popover>
            </CardHeader>
            <CardContent dir="rtl">
              <div className="space-y-3">
                {assignedStudents.map((student) => (
                  <div
                    key={student.id}
                    onClick={() => setLocation(`/students/${student.id}`)}
                    className="flex items-center p-4 rounded-lg border border-border/50 hover:bg-secondary/20 transition-colors cursor-pointer"
                    data-testid={`student-row-${student.id}`}
                  >
                    <div className="flex items-center gap-4 flex-1">
                      <Avatar className="h-10 w-10 border border-border">
                        <AvatarImage src={student.img} className="object-cover" />
                        <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                          {student.name.substring(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-semibold">{student.name}</p>
                        <p className="text-xs text-muted-foreground">{student.grade} - القسم {student.section}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Add Students Dialog */}
        <Dialog open={openAddStudents} onOpenChange={setOpenAddStudents}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>إضافة طلاب إلى الفصل</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {assignedStudents.map((student) => {
                const isAlreadyAssigned = assignedStudents.some(s => s.id === student.id);
                const isSelected = selectedNewStudents.includes(student.id);
                
                return (
                  <div
                    key={student.id}
                    className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                      isAlreadyAssigned
                        ? "bg-secondary/50 border-border/50 opacity-50"
                        : isSelected
                        ? "bg-primary/10 border-primary"
                        : "border-border/50 hover:bg-secondary/20"
                    }`}
                    onClick={() => {
                      if (!isAlreadyAssigned) {
                        setSelectedNewStudents(prev =>
                          prev.includes(student.id)
                            ? prev.filter(id => id !== student.id)
                            : [...prev, student.id]
                        );
                      }
                    }}
                  >
                    <Checkbox
                      checked={isSelected}
                      disabled={isAlreadyAssigned}
                      className="cursor-pointer"
                    />
                    <div className="flex-1">
                      <p className="font-medium text-sm">{student.name}</p>
                      <p className="text-xs text-muted-foreground">{student.grade}</p>
                    </div>
                    {isAlreadyAssigned && (
                      <Check className="h-4 w-4 text-muted-foreground" />
                    )}
                  </div>
                );
              })}
            </div>
            <div className="flex gap-2 justify-end mt-4">
              <Button variant="outline" onClick={() => setOpenAddStudents(false)}>
                إلغاء
              </Button>
              <Button 
                onClick={handleAddStudents}
                disabled={selectedNewStudents.length === 0}
                className="bg-primary text-primary-foreground hover:bg-primary/90"
              >
                إضافة {selectedNewStudents.length > 0 && `(${selectedNewStudents.length})`}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Subjects Tab */}
        <TabsContent value="subjects" className="space-y-4">
          <Card className="border-none shadow-md">
            <CardHeader className="flex flex-row items-center justify-between">
              <Button 
                onClick={() => setOpenAddSubjects(true)} 
                className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
              >
                <Plus className="h-4 w-4" /> إضافة مواد
              </Button>
              <div>
                <CardTitle className="font-semibold leading-none tracking-tight text-right">المواد المدرسة ({assignedSubjects.length})</CardTitle>
                <CardDescription>تخصيص المواد والمعلمين</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4" dir="rtl">
                {assignedSubjects.map((subject, idx) => (
                  <Card key={idx} className="border-border/50 bg-card/50 hover:shadow-sm transition-shadow">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <h4 className="font-semibold text-foreground">{subject.name}</h4>
                          <p className="text-xs text-muted-foreground mt-1">{subject.level}</p>
                        </div>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => handleOpenEditSubject(subject.name)}>
                              تعديل
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleOpenDeleteConfirmation(subject.name)} className="text-destructive focus:text-destructive">
                              حذف
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                      <div className="p-3 rounded-lg bg-secondary/30 flex items-center gap-3">
                        <Avatar className="h-10 w-10">
                          <AvatarImage 
                            src={subject.teachers[0]?.img || ""} 
                            alt={subject.teacher} 
                            className="object-cover" 
                          />
                          <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                            {subject.teacher.substring(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <p className="text-sm font-medium">{subject.teacher}</p>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Add Subjects Dialog */}
        <Dialog open={openAddSubjects} onOpenChange={setOpenAddSubjects}>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>إضافة مواد إلى الفصل</DialogTitle>
            </DialogHeader>
            
            <div className="grid grid-cols-2 gap-6">
              {/* Available Subjects */}
              <div className="space-y-3">
                <h3 className="font-semibold text-sm text-foreground">المواد المتاحة</h3>
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {availableSubjects.map((subject) => {
                    const isAlreadyAssigned = assignedSubjects.some(s => s.name === subject.name);
                    const isSelected = selectedNewSubjects.some(s => s.name === subject.name);
                    
                    return (
                      <div
                        key={subject.name}
                        className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                          isAlreadyAssigned
                            ? "bg-secondary/50 border-border/50 opacity-50"
                            : isSelected
                            ? "bg-primary/10 border-primary"
                            : "border-border/50 hover:bg-secondary/20"
                        }`}
                        onClick={() => {
                          if (!isAlreadyAssigned) {
                            const existingIndex = selectedNewSubjects.findIndex(s => s.name === subject.name);
                            if (existingIndex > -1) {
                              setSelectedNewSubjects(prev => prev.filter((_, i) => i !== existingIndex));
                            } else {
                              setSelectedNewSubjects(prev => [...prev, { name: subject.name, teachers: [subject.teacher], level: subject.level }]);
                            }
                          }
                        }}
                      >
                        <Checkbox
                          checked={isSelected}
                          disabled={isAlreadyAssigned}
                          className="cursor-pointer"
                        />
                        <div className="flex-1">
                          <p className="font-medium text-sm">{subject.name}</p>
                          <p className="text-xs text-muted-foreground">{subject.level}</p>
                        </div>
                        {isAlreadyAssigned && (
                          <Check className="h-4 w-4 text-muted-foreground" />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Selected Subjects Configuration */}
              <div className="space-y-3">
                <h3 className="font-semibold text-sm text-foreground">تكوين المواد المختارة</h3>
                {selectedNewSubjects.length === 0 ? (
                  <div className="text-center text-muted-foreground text-sm p-4 rounded-lg border border-dashed border-border/50">
                    اختر مادة من اليسار
                  </div>
                ) : (
                  <div className="space-y-3 max-h-96 overflow-y-auto">
                    {selectedNewSubjects.map((subject) => (
                      <div key={subject.name} className="p-4 rounded-lg border border-border/50 bg-card/50 space-y-3">
                        <p className="font-semibold text-sm">{subject.name}</p>
                        
                        <div className="space-y-2">
                          <Label className="text-xs font-medium">المستوى</Label>
                          <div className="flex gap-2">
                            {(subjectLevels[subject.name] || ["أساسي", "متوسط", "متقدم"]).map((level) => (
                              <button
                                key={level}
                                onClick={() => {
                                  setSelectedNewSubjects(prev => prev.map(s => 
                                    s.name === subject.name ? { ...s, level } : s
                                  ));
                                  fetchTeachersForSubjectLevel(subject.name, level);
                                }}
                                className={`flex-1 px-3 py-2 rounded-md text-xs font-medium transition-colors border ${
                                  subject.level === level
                                    ? "bg-primary text-primary-foreground border-primary"
                                    : "bg-secondary/20 text-foreground border-border/50 hover:bg-secondary/30"
                                }`}
                              >
                                {level}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-2">
                          <Label className="text-xs font-medium">المعلم</Label>
                          {!subject.level ? (
                            <p className="text-xs text-muted-foreground">الرجاء اختيار مستوى أولاً لعرض المعلمين</p>
                          ) : (subjectLevelTeachers[`${subject.name}-${subject.level}`]?.length ?? 0) === 0 ? (
                            <p className="text-xs text-muted-foreground">لا يوجد معلمون لهذه المادة والمستوى</p>
                          ) : (
                            <div className="flex flex-wrap gap-2">
                              {subjectLevelTeachers[`${subject.name}-${subject.level}`]?.map((availableTeacher) => {
                                const isSelected = subject.teachers.length > 0 && subject.teachers[0] === availableTeacher.name;
                                
                                return (
                                  <button
                                    key={availableTeacher.name}
                                    onClick={() => {
                                      setSelectedNewSubjects(prev => prev.map(s => {
                                        if (s.name === subject.name) {
                                          return { ...s, teachers: isSelected ? [] : [availableTeacher.name] };
                                        }
                                        return s;
                                      }));
                                    }}
                                    className={`p-1 rounded-full border-2 transition-colors ${
                                      isSelected
                                        ? "bg-primary/10 border-primary"
                                        : "border-border/50 hover:bg-secondary/20"
                                    }`}
                                    title={availableTeacher.name}
                                  >
                                    <Avatar className="h-10 w-10">
                                      <AvatarImage src={availableTeacher.img} alt={availableTeacher.name} className="object-cover" />
                                      <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                                        {availableTeacher.name.substring(0, 2).toUpperCase()}
                                      </AvatarFallback>
                                    </Avatar>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex gap-2 justify-end mt-6 border-t pt-4">
              <Button variant="outline" onClick={() => {
                setOpenAddSubjects(false);
                setSelectedNewSubjects([]);
              }}>
                إلغاء
              </Button>
              <Button 
                onClick={handleAddSubjects}
                disabled={selectedNewSubjects.length === 0 || selectedNewSubjects.some(s => s.teachers.length === 0)}
                className="bg-primary text-primary-foreground hover:bg-primary/90"
              >
                إضافة {selectedNewSubjects.length > 0 && `(${selectedNewSubjects.length})`}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <Dialog open={openDeleteConfirmation} onOpenChange={setOpenDeleteConfirmation}>
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle>التأكيد</DialogTitle>
            </DialogHeader>
            
            <p className="text-sm text-muted-foreground">
              هل أنت متأكد من حذف مادة <span className="font-semibold text-foreground">{subjectToDelete}</span>؟
            </p>

            <div className="flex gap-2 justify-end mt-6 border-t pt-4">
              <Button variant="outline" onClick={() => setOpenDeleteConfirmation(false)}>
                إلغاء
              </Button>
              <Button 
                onClick={handleConfirmDelete}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                حذف
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Edit Subject Modal - Level and Teacher */}
        <Dialog open={openEditSubject} onOpenChange={setOpenEditSubject}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>تحديد المستوى واختيار المدرسين لـ {editSubject}</DialogTitle>
            </DialogHeader>
            
            <div className="space-y-4">
              <div className="space-y-2">
                <Label className="text-xs font-medium">المستوى</Label>
                <div className="flex gap-2">
                  {(editSubject ? subjectLevels[editSubject] || [] : []).map((level: string) => (
                    <button
                      key={level}
                      onClick={() => {
                        setEditLevelValue(level);
                        if (editSubject && subjectIdMap[editSubject]) {
                          const levelId = levelIdMap[level];
                          if (levelId) {
                            fetchTeachersForSubjectLevel(editSubject, level);
                          }
                        }
                      }}
                      className={`flex-1 px-3 py-2 rounded-md text-xs font-medium transition-colors border ${
                        editLevelValue === level
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-secondary/20 text-foreground border-border/50 hover:bg-secondary/30"
                      }`}
                    >
                      {level}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-medium">المعلم</Label>
                {!editLevelValue ? (
                  <p className="text-xs text-muted-foreground">الرجاء اختيار مستوى أولاً لعرض المعلمين</p>
                ) : (subjectLevelTeachers[`${editSubject}-${editLevelValue}`]?.length ?? 0) === 0 ? (
                  <p className="text-xs text-muted-foreground">لا يوجد معلمون لهذه المادة والمستوى</p>
                ) : (
                  <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto">
                    {subjectLevelTeachers[`${editSubject}-${editLevelValue}`]?.map((teacher) => {
                      const isSelected = editTeacherValue === teacher.name;
                      
                      return (
                        <button
                          key={teacher.name}
                          onClick={() => setEditTeacherValue(teacher.name)}
                          className={`p-1 rounded-full border-2 transition-colors ${
                            isSelected
                              ? "bg-primary/10 border-primary"
                              : "border-border/50 hover:bg-secondary/20"
                          }`}
                          title={teacher.name}
                        >
                          <Avatar className="h-10 w-10">
                            <AvatarImage src={teacher.img} alt={teacher.name} className="object-cover" />
                            <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                              {teacher.name.substring(0, 2).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="flex gap-2 justify-end mt-6 border-t pt-4">
              <Button variant="outline" onClick={() => setOpenEditSubject(false)}>
                إلغاء
              </Button>
              <Button 
                onClick={handleSaveSubjectChanges}
                disabled={!editLevelValue || !editTeacherValue}
                className="bg-primary text-primary-foreground hover:bg-primary/90"
              >
                حفظ
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Day Period Configuration Dialog */}
        <Dialog open={openDayPeriod} onOpenChange={setOpenDayPeriod}>
          <DialogContent className="max-w-md" dir="rtl">
            <DialogHeader>
              <DialogTitle>تحديد فترة اليوم - {dayPeriodDay}</DialogTitle>
            </DialogHeader>
            
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-xs font-medium">وقت البداية</Label>
                  <Select value={dayPeriodStart} onValueChange={setDayPeriodStart}>
                    <SelectTrigger className="border-border/50">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {times.map(time => (
                        <SelectItem key={time} value={time}>{time}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs font-medium">وقت النهاية</Label>
                  <Select value={dayPeriodEnd} onValueChange={setDayPeriodEnd}>
                    <SelectTrigger className="border-border/50">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {times.map(time => (
                        <SelectItem key={time} value={time}>{time}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-medium">اختر المواد للتوزيع</Label>
                <p className="text-xs text-muted-foreground">سيتم تقسيم الفترة بالتساوي على المواد المختارة</p>
                <div className="space-y-2 max-h-48 overflow-y-auto border border-border/50 rounded-lg p-2">
                  {assignedSubjects.map((subject) => {
                    const isSelected = selectedPeriodSubjects.includes(subject.name);
                    return (
                      <div
                        key={subject.name}
                        onClick={() => {
                          if (isSelected) {
                            setSelectedPeriodSubjects(prev => prev.filter(s => s !== subject.name));
                          } else {
                            setSelectedPeriodSubjects(prev => [...prev, subject.name]);
                          }
                        }}
                        className={`flex items-center gap-3 p-2 rounded-lg cursor-pointer transition-colors ${
                          isSelected ? "bg-primary/10 border border-primary" : "hover:bg-secondary/20"
                        }`}
                      >
                        <Checkbox checked={isSelected} />
                        <span className="text-sm font-medium">{subject.name}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {selectedPeriodSubjects.length > 0 && (
                <div className="p-3 rounded-lg bg-secondary/30 text-sm">
                  <p className="font-medium mb-1">معاينة التوزيع:</p>
                  <p className="text-muted-foreground text-xs">
                    {selectedPeriodSubjects.length} مواد × {Math.floor((times.indexOf(dayPeriodEnd) - times.indexOf(dayPeriodStart)) / selectedPeriodSubjects.length)} ساعة لكل مادة
                  </p>
                </div>
              )}
            </div>

            <div className="flex gap-2 justify-end mt-6 border-t pt-4">
              <Button variant="outline" onClick={() => setOpenDayPeriod(false)}>
                إلغاء
              </Button>
              <Button 
                onClick={handleCreateDaySchedule}
                disabled={selectedPeriodSubjects.length === 0 || times.indexOf(dayPeriodStart) >= times.indexOf(dayPeriodEnd)}
                className="bg-primary text-primary-foreground hover:bg-primary/90"
              >
                إنشاء الجدول
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Schedule Tab */}
        <TabsContent value="timetable" className="space-y-4">
          <Card className="border-none shadow-md">
            <CardHeader dir="rtl">
              <CardTitle>جدول الفصل</CardTitle>
              <CardDescription>إدارة جدول الفصل بتحديد الأيام والأوقات</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6" dir="rtl">
              {/* Day Selection with Expandable Menus */}
              <div>
                <label className="text-xs font-medium text-muted-foreground block mb-3">اختر الأيام</label>
                <div className="grid grid-cols-4 md:grid-cols-7 gap-2">
                  {days.map(day => {
                    const formData = getFormData(day);
                    const dayScheduleCount = schedule.filter(s => s.day === day).length;
                    return (
                      <Popover key={day} open={expandedDay === day} onOpenChange={(open) => setExpandedDay(open ? day : null)}>
                        <PopoverTrigger asChild>
                          <button className="flex flex-col items-center gap-1">
                            <div className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors border w-full text-center ${
                              dayScheduleCount > 0
                                ? "bg-primary text-primary-foreground border-primary"
                                : "bg-card border-border/50 text-foreground hover:bg-secondary"
                            }`}>
                              {day}
                            </div>
                            <ChevronDown className={`h-4 w-4 transition-transform ${expandedDay === day ? "rotate-180" : ""}`} />
                          </button>
                        </PopoverTrigger>
                        <PopoverContent className="w-80 p-4 max-h-[85vh] overflow-y-auto" dir="rtl">
                          <div className="space-y-4">
                            <h4 className="font-semibold text-sm">{day}</h4>
                            
                            <div className="grid grid-cols-2 gap-4">
                              <div className="space-y-2">
                                <Label className="text-xs font-medium">وقت البداية</Label>
                                <Select value={dayFormState[day]?.fromTime || "8:00 AM"} onValueChange={(val) => {
                                  setDayFormState(prev => ({
                                    ...prev,
                                    [day]: { ...getFormData(day), fromTime: val }
                                  }));
                                  setDayPeriodDay(day);
                                  setDayPeriodStart(val);
                                }}>
                                  <SelectTrigger className="border-border/50 text-xs h-8">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {times.map(time => (
                                      <SelectItem key={time} value={time}>{time}</SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>
                              <div className="space-y-2">
                                <Label className="text-xs font-medium">وقت النهاية</Label>
                                <Select value={dayFormState[day]?.toTime || "2:00 PM"} onValueChange={(val) => {
                                  setDayFormState(prev => ({
                                    ...prev,
                                    [day]: { ...getFormData(day), toTime: val }
                                  }));
                                  setDayPeriodDay(day);
                                  setDayPeriodEnd(val);
                                }}>
                                  <SelectTrigger className="border-border/50 text-xs h-8">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {times.map(time => (
                                      <SelectItem key={time} value={time}>{time}</SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>
                            </div>

                            <div className="space-y-2">
                              <Label className="text-xs font-medium">اختر المواد وحدد المدة بالدقائق</Label>
                              <div className="space-y-2 max-h-48 overflow-y-auto border border-border/50 rounded-lg p-2">
                                {assignedSubjects.map((subject) => {
                                  const isSelected = selectedPeriodSubjects.includes(subject.name);
                                  const totalMinutes = subjectDurations[subject.name] || 60;
                                  const hours = Math.floor(totalMinutes / 60);
                                  const minutes = totalMinutes % 60;
                                  
                                  return (
                                    <div
                                      key={subject.name}
                                      onClick={(e) => {
                                        if ((e.target as HTMLElement).tagName === 'INPUT') return;
                                        if (isSelected) {
                                          setSelectedPeriodSubjects(prev => prev.filter(s => s !== subject.name));
                                          const newDurations = { ...subjectDurations };
                                          delete newDurations[subject.name];
                                          setSubjectDurations(newDurations);
                                        } else {
                                          setSelectedPeriodSubjects(prev => [...prev, subject.name]);
                                          setSubjectDurations(prev => ({ ...prev, [subject.name]: 60 }));
                                        }
                                      }}
                                      className={`flex items-center justify-between gap-3 p-2 rounded-lg cursor-pointer transition-colors ${
                                        isSelected ? "bg-primary/10 border border-primary" : "hover:bg-secondary/20"
                                      }`}
                                    >
                                      <div className="flex items-center gap-3 flex-1">
                                        <Checkbox checked={isSelected} />
                                        <span className="text-sm font-medium">{subject.name}</span>
                                      </div>
                                      {isSelected && (
                                        <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                                          <Input
                                            type="number"
                                            min="0"
                                            max="8"
                                            value={hours}
                                            onChange={(e) => {
                                              const newHours = Math.max(0, Math.min(8, parseInt(e.target.value) || 0));
                                              setSubjectDurations(prev => ({
                                                ...prev,
                                                [subject.name]: newHours * 60 + minutes
                                              }));
                                            }}
                                            className="h-7 text-xs w-12 text-center"
                                          />
                                          <span className="text-xs text-muted-foreground">س</span>
                                          <Input
                                            type="number"
                                            min="0"
                                            max="59"
                                            step="5"
                                            value={minutes}
                                            onChange={(e) => {
                                              const newMinutes = Math.max(0, Math.min(59, parseInt(e.target.value) || 0));
                                              setSubjectDurations(prev => ({
                                                ...prev,
                                                [subject.name]: hours * 60 + newMinutes
                                              }));
                                            }}
                                            className="h-7 text-xs w-12 text-center"
                                          />
                                          <span className="text-xs text-muted-foreground">د</span>
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>

                            {selectedPeriodSubjects.length > 0 && (
                              <div className="p-3 rounded-lg bg-secondary/30 text-sm">
                                <p className="font-medium mb-2">توزيع المدة:</p>
                                <div className="space-y-1 text-xs text-muted-foreground">
                                  {selectedPeriodSubjects.map(subj => (
                                    <p key={subj}>{subj}: {subjectDurations[subj] || 60} دقيقة</p>
                                  ))}
                                  <p className="pt-1 border-t border-border/30 mt-1 font-medium text-foreground">
                                    إجمالي: {selectedPeriodSubjects.reduce((sum, subj) => sum + (subjectDurations[subj] || 60), 0)} دقيقة
                                  </p>
                                </div>
                              </div>
                            )}

                            <div className="flex gap-2 justify-end border-t pt-4">
                              <Button 
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setDayPeriodDay(null);
                                  setSelectedPeriodSubjects([]);
                                  setDayFormState(prev => {
                                    const newState = { ...prev };
                                    delete newState[day];
                                    return newState;
                                  });
                                  setExpandedDay(null);
                                }}
                              >
                                إلغاء
                              </Button>
                              <Button 
                                size="sm"
                                onClick={() => {
                                  if (selectedPeriodSubjects.length > 0 && times.indexOf(dayPeriodEnd) > times.indexOf(dayPeriodStart)) {
                                    setDayPeriodDay(day);
                                    // Create schedule using current dayPeriodStart, dayPeriodEnd, and selectedPeriodSubjects
                                    const startIdx = times.indexOf(dayPeriodStart);
                                    const endIdx = times.indexOf(dayPeriodEnd);
                                    
                                    if (startIdx !== -1 && endIdx !== -1 && startIdx < endIdx) {
                                      const totalMinutes = (endIdx - startIdx) * 60;
                                      const newScheduleItems: typeof schedule = [];
                                      let currentMinutes = 0;
                                      
                                      selectedPeriodSubjects.forEach((subjectName: string, index: number) => {
                                        const subject = availableSubjects.find((s: any) => s.name === subjectName);
                                        const durationMinutes = subjectDurations[subjectName] || 60;
                                        
                                        if (currentMinutes < totalMinutes) {
                                          const startSlot = Math.round(startIdx + (currentMinutes / 60));
                                          const endSlot = Math.round(startIdx + ((currentMinutes + durationMinutes) / 60));
                                          
                                          const clampedStartSlot = Math.max(startIdx, Math.min(startSlot, endIdx - 1));
                                          const clampedEndSlot = Math.max(clampedStartSlot + 1, Math.min(endSlot, endIdx));
                                          
                                          newScheduleItems.push({
                                            id: Math.max(...schedule.map(s => s.id), 0) + index + 1 + Math.random(),
                                            day: day,
                                            fromTime: times[clampedStartSlot],
                                            toTime: times[clampedEndSlot],
                                            subject: subjectName,
                                            teacher: subject?.teacher || "",
                                          });
                                          
                                          currentMinutes += durationMinutes;
                                        }
                                      });
                                      
                                      const filteredSchedule = schedule.filter(s => s.day !== day);
                                      setSchedule([...filteredSchedule, ...newScheduleItems]);
                                      setExpandedDay(null);
                                      setSelectedPeriodSubjects([]);
                                      setSubjectDurations({});
                                      setDayPeriodDay(null);
                                      setDayPeriodStart("8:00 AM");
                                      setDayPeriodEnd("2:00 PM");
                                    }
                                  }
                                }}
                                disabled={selectedPeriodSubjects.length === 0 || times.indexOf(dayPeriodEnd) <= times.indexOf(dayPeriodStart)}
                                className="bg-primary text-primary-foreground hover:bg-primary/90"
                              >
                                إنشاء الجدول
                              </Button>
                            </div>
                          </div>
                        </PopoverContent>
                      </Popover>
                    );
                  })}
                </div>
              </div>

            </CardContent>
          </Card>

          {/* Schedule List Card */}
          <Card className="border-none shadow-md">
            <CardHeader dir="rtl">
              <CardTitle>الجداول</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4" dir="rtl">
              {schedule.length > 0 ? (
                <div className="space-y-3">
                  {Array.from(new Set(schedule.filter(s => s.day).map(item => item.day))).map(day => {
                    const period = getDayPeriod(day);
                    return (
                    <div key={day} className="border-b border-border/50 pb-4 last:border-b-0">
                      <h4 className="font-semibold text-primary mb-2">{day} {period && <span className="text-xs text-muted-foreground">({period.start} - {period.end})</span>}</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {schedule
                          .filter(item => item.day === day)
                          .sort((a, b) => times.indexOf(a.fromTime) - times.indexOf(b.fromTime))
                          .map(item => {
                            const teacher = teachersAvailable.find(t => t.name === item.teacher);
                            const subject = assignedSubjects.find(s => s.name === item.subject);
                            return (
                            <Card key={item.id} className="border shadow-sm hover:shadow-md transition-shadow relative">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setScheduleIdToDelete(item.id);
                                  setOpenScheduleDeleteConfirmation(true);
                                }}
                                className="absolute top-2 left-2 text-destructive hover:bg-destructive/10 hover:text-destructive"
                                data-testid="button-delete-schedule"
                              >
                                <X className="h-4 w-4" />
                              </Button>
                              <CardContent className="p-4">
                                <div className="flex flex-col gap-3">
                                  {/* Subject and Level */}
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="font-semibold text-foreground">{item.subject}</span>
                                    {subject && <Badge variant="secondary" className="text-xs">{subject.level}</Badge>}
                                  </div>
                                  
                                  {/* Time Period */}
                                  <span className="text-xs text-muted-foreground">{item.fromTime} - {item.toTime}</span>
                                  
                                  {/* Separator */}
                                  <div className="border-t border-border/50"></div>
                                  
                                  {/* Teacher Avatar(s) */}
                                  <div className="flex items-center gap-1">
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => setLocation("/teachers")}
                                      className="p-0 h-auto hover:opacity-80 transition-opacity"
                                      data-testid="button-teacher-profile"
                                    >
                                      <Avatar className="h-9 w-9">
                                        <AvatarImage src={teacher?.img} alt={item.teacher} />
                                        <AvatarFallback className="text-xs">{item.teacher.split(' ').map((n: string) => n[0]).join('')}</AvatarFallback>
                                      </Avatar>
                                    </Button>
                                    {/* Example: If multiple teachers exist, display additional avatars */}
                                    {/* <Button variant="ghost" size="sm" className="p-0 h-auto hover:opacity-80">
                                      <Avatar className="h-9 w-9 -ml-3">
                                        <AvatarImage src={secondTeacher?.img} />
                                        <AvatarFallback className="text-xs">{secondTeacher?.name.split(' ').map(n => n[0]).join('')}</AvatarFallback>
                                      </Avatar>
                                    </Button> */}
                                  </div>
                                </div>
                              </CardContent>
                            </Card>
                          );
                          })}
                      </div>
                    </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-8 text-center text-muted-foreground rounded-lg border border-dashed border-border/50">
                  انقر على السهم بجانب اليوم لإضافة جدول
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Analytics Tab */}
        <TabsContent value="analytics" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="border-none shadow-md">
              <CardHeader>
                <CardTitle>Attendance Trend</CardTitle>
                <CardDescription>Weekly attendance rate</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={classDetails.attendanceData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                      <XAxis dataKey="week" axisLine={false} tickLine={false} />
                      <YAxis axisLine={false} tickLine={false} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "hsl(var(--popover))",
                          borderRadius: "8px",
                          border: "1px solid hsl(var(--border))",
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="attendance"
                        stroke="hsl(var(--primary))"
                        strokeWidth={2}
                        dot={{ fill: "hsl(var(--primary))", r: 5 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card className="border-none shadow-md">
              <CardHeader>
                <CardTitle>Subject Performance</CardTitle>
                <CardDescription>Average scores by subject</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={classDetails.performanceData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                      <XAxis dataKey="subject" axisLine={false} tickLine={false} angle={-45} textAnchor="end" height={80} />
                      <YAxis axisLine={false} tickLine={false} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "hsl(var(--popover))",
                          borderRadius: "8px",
                          border: "1px solid hsl(var(--border))",
                        }}
                      />
                      <Bar dataKey="avgScore" fill="hsl(var(--primary))" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      <AlertDialog open={openScheduleDeleteConfirmation} onOpenChange={setOpenScheduleDeleteConfirmation}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle>حذف الجدول الزمني</AlertDialogTitle>
            <AlertDialogDescription>
              هل أنت متأكد من حذف هذا العنصر؟ لا يمكن التراجع عن هذا الإجراء.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="flex gap-2 justify-end">
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (scheduleIdToDelete !== null) {
                  setSchedule(schedule.filter(item => item.id !== scheduleIdToDelete));
                }
                setOpenScheduleDeleteConfirmation(false);
                setScheduleIdToDelete(null);
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="button-confirm-delete-schedule"
            >
              حذف
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </Layout>
  );
}


