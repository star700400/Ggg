import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import Layout from "@/components/layout/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { t } from "@/lib/i18n";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Users, Clock, MapPin, User, MoreVertical, Edit, Trash2, Eye, Calendar } from "lucide-react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function Classes() {
  const [, setLocation] = useLocation();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({ name: "", capacity: "" });
  const [classes, setClasses] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchClasses();
  }, []);

  const fetchClasses = async () => {
    try {
      setIsLoading(true);
      const response = await fetch("/api/classes");
      if (!response.ok) throw new Error("فشل في جلب الفصول");
      const data = await response.json();
      setClasses(data);
    } catch (error) {
      console.error("Error fetching classes:", error);
      toast.error("فشل في جلب الفصول");
      setClasses([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast.error("الرجاء إدخال اسم الفصل");
      return;
    }

    try {
      setIsSubmitting(true);
      const response = await fetch("/api/classes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.name,
          capacity: formData.capacity ? parseInt(formData.capacity) : null,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "فشل في إنشاء الفصل");
      }

      toast.success("تم إنشاء الفصل بنجاح");
      setFormData({ name: "", capacity: "" });
      setIsDialogOpen(false);
      await fetchClasses();
    } catch (error) {
      console.error("Error adding class:", error);
      toast.error(error instanceof Error ? error.message : "فشل في إنشاء الفصل");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  return (
    <Layout title={t("classesManagement")}>
      <div className="flex items-center justify-between mb-6">
        <div>
          <p className="text-muted-foreground text-sm">إدارة جميع الفصول والأقسام</p>
        </div>
        <Button
          className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
          onClick={() => setIsDialogOpen(true)}
          data-testid="button-add-class"
          disabled={isLoading}
        >
          <Plus className="h-4 w-4" /> {t("addClass")}
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isLoading ? (
          <div className="col-span-full flex items-center justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          classes.map((classItem: any) => (
            <Card
              key={classItem.id}
              className="border-none shadow-md hover:shadow-lg transition-shadow duration-300 group overflow-hidden"
            >
            <CardHeader className="pb-3 relative overflow-hidden bg-gradient-to-br from-primary/10 to-primary/5">
              <div className="absolute -top-10 -right-10 w-32 h-32 bg-primary/5 rounded-full blur-2xl" />
              <div className="flex items-start justify-between relative z-10">
                <div>
                  <div className="flex items-baseline gap-2">
                    <CardTitle className="text-xl font-semibold">{classItem.name}</CardTitle>
                  </div>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      className="h-8 w-8 p-0"
                      data-testid={`button-menu-class-${classItem.id}`}
                    >
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" className="w-[160px]">
                    <DropdownMenuLabel>{t("actions")}</DropdownMenuLabel>
                    <DropdownMenuItem className="gap-2">
                      <Eye className="h-4 w-4" /> عرض الفصل
                    </DropdownMenuItem>
                    <DropdownMenuItem className="gap-2">
                      <Edit className="h-4 w-4" /> {t("editDetails")}
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem className="gap-2 text-destructive">
                      <Trash2 className="h-4 w-4" /> حذف الفصل
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              {/* Class Info */}
              <div className="space-y-3">
                <div className="flex items-center gap-3 text-sm">
                  <Users className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                  <span className="text-muted-foreground">السعة: {classItem.capacity || "غير محدد"} طالب</span>
                </div>
              </div>

              {/* Action Button */}
              <Button
                variant="outline"
                className="w-full mt-4 border-primary/20 text-primary hover:bg-primary/5 hover:text-primary"
                onClick={() => setLocation(`/classes/${classItem.id}`)}
              >
                عرض تفاصيل الفصل
              </Button>
            </CardContent>
            </Card>
            ))
          )}
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>{t("addClass")}</DialogTitle>
            <DialogDescription>إضافة فصل دراسي جديد</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddClass} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">اسم الفصل</Label>
              <Input
                id="name"
                name="name"
                placeholder="مثال: الصف التاسع أ"
                value={formData.name}
                onChange={handleInputChange}
                data-testid="input-class-name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="capacity">السعة (عدد الطلاب)</Label>
              <Input
                id="capacity"
                name="capacity"
                type="number"
                placeholder="50"
                value={formData.capacity}
                onChange={handleInputChange}
                data-testid="input-class-capacity"
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsDialogOpen(false)}
                data-testid="button-cancel-add-class"
              >
                إلغاء
              </Button>
              <Button
                type="submit"
                className="bg-primary text-primary-foreground hover:bg-primary/90"
                data-testid="button-submit-add-class"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    جاري الحفظ...
                  </>
                ) : (
                  "إضافة الفصل"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
