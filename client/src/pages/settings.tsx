import Layout from "@/components/layout/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Calendar, DollarSign } from "lucide-react";
import { useState, useEffect, useMemo } from "react";
import { useToast } from "@/hooks/use-toast";
import { formatEGP } from "@/lib/currency";

function generateMonthlyFees(studentCount: number) {
  const businessStartDate = localStorage.getItem("businessStartDate");
  const globalMonthlyFee = localStorage.getItem("globalMonthlyFee");
  
  if (!businessStartDate || !globalMonthlyFee) {
    return [];
  }

  const startDate = new Date(businessStartDate);
  const currentDate = new Date();
  const months: Array<{ date: string; month: string; year: number; feePerStudent: number; totalFee: number }> = [];

  let current = new Date(startDate);
  while (current <= currentDate) {
    const month = current.toLocaleString("ar-EG", { month: "long", year: "numeric" });
    const feePerStudent = parseInt(globalMonthlyFee);
    const totalFee = feePerStudent * studentCount;
    
    months.push({
      date: current.toISOString().slice(0, 7),
      month,
      year: current.getFullYear(),
      feePerStudent,
      totalFee,
    });

    current.setMonth(current.getMonth() + 1);
  }

  return months;
}

export default function Settings() {
  const [businessStartDate, setBusinessStartDate] = useState("");
  const [globalMonthlyFee, setGlobalMonthlyFee] = useState("");
  const [globalMonthlyFeeInput, setGlobalMonthlyFeeInput] = useState("");
  const [studentCount, setStudentCount] = useState(0);
  const { toast } = useToast();
  const monthlyFees = useMemo(() => generateMonthlyFees(studentCount), [studentCount]);
  const totalExpectedFees = useMemo(() => monthlyFees.reduce((sum, m) => sum + m.totalFee, 0), [monthlyFees]);

  useEffect(() => {
    const fetchData = async () => {
      const savedDate = localStorage.getItem("businessStartDate");
      if (savedDate) {
        setBusinessStartDate(savedDate);
      }
      const savedFee = localStorage.getItem("globalMonthlyFee");
      if (savedFee) {
        setGlobalMonthlyFee(savedFee);
        setGlobalMonthlyFeeInput(savedFee);
      }
      
      try {
        const response = await fetch("/api/students");
        if (response.ok) {
          const data = await response.json();
          setStudentCount(data.length);
        }
      } catch (error) {
        console.error("Error fetching student count:", error);
      }
    };
    
    fetchData();
  }, []);

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const date = e.target.value;
    setBusinessStartDate(date);
    localStorage.setItem("businessStartDate", date);
  };

  const handleSaveGlobalFee = () => {
    const fee = parseInt(globalMonthlyFeeInput) || 0;
    setGlobalMonthlyFee(globalMonthlyFeeInput);
    localStorage.setItem("globalMonthlyFee", globalMonthlyFeeInput);
    toast({
      title: "تم بنجاح",
      description: `تم تعيين الرسم الشهري العام إلى ${formatEGP(fee)}`,
    });
  };

  return (
    <Layout title="الإعدادات">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold mb-2">الإعدادات</h1>
          <p className="text-muted-foreground">إدارة الإعدادات</p>
        </div>

        {/* Business Settings */}
        <Card className="border-none shadow-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" /> إعدادات المؤسسة
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium">تاريخ بدء المؤسسة</label>
              <Input 
                type="date" 
                value={businessStartDate}
                onChange={handleDateChange}
                className="mt-2"
                data-testid="input-business-start-date"
              />
            </div>
          </CardContent>
        </Card>

        {/* Global Monthly Fees Settings */}
        <Card className="border-none shadow-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <DollarSign className="h-5 w-5" /> الرسم الشهري العام
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium">تحديد الرسم الشهري لجميع الطلاب (جنيه مصري)</label>
              <div className="flex gap-2 mt-2 items-end">
                <div className="flex-1">
                  <Input 
                    type="number" 
                    min="0"
                    value={globalMonthlyFeeInput}
                    onChange={(e) => setGlobalMonthlyFeeInput(e.target.value)}
                    placeholder="أدخل المبلغ"
                    data-testid="input-global-monthly-fee"
                  />
                </div>
                <Button 
                  onClick={handleSaveGlobalFee}
                  data-testid="button-save-global-fee"
                >
                  حفظ
                </Button>
              </div>
              {globalMonthlyFee && (
                <p className="text-sm text-muted-foreground mt-3">
                  الرسم الحالي: <span className="font-semibold text-foreground">{formatEGP(parseInt(globalMonthlyFee))}</span>
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Monthly Fees Overview */}
        <Card className="border-none shadow-md">
          <CardHeader>
            <CardTitle>الرسوم الشهرية</CardTitle>
          </CardHeader>
          <CardContent>
            {monthlyFees.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                يرجى تحديد تاريخ بدء المؤسسة والرسم الشهري العام أعلاه
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                  <div className="bg-secondary/50 rounded-lg p-4">
                    <p className="text-sm text-muted-foreground mb-1">عدد الطلاب</p>
                    <p className="text-2xl font-semibold">{studentCount}</p>
                  </div>
                  <div className="bg-secondary/50 rounded-lg p-4">
                    <p className="text-sm text-muted-foreground mb-1">عدد الأشهر</p>
                    <p className="text-2xl font-semibold">{monthlyFees.length}</p>
                  </div>
                  <div className="bg-secondary/50 rounded-lg p-4">
                    <p className="text-sm text-muted-foreground mb-1">إجمالي الرسوم المتوقعة</p>
                    <p className="text-2xl font-semibold">{formatEGP(totalExpectedFees)}</p>
                  </div>
                </div>
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead>الشهر</TableHead>
                      <TableHead>الرسم للطالب الواحد</TableHead>
                      <TableHead>عدد الطلاب</TableHead>
                      <TableHead className="text-right">إجمالي الرسوم</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {monthlyFees.map((fee) => (
                      <TableRow key={fee.date}>
                        <TableCell className="font-medium">{fee.month}</TableCell>
                        <TableCell>{formatEGP(fee.feePerStudent)}</TableCell>
                        <TableCell>{studentCount}</TableCell>
                        <TableCell className="font-semibold text-right">{formatEGP(fee.totalFee)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
