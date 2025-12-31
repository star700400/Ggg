import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { I18nProvider } from "./lib/i18n-context";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/dashboard";
import Students from "@/pages/students";
import StudentProfile from "@/pages/student-profile";
import Teachers from "@/pages/teachers";
import TeacherProfile from "@/pages/teacher-profile";
import SearchPage from "@/pages/search";
import Fees from "@/pages/fees";
import Attendance from "@/pages/attendance";
import Classes from "@/pages/classes";
import ClassDetail from "@/pages/class-detail";
import Settings from "@/pages/settings";
import Subjects from "@/pages/subjects";
import SubjectDetail from "@/pages/subject-detail";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/students" component={Students} />
      <Route path="/students/:id" component={StudentProfile} />
      <Route path="/teachers" component={Teachers} />
      <Route path="/teachers/:id" component={TeacherProfile} />
      <Route path="/search" component={SearchPage} />
      <Route path="/fees" component={Fees} />
      <Route path="/attendance" component={Attendance} />
      <Route path="/classes" component={Classes} />
      <Route path="/classes/:id" component={ClassDetail} />
      <Route path="/settings" component={Settings} />
      <Route path="/subjects" component={Subjects} />
      <Route path="/subject/:name" component={SubjectDetail} />
      {/* Fallback to 404 */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <I18nProvider>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </QueryClientProvider>
    </I18nProvider>
  );
}

export default App;
