import { useState, useEffect } from "react";
import { useRoute } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence, Reorder } from "framer-motion";
import Layout from "@/components/layout/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Users, BookOpen, Plus, X, Edit2, Check, MoreVertical, ArrowUp, ArrowDown, CheckCircle2, ChevronRight, Loader2 } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Link } from "wouter";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface Level {
  id: string;
  name: string;
  students: number;
  teacherIds: string[];
}

interface Teacher {
  id: string;
  name: string;
  image: string;
}

async function fetchSubjectLevels(subjectName: string) {
  const response = await fetch("/api/subjects");
  if (!response.ok) throw new Error("Failed to fetch subjects");
  const subjects = await response.json();
  const subject = subjects.find((s: any) => s.name === subjectName);
  if (!subject) throw new Error("Subject not found");
  
  const levelsRes = await fetch(`/api/subjects/${subject.id}/levels`);
  if (!levelsRes.ok) throw new Error("Failed to fetch levels");
  const subjectLevels = await levelsRes.json();
  
  return {
    subject,
    levels: subjectLevels.map((sl: any) => ({
      id: sl.id,
      name: sl.levelName,
      students: 0,
      teacherIds: [],
    })),
  };
}

async function createLevel(levelName: string) {
  const response = await fetch("/api/levels", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ levelName }),
  });
  if (!response.ok) throw new Error("فشل في إضافة المستوى");
  return response.json();
}

async function createSubjectLevel(subjectId: string, levelId: string) {
  const response = await fetch(`/api/subjects/${subjectId}/levels`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ levelId }),
  });
  if (!response.ok) throw new Error("فشل في ربط المستوى بالمادة");
  return response.json();
}

export default function SubjectDetail() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [, params] = useRoute("/subject/:name");
  const subjectName = params?.name ? decodeURIComponent(params.name) : "";

  const { data: subjectData, isLoading } = useQuery({
    queryKey: ["subject", subjectName],
    queryFn: () => fetchSubjectLevels(subjectName),
    enabled: !!subjectName,
  });

  const addLevelMutation = useMutation({
    mutationFn: async (levelName: string) => {
      const level = await createLevel(levelName);
      if (subjectData?.subject.id) {
        await createSubjectLevel(subjectData.subject.id, level.id);
      }
      return level;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["subject"] });
      toast({
        title: "تم بنجاح",
        description: "تمت إضافة المستوى بنجاح",
      });
    },
    onError: (error: any) => {
      toast({
        title: "خطأ",
        description: error.message || "فشل في إضافة المستوى",
        variant: "destructive",
      });
    },
  });

  const [levels, setLevels] = useState<Level[]>([]);
  const [isAddingLevel, setIsAddingLevel] = useState(false);
  const [newLevelName, setNewLevelName] = useState("");
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [selectingTeachersIndex, setSelectingTeachersIndex] = useState<number | null>(null);

  useEffect(() => {
    if (subjectData?.levels) {
      setLevels(subjectData.levels);
    }
  }, [subjectData]);

  if (isLoading) {
    return (
      <Layout title="جاري التحميل...">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </Layout>
    );
  }

  if (!subjectData) {
    return (
      <Layout title="المادة">
        <div className="max-w-4xl">
          <Card className="border-none shadow-md bg-card/50 backdrop-blur-sm">
            <CardContent className="py-12">
              <div className="text-center text-muted-foreground">
                <p>المادة غير موجودة</p>
                <Link href="/subjects">
                  <Button variant="outline" className="mt-4">
                    العودة إلى المواد
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </Layout>
    );
  }

  const totalStudents = levels.reduce((sum, level) => sum + level.students, 0);
  const totalTeachers = levels.reduce((sum, level) => sum + level.teacherIds.length, 0);

  const handleAddLevel = () => {
    if (newLevelName.trim()) {
      addLevelMutation.mutate(newLevelName.trim());
      setNewLevelName("");
      setIsAddingLevel(false);
    }
  };

  const handleStartEdit = (index: number) => {
    const level = levels[index];
    setEditingIndex(index);
    setEditName(level.name);
  };

  const handleSaveEdit = () => {
    if (editingIndex !== null && editName.trim()) {
      const updatedLevels = [...levels];
      updatedLevels[editingIndex] = {
        ...updatedLevels[editingIndex],
        name: editName.trim(),
      };
      setLevels(updatedLevels);
      setEditingIndex(null);
    }
  };

  const handleDeleteLevel = (index: number) => {
    setLevels(levels.filter((_, i) => i !== index));
  };

  const handleCancelEdit = () => {
    setEditingIndex(null);
  };

  const handleMoveUp = (index: number) => {
    if (index > 0) {
      const newLevels = [...levels];
      [newLevels[index], newLevels[index - 1]] = [newLevels[index - 1], newLevels[index]];
      setLevels(newLevels);
    }
  };

  const handleMoveDown = (index: number) => {
    if (index < levels.length - 1) {
      const newLevels = [...levels];
      [newLevels[index], newLevels[index + 1]] = [newLevels[index + 1], newLevels[index]];
      setLevels(newLevels);
    }
  };

  const handleToggleTeacher = (levelIndex: number, teacherId: string) => {
    const newLevels = [...levels];
    const teacherIds = newLevels[levelIndex].teacherIds;
    if (teacherIds.includes(teacherId)) {
      newLevels[levelIndex].teacherIds = teacherIds.filter(id => id !== teacherId);
    } else {
      newLevels[levelIndex].teacherIds = [...teacherIds, teacherId];
    }
    setLevels(newLevels);
  };

  const getTeacherName = (teacherId: string) => {
    return mockTeachers.find(t => t.id === teacherId)?.name || "";
  };

  const getTeacherInitials = (teacherId: string) => {
    const name = getTeacherName(teacherId);
    if (!name) return "";
    const parts = name.split(" ");
    return parts.length >= 2 ? parts[0][0] + parts[1][0] : parts[0][0];
  };

  const getTeacherImage = (teacherId: string) => {
    return mockTeachers.find(t => t.id === teacherId)?.image || "";
  };

  return (
    <Layout title={subjectData.subject.name}>
      <div className="max-w-4xl space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">{subjectData.subject.name}</h1>
            <p className="text-muted-foreground mt-2">إدارة المستويات والمعلمين والطلاب</p>
          </div>
          <Link href="/subjects">
            <Button variant="outline" className="gap-2" data-testid="button-back-to-subjects">
              رجوع <ChevronRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-4">
          <Card className="border-none shadow-md bg-card/50 backdrop-blur-sm">
            <CardContent className="pt-6">
              <div className="text-center">
                <Users className="h-8 w-8 mx-auto mb-2 text-primary" />
                <p className="text-sm text-muted-foreground">إجمالي الطلاب</p>
                <p className="text-3xl font-bold mt-2">{totalStudents}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="border-none shadow-md bg-card/50 backdrop-blur-sm">
            <CardContent className="pt-6">
              <div className="text-center">
                <BookOpen className="h-8 w-8 mx-auto mb-2 text-primary" />
                <p className="text-sm text-muted-foreground">إجمالي المعلمين</p>
                <p className="text-3xl font-bold mt-2">{totalTeachers}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Levels */}
        <Card className="border-none shadow-md bg-card/50 backdrop-blur-sm">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg font-semibold">المستويات ({levels.length})</CardTitle>
              {!isAddingLevel && (
                <Button
                  onClick={() => setIsAddingLevel(true)}
                  size="sm"
                  variant="ghost"
                  className="h-8 w-8 p-0"
                  data-testid="button-toggle-add-level"
                >
                  <Plus className="h-5 w-5" />
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Add Level Input */}
            {isAddingLevel && (
              <div className="flex gap-2 p-3 rounded-lg bg-secondary/20">
                <Input
                  placeholder="اسم المستوى"
                  value={newLevelName}
                  onChange={(e) => setNewLevelName(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === "Enter") handleAddLevel();
                  }}
                  autoFocus
                  data-testid="input-level-name"
                />
                <Button
                  onClick={handleAddLevel}
                  size="sm"
                  className="gap-2"
                  data-testid="button-add-level"
                >
                  <Check className="h-4 w-4" /> إضافة
                </Button>
                <Button
                  onClick={() => {
                    setIsAddingLevel(false);
                    setNewLevelName("");
                  }}
                  size="sm"
                  variant="outline"
                  data-testid="button-cancel-add"
                >
                  إلغاء
                </Button>
              </div>
            )}

            {/* Levels List */}
            {levels.length > 0 ? (
              <Reorder.Group 
                axis="y" 
                values={levels} 
                onReorder={setLevels}
                className="space-y-3"
              >
                <AnimatePresence mode="popLayout">
                  {levels.map((level, index) => (
                    <Reorder.Item
                      key={level.id}
                      value={level}
                      initial={{ opacity: 0, y: -20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      transition={{ 
                        type: "spring", 
                        stiffness: 350, 
                        damping: 25,
                        mass: 0.8
                      }}
                      whileDrag={{ 
                        scale: 1.02, 
                        boxShadow: "0 10px 30px rgba(0,0,0,0.15)",
                        zIndex: 50
                      }}
                      className="flex items-center justify-between p-4 rounded-lg border border-border/50 bg-card hover:bg-accent/30 transition-colors cursor-grab active:cursor-grabbing"
                      data-testid={`level-card-${level.name}`}
                    >
                      {editingIndex === index ? (
                        <div className="flex gap-2 w-full">
                          <Input
                            placeholder="اسم المستوى"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            autoFocus
                            data-testid="input-edit-level-name"
                          />
                          <Button
                            onClick={handleSaveEdit}
                            size="sm"
                            className="gap-2"
                            data-testid="button-save-edit"
                          >
                            <Check className="h-4 w-4" /> حفظ
                          </Button>
                          <Button
                            onClick={handleCancelEdit}
                            size="sm"
                            variant="outline"
                            data-testid="button-cancel-edit"
                          >
                            إلغاء
                          </Button>
                        </div>
                      ) : (
                        <div className="grid grid-cols-[1fr_80px_140px_auto] items-center gap-4 w-full">
                          <div className="flex items-center gap-3">
                            <h3 className="font-medium">{level.name}</h3>
                          </div>
                          <div className="text-right">
                            <p className="text-sm text-muted-foreground">طلاب</p>
                            <p className="text-xl font-bold">{level.students}</p>
                          </div>
                          <div className="flex flex-col items-start gap-1 border-r border-border/50 pr-4">
                            <p className="text-sm text-muted-foreground text-right w-full">المدرسون</p>
                            <TooltipProvider>
                              <div className="flex items-center -space-x-4 rtl:space-x-reverse">
                                {level.teacherIds.slice(0, 3).map((teacherId) => (
                                  <Tooltip key={teacherId}>
                                    <TooltipTrigger asChild>
                                      <Link href={`/teachers/${teacherId}`}>
                                        <Avatar 
                                          className="h-8 w-8 border-2 border-background cursor-pointer hover:scale-110 transition-transform"
                                          data-testid={`teacher-avatar-${teacherId}`}
                                        >
                                          <AvatarImage src={getTeacherImage(teacherId)} alt={getTeacherName(teacherId)} />
                                          <AvatarFallback className="bg-primary/10 text-primary text-xs font-medium">
                                            {getTeacherInitials(teacherId)}
                                          </AvatarFallback>
                                        </Avatar>
                                      </Link>
                                    </TooltipTrigger>
                                    <TooltipContent side="top" className="flex flex-col items-center gap-1 p-3">
                                      <p className="font-medium">{getTeacherName(teacherId)}</p>
                                      <p className="text-xs text-muted-foreground">اضغط للذهاب للملف الشخصي</p>
                                    </TooltipContent>
                                  </Tooltip>
                                ))}
                                {level.teacherIds.length > 3 && (
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Avatar 
                                        className="h-8 w-8 border-2 border-background cursor-pointer hover:scale-110 transition-transform"
                                        onClick={() => setSelectingTeachersIndex(index)}
                                      >
                                        <AvatarFallback className="bg-muted text-muted-foreground text-xs font-medium">
                                          +{level.teacherIds.length - 3}
                                        </AvatarFallback>
                                      </Avatar>
                                    </TooltipTrigger>
                                    <TooltipContent side="top" className="p-3">
                                      <p className="font-medium mb-2">جميع المدرسون:</p>
                                      <div className="flex flex-col gap-2">
                                        {level.teacherIds.map((tId) => (
                                          <Link key={tId} href={`/teachers/${tId}`} className="flex items-center gap-2 hover:bg-accent p-1 rounded">
                                            <Avatar className="h-6 w-6">
                                              <AvatarImage src={getTeacherImage(tId)} alt={getTeacherName(tId)} />
                                              <AvatarFallback className="text-xs">{getTeacherInitials(tId)}</AvatarFallback>
                                            </Avatar>
                                            <span className="text-sm">{getTeacherName(tId)}</span>
                                          </Link>
                                        ))}
                                      </div>
                                    </TooltipContent>
                                  </Tooltip>
                                )}
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Avatar 
                                      className="h-8 w-8 border-2 border-background cursor-pointer hover:scale-110 transition-transform"
                                      onClick={() => setSelectingTeachersIndex(index)}
                                      data-testid={`button-add-teacher-${index}`}
                                    >
                                      <AvatarFallback className="bg-primary/20 text-primary flex items-center justify-center">
                                        <Plus className="h-4 w-4" />
                                      </AvatarFallback>
                                    </Avatar>
                                  </TooltipTrigger>
                                  <TooltipContent side="top">
                                    <p>إضافة معلمين</p>
                                  </TooltipContent>
                                </Tooltip>
                              </div>
                            </TooltipProvider>
                          </div>
                          <div className="flex gap-1">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-8 w-8 p-0"
                                  data-testid={`button-menu-${index}`}
                                >
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem
                                  onClick={() => handleMoveUp(index)}
                                  disabled={index === 0}
                                  data-testid={`button-move-up-${index}`}
                                >
                                  <ArrowUp className="h-4 w-4 ml-2" /> تحريك للأعلى
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => handleMoveDown(index)}
                                  disabled={index === levels.length - 1}
                                  data-testid={`button-move-down-${index}`}
                                >
                                  <ArrowDown className="h-4 w-4 ml-2" /> تحريك للأسفل
                                </DropdownMenuItem>
                                <div className="my-1 h-px bg-border" />
                                <DropdownMenuItem
                                  onClick={() => handleStartEdit(index)}
                                  data-testid={`button-edit-${index}`}
                                >
                                  <Edit2 className="h-4 w-4 ml-2" /> تعديل
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => handleDeleteLevel(index)}
                                  className="text-destructive"
                                  data-testid={`button-delete-${index}`}
                                >
                                  <X className="h-4 w-4 ml-2" /> حذف
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </div>
                      )}
                    </Reorder.Item>
                  ))}
                </AnimatePresence>
              </Reorder.Group>
            ) : (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center text-muted-foreground py-8 bg-secondary/20 rounded-lg"
              >
                لم تضف أي مستويات بعد
              </motion.div>
            )}
          </CardContent>
        </Card>

        {/* Teacher Selection Modal */}
        {selectingTeachersIndex !== null && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setSelectingTeachersIndex(null)}>
            <Card className="border-none shadow-lg w-[500px] max-h-[80vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
              <CardContent className="pt-6 space-y-6">
                <div>
                  <h3 className="font-semibold text-lg mb-2">تحديد المعلمين - {levels[selectingTeachersIndex]?.name}</h3>
                  <p className="text-sm text-muted-foreground mb-4">اختر المعلمين المتاحين لهذا المستوى</p>
                  
                  {/* Added Teachers Section */}
                  {levels[selectingTeachersIndex]?.teacherIds.length > 0 && (
                    <div className="mb-6">
                      <p className="text-sm font-medium text-muted-foreground mb-3">المعلمون المضافون</p>
                      <div className="flex flex-wrap gap-3">
                        {levels[selectingTeachersIndex]?.teacherIds.map((teacherId) => {
                          const teacher = mockTeachers.find(t => t.id === teacherId);
                          if (!teacher) return null;
                          return (
                            <div key={teacherId} className="flex flex-col items-center gap-2 group">
                              <div className="relative">
                                <Link href={`/teachers/${teacherId}`}>
                                  <Avatar 
                                    className="h-14 w-14 border-2 border-emerald-500 shadow-lg shadow-emerald-500/20 cursor-pointer hover:scale-105 transition-transform"
                                    data-testid={`added-teacher-avatar-${teacherId}`}
                                  >
                                    <AvatarImage src={teacher.image} alt={teacher.name} />
                                    <AvatarFallback className="bg-emerald-100 text-emerald-700 text-sm font-medium">
                                      {getTeacherInitials(teacherId)}
                                    </AvatarFallback>
                                  </Avatar>
                                </Link>
                                <button
                                  onClick={() => handleToggleTeacher(selectingTeachersIndex, teacherId)}
                                  className="absolute -top-1 -right-1 bg-destructive text-white rounded-full p-0.5 shadow-md hover:bg-destructive/90 transition-colors"
                                  data-testid={`button-remove-added-teacher-${teacherId}`}
                                >
                                  <X className="h-4 w-4" />
                                </button>
                              </div>
                              <span className="text-xs font-medium text-center max-w-[60px] leading-tight truncate text-emerald-600 dark:text-emerald-400">
                                {teacher.name.split(' ')[0]}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Available Teachers Section */}
                  <div>
                    <p className="text-sm font-medium text-muted-foreground mb-3">المعلمون المتاحون</p>
                    <div className="flex flex-wrap gap-4 py-2">
                      {mockTeachers.map((teacher) => {
                        const isSelected = levels[selectingTeachersIndex]?.teacherIds.includes(teacher.id) || false;
                        return (
                          <div
                            key={teacher.id}
                            className="flex flex-col items-center gap-2 group"
                            data-testid={`teacher-option-${teacher.id}`}
                          >
                            <div className={`relative transition-all duration-300 ${
                              isSelected ? "scale-110" : "hover:scale-105"
                            }`}>
                              <Link href={`/teachers/${teacher.id}`}>
                                <Avatar 
                                  className={`h-14 w-14 transition-all duration-300 cursor-pointer ${
                                    isSelected
                                      ? "ring-4 ring-emerald-500 shadow-lg shadow-emerald-500/30"
                                      : "ring-2 ring-slate-200 dark:ring-slate-700 hover:ring-slate-300 dark:hover:ring-slate-600"
                                  }`}
                                  data-testid={`avatar-teacher-${teacher.id}`}
                                >
                                  <AvatarImage src={teacher.image} alt={teacher.name} />
                                  <AvatarFallback className={`text-sm font-medium ${
                                    isSelected 
                                      ? "bg-emerald-100 text-emerald-700" 
                                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                                  }`}>
                                    {teacher.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                                  </AvatarFallback>
                                </Avatar>
                              </Link>
                              {isSelected ? (
                                <button
                                  onClick={() => handleToggleTeacher(selectingTeachersIndex, teacher.id)}
                                  className="absolute -top-1 -right-1 bg-destructive text-white rounded-full p-0.5 shadow-md hover:bg-destructive/90 transition-colors"
                                  data-testid={`button-remove-teacher-${teacher.id}`}
                                >
                                  <X className="h-4 w-4" />
                                </button>
                              ) : (
                                <button
                                  onClick={() => handleToggleTeacher(selectingTeachersIndex, teacher.id)}
                                  className="absolute -top-1 -right-1 bg-emerald-500 text-white rounded-full p-0.5 shadow-md hover:bg-emerald-600 transition-colors"
                                  data-testid={`button-add-teacher-${teacher.id}`}
                                >
                                  <Plus className="h-4 w-4" />
                                </button>
                              )}
                            </div>
                            <span className={`text-xs font-medium text-center max-w-[70px] leading-tight transition-colors ${
                              isSelected 
                                ? "text-emerald-600 dark:text-emerald-400 font-semibold" 
                                : "text-muted-foreground group-hover:text-foreground"
                            }`}>
                              {teacher.name.split(' ')[0]}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
                <div className="flex gap-2 justify-end pt-4 border-t">
                  <Button
                    onClick={() => setSelectingTeachersIndex(null)}
                    data-testid="button-close-teacher-selection"
                  >
                    تم
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </Layout>
  );
}
