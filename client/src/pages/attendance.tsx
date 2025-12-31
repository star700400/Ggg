import { useState, useEffect } from "react";
import Layout from "@/components/layout/Layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { t } from "@/lib/i18n";
import { 
  Check, 
  X, 
  Clock, 
  AlertCircle, 
  Search, 
  Save,
  Users,
  Loader2
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

interface ClassData {
  id: string;
  name: string;
  description: string | null;
  schedule: string | null;
  room: string | null;
}

interface Student {
  id: string;
  firstName: string;
  secondName: string;
  thirdName: string;
  fourthName: string;
  profilePicture: string | null;
  gender: string | null;
}

interface AttendanceRecord {
  id: string;
  studentId: string;
  classId: string;
  date: string;
  status: string;
}

interface StudentWithStatus extends Student {
  status: string;
}

async function fetchClasses(): Promise<ClassData[]> {
  const response = await fetch("/api/classes");
  if (!response.ok) throw new Error("فشل في جلب الفصول");
  return response.json();
}

interface StudentClassAssignment {
  id: string;
  studentId: string;
  classId: string;
  className: string;
}

async function fetchStudentsInClass(classId: string): Promise<Student[]> {
  const assignmentsResponse = await fetch(`/api/classes/${classId}/students`);
  if (!assignmentsResponse.ok) throw new Error("فشل في جلب الطلاب");
  const assignments: StudentClassAssignment[] = await assignmentsResponse.json();
  
  if (assignments.length === 0) return [];
  
  const studentsResponse = await fetch("/api/students");
  if (!studentsResponse.ok) throw new Error("فشل في جلب بيانات الطلاب");
  const allStudents: Student[] = await studentsResponse.json();
  
  const studentIds = assignments.map(a => a.studentId);
  return allStudents.filter(s => studentIds.includes(s.id));
}

async function fetchAttendanceByClassAndDate(classId: string, date: string): Promise<AttendanceRecord[]> {
  const response = await fetch(`/api/attendance/class/${classId}/date/${date}`);
  if (!response.ok) throw new Error("فشل في جلب الحضور");
  return response.json();
}

async function saveAttendance(data: { studentId: string; classId: string; date: string; status: string }): Promise<AttendanceRecord> {
  const response = await fetch("/api/attendance", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error("فشل في حفظ الحضور");
  return response.json();
}

export default function Attendance() {
  const queryClient = useQueryClient();
  const [selectedClass, setSelectedClass] = useState<ClassData | null>(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [studentsStatus, setStudentsStatus] = useState<Record<string, string>>({});
  const [searchQuery, setSearchQuery] = useState("");
  const today = new Date().toISOString().split('T')[0];

  const { data: classes = [], isLoading: classesLoading } = useQuery({
    queryKey: ["classes"],
    queryFn: fetchClasses,
  });

  const { data: classStudents = [], isLoading: studentsLoading } = useQuery({
    queryKey: ["class-students", selectedClass?.id],
    queryFn: () => selectedClass ? fetchStudentsInClass(selectedClass.id) : Promise.resolve([]),
    enabled: !!selectedClass,
  });

  const { data: attendanceRecords = [] } = useQuery({
    queryKey: ["attendance", selectedClass?.id, today],
    queryFn: () => selectedClass ? fetchAttendanceByClassAndDate(selectedClass.id, today) : Promise.resolve([]),
    enabled: !!selectedClass,
  });

  const saveMutation = useMutation({
    mutationFn: saveAttendance,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["attendance"] });
    },
  });

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (attendanceRecords.length > 0) {
      const statusMap: Record<string, string> = {};
      attendanceRecords.forEach(record => {
        statusMap[record.studentId] = record.status;
      });
      setStudentsStatus(prev => ({ ...prev, ...statusMap }));
    }
  }, [attendanceRecords]);

  const studentsWithStatus: StudentWithStatus[] = classStudents.map(s => ({
    ...s,
    status: studentsStatus[s.id] || "present"
  }));

  const handleStatusChange = (studentId: string, status: string) => {
    setStudentsStatus(prev => ({ ...prev, [studentId]: status }));
  };

  const markAllPresent = () => {
    const newStatus: Record<string, string> = {};
    classStudents.forEach(s => {
      newStatus[s.id] = 'present';
    });
    setStudentsStatus(prev => ({ ...prev, ...newStatus }));
  };

  const handleSaveAttendance = async () => {
    if (!selectedClass) return;
    
    for (const student of classStudents) {
      await saveMutation.mutateAsync({
        studentId: student.id,
        classId: selectedClass.id,
        date: today,
        status: studentsStatus[student.id] || "present",
      });
    }
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
  };

  const getStudentFullName = (student: Student) => {
    return `${student.firstName} ${student.secondName}`.trim();
  };

  const getInitials = (student: Student) => {
    return `${student.firstName.charAt(0)}${student.secondName.charAt(0)}`.toUpperCase();
  };
  
  const filteredStudents = studentsWithStatus.filter(student => {
    const fullName = getStudentFullName(student).toLowerCase();
    return fullName.includes(searchQuery.toLowerCase());
  });

  if (classesLoading) {
    return (
      <Layout title={t("attendance")}>
        <div className="flex items-center justify-center h-[50vh]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout title={t("attendance")}>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold">الفصول</h2>
            <p className="text-muted-foreground text-sm flex items-center gap-2">
              <Clock className="h-4 w-4" />
              الوقت الحالي: {formatTime(currentTime)}
            </p>
          </div>
          {classes.length > 0 && (
            <Badge variant="secondary" className="text-sm px-3 py-1">
              {classes.length} فصل
            </Badge>
          )}
        </div>

        {classes.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[calc(100vh-200px)]">
            <div className="lg:col-span-4 xl:col-span-3 space-y-3 overflow-auto">
              {classes.map((classItem) => (
                <Card
                  key={classItem.id}
                  onClick={() => setSelectedClass(classItem)}
                  className={cn(
                    "cursor-pointer transition-all border-2",
                    selectedClass?.id === classItem.id
                      ? "border-primary bg-primary/5 shadow-md"
                      : "border-transparent hover:border-primary/30 hover:shadow-sm"
                  )}
                  data-testid={`button-class-${classItem.id}`}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-semibold">{classItem.name}</h3>
                        {classItem.description && (
                          <p className="text-xs text-muted-foreground mt-1">{classItem.description}</p>
                        )}
                      </div>
                      <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 border-emerald-200">
                        نشط
                      </Badge>
                    </div>
                    {classItem.schedule && (
                      <div className="flex items-center gap-1 text-xs text-yellow-600 mt-2">
                        <Clock className="h-3 w-3" /> {classItem.schedule}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="lg:col-span-8 xl:col-span-9 flex flex-col h-full overflow-hidden">
              {selectedClass ? (
                <Card className="border-none shadow-md flex-1 flex flex-col overflow-hidden">
                  <CardHeader className="flex flex-row items-center justify-between py-4 border-b border-border/50 bg-card/50">
                    <div>
                      <CardTitle className="text-lg">
                        {selectedClass.name}
                      </CardTitle>
                      <CardDescription>
                        {classStudents.length} طالب
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="sm" onClick={markAllPresent} data-testid="button-mark-all-present">
                        تسجيل الجميع حاضر
                      </Button>
                      <Button 
                        size="sm" 
                        className="gap-2" 
                        onClick={handleSaveAttendance}
                        disabled={saveMutation.isPending || classStudents.length === 0}
                        data-testid="button-save-attendance"
                      >
                        {saveMutation.isPending ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Save className="h-4 w-4" />
                        )}
                        حفظ الحضور
                      </Button>
                    </div>
                  </CardHeader>
                  
                  <div className="p-4 border-b border-border/50 bg-secondary/10">
                    <div className="relative max-w-md">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input 
                        placeholder="ابحث عن الطالب..." 
                        className="pl-10 bg-background border-none shadow-sm" 
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        data-testid="input-search-student"
                      />
                    </div>
                  </div>

                  <div className="flex-1 overflow-auto p-2 space-y-2">
                    {studentsLoading ? (
                      <div className="flex items-center justify-center py-8">
                        <Loader2 className="h-6 w-6 animate-spin text-primary" />
                      </div>
                    ) : filteredStudents.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">
                        {classStudents.length === 0 
                          ? "لا يوجد طلاب في هذا الفصل"
                          : "لا توجد نتائج"}
                      </div>
                    ) : (
                      filteredStudents.map((student) => (
                        <div 
                          key={student.id} 
                          className={cn(
                            "flex items-center justify-between p-2 rounded-lg border border-border/50 transition-all hover:shadow-sm",
                            studentsStatus[student.id] === 'absent' ? "bg-rose-500/5 border-rose-200/50" : "bg-card"
                          )}
                          data-testid={`card-student-${student.id}`}
                        >
                          <div className="flex items-center gap-3">
                            <Avatar className="h-9 w-9 border border-border">
                              <AvatarImage src={student.profilePicture || undefined} className="object-cover" />
                              <AvatarFallback className="bg-primary/10 text-primary font-medium text-xs">
                                {getInitials(student)}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-semibold text-foreground text-sm">{getStudentFullName(student)}</p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 bg-secondary/50 rounded-lg p-0.5">
                            <StatusButton 
                              active={studentsStatus[student.id] === 'present' || !studentsStatus[student.id]} 
                              onClick={() => handleStatusChange(student.id, 'present')}
                              variant="present"
                              icon={Check}
                              label="حاضر"
                              testId={`button-present-${student.id}`}
                            />
                            <StatusButton 
                              active={studentsStatus[student.id] === 'absent'} 
                              onClick={() => handleStatusChange(student.id, 'absent')}
                              variant="absent"
                              icon={X}
                              label="غائب"
                              testId={`button-absent-${student.id}`}
                            />
                            <StatusButton 
                              active={studentsStatus[student.id] === 'late'} 
                              onClick={() => handleStatusChange(student.id, 'late')}
                              variant="late"
                              icon={Clock}
                              label="متأخر"
                              testId={`button-late-${student.id}`}
                            />
                            <StatusButton 
                              active={studentsStatus[student.id] === 'excused'} 
                              onClick={() => handleStatusChange(student.id, 'excused')}
                              variant="excused"
                              icon={AlertCircle}
                              label="معذور"
                              testId={`button-excused-${student.id}`}
                            />
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </Card>
              ) : (
                <Card className="border-none shadow-md flex-1 flex items-center justify-center">
                  <div className="text-center space-y-4 p-8">
                    <Users className="h-16 w-16 mx-auto text-muted-foreground opacity-50" />
                    <div>
                      <h3 className="font-semibold text-lg">اختر فصلاً من القائمة</h3>
                      <p className="text-muted-foreground mt-2">اختر أحد الفصول لتسجيل الحضور</p>
                    </div>
                  </div>
                </Card>
              )}
            </div>
          </div>
        ) : (
          <Card className="border-none shadow-lg">
            <CardContent className="flex flex-col items-center justify-center py-20">
              <Users className="h-20 w-20 text-muted-foreground opacity-30 mb-6" />
              <h3 className="text-xl font-semibold text-center">لا توجد فصول</h3>
              <p className="text-muted-foreground text-center mt-2 max-w-md">
                قم بإضافة فصول من قسم إدارة الفصول
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </Layout>
  );
}

function StatusButton({ active, onClick, variant, icon: Icon, label, testId }: any) {
  const styles: Record<string, string> = {
    present: active ? "bg-emerald-500 text-white shadow-sm" : "hover:text-emerald-600 hover:bg-emerald-500/10 text-muted-foreground",
    absent: active ? "bg-rose-500 text-white shadow-sm" : "hover:text-rose-600 hover:bg-rose-500/10 text-muted-foreground",
    late: active ? "bg-yellow-500 text-white shadow-sm" : "hover:text-yellow-600 hover:bg-yellow-500/10 text-muted-foreground",
    excused: active ? "bg-blue-500 text-white shadow-sm" : "hover:text-blue-600 hover:bg-blue-500/10 text-muted-foreground",
  };

  return (
    <button
      onClick={onClick}
      className={cn(
        "flex flex-col items-center justify-center w-14 h-12 rounded-md transition-all duration-200 text-[10px] font-medium gap-1",
        styles[variant]
      )}
      data-testid={testId}
    >
      <Icon className="h-4 w-4" />
      {label}
    </button>
  );
}
