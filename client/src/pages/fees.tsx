import Layout from "@/components/layout/Layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CheckCircle2, AlertCircle, Clock, Download, Plus } from "lucide-react";
import { t } from "@/lib/i18n";
import { formatEGP } from "@/lib/currency";
import { formatCairoDate } from "@/lib/timezone";

export default function Fees() {

  return (
    <Layout title={t("fees")}>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card className="bg-primary text-primary-foreground border-none shadow-lg">
          <CardHeader className="pb-2">
            <CardDescription className="text-primary-foreground/70">إجمالي التحصيل</CardDescription>
            <CardTitle className="text-3xl">{formatEGP(124500)}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between text-sm mb-2">
              <span className="opacity-80">الهدف: {formatEGP(150000)}</span>
              <span className="font-bold">83%</span>
            </div>
            <Progress value={83} className="h-2 bg-primary-foreground/20" />
            <p className="text-xs mt-4 opacity-70 flex items-center gap-1">
              <CheckCircle2 className="h-3 w-3" /> تم التحديث منذ دقيقتين
            </p>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription>الدفعات المعلقة</CardDescription>
            <CardTitle className="text-3xl">{formatEGP(12050)}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2 mt-2">
              <Badge variant="outline" className="bg-orange-500/10 text-orange-600 border-orange-200">
                15 طالب
              </Badge>
              <span className="text-sm text-muted-foreground">متأخر {'>'} 30 يوم</span>
            </div>
            <Button variant="link" className="px-0 mt-2 text-primary h-auto p-0">
              عرض قائمة المتخلفين
            </Button>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm flex flex-col justify-center items-center p-6 text-center border-dashed border-2">
          <div className="h-12 w-12 rounded-full bg-secondary flex items-center justify-center mb-4">
            <Plus className="h-6 w-6 text-primary" />
          </div>
          <h3 className="font-medium text-lg">إنشاء فاتورة جديدة</h3>
          <p className="text-sm text-muted-foreground mb-4">توليد إيصال رسوم للطلاب</p>
          <Button>توليد الفاتورة</Button>
        </Card>
      </div>

      <Card className="border-none shadow-md">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>الفواتير الأخيرة</CardTitle>
            <CardDescription>سجل المعاملات لهذا الشهر</CardDescription>
          </div>
          <Button variant="outline" size="sm" className="gap-2">
            <Download className="h-4 w-4" /> تصدير التقرير
          </Button>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>رقم الفاتورة</TableHead>
                <TableHead>الطالب</TableHead>
                <TableHead>النوع</TableHead>
                <TableHead>التاريخ</TableHead>
                <TableHead>المبلغ</TableHead>
                <TableHead>الحالة</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {[
                { id: "INV-001", student: "أحمد محمد", type: "رسم الدراسة", date: new Date(2024, 11, 10), amount: 500, status: "مدفوع" },
                { id: "INV-002", student: "محمود علي", type: "رسم النقل", date: new Date(2024, 11, 9), amount: 150, status: "معلق" },
                { id: "INV-003", student: "سارة حسين", type: "رسم المكتبة", date: new Date(2024, 11, 8), amount: 25, status: "مدفوع" },
                { id: "INV-004", student: "محمد أحمد", type: "رسم الدراسة", date: new Date(2024, 11, 8), amount: 500, status: "متأخر" },
                { id: "INV-005", student: "نورا سالم", type: "رسم المختبر", date: new Date(2024, 11, 5), amount: 75, status: "مدفوع" },
              ].map((invoice) => (
                <TableRow key={invoice.id}>
                  <TableCell className="font-medium">{invoice.id}</TableCell>
                  <TableCell>{invoice.student}</TableCell>
                  <TableCell className="text-muted-foreground">{invoice.type}</TableCell>
                  <TableCell>{formatCairoDate(invoice.date)}</TableCell>
                  <TableCell className="font-semibold">{formatEGP(invoice.amount)}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={`
                      ${invoice.status === 'مدفوع' ? 'bg-emerald-500/10 text-emerald-600 border-emerald-200' : ''}
                      ${invoice.status === 'معلق' ? 'bg-yellow-500/10 text-yellow-600 border-yellow-200' : ''}
                      ${invoice.status === 'متأخر' ? 'bg-rose-500/10 text-rose-600 border-rose-200' : ''}
                    `}>
                      {invoice.status === 'مدفوع' && <CheckCircle2 className="h-3 w-3 mr-1" />}
                      {invoice.status === 'معلق' && <Clock className="h-3 w-3 mr-1" />}
                      {invoice.status === 'متأخر' && <AlertCircle className="h-3 w-3 mr-1" />}
                      {invoice.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Button variant="ghost" size="sm">تنزيل</Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </Layout>
  );
}
