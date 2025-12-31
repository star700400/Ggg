import { useState, useRef, useEffect, useMemo } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Cropper from "react-easy-crop";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";
import { X, Check, Loader2, ZoomIn, ChevronLeft, BookOpen, Lightbulb, Microscope, Calculator, CheckCircle2, Languages, Pi, FlaskConical, Atom, Dna, History, Globe2 } from "lucide-react";
import { useLocation } from "wouter";
import type { InsertStudent } from "@shared/schema";
import { egyptianPhoneSchema } from "@shared/schema";
const iconMap = [BookOpen, Lightbulb, Microscope, Calculator, Languages, Pi, FlaskConical, Atom];

function validateEgyptianPhone(phone: string): { isValid: boolean; error?: string } {
  const result = egyptianPhoneSchema.safeParse(phone);
  if (!result.success) {
    return { isValid: false, error: result.error.errors[0].message };
  }
  return { isValid: true };
}

async function createStudentWithDetails(
  studentData: Partial<InsertStudent>,
  phones: Array<{ phoneNumber: string; type: string }>,
  discount: number,
  classId?: string,
  subjectLevels?: Record<string, any>,
  className?: string
) {
  // Create student first - only include valid student fields
  const { phone, imageUrl, siblings, ...cleanStudentData } = studentData as any;
  
  // Map imageUrl to profilePicture field for database
  const studentPayload = {
    firstName: cleanStudentData.firstName,
    secondName: cleanStudentData.secondName,
    thirdName: cleanStudentData.thirdName,
    fourthName: cleanStudentData.fourthName,
    dateOfBirth: cleanStudentData.dateOfBirth,
    gender: cleanStudentData.gender || undefined,
    profilePicture: imageUrl || null,
  };
  
  const studentResponse = await fetch("/api/students", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(studentPayload),
  });
  if (!studentResponse.ok) {
    throw new Error("فشل في إضافة الطالب");
  }
  const student = await studentResponse.json();
  
  // Add phone numbers
  for (const phone of phones) {
    try {
      await fetch(`/api/students/${student.id}/phone-numbers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phoneNumber: phone.phoneNumber,
          type: phone.type,
        }),
      });
    } catch (error) {
      console.error("Error adding phone number:", error);
    }
  }
  
  // Assign student to class and subject levels
  if (classId && subjectLevels && Object.keys(subjectLevels).length > 0 && className) {
    try {
      const response = await fetch(`/api/students/${student.id}/academic-info`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          className: className,
          subjectLevels: subjectLevels,
        }),
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(`Failed to save academic info: ${errorData.error || response.statusText}`);
      }
    } catch (error) {
      console.error("Error assigning student academic info:", error);
      throw error;
    }
  } else if (classId) {
    try {
      const response = await fetch(`/api/students/${student.id}/class`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          classId: classId,
          effectiveDate: new Date().toISOString(),
        }),
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(`Failed to save class info: ${errorData.error || response.statusText}`);
      }
    } catch (error) {
      console.error("Error assigning student to class:", error);
      throw error;
    }
  }
  
  // Add discount if greater than 0
  if (discount > 0) {
    try {
      await fetch(`/api/students/${student.id}/discount`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          discountPercentage: discount,
          effectiveDate: new Date().toISOString(),
        }),
      });
    } catch (error) {
      console.error("Error adding discount:", error);
    }
  }
  
  return student;
}

interface AddStudentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  existingStudents?: any[];
  studentToEdit?: any;
  phoneNumbersToEdit?: any[];
  studentLevelsToEdit?: any[];
  currentClassToEdit?: any;
}

export function AddStudentDialog({ 
  open, 
  onOpenChange, 
  existingStudents = [], 
  studentToEdit,
  phoneNumbersToEdit,
  studentLevelsToEdit,
  currentClassToEdit
}: AddStudentDialogProps) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const cropperRef = useRef<HTMLCanvasElement>(null);

  const [formData, setFormData] = useState<any>({
    firstName: "",
    secondName: "",
    thirdName: "",
    fourthName: "",
    phone: [],
    siblings: [],
    dateOfBirth: "",
    gender: "",
  });
  const [discount, setDiscount] = useState<number>(0);
  const [phoneInput, setPhoneInput] = useState("");
  const [phoneType, setPhoneType] = useState("الأب");
  const [phoneValidation, setPhoneValidation] = useState<{ isValid: boolean; message: string } | null>(null);
  const [phoneError, setPhoneError] = useState("");
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [rawImage, setRawImage] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [cropActive, setCropActive] = useState(false);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<any>(null);
  const [siblingSearch, setSiblingSearch] = useState("");
  const [selectedSibling, setSelectedSibling] = useState<any>(null);
  const [selectedSubject, setSelectedSubject] = useState("");
  const [selectedSubjectId, setSelectedSubjectId] = useState("");
  const [subjectLevels, setSubjectLevels] = useState<Record<string, string>>({});
  const [classes, setClasses] = useState<any[]>([]);
  const [classSubjects, setClassSubjects] = useState<any[]>([]);
  const [allLevels, setAllLevels] = useState<any[]>([]);
  const [fetchedSubjectLevels, setFetchedSubjectLevels] = useState<any[]>([]);

  // Load student data when editing
  useEffect(() => {
    if (studentToEdit && open) {
      // Set the current class if it exists
      const classGrade = currentClassToEdit?.className || "";
      
      setFormData({
        ...studentToEdit,
        phone: phoneNumbersToEdit || [],
        grade: classGrade,
      });
      
      setImagePreview(studentToEdit.profilePicture);
      
      // Reset subject levels - they'll be mapped after classSubjects load
      setSelectedSubject("");
      setSelectedSubjectId("");
      setSubjectLevels({});
    } else if (!studentToEdit && open) {
      resetForm();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studentToEdit, open]);

  // Map student levels to subjectLevels after classSubjects are loaded
  useEffect(() => {
    if (studentToEdit && studentLevelsToEdit && studentLevelsToEdit.length > 0 && classSubjects.length > 0 && allLevels.length > 0) {
      const mappedLevels: Record<string, string> = {};
      studentLevelsToEdit.forEach((sl: any) => {
        const subject = classSubjects.find(cs => cs.subjectId === sl.subjectId);
        const level = allLevels.find(l => l.id === sl.levelId);
        if (subject && level) {
          mappedLevels[subject.subjectName] = level.levelName;
        }
      });
      
      if (Object.keys(mappedLevels).length > 0) {
        setSubjectLevels(mappedLevels);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [classSubjects, allLevels, studentLevelsToEdit]);

  const studentsToSearch = existingStudents && existingStudents.length > 0 ? existingStudents : [];

  // Fetch classes and levels from database
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [classesRes, levelsRes] = await Promise.all([
          fetch("/api/classes"),
          fetch("/api/levels")
        ]);
        
        if (classesRes.ok) {
          const classesData = await classesRes.json();
          setClasses(classesData);
        }
        
        if (levelsRes.ok) {
          const levelsData = await levelsRes.json();
          setAllLevels(levelsData);
        }
      } catch (error) {
        console.error("Error fetching data:", error);
      }
    };
    
    if (open) {
      fetchData();
    }
  }, [open]);

  // Build dynamic classOptions from fetched classes
  const classOptions = useMemo(() => {
    return classes.map((classItem, index) => ({
      value: classItem.name,
      label: classItem.name,
      icon: iconMap[index % iconMap.length],
    }));
  }, [classes]);

  // Fetch subjects for the selected class
  useEffect(() => {
    const fetchClassSubjects = async () => {
      if (!formData.grade || classes.length === 0) {
        setClassSubjects([]);
        return;
      }
      
      try {
        // Find the class ID that matches the selected grade name
        const selectedClass = classes.find((c: any) => c.name === formData.grade);
        if (!selectedClass) {
          setClassSubjects([]);
          return;
        }

        const response = await fetch(`/api/classes/${selectedClass.id}/subjects`);
        if (response.ok) {
          const data = await response.json();
          setClassSubjects(data);
        }
      } catch (error) {
        console.error("Error fetching class subjects:", error);
        setClassSubjects([]);
      }
    };
    
    fetchClassSubjects();
  }, [formData.grade, classes]);

  // Build dynamic subjectOptions from fetched subjects
  const subjectOptions = useMemo(() => {
    const uniqueSubjects = new Map<string, any>();
    classSubjects.forEach((subject: any, index: number) => {
      if (!uniqueSubjects.has(subject.subjectName)) {
        uniqueSubjects.set(subject.subjectName, {
          value: subject.subjectName,
          label: subject.subjectName,
          icon: iconMap[index % iconMap.length],
          id: subject.id,
          subjectId: subject.subjectId,
        });
      }
    });
    return Array.from(uniqueSubjects.values());
  }, [classSubjects]);

  // Fetch levels for the selected subject from database
  useEffect(() => {
    const fetchSubjectLevels = async () => {
      if (!selectedSubjectId) {
        setFetchedSubjectLevels([]);
        return;
      }
      
      try {
        const response = await fetch(`/api/subjects/${selectedSubjectId}/levels`);
        if (response.ok) {
          const data = await response.json();
          setFetchedSubjectLevels(data);
        }
      } catch (error) {
        console.error("Error fetching subject levels:", error);
        setFetchedSubjectLevels([]);
      }
    };
    
    fetchSubjectLevels();
  }, [selectedSubjectId]);

  // Get available levels for the selected subject from database
  const subjectAvailableLevels = useMemo(() => {
    return fetchedSubjectLevels.map((sl: any) => sl.levelName || "").filter(Boolean);
  }, [fetchedSubjectLevels]);

  const searchedSiblings = useMemo(() => {
    if (!siblingSearch.trim()) return [];

    const searchLower = siblingSearch.toLowerCase();
    return studentsToSearch.filter((student: any) => {
      if (formData.siblings?.includes(student.id)) return false;
      
      return (
        student.firstName?.toLowerCase().includes(searchLower) ||
        student.secondName?.toLowerCase().includes(searchLower) ||
        student.thirdName?.toLowerCase().includes(searchLower) ||
        student.fourthName?.toLowerCase().includes(searchLower)
      );
    });
  }, [siblingSearch, formData.siblings, studentsToSearch]);

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const phones = data.phone || [];
      const selectedClass = classes.find((c: any) => c.name === data.grade);
      const classId = selectedClass?.id;
      return await createStudentWithDetails(data, phones, discount, classId, subjectLevels, data.grade);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["students"] });
      queryClient.invalidateQueries({ queryKey: ["student"] });
      onOpenChange(false);
      resetForm();
      setDiscount(0);
      toast({
        title: "تم بنجاح",
        description: "تمت إضافة الطالب بنجاح",
      });
    },
    onError: (error: any) => {
      toast({
        title: "خطأ",
        description: error.message || "حدث خطأ أثناء إضافة الطالب",
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: any) => {
      if (!studentToEdit?.id) throw new Error("Student ID not found");
      
      const phones = data.phone || [];
      const selectedClass = classes.find((c: any) => c.name === data.grade);
      const classId = selectedClass?.id;
      
      // Update student basic info
      const studentPayload = {
        firstName: data.firstName,
        secondName: data.secondName,
        thirdName: data.thirdName,
        fourthName: data.fourthName,
        dateOfBirth: data.dateOfBirth,
        gender: data.gender || undefined,
        profilePicture: data.imageUrl || null,
      };
      
      const updateResponse = await fetch(`/api/students/${studentToEdit.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(studentPayload),
      });
      
      if (!updateResponse.ok) {
        throw new Error("Failed to update student");
      }
      
      // Update phone numbers
      for (const phone of phones) {
        if (!phone.id) {
          await fetch(`/api/students/${studentToEdit.id}/phone-numbers`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ phoneNumber: phone.phoneNumber, type: phone.type }),
          });
        }
      }
      
      // Update academic info if class or subjects changed
      if (classId && subjectLevels && Object.keys(subjectLevels).length > 0) {
        try {
          await fetch(`/api/students/${studentToEdit.id}/academic-info`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ className: data.grade, subjectLevels }),
          });
        } catch (error) {
          console.error("Error updating academic info:", error);
        }
      }
      
      return updateResponse.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["students"] });
      queryClient.invalidateQueries({ queryKey: ["student", studentToEdit?.id] });
      queryClient.invalidateQueries({ queryKey: ["studentLevels"] });
      onOpenChange(false);
      resetForm();
      setDiscount(0);
      toast({
        title: "تم بنجاح",
        description: "تم تحديث بيانات الطالب بنجاح",
      });
    },
    onError: (error: any) => {
      toast({
        title: "خطأ",
        description: error.message || "حدث خطأ أثناء تحديث الطالب",
        variant: "destructive",
      });
    },
  });

  const resetForm = () => {
    setFormData({
      firstName: "",
      secondName: "",
      thirdName: "",
      fourthName: "",
      phone: [],
      grade: "",
      status: "active",
      gender: "",
      siblings: [],
    });
    setPhoneInput("");
    setPhoneType("الأب");
    setPhoneValidation(null);
    setPhoneError("");
    setImagePreview(null);
    setRawImage(null);
    setCropActive(false);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setSelectedSubject("");
    setSelectedSubjectId("");
    setSubjectLevels({});
    setDiscount(0);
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
    const phoneExists = formData.phone?.some((p: any) => p.phoneNumber === phoneInput);
    if (phoneExists) {
      setPhoneError("هذا الرقم موجود بالفعل");
      return;
    }
    setFormData({
      ...formData,
      phone: [...(formData.phone || []), { phoneNumber: phoneInput, type: phoneType }],
    });
    setPhoneInput("");
    setPhoneType("الأب");
    setPhoneValidation(null);
    setPhoneError("");
  };

  const handleRemovePhone = (index: number) => {
    setFormData({
      ...formData,
      phone: formData.phone?.filter((_: any, i: number) => i !== index),
    });
  };

  const handleImageUpload = (file: File) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      setRawImage(result);
      setCropActive(true);
      setCrop({ x: 0, y: 0 });
      setZoom(1);
    };
    reader.readAsDataURL(file);
  };

  const onCropComplete = (_croppedArea: any, croppedAreaPixels: any) => {
    setCroppedAreaPixels(croppedAreaPixels);
  };

  const applyCrop = async () => {
    if (!rawImage || !croppedAreaPixels) return;

    const image = new Image();
    image.src = rawImage;
    image.onload = () => {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      canvas.width = croppedAreaPixels.width;
      canvas.height = croppedAreaPixels.height;

      ctx.drawImage(
        image,
        croppedAreaPixels.x,
        croppedAreaPixels.y,
        croppedAreaPixels.width,
        croppedAreaPixels.height,
        0,
        0,
        croppedAreaPixels.width,
        croppedAreaPixels.height
      );

      const croppedImage = canvas.toDataURL("image/jpeg");
      setImagePreview(croppedImage);
      setFormData({ ...formData, imageUrl: croppedImage });
      setCropActive(false);
      setRawImage(null);
    };
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.firstName || !formData.secondName || !formData.thirdName || !formData.fourthName || !formData.grade || !formData.gender || !formData.dateOfBirth) {
      toast({
        title: "خطأ",
        description: "يرجى ملء جميع الحقول المطلوبة",
        variant: "destructive",
      });
      return;
    }
    
    if (studentToEdit) {
      updateMutation.mutate(formData as InsertStudent);
    } else {
      createMutation.mutate(formData as InsertStudent);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={cropActive ? "sm:max-w-[900px] max-h-[90vh]" : "sm:max-w-[900px] max-h-[90vh]"}>
        <DialogHeader className="text-center">
          <DialogTitle className="text-center">
            {studentToEdit ? "تعديل بيانات الطالب" : "إضافة طالب جديد"}
          </DialogTitle>
          <DialogDescription className="text-center">
            {studentToEdit ? "تعديل بيانات الطالب الحالي" : "أدخل بيانات الطالب الجديد"}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="py-4">
            {cropActive && rawImage ? (
              <div className="space-y-3 max-h-[calc(90vh-160px)] overflow-y-auto">
                <div className="flex justify-center">
                  <div className="relative w-64 h-64 bg-black rounded-full overflow-hidden flex items-center justify-center">
                    <Cropper
                      image={rawImage}
                      crop={crop}
                      zoom={zoom}
                      aspect={1}
                      cropShape="round"
                      showGrid={false}
                      onCropChange={setCrop}
                      onCropComplete={onCropComplete}
                      onZoomChange={setZoom}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <ZoomIn className="h-4 w-4" /> التكبير/التصغير
                  </Label>
                  <Slider
                    value={[zoom]}
                    onValueChange={(value) => setZoom(value[0])}
                    min={1}
                    max={3}
                    step={0.1}
                    className="w-full"
                    data-testid="slider-zoom"
                  />
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setCropActive(false);
                        setRawImage(null);
                      }}
                      className="flex-1"
                      data-testid="button-cancel-crop"
                    >
                      إلغاء
                    </Button>
                    <Button
                      type="button"
                      onClick={applyCrop}
                      className="flex-1"
                      data-testid="button-apply-crop"
                    >
                      تطبيق القص
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-6">
                <div className="col-span-2 space-y-6 pr-4 max-h-[calc(90vh-160px)] overflow-y-auto">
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
                        data-testid="input-student-first-name"
                      />
                    </div>
                    <div>
                      <Input
                        id="secondName"
                        value={formData.secondName}
                        onChange={(e) => setFormData({ ...formData, secondName: e.target.value })}
                        placeholder="الاسم الثاني *"
                        data-testid="input-student-second-name"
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
                        data-testid="input-student-third-name"
                      />
                    </div>
                    <div>
                      <Input
                        id="fourthName"
                        value={formData.fourthName}
                        onChange={(e) => setFormData({ ...formData, fourthName: e.target.value })}
                        placeholder="الاسم الرابع *"
                        data-testid="input-student-fourth-name"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Select value={formData.gender || ""} onValueChange={(v) => setFormData({ ...formData, gender: v })}>
                        <SelectTrigger data-testid="select-student-gender">
                          <SelectValue placeholder="اختر الجنس *" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="male">ذكر</SelectItem>
                          <SelectItem value="female">أنثى</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="relative">
                      {!formData.dateOfBirth && (
                        <div className="absolute inset-0 flex items-center px-3 text-muted-foreground pointer-events-none">
                          اختر تاريخ الميلاد *
                        </div>
                      )}
                      <Input
                        id="dateOfBirth"
                        type="date"
                        value={formData.dateOfBirth || ""}
                        onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                        data-testid="input-student-date-of-birth"
                        className={formData.dateOfBirth ? "" : "text-transparent"}
                      />
                    </div>
                  </div>
                  </div>
                  <Separator />

                  {/* Family Section */}
                  <div className="space-y-4">
                    <h3 className="font-semibold text-foreground">العائلة</h3>
                    <div className="space-y-3">
                      <Input
                        id="siblingSearch"
                        value={siblingSearch}
                        onChange={(e) => setSiblingSearch(e.target.value)}
                        placeholder="اكتب اسم الأخ أو الأخت..."
                        data-testid="input-sibling-search"
                      />
                      
                      {searchedSiblings.length > 0 && (
                        <div className="space-y-3">
                          <div className="flex flex-wrap gap-4">
                            {searchedSiblings.map((student: any) => (
                              <div key={student.id} className="flex flex-col items-center gap-2">
                                <div className="relative">
                                  <Avatar className="h-20 w-20 cursor-pointer hover:opacity-80 transition-opacity" onClick={() => setSelectedSibling(student)}>
                                    <AvatarImage src={student.imageUrl} alt={`${student.firstName} ${student.secondName}`} />
                                    <AvatarFallback className="text-sm font-semibold">{student.firstName?.charAt(0)}{student.secondName?.charAt(0)}</AvatarFallback>
                                  </Avatar>
                                  <div className="absolute bottom-0 right-0 flex gap-1">
                                    <Button
                                      type="button"
                                      size="icon"
                                      variant="outline"
                                      className="h-6 w-6 rounded-full p-0 bg-white shadow-sm"
                                      onClick={() => {
                                        setFormData({
                                          ...formData,
                                          siblings: [...(formData.siblings || []), student.id]
                                        });
                                        setSiblingSearch("");
                                      }}
                                      data-testid={`button-commit-sibling-${student.id}`}
                                      title="إضافة كأخ/أخت"
                                    >
                                      <Check className="h-3 w-3" />
                                    </Button>
                                    <Button
                                      type="button"
                                      size="icon"
                                      variant="outline"
                                      className="h-6 w-6 rounded-full p-0 bg-white shadow-sm"
                                      onClick={() => {
                                        setSiblingSearch("");
                                      }}
                                      data-testid={`button-ignore-sibling-${student.id}`}
                                      title="تجاهل"
                                    >
                                      <X className="h-3 w-3" />
                                    </Button>
                                  </div>
                                </div>
                                <p className="text-xs text-center font-medium leading-tight max-w-16">{student.firstName}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {siblingSearch && searchedSiblings.length === 0 && (
                        <p className="text-xs text-muted-foreground text-center py-3">لا توجد نتائج مطابقة</p>
                      )}

                      {formData.siblings && formData.siblings.length > 0 && (
                        <div className="space-y-2 border-t pt-3">
                          <p className="text-sm font-medium">الأخوات/الأخوة المضافين</p>
                          <div className="flex flex-wrap gap-3">
                            {formData.siblings.map((siblingId: any) => {
                              const sibling = studentsToSearch.find(s => s.id === siblingId);
                              return (
                                <div key={siblingId} className="flex flex-col items-center gap-2">
                                  <div className="relative">
                                    <Avatar className="h-20 w-20 border-2 border-emerald-500 cursor-pointer hover:opacity-80 transition-opacity" onClick={() => setSelectedSibling(sibling)}>
                                      <AvatarImage src={sibling?.imageUrl} alt={`${sibling?.firstName} ${sibling?.secondName}`} />
                                      <AvatarFallback className="text-sm font-semibold">{sibling?.firstName?.charAt(0)}{sibling?.secondName?.charAt(0)}</AvatarFallback>
                                    </Avatar>
                                    <Button
                                      type="button"
                                      size="icon"
                                      variant="outline"
                                      className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 bg-white shadow-sm"
                                      onClick={() => setFormData({
                                        ...formData,
                                        siblings: formData.siblings?.filter((id: any) => id !== siblingId)
                                      })}
                                      data-testid={`button-remove-sibling-${siblingId}`}
                                      title="إزالة"
                                    >
                                      <X className="h-2 w-2" />
                                    </Button>
                                  </div>
                                  <p className="text-xs text-center font-medium leading-tight max-w-16">{sibling?.firstName}</p>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                  <Separator />

                  {/* Contact Section */}
                  <div className="space-y-4">
                    <h3 className="font-semibold text-foreground">التواصل</h3>
                    <div className="flex gap-2 items-start">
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
                          placeholder="أدخل رقم الهاتف - مثال: 01012345678"
                          data-testid="input-student-phone"
                          className={phoneInput && phoneValidation ? (phoneValidation.isValid ? "border-emerald-500" : "border-destructive") : ""}
                        />
                        {phoneInput && phoneValidation && (
                          <p className={`text-xs mt-1 ${phoneValidation.isValid ? "text-emerald-600" : "text-destructive"}`} data-testid="phone-validation-feedback">
                            {phoneValidation.message}
                          </p>
                        )}
                      </div>
                      <div className="w-32">
                        <Select value={phoneType} onValueChange={setPhoneType}>
                          <SelectTrigger data-testid="select-phone-type">
                            <SelectValue placeholder="اختر النوع" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="الأب">الأب</SelectItem>
                            <SelectItem value="الأم">الأم</SelectItem>
                            <SelectItem value="الأخ">الأخ</SelectItem>
                            <SelectItem value="الأخت">الأخت</SelectItem>
                            <SelectItem value="الجد">الجد</SelectItem>
                            <SelectItem value="الجدة">الجدة</SelectItem>
                            <SelectItem value="الخال">الخال</SelectItem>
                            <SelectItem value="الخالة">الخالة</SelectItem>
                            <SelectItem value="العم">العم</SelectItem>
                            <SelectItem value="العمة">العمة</SelectItem>
                            <SelectItem value="آخر">آخر</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <Button
                        type="button"
                        onClick={handleAddPhone}
                        className="gap-2"
                        data-testid="button-add-phone"
                        disabled={!!(phoneInput && !phoneValidation?.isValid)}
                      >
                        <Check className="h-4 w-4" /> إضافة
                      </Button>
                    </div>
                    {phoneError && (
                      <p className="text-sm text-destructive" data-testid="error-phone">
                        {phoneError}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-2">
                      {formData.phone && formData.phone.length > 0 ? (
                        formData.phone.map((phone: any, index: number) => (
                          <div
                            key={index}
                            className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200"
                            data-testid={`phone-item-${index}`}
                          >
                            <div className="flex flex-col items-start">
                              <span className="text-xs font-medium text-emerald-700">{phone.phoneNumber}</span>
                              <span className="text-[10px] text-emerald-600">{phone.type}</span>
                            </div>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-4 w-4 p-0 hover:bg-emerald-100 ml-auto"
                              onClick={() => handleRemovePhone(index)}
                              data-testid={`button-remove-phone-${index}`}
                            >
                              <X className="h-3 w-3 text-emerald-600" />
                            </Button>
                          </div>
                        ))
                      ) : null}
                    </div>
                  </div>
                  <Separator />

                  {/* Financial Section */}
                  <div className="space-y-4">
                    <h3 className="font-semibold text-foreground">المعلومات المالية</h3>
                    <div className="space-y-2">
                      <Label htmlFor="discount">الخصم (%) - اختياري</Label>
                      <div className="flex items-center gap-3">
                        <Input
                          id="discount"
                          type="number"
                          min="0"
                          max="100"
                          value={discount}
                          onChange={(e) => setDiscount(Math.max(0, Math.min(100, parseInt(e.target.value) || 0)))}
                          placeholder="أدخل نسبة الخصم"
                          data-testid="input-student-discount"
                        />
                        <span className="text-sm font-medium text-muted-foreground w-12">
                          {discount}%
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">الخصم سيتم تطبيقه على الرسم الشهري من اليوم</p>
                    </div>
                  </div>
                  <Separator />

                  {/* Academic Section */}
                  <div className="space-y-4">
                    <h3 className="font-semibold text-foreground">المعلومات الدراسية</h3>
                    <div className="space-y-3">
                      <Label htmlFor="grade">اختر الصف *</Label>
                      <div className="flex overflow-x-auto gap-4 py-3 px-2 scrollbar-thin scrollbar-thumb-muted-foreground/20 scrollbar-track-transparent">
                        {classOptions.map((classOption) => {
                          const Icon = classOption.icon;
                          const isSelected = formData.grade === classOption.value;
                          return (
                            <button
                              key={classOption.value}
                              type="button"
                              onClick={() => {
                                const isAlreadySelected = formData.grade === classOption.value;
                                setFormData({ ...formData, grade: isAlreadySelected ? "" : classOption.value });
                                setSelectedSubject("");
                                setSubjectLevels({});
                              }}
                              data-testid={`button-select-grade-${classOption.value}`}
                              className="flex flex-col items-center gap-2 group flex-shrink-0"
                            >
                              <div className={`relative w-16 h-16 rounded-full flex items-center justify-center transition-all duration-300 ${
                                isSelected
                                  ? "bg-gradient-to-br from-emerald-400 to-emerald-600 shadow-lg shadow-emerald-500/30 scale-110"
                                  : "bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-700 dark:to-slate-800 hover:from-slate-200 hover:to-slate-300 dark:hover:from-slate-600 dark:hover:to-slate-700 hover:scale-105"
                              }`}>
                                <Icon className={`h-7 w-7 transition-colors ${isSelected ? "text-white" : "text-slate-600 dark:text-slate-300 group-hover:text-slate-800 dark:group-hover:text-white"}`} />
                                {isSelected && (
                                  <div className="absolute -top-1 -right-1 bg-white dark:bg-slate-900 rounded-full p-0.5 shadow-md">
                                    <CheckCircle2 className="h-5 w-5 text-emerald-500 fill-emerald-500" />
                                  </div>
                                )}
                              </div>
                              <span className={`text-xs font-medium text-center transition-colors max-w-[70px] leading-tight ${
                                isSelected 
                                  ? "text-emerald-600 dark:text-emerald-400 font-semibold" 
                                  : "text-muted-foreground group-hover:text-foreground"
                              }`}>
                                {classOption.label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    
                    {formData.grade && (
                      <>
                        <div className="space-y-3">
                          <Label htmlFor="subject">اختر المادة وحدد المستوى</Label>
                          <div className="flex overflow-x-auto gap-4 py-3 px-2 scrollbar-thin scrollbar-thumb-muted-foreground/20 scrollbar-track-transparent">
                            {subjectOptions.map((subjectOption) => {
                              const Icon = subjectOption.icon;
                              const isSelected = selectedSubject === subjectOption.value;
                              const hasLevel = !!subjectLevels[subjectOption.value];
                              const levelValue = subjectLevels[subjectOption.value];
                              return (
                                <button
                                  key={subjectOption.value}
                                  type="button"
                                  onClick={() => {
                                    if (isSelected) {
                                      setSelectedSubject("");
                                      setSelectedSubjectId("");
                                    } else {
                                      setSelectedSubject(subjectOption.value);
                                      setSelectedSubjectId(subjectOption.subjectId);
                                    }
                                  }}
                                  data-testid={`button-select-subject-${subjectOption.value}`}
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
                                    {subjectOption.label}
                                    {hasLevel && <div className="text-[10px] text-emerald-500 mt-0.5">{levelValue}</div>}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {selectedSubject && subjectAvailableLevels.length > 0 && (
                          <div className="space-y-3 p-3 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800">
                            <div className="flex items-center gap-2">
                              <Label htmlFor="level" className="text-blue-700 dark:text-blue-300">
                                اختر مستوى الطالب في {selectedSubject}
                              </Label>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              {subjectAvailableLevels.map((level) => {
                                const isLevelSelected = subjectLevels[selectedSubject] === level;
                                return (
                                  <button
                                    key={level}
                                    type="button"
                                    onClick={() => {
                                      setSubjectLevels(prev => ({
                                        ...prev,
                                        [selectedSubject]: level
                                      }));
                                      setSelectedSubject("");
                                    }}
                                    data-testid={`button-select-level-${level}`}
                                    className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                                      isLevelSelected
                                        ? "bg-emerald-500 text-white shadow-md"
                                        : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700"
                                    }`}
                                  >
                                    {level}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
                
                {/* Right Column - Image */}
                <div className="col-span-1 flex flex-col items-center justify-start">
                  <h3 className="font-semibold text-foreground mb-4">الصورة الشخصية</h3>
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
            )}
          </div>
          {!cropActive && (
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                إلغاء
              </Button>
              <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending} data-testid="button-submit-student">
                {(createMutation.isPending || updateMutation.isPending) && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}
                إضافة الطالب
              </Button>
            </DialogFooter>
          )}
        </form>
      </DialogContent>

      <Dialog open={!!selectedSibling} onOpenChange={(open) => !open && setSelectedSibling(null)}>
        <DialogContent className="sm:max-w-[400px]">
          {selectedSibling && (
            <>
              <div className="flex flex-col items-center gap-4 py-4">
                <Avatar className="h-24 w-24">
                  <AvatarImage src={selectedSibling.imageUrl} alt={`${selectedSibling.firstName} ${selectedSibling.secondName}`} />
                  <AvatarFallback className="text-sm font-semibold">{selectedSibling.firstName?.charAt(0)}{selectedSibling.secondName?.charAt(0)}</AvatarFallback>
                </Avatar>
                <div className="w-full space-y-2 text-center">
                  <p className="text-sm text-muted-foreground">{selectedSibling.firstName} {selectedSibling.secondName} {selectedSibling.thirdName} {selectedSibling.fourthName}</p>
                  <p className="text-sm text-muted-foreground">{selectedSibling.grade}</p>
                </div>
              </div>
              <DialogFooter>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setSelectedSibling(null)}
                  data-testid="button-close-student-modal"
                >
                  إغلاق
                </Button>
                <Button 
                  type="button"
                  onClick={() => {
                    navigate(`/student/${selectedSibling.id}`);
                    setSelectedSibling(null);
                  }}
                  data-testid="button-view-student-profile"
                >
                  عرض الملف الشخصي
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </Dialog>
  );
}
