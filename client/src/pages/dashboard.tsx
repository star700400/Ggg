import Layout from "@/components/layout/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, UserCheck, Wallet, AlertCircle, TrendingUp } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { t } from "@/lib/i18n";
import { formatEGP } from "@/lib/currency";
import { getRelativeTime } from "@/lib/timezone";

// Mock Data for Charts - with Arabic day names
const attendanceData = [
  { day: "الاثنين", present: 850, absent: 40 },
  { day: "الثلاثاء", present: 830, absent: 60 },
  { day: "الأربعاء", present: 870, absent: 20 },
  { day: "الخميس", present: 860, absent: 30 },
  { day: "الجمعة", present: 840, absent: 50 },
  { day: "السبت", present: 400, absent: 0 },
];

const recentActivity = [
  { id: 1, user: "محمد علي", action: "دفع رسوم التعليم", time: new Date(Date.now() - 2 * 60 * 60 * 1000), amount: 500 },
  { id: 2, user: "فاطمة محمود", action: "تم تحديد الغياب", time: new Date(Date.now() - 3 * 60 * 60 * 1000), status: "غائب" },
  { id: 3, user: "أحمد سالم", action: "التحاق جديد", time: new Date(Date.now() - 5 * 60 * 60 * 1000), status: "جديد" },
  { id: 4, user: "نور ياسين", action: "دفع غرامة المكتبة", time: new Date(Date.now() - 24 * 60 * 60 * 1000), amount: 15 },
];

export default function Dashboard() {
  return (
    <Layout title={t("dashboard")}>
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title={t("totalStudents")}
          value="892"
          change={t("fromLastMonth")}
          icon={Users}
          trend="up"
        />
        <StatCard
          title={t("presentToday")}
          value="843"
          change={t("attendanceRate")}
          icon={UserCheck}
          trend="neutral"
        />
        <StatCard
          title={t("feesCollected")}
          value={formatEGP(45231)}
          change={t("fromLastMonth")}
          icon={Wallet}
          trend="up"
        />
        <StatCard
          title={t("pendingFees")}
          value={formatEGP(12050)}
          change={t("studentsOverdue")}
          icon={AlertCircle}
          trend="down"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart Section */}
        <Card className="lg:col-span-2 border-none shadow-md bg-card/50 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-lg font-medium flex items-center justify-between">
              {t("weeklyAttendance")}
              <div className="flex items-center space-x-2 text-sm font-normal text-muted-foreground bg-secondary/50 px-3 py-1 rounded-full">
                <span className="w-2 h-2 rounded-full bg-primary"></span>
                <span>{t("present")}</span>
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={attendanceData}>
                  <defs>
                    <linearGradient id="colorPresent" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis 
                    dataKey="day" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} 
                    dy={10}
                  />
                  <YAxis 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} 
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--popover))', 
                      borderRadius: '8px', 
                      border: '1px solid hsl(var(--border))',
                      boxShadow: 'var(--shadow-md)'
                    }} 
                  />
                  <Area
                    type="monotone"
                    dataKey="present"
                    stroke="hsl(var(--primary))"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorPresent)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card className="border-none shadow-md bg-card/50 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-lg font-medium">{t("recentActivity")}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {recentActivity.map((activity) => (
                <div key={activity.id} className="flex items-start gap-4">
                  <Avatar className="h-9 w-9 border border-border">
                    <AvatarFallback className="text-xs bg-primary/10 text-primary font-medium">
                      {activity.user.substring(0, 2)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 space-y-1">
                    <p className="text-sm font-medium leading-none">{activity.user}</p>
                    <p className="text-xs text-muted-foreground">{activity.action}</p>
                  </div>
                  <div className="flex flex-col items-start">
                    <span className="text-xs font-medium text-foreground">
                      {activity.amount ? formatEGP(activity.amount) : activity.status}
                    </span>
                    <span className="text-[10px] text-muted-foreground">{getRelativeTime(activity.time)}</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-6 pt-4 border-t border-border">
              <button className="w-full text-xs text-center text-primary hover:underline font-medium">
                {t("viewAllActivity")}
              </button>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}

function StatCard({ title, value, change, icon: Icon, trend }: any) {
  return (
    <Card className="border-none shadow-sm hover:shadow-md transition-shadow duration-200">
      <CardContent className="p-6">
        <div className="flex items-center justify-between space-x-4">
          <div className="flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 text-primary">
            <Icon className="w-6 h-6" />
          </div>
          <div className={trend === "up" ? "text-emerald-500" : trend === "down" ? "text-rose-500" : "text-muted-foreground"}>
            <TrendingUp className={`w-4 h-4 ${trend === "down" ? "rotate-180" : ""}`} />
          </div>
        </div>
        <div className="mt-4">
          <h3 className="text-sm font-medium text-muted-foreground">{title}</h3>
          <div className="flex items-baseline mt-1 space-x-2">
            <h2 className="text-2xl font-bold text-foreground">{value}</h2>
          </div>
          <p className="text-xs text-muted-foreground mt-1">{change}</p>
        </div>
      </CardContent>
    </Card>
  );
}
