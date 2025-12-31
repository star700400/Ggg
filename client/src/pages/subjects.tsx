import { useState } from "react";
import { useQuery, useQueries, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "@/components/layout/Layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { X, Plus, Users, BookOpen, ChevronLeft, MoreVertical, Edit2, Check, Loader2 } from "lucide-react";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

async function fetchSubjects() {
  const response = await fetch("/api/subjects");
  if (!response.ok) throw new Error("فشل في جلب المواد");
  return response.json();
}

async function createSubject(data: { name: string }) {
  const response = await fetch("/api/subjects", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error("فشل في إضافة المادة");
  return response.json();
}

async function updateSubject(id: string, data: { name: string }) {
  const response = await fetch(`/api/subjects/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error("فشل في تحديث المادة");
  return response.json();
}

async function deleteSubject(id: string) {
  const response = await fetch(`/api/subjects/${id}`, {
    method: "DELETE",
  });
  if (!response.ok) throw new Error("فشل في حذف المادة");
  return response.json();
}

async function createLevel(data: { levelName: string }) {
  const response = await fetch("/api/levels", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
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

async function fetchLevels() {
  const response = await fetch("/api/levels");
  if (!response.ok) throw new Error("فشل في جلب المستويات");
  return response.json();
}

async function fetchSubjectLevels(subjectId: string) {
  const response = await fetch(`/api/subjects/${subjectId}/levels`);
  if (!response.ok) throw new Error("فشل في جلب مستويات المادة");
  return response.json();
}

export default function Subjects() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const [newSubject, setNewSubject] = useState("");
  const [newSubjectLevel, setNewSubjectLevel] = useState("");
  const [newSubjectLevels, setNewSubjectLevels] = useState<string[]>([]);
  const [editingSubject, setEditingSubject] = useState<any | null>(null);
  const [editSubjectName, setEditSubjectName] = useState("");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // Fetch subjects from database
  const { data: subjectsData = [], isLoading } = useQuery({
    queryKey: ["subjects"],
    queryFn: fetchSubjects,
  });

  // Fetch levels from database
  const { data: levelsData = [] } = useQuery({
    queryKey: ["levels"],
    queryFn: fetchLevels,
  });

  interface SubjectData {
    id: string;
    name: string;
    createdAt?: string;
    updatedAt?: string;
  }
  
  const subjects: string[] = subjectsData.map((s: any) => s.name);
  const subjectsMap = new Map<string, SubjectData>(subjectsData.map((s: any) => [s.name, s]));

  // Fetch subject levels for each subject using useQueries
  const subjectLevelQueries = useQueries({
    queries: subjects.map((subject) => {
      const subjectObj = subjectsMap.get(subject);
      return {
        queryKey: ["subjectLevels", subjectObj?.id],
        queryFn: () => subjectObj ? fetchSubjectLevels(subjectObj.id) : Promise.resolve([]),
        enabled: !!subjectObj?.id,
      };
    }),
  });

  // Create a map of subject levels for easy lookup
  const subjectLevelsMap = new Map<string, any[]>();
  subjects.forEach((subject, index) => {
    subjectLevelsMap.set(subject, subjectLevelQueries[index]?.data || []);
  });

  // Create subject mutation
  const createSubjectMutation = useMutation({
    mutationFn: async (subjectName: string) => {
      const subject = await createSubject({ name: subjectName });
      
      // Create levels and link them to the subject
      for (const levelName of newSubjectLevels) {
        try {
          const level = await createLevel({ levelName });
          await createSubjectLevel(subject.id, level.id);
        } catch (error) {
          console.error("Error creating level:", error);
        }
      }
      
      return subject;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["subjects"] });
      queryClient.invalidateQueries({ queryKey: ["subjectLevels"] });
      toast({
        title: "تم بنجاح",
        description: "تمت إضافة المادة بنجاح",
      });
      setNewSubject("");
      setNewSubjectLevel("");
      setNewSubjectLevels([]);
      setIsAddModalOpen(false);
    },
    onError: (error: any) => {
      toast({
        title: "خطأ",
        description: error.message || "فشل في إضافة المادة",
        variant: "destructive",
      });
    },
  });

  // Update subject mutation
  const updateSubjectMutation = useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) => updateSubject(id, { name }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["subjects"] });
      queryClient.invalidateQueries({ queryKey: ["subjectLevels"] });
      toast({
        title: "تم بنجاح",
        description: "تم تحديث المادة بنجاح",
      });
      setEditingSubject(null);
    },
    onError: (error: any) => {
      toast({
        title: "خطأ",
        description: error.message || "فشل في تحديث المادة",
        variant: "destructive",
      });
    },
  });

  // Delete subject mutation
  const deleteSubjectMutation = useMutation({
    mutationFn: deleteSubject,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["subjects"] });
      queryClient.invalidateQueries({ queryKey: ["subjectLevels"] });
      toast({
        title: "تم بنجاح",
        description: "تم حذف المادة بنجاح",
      });
    },
    onError: (error: any) => {
      toast({
        title: "خطأ",
        description: error.message || "فشل في حذف المادة",
        variant: "destructive",
      });
    },
  });

  const handleAddLevel = () => {
    if (newSubjectLevel.trim()) {
      setNewSubjectLevels([...newSubjectLevels, newSubjectLevel.trim()]);
      setNewSubjectLevel("");
    }
  };

  const handleRemoveLevel = (index: number) => {
    setNewSubjectLevels(newSubjectLevels.filter((_, i) => i !== index));
  };

  const handleAddSubject = () => {
    if (newSubject.trim() && !subjects.includes(newSubject.trim())) {
      createSubjectMutation.mutate(newSubject.trim());
    }
  };

  const handleCloseAddModal = () => {
    setIsAddModalOpen(false);
    setNewSubject("");
    setNewSubjectLevel("");
    setNewSubjectLevels([]);
  };

  const handleRemoveSubject = (subject: string) => {
    const subjectObj = subjectsMap.get(subject);
    if (subjectObj) {
      deleteSubjectMutation.mutate(subjectObj.id);
    }
  };

  const handleStartEditSubject = (subject: string) => {
    const subjectObj = subjectsMap.get(subject);
    setEditingSubject(subjectObj);
    setEditSubjectName(subject);
  };

  const handleSaveEditSubject = (oldName: string) => {
    const subjectObj = subjectsMap.get(oldName);
    if (editSubjectName.trim() && editSubjectName !== oldName && subjectObj) {
      updateSubjectMutation.mutate({ id: subjectObj.id, name: editSubjectName.trim() });
    } else {
      setEditingSubject(null);
    }
  };

  if (isLoading) {
    return (
      <Layout title="المواد الدراسية">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout title="المواد الدراسية">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">المواد الدراسية</h1>
            <p className="text-muted-foreground mt-2">إدارة المواد والمستويات</p>
          </div>
        </div>

        {/* Subject Cards Grid */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">المواد ({subjects.length})</h2>
            <Button
              onClick={() => setIsAddModalOpen(true)}
              size="sm"
              variant="ghost"
              className="h-8 w-8 p-0"
              data-testid="button-toggle-add-subject"
            >
              <Plus className="h-5 w-5" />
            </Button>
          </div>

          {/* Add Subject Modal */}
          <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
            <DialogContent className="sm:max-w-lg" dir="rtl">
              <DialogHeader>
                <DialogTitle>إضافة مادة جديدة</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4 max-h-96 overflow-y-auto">
                <div className="space-y-2">
                  <Label htmlFor="subject-name">اسم المادة</Label>
                  <Input
                    id="subject-name"
                    value={newSubject}
                    onChange={(e) => setNewSubject(e.target.value)}
                    placeholder="أدخل اسم المادة"
                    autoFocus
                    data-testid="input-new-subject"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="subject-level">المستويات</Label>
                  <div className="flex gap-2">
                    <Input
                      id="subject-level"
                      value={newSubjectLevel}
                      onChange={(e) => setNewSubjectLevel(e.target.value)}
                      onKeyPress={(e) => {
                        if (e.key === "Enter") {
                          handleAddLevel();
                        }
                      }}
                      placeholder="مثال: الصف الأول"
                      data-testid="input-new-subject-level"
                    />
                    <Button
                      onClick={handleAddLevel}
                      variant="outline"
                      size="sm"
                      className="px-3"
                      disabled={!newSubjectLevel.trim()}
                      data-testid="button-add-level"
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                {newSubjectLevels.length > 0 && (
                  <div className="space-y-2">
                    <Label>المستويات المضافة</Label>
                    <div className="space-y-2 bg-secondary/20 p-3 rounded-lg">
                      {newSubjectLevels.map((level, index) => (
                        <div key={index} className="flex items-center justify-between bg-background p-2 rounded">
                          <span className="text-sm">{level}</span>
                          <Button
                            onClick={() => handleRemoveLevel(index)}
                            size="sm"
                            variant="ghost"
                            className="h-6 w-6 p-0"
                            data-testid={`button-remove-level-${index}`}
                          >
                            <X className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex gap-2 justify-end">
                <Button
                  variant="outline"
                  onClick={handleCloseAddModal}
                  disabled={createSubjectMutation.isPending}
                  data-testid="button-cancel-add-subject"
                >
                  إلغاء
                </Button>
                <Button
                  onClick={handleAddSubject}
                  className="gap-2"
                  disabled={!newSubject.trim() || createSubjectMutation.isPending}
                  data-testid="button-add-subject"
                >
                  {createSubjectMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Check className="h-4 w-4" />
                  )}
                  إضافة
                </Button>
              </div>
            </DialogContent>
          </Dialog>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {subjects.map((subject: string) => {
              const subjectObj = subjectsMap.get(subject);
              const levelCount = subjectLevelsMap.get(subject)?.length || 0;

              return (
                <div key={subject}>
                  <Card
                    className="border-none shadow-md bg-card/50 backdrop-blur-sm hover:shadow-lg hover:bg-card/70 transition-all h-full"
                    data-testid={`card-subject-${subject}`}
                  >
                    <CardContent className="pt-6">
                      {/* Subject Name with Menu */}
                      <div className="mb-4 flex items-center justify-between">
                        <Link href={`/subject/${encodeURIComponent(subject)}`}>
                          <div className="cursor-pointer flex-1">
                            <h3 className="font-semibold text-base line-clamp-2 hover:text-primary transition-colors">{subject}</h3>
                          </div>
                        </Link>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-8 w-8 p-0 ml-2"
                              onClick={(e) => e.preventDefault()}
                              data-testid={`button-menu-subject-${subject}`}
                            >
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={(e) => {
                                e.preventDefault();
                                handleStartEditSubject(subject);
                              }}
                              data-testid={`button-edit-subject-${subject}`}
                            >
                              <Edit2 className="h-4 w-4 ml-2" /> تعديل
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={(e) => {
                                e.preventDefault();
                                handleRemoveSubject(subject);
                              }}
                              className="text-destructive"
                              data-testid={`button-delete-subject-${subject}`}
                            >
                              <X className="h-4 w-4 ml-2" /> حذف
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>

                      {/* Stats */}
                      <div className="space-y-3">
                        <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/20">
                          <div className="flex items-center gap-2">
                            <BookOpen className="h-4 w-4 text-primary" />
                            <span className="text-sm text-muted-foreground">المستويات</span>
                          </div>
                          <span className="font-bold text-lg">{levelCount}</span>
                        </div>
                      </div>

                      {/* Action Footer */}
                      <Link href={`/subject/${encodeURIComponent(subject)}`}>
                        <div className="mt-4 flex items-center justify-end pt-4 border-t border-border/50 cursor-pointer hover:text-primary transition-colors">
                          <div className="flex items-center text-primary text-xs gap-1">
                            تفاصيل <ChevronLeft className="h-3 w-3" />
                          </div>
                        </div>
                      </Link>
                    </CardContent>
                  </Card>

                  {/* Edit Subject Modal - Only show as modal outside the card */}
                  {editingSubject === subject && (
                    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setEditingSubject(null)}>
                      <Card className="border-none shadow-lg w-96" onClick={(e) => e.stopPropagation()}>
                        <CardContent className="pt-6 space-y-4">
                          <h3 className="font-semibold text-lg">تعديل المادة</h3>
                          <Input
                            placeholder="اسم المادة"
                            value={editSubjectName}
                            onChange={(e) => setEditSubjectName(e.target.value)}
                            onKeyPress={(e) => {
                              if (e.key === "Enter") handleSaveEditSubject(subject);
                            }}
                            autoFocus
                            data-testid="input-edit-subject-name"
                          />
                          <div className="flex gap-2 justify-end">
                            <Button
                              variant="outline"
                              onClick={() => setEditingSubject(null)}
                              data-testid="button-cancel-edit-subject"
                            >
                              إلغاء
                            </Button>
                            <Button
                              onClick={() => handleSaveEditSubject(subject)}
                              className="gap-2"
                              data-testid="button-save-edit-subject"
                            >
                              <Check className="h-4 w-4" /> حفظ
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </Layout>
  );
}
