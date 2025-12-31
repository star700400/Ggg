// Arabic translations for the dashboard
export const translations: Record<string, Record<string, any>> = {
  ar: {
    // Navigation
    dashboard: "لوحة التحكم",
    students: "الطلاب",
    classes: "الفصول",
    fees: "الرسوم",
    attendance: "الحضور",
    settings: "الإعدادات",

    // Dashboard
    totalStudents: "إجمالي الطلاب",
    presentToday: "الحاضرون اليوم",
    feesCollected: "الرسوم المحصلة",
    pendingFees: "الرسوم المعلقة",
    fromLastMonth: "من الشهر الماضي",
    attendanceRate: "نسبة الحضور",
    studentsOverdue: "طلاب متأخرين",
    weeklyAttendance: "الحضور الأسبوعي",
    recentActivity: "النشاط الأخير",
    viewAllActivity: "عرض جميع النشاطات",
    present: "حاضر",
    absent: "غائب",
    paidTuitionFees: "دفع رسوم التعليم",
    markedAbsent: "تم تحديد الغياب",
    newEnrollment: "التحاق جديد",
    paidLibraryFine: "دفع غرامة المكتبة",
    hoursAgo: "منذ ساعات",
    dayAgo: "منذ يوم",

    // Students
    studentsDirectory: "دليل الطلاب",
    searchStudents: "البحث عن الطلاب...",
    filter: "تصفية",
    addStudent: "إضافة طالب",
    student: "الطالب",
    gradeAndSection: "الصف والقسم",
    status: "الحالة",
    feeStatus: "حالة الرسوم",
    actions: "الإجراءات",
    active: "نشط",
    suspended: "معلق",
    grade: "الصف",
    section: "القسم",
    paid: "مدفوع",
    pending: "قيد الانتظار",
    overdue: "متأخر",
    viewProfile: "عرض الملف الشخصي",
    editDetails: "تعديل التفاصيل",
    markAttendance: "تحديد الحضور",
    suspendStudent: "تعليق الطالب",

    // Classes
    classesManagement: "إدارة الفصول",
    addClass: "إضافة فصل",
    className: "اسم الفصل",
    teacher: "المعلم",
    schedule: "الجدول الزمني",

    // Fees
    feesManagement: "إدارة الرسوم",
    addFee: "إضافة رسم",
    studentName: "اسم الطالب",
    amount: "المبلغ",
    dueDate: "تاريخ الاستحقاق",
    paymentDate: "تاريخ الدفع",

    // Attendance
    attendanceTracking: "تتبع الحضور",
    date: "التاريخ",
    markPresent: "تحديد الحضور",
    markAbsent: "تحديد الغياب",
    time: "الوقت",

    // Common
    id: "المعرف",
    name: "الاسم",
    email: "البريد الإلكتروني",
    phone: "الهاتف",
    address: "العنوان",
    save: "حفظ",
    cancel: "إلغاء",
    delete: "حذف",
    edit: "تعديل",
    close: "إغلاق",
    loading: "جاري التحميل...",
    error: "خطأ",
    success: "نجح",
    new: "جديد",

    days: {
      Monday: "الاثنين",
      Tuesday: "الثلاثاء",
      Wednesday: "الأربعاء",
      Thursday: "الخميس",
      Friday: "الجمعة",
      Saturday: "السبت",
      Sunday: "الأحد",
    },

    months: {
      January: "يناير",
      February: "فبراير",
      March: "مارس",
      April: "أبريل",
      May: "مايو",
      June: "يونيو",
      July: "يوليو",
      August: "أغسطس",
      September: "سبتمبر",
      October: "أكتوبر",
      November: "نوفمبر",
      December: "ديسمبر",
    },
  },
};

export const t = (key: string): string => {
  const keys = key.split(".");
  let value: any = translations.ar;

  for (const k of keys) {
    value = value?.[k];
  }

  return value || key;
};
