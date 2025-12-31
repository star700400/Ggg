import { useState } from "react";
import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Users,
  CalendarCheck,
  CreditCard,
  Settings,
  GraduationCap,
  LogOut,
  Bell,
  BookOpen,
  Search,
  Plus,
  UserCog
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { t } from "@/lib/i18n";
import { AddStudentDialog } from "@/components/AddStudentDialog";

const sidebarLinks = [
  { icon: LayoutDashboard, label: "لوحة التحكم", href: "/" },
  { icon: BookOpen, label: "الفصول", href: "/classes" },
  { icon: GraduationCap, label: "المواد الدراسية", href: "/subjects" },
  { icon: Users, label: "الطلاب", href: "/students" },
  { icon: UserCog, label: "المعلمين", href: "/teachers" },
  { icon: CalendarCheck, label: "الحضور والانصراف", href: "/attendance" },
  { icon: CreditCard, label: "الرسوم والفواتير", href: "/fees" },
  { icon: Settings, label: "الإعدادات", href: "/settings" },
];

export function Sidebar() {
  const [location] = useLocation();

  return (
    <div className="h-screen w-64 bg-sidebar text-sidebar-foreground border-r border-sidebar-border flex flex-col fixed left-0 top-0 z-20 transition-all duration-300">
      {/* Logo */}
      <div className="h-16 flex items-center px-6 border-b border-sidebar-border/50">
        <GraduationCap className="h-6 w-6 text-sidebar-primary ml-2" />
        <span className="font-bold text-xl tracking-tight">إدفلو</span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-6 px-3 space-y-1">
        {sidebarLinks.map((link) => {
          const isActive = location === link.href;
          return (
            <Link 
              key={link.href} 
              href={link.href}
              className={cn(
                "flex items-center px-3 py-2.5 rounded-md text-sm font-medium transition-colors group",
                isActive
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
              )}
            >
              <link.icon
                className={cn(
                  "h-5 w-5 ml-3 transition-colors",
                  isActive ? "text-sidebar-primary" : "text-sidebar-foreground/50 group-hover:text-sidebar-foreground"
                )}
              />
              {link.label}
            </Link>
          );
        })}
      </nav>

      {/* User Profile */}
      <div className="p-4 border-t border-sidebar-border/50">
        <div className="flex items-center p-2 rounded-lg bg-sidebar-accent/30 hover:bg-sidebar-accent/50 transition-colors cursor-pointer">
          <Avatar className="h-9 w-9 border border-sidebar-primary/20">
            <AvatarImage src="https://github.com/shadcn.png" />
            <AvatarFallback>م م</AvatarFallback>
          </Avatar>
          <div className="mr-3 flex-1 overflow-hidden">
            <p className="text-sm font-medium truncate">المسؤول</p>
            <p className="text-xs text-sidebar-foreground/60 truncate">admin@eduflow.com</p>
          </div>
          <LogOut className="h-4 w-4 text-sidebar-foreground/50 hover:text-sidebar-foreground" />
        </div>
      </div>
    </div>
  );
}

export function Header({ title }: { title: string }) {
  const [, setLocation] = useLocation();
  const [isAddStudentOpen, setIsAddStudentOpen] = useState(false);
  
  return (
    <>
      <header className="h-16 border-b bg-background/50 backdrop-blur-xl sticky top-0 z-10 px-8 flex items-center justify-between">
        <h1 className="text-xl font-semibold text-foreground">{title}</h1>
        <div className="flex items-center space-x-4">
          <Button 
            variant="ghost" 
            size="icon" 
            className="text-muted-foreground hover:text-foreground"
            onClick={() => setIsAddStudentOpen(true)}
            data-testid="button-add-student-icon"
          >
            <Plus className="h-5 w-5" />
          </Button>
          <Button 
            variant="ghost" 
            size="icon" 
            className="text-muted-foreground hover:text-foreground"
            onClick={() => setLocation("/search")}
            data-testid="button-search-icon"
          >
            <Search className="h-5 w-5" />
          </Button>
          <Button variant="ghost" size="icon" className="relative text-muted-foreground hover:text-foreground">
            <Bell className="h-5 w-5" />
            <span className="absolute top-2 right-2 h-2 w-2 bg-primary rounded-full ring-2 ring-background"></span>
          </Button>
        </div>
      </header>
      <AddStudentDialog open={isAddStudentOpen} onOpenChange={setIsAddStudentOpen} />
    </>
  );
}
