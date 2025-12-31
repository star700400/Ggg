import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertStudentSchema, updateStudentSchema, insertPhoneNumberSchema, insertFamilyMemberSchema, insertMonthlyFeeSchema, insertStudentDiscountSchema, insertClassSchema, insertStudentClassSchema, insertSubjectSchema, insertLevelSchema, insertSubjectLevelSchema, insertStudentsLevelSchema, insertAttendanceSchema, insertTeacherSchema, updateTeacherSchema, insertTeacherLevelSchema, insertTeacherPhoneSchema, insertClassSubjectSchema, insertStudentStatusHistorySchema } from "@shared/schema";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Students API routes
  
  // Get all students with their current class info
  app.get("/api/students", async (req, res) => {
    try {
      const studentsWithClass = await storage.getAllStudentsWithClass();
      res.json(studentsWithClass);
    } catch (error) {
      console.error("Error fetching students:", error);
      res.status(500).json({ error: "فشل في جلب الطلاب" });
    }
  });

  // Get single student
  app.get("/api/students/:id", async (req, res) => {
    try {
      const student = await storage.getStudent(req.params.id);
      if (!student) {
        return res.status(404).json({ error: "الطالب غير موجود" });
      }
      res.json(student);
    } catch (error) {
      console.error("Error fetching student:", error);
      res.status(500).json({ error: "فشل في جلب بيانات الطالب" });
    }
  });

  // Create student
  app.post("/api/students", async (req, res) => {
    try {
      const parseResult = insertStudentSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ error: "بيانات غير صالحة", details: parseResult.error.errors });
      }
      const student = await storage.createStudent(parseResult.data);
      
      // Create initial status entry for the student
      await storage.addStudentStatus({
        studentId: student.id,
        status: "active",
        effectiveAt: new Date(),
        notes: "تسجيل جديد"
      });
      
      res.status(201).json(student);
    } catch (error) {
      console.error("Error creating student:", error);
      res.status(500).json({ error: "فشل في إنشاء الطالب" });
    }
  });

  // Update student
  app.put("/api/students/:id", async (req, res) => {
    try {
      const parseResult = updateStudentSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ error: "بيانات غير صالحة", details: parseResult.error.errors });
      }
      const student = await storage.updateStudent(req.params.id, parseResult.data);
      if (!student) {
        return res.status(404).json({ error: "الطالب غير موجود" });
      }
      res.json(student);
    } catch (error) {
      console.error("Error updating student:", error);
      res.status(500).json({ error: "فشل في تحديث الطالب" });
    }
  });

  // Delete student
  app.delete("/api/students/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteStudent(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "الطالب غير موجود" });
      }
      res.json({ message: "تم حذف الطالب بنجاح" });
    } catch (error) {
      console.error("Error deleting student:", error);
      res.status(500).json({ error: "فشل في حذف الطالب" });
    }
  });

  // Student status API routes
  app.get("/api/students/:studentId/status", async (req, res) => {
    try {
      const status = await storage.getCurrentStatus(req.params.studentId);
      res.json(status || { status: "active" });
    } catch (error) {
      console.error("Error fetching student status:", error);
      res.status(500).json({ error: "فشل في جلب حالة الطالب" });
    }
  });

  app.get("/api/students/:studentId/status-history", async (req, res) => {
    try {
      const history = await storage.getStatusHistory(req.params.studentId);
      res.json(history);
    } catch (error) {
      console.error("Error fetching student status history:", error);
      res.status(500).json({ error: "فشل في جلب سجل حالة الطالب" });
    }
  });

  app.post("/api/students/:studentId/status", async (req, res) => {
    try {
      const parseResult = insertStudentStatusHistorySchema.safeParse({
        studentId: req.params.studentId,
        ...req.body,
      });
      if (!parseResult.success) {
        return res.status(400).json({ error: "بيانات غير صالحة", details: parseResult.error.errors });
      }
      // Default effectiveAt to current time if not provided
      const statusData = {
        ...parseResult.data,
        effectiveAt: parseResult.data.effectiveAt || new Date(),
      };
      const status = await storage.addStudentStatus(statusData);
      res.status(201).json(status);
    } catch (error) {
      console.error("Error adding student status:", error);
      res.status(500).json({ error: "فشل في إضافة حالة الطالب" });
    }
  });

  // Populate status for all existing students without status entries
  app.post("/api/students/populate-status", async (req, res) => {
    try {
      const allStudents = await storage.getAllStudents();
      
      let populated = 0;
      for (const student of allStudents) {
        const existingStatus = await storage.getCurrentStatus(student.id);
        if (!existingStatus) {
          await storage.addStudentStatus({
            studentId: student.id,
            status: "active",
            effectiveAt: new Date(),
            notes: "تعيين حالة افتراضية"
          });
          populated++;
        }
      }
      
      res.json({ message: `تم تعيين الحالة لـ ${populated} طالب`, populated });
    } catch (error) {
      console.error("Error populating student status:", error);
      res.status(500).json({ error: "فشل في تعيين حالات الطلاب" });
    }
  });

  // Save student academic info (class + subject levels)
  app.post("/api/students/:studentId/academic-info", async (req, res) => {
    try {
      const { className, subjectLevels } = req.body;
      
      if (!className || !subjectLevels) {
        return res.status(400).json({ error: "اسم الفصل ومستويات المواد مطلوبة" });
      }

      // Get class by name
      const classData = await storage.getClassByName(className);
      if (!classData) {
        return res.status(404).json({ error: "الفصل غير موجود" });
      }

      // Save student academic info
      const result = await storage.saveStudentAcademicInfo(
        req.params.studentId,
        classData.id,
        subjectLevels,
        className
      );

      res.status(201).json(result);
    } catch (error) {
      console.error("Error saving student academic info:", error);
      res.status(500).json({ error: "فشل في حفظ المعلومات الدراسية" });
    }
  });

  // Phone numbers API routes
  app.post("/api/students/:studentId/phone-numbers", async (req, res) => {
    try {
      const parseResult = insertPhoneNumberSchema.safeParse({
        studentId: req.params.studentId,
        ...req.body,
      });
      if (!parseResult.success) {
        return res.status(400).json({ error: "بيانات غير صالحة", details: parseResult.error.errors });
      }
      const phone = await storage.addPhoneNumber(parseResult.data);
      res.status(201).json(phone);
    } catch (error) {
      console.error("Error adding phone number:", error);
      res.status(500).json({ error: "فشل في إضافة رقم الهاتف" });
    }
  });

  app.get("/api/students/:studentId/phone-numbers", async (req, res) => {
    try {
      const phones = await storage.getPhoneNumbers(req.params.studentId);
      res.json(phones);
    } catch (error) {
      console.error("Error fetching phone numbers:", error);
      res.status(500).json({ error: "فشل في جلب أرقام الهاتف" });
    }
  });

  app.delete("/api/phone-numbers/:id", async (req, res) => {
    try {
      const deleted = await storage.deletePhoneNumber(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "رقم الهاتف غير موجود" });
      }
      res.json({ message: "تم حذف رقم الهاتف بنجاح" });
    } catch (error) {
      console.error("Error deleting phone number:", error);
      res.status(500).json({ error: "فشل في حذف رقم الهاتف" });
    }
  });

  // Family members API routes
  app.post("/api/students/:studentId/family-members", async (req, res) => {
    try {
      const parseResult = insertFamilyMemberSchema.safeParse({
        studentId: req.params.studentId,
        ...req.body,
      });
      if (!parseResult.success) {
        return res.status(400).json({ error: "بيانات غير صالحة", details: parseResult.error.errors });
      }
      const family = await storage.addFamilyMember(parseResult.data);
      res.status(201).json(family);
    } catch (error) {
      console.error("Error adding family member:", error);
      res.status(500).json({ error: "فشل في إضافة فرد العائلة" });
    }
  });

  app.get("/api/students/:studentId/family-members", async (req, res) => {
    try {
      const family = await storage.getFamilyMembers(req.params.studentId);
      res.json(family);
    } catch (error) {
      console.error("Error fetching family members:", error);
      res.status(500).json({ error: "فشل في جلب أفراد العائلة" });
    }
  });

  app.delete("/api/family-members/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteFamilyMember(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "فرد العائلة غير موجود" });
      }
      res.json({ message: "تم حذف فرد العائلة بنجاح" });
    } catch (error) {
      console.error("Error deleting family member:", error);
      res.status(500).json({ error: "فشل في حذف فرد العائلة" });
    }
  });

  // Monthly fees API routes
  app.post("/api/settings/monthly-fee", async (req, res) => {
    try {
      const parseResult = insertMonthlyFeeSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ error: "بيانات غير صالحة", details: parseResult.error.errors });
      }
      const fee = await storage.setMonthlyFee(parseResult.data);
      res.status(201).json(fee);
    } catch (error) {
      console.error("Error setting monthly fee:", error);
      res.status(500).json({ error: "فشل في تعيين الرسم الشهري" });
    }
  });

  app.get("/api/settings/monthly-fee/current", async (req, res) => {
    try {
      const fee = await storage.getCurrentFee();
      if (!fee) {
        return res.status(404).json({ error: "لم يتم تعيين رسم شهري بعد" });
      }
      res.json(fee);
    } catch (error) {
      console.error("Error fetching current fee:", error);
      res.status(500).json({ error: "فشل في جلب الرسم الشهري الحالي" });
    }
  });

  app.get("/api/settings/monthly-fee/history", async (req, res) => {
    try {
      const history = await storage.getFeeHistory();
      res.json(history);
    } catch (error) {
      console.error("Error fetching fee history:", error);
      res.status(500).json({ error: "فشل في جلب سجل الرسوم" });
    }
  });

  app.get("/api/settings/monthly-fee/for-date/:date", async (req, res) => {
    try {
      const date = new Date(req.params.date);
      if (isNaN(date.getTime())) {
        return res.status(400).json({ error: "تاريخ غير صحيح" });
      }
      const fee = await storage.getFeeForDate(date);
      if (!fee) {
        return res.status(404).json({ error: "لم يتم العثور على رسم لهذا التاريخ" });
      }
      res.json(fee);
    } catch (error) {
      console.error("Error fetching fee for date:", error);
      res.status(500).json({ error: "فشل في جلب الرسم للتاريخ المحدد" });
    }
  });

  // Student discounts API routes
  app.post("/api/students/:studentId/discount", async (req, res) => {
    try {
      const parseResult = insertStudentDiscountSchema.safeParse({
        studentId: req.params.studentId,
        ...req.body,
      });
      if (!parseResult.success) {
        return res.status(400).json({ error: "بيانات غير صالحة", details: parseResult.error.errors });
      }
      const discount = await storage.setStudentDiscount(parseResult.data);
      res.status(201).json(discount);
    } catch (error) {
      console.error("Error setting student discount:", error);
      res.status(500).json({ error: "فشل في تعيين خصم الطالب" });
    }
  });

  app.get("/api/students/:studentId/discount/current", async (req, res) => {
    try {
      const discount = await storage.getCurrentDiscount(req.params.studentId);
      if (!discount) {
        return res.status(404).json({ discountPercentage: 0 });
      }
      res.json(discount);
    } catch (error) {
      console.error("Error fetching current discount:", error);
      res.status(500).json({ error: "فشل في جلب الخصم الحالي" });
    }
  });

  app.get("/api/students/:studentId/discount/history", async (req, res) => {
    try {
      const history = await storage.getDiscountHistory(req.params.studentId);
      res.json(history);
    } catch (error) {
      console.error("Error fetching discount history:", error);
      res.status(500).json({ error: "فشل في جلب سجل الخصومات" });
    }
  });

  app.get("/api/students/:studentId/discount/for-date/:date", async (req, res) => {
    try {
      const date = new Date(req.params.date);
      if (isNaN(date.getTime())) {
        return res.status(400).json({ error: "تاريخ غير صحيح" });
      }
      const discount = await storage.getDiscountForDate(req.params.studentId, date);
      if (!discount) {
        return res.status(404).json({ discountPercentage: 0 });
      }
      res.json(discount);
    } catch (error) {
      console.error("Error fetching discount for date:", error);
      res.status(500).json({ error: "فشل في جلب الخصم للتاريخ المحدد" });
    }
  });

  // Classes management API routes
  app.get("/api/classes", async (req, res) => {
    try {
      const allClasses = await storage.getAllClasses();
      res.json(allClasses);
    } catch (error) {
      console.error("Error fetching classes:", error);
      res.status(500).json({ error: "فشل في جلب الفصول" });
    }
  });

  app.get("/api/classes/:classId", async (req, res) => {
    try {
      const classData = await storage.getClass(req.params.classId);
      if (!classData) {
        return res.status(404).json({ error: "الفصل غير موجود" });
      }
      res.json(classData);
    } catch (error) {
      console.error("Error fetching class:", error);
      res.status(500).json({ error: "فشل في جلب بيانات الفصل" });
    }
  });

  app.post("/api/classes", async (req, res) => {
    try {
      const parseResult = insertClassSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ error: "بيانات غير صالحة", details: parseResult.error.errors });
      }
      const newClass = await storage.createClass(parseResult.data);
      res.status(201).json(newClass);
    } catch (error) {
      console.error("Error creating class:", error);
      res.status(500).json({ error: "فشل في إنشاء الفصل" });
    }
  });

  app.put("/api/classes/:classId", async (req, res) => {
    try {
      const parseResult = insertClassSchema.partial().safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ error: "بيانات غير صالحة", details: parseResult.error.errors });
      }
      const updated = await storage.updateClass(req.params.classId, parseResult.data);
      if (!updated) {
        return res.status(404).json({ error: "الفصل غير موجود" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Error updating class:", error);
      res.status(500).json({ error: "فشل في تحديث الفصل" });
    }
  });

  app.delete("/api/classes/:classId", async (req, res) => {
    try {
      const deleted = await storage.deleteClass(req.params.classId);
      if (!deleted) {
        return res.status(404).json({ error: "الفصل غير موجود" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting class:", error);
      res.status(500).json({ error: "فشل في حذف الفصل" });
    }
  });

  // Student class assignment API routes
  app.post("/api/students/:studentId/class", async (req, res) => {
    try {
      const parseResult = insertStudentClassSchema.safeParse({
        studentId: req.params.studentId,
        ...req.body,
      });
      if (!parseResult.success) {
        return res.status(400).json({ error: "بيانات غير صالحة", details: parseResult.error.errors });
      }
      const studentClass = await storage.assignStudentToClass(parseResult.data);
      res.status(201).json(studentClass);
    } catch (error) {
      console.error("Error assigning student to class:", error);
      res.status(500).json({ error: "فشل في تعيين الطالب للفصل" });
    }
  });

  app.get("/api/classes/:classId/students", async (req, res) => {
    try {
      const students = await storage.getStudentsInClass(req.params.classId);
      res.json(students);
    } catch (error) {
      console.error("Error fetching students in class:", error);
      res.status(500).json({ error: "فشل في جلب الطلاب في الفصل" });
    }
  });

  // Class subject API routes
  app.post("/api/classes/:classId/subjects", async (req, res) => {
    try {
      const parseResult = insertClassSubjectSchema.safeParse({
        classId: req.params.classId,
        ...req.body,
      });
      if (!parseResult.success) {
        return res.status(400).json({ error: "بيانات غير صالحة", details: parseResult.error.errors });
      }
      const classSubject = await storage.addSubjectToClass(parseResult.data);
      res.status(201).json(classSubject);
    } catch (error) {
      console.error("Error adding subject to class:", error);
      res.status(500).json({ error: "فشل في إضافة مادة للفصل" });
    }
  });

  app.get("/api/classes/:classId/subjects", async (req, res) => {
    try {
      const subjects = await storage.getClassSubjects(req.params.classId);
      res.json(subjects);
    } catch (error) {
      console.error("Error fetching class subjects:", error);
      res.status(500).json({ error: "فشل في جلب مواد الفصل" });
    }
  });

  app.delete("/api/class-subjects/:id", async (req, res) => {
    try {
      const deleted = await storage.removeSubjectFromClass(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "ربط المادة بالفصل غير موجود" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error removing subject from class:", error);
      res.status(500).json({ error: "فشل في حذف المادة من الفصل" });
    }
  });

  app.get("/api/students/:studentId/class/current", async (req, res) => {
    try {
      const studentClass = await storage.getCurrentClass(req.params.studentId);
      if (!studentClass) {
        return res.status(404).json({ error: "لم يتم تعيين صف للطالب" });
      }
      res.json(studentClass);
    } catch (error) {
      console.error("Error fetching current class:", error);
      res.status(500).json({ error: "فشل في جلب الصف الحالي" });
    }
  });

  app.get("/api/students/:studentId/class/history", async (req, res) => {
    try {
      const history = await storage.getClassHistory(req.params.studentId);
      res.json(history);
    } catch (error) {
      console.error("Error fetching class history:", error);
      res.status(500).json({ error: "فشل في جلب سجل تغيير الصفوف" });
    }
  });

  app.get("/api/students/:studentId/class/for-date/:date", async (req, res) => {
    try {
      const date = new Date(req.params.date);
      if (isNaN(date.getTime())) {
        return res.status(400).json({ error: "تاريخ غير صحيح" });
      }
      const studentClass = await storage.getClassForDate(req.params.studentId, date);
      if (!studentClass) {
        return res.status(404).json({ error: "لم يتم العثور على صف للتاريخ المحدد" });
      }
      res.json(studentClass);
    } catch (error) {
      console.error("Error fetching class for date:", error);
      res.status(500).json({ error: "فشل في جلب الصف للتاريخ المحدد" });
    }
  });

  app.get("/api/students/:studentId/levels", async (req, res) => {
    try {
      const levels = await storage.getAllCurrentStudentLevels(req.params.studentId);
      res.json(levels);
    } catch (error) {
      console.error("Error fetching student levels:", error);
      res.status(500).json({ error: "فشل في جلب مستويات الطالب" });
    }
  });

  // Subjects API routes
  app.get("/api/subjects", async (req, res) => {
    try {
      const allSubjects = await storage.getAllSubjects();
      res.json(allSubjects);
    } catch (error) {
      console.error("Error fetching subjects:", error);
      res.status(500).json({ error: "فشل في جلب المواد" });
    }
  });

  app.get("/api/subjects/:subjectId", async (req, res) => {
    try {
      const subject = await storage.getSubject(req.params.subjectId);
      if (!subject) {
        return res.status(404).json({ error: "المادة غير موجودة" });
      }
      res.json(subject);
    } catch (error) {
      console.error("Error fetching subject:", error);
      res.status(500).json({ error: "فشل في جلب بيانات المادة" });
    }
  });

  app.post("/api/subjects", async (req, res) => {
    try {
      const parseResult = insertSubjectSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ error: "بيانات غير صالحة", details: parseResult.error.errors });
      }
      const subject = await storage.createSubject(parseResult.data);
      res.status(201).json(subject);
    } catch (error) {
      console.error("Error creating subject:", error);
      res.status(500).json({ error: "فشل في إنشاء المادة" });
    }
  });

  app.put("/api/subjects/:subjectId", async (req, res) => {
    try {
      const parseResult = insertSubjectSchema.partial().safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ error: "بيانات غير صالحة", details: parseResult.error.errors });
      }
      const updated = await storage.updateSubject(req.params.subjectId, parseResult.data);
      if (!updated) {
        return res.status(404).json({ error: "المادة غير موجودة" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Error updating subject:", error);
      res.status(500).json({ error: "فشل في تحديث المادة" });
    }
  });

  app.delete("/api/subjects/:subjectId", async (req, res) => {
    try {
      const deleted = await storage.deleteSubject(req.params.subjectId);
      if (!deleted) {
        return res.status(404).json({ error: "المادة غير موجودة" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting subject:", error);
      res.status(500).json({ error: "فشل في حذف المادة" });
    }
  });

  // Levels API routes
  app.get("/api/levels", async (req, res) => {
    try {
      const allLevels = await storage.getAllLevels();
      res.json(allLevels);
    } catch (error) {
      console.error("Error fetching levels:", error);
      res.status(500).json({ error: "فشل في جلب المستويات" });
    }
  });

  app.get("/api/levels/:levelId", async (req, res) => {
    try {
      const level = await storage.getLevel(req.params.levelId);
      if (!level) {
        return res.status(404).json({ error: "المستوى غير موجود" });
      }
      res.json(level);
    } catch (error) {
      console.error("Error fetching level:", error);
      res.status(500).json({ error: "فشل في جلب بيانات المستوى" });
    }
  });

  app.post("/api/levels", async (req, res) => {
    try {
      const parseResult = insertLevelSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ error: "بيانات غير صالحة", details: parseResult.error.errors });
      }
      const level = await storage.createLevel(parseResult.data);
      res.status(201).json(level);
    } catch (error) {
      console.error("Error creating level:", error);
      res.status(500).json({ error: "فشل في إنشاء المستوى" });
    }
  });

  app.put("/api/levels/:levelId", async (req, res) => {
    try {
      const parseResult = insertLevelSchema.partial().safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ error: "بيانات غير صالحة", details: parseResult.error.errors });
      }
      const updated = await storage.updateLevel(req.params.levelId, parseResult.data);
      if (!updated) {
        return res.status(404).json({ error: "المستوى غير موجود" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Error updating level:", error);
      res.status(500).json({ error: "فشل في تحديث المستوى" });
    }
  });

  app.delete("/api/levels/:levelId", async (req, res) => {
    try {
      const deleted = await storage.deleteLevel(req.params.levelId);
      if (!deleted) {
        return res.status(404).json({ error: "المستوى غير موجود" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting level:", error);
      res.status(500).json({ error: "فشل في حذف المستوى" });
    }
  });

  // Subject levels API routes
  app.get("/api/subjects-with-levels", async (req, res) => {
    try {
      const data = await storage.getAllSubjectsWithLevels();
      res.json(data);
    } catch (error) {
      console.error("Error fetching subjects with levels:", error);
      res.status(500).json({ error: "فشل في جلب المواد والمستويات" });
    }
  });

  app.get("/api/subjects/:subjectId/levels", async (req, res) => {
    try {
      const levels = await storage.getSubjectLevels(req.params.subjectId);
      res.json(levels);
    } catch (error) {
      console.error("Error fetching subject levels:", error);
      res.status(500).json({ error: "فشل في جلب مستويات المادة" });
    }
  });

  app.get("/api/subjects/:subjectId/levels/:levelId/teachers", async (req, res) => {
    try {
      const teachers = await storage.getTeachersForSubjectLevel(req.params.subjectId, req.params.levelId);
      res.json(teachers);
    } catch (error) {
      console.error("Error fetching teachers for subject level:", error);
      res.status(500).json({ error: "فشل في جلب معلمي المادة والمستوى" });
    }
  });

  app.get("/api/subject-levels/:levelId", async (req, res) => {
    try {
      const level = await storage.getSubjectLevel(req.params.levelId);
      if (!level) {
        return res.status(404).json({ error: "المستوى غير موجود" });
      }
      res.json(level);
    } catch (error) {
      console.error("Error fetching subject level:", error);
      res.status(500).json({ error: "فشل في جلب بيانات المستوى" });
    }
  });

  app.post("/api/subjects/:subjectId/levels", async (req, res) => {
    try {
      const parseResult = insertSubjectLevelSchema.safeParse({
        subjectId: req.params.subjectId,
        ...req.body,
      });
      if (!parseResult.success) {
        return res.status(400).json({ error: "بيانات غير صالحة", details: parseResult.error.errors });
      }
      const level = await storage.createSubjectLevel(parseResult.data);
      res.status(201).json(level);
    } catch (error) {
      console.error("Error creating subject level:", error);
      res.status(500).json({ error: "فشل في إنشاء مستوى المادة" });
    }
  });

  app.put("/api/subject-levels/:levelId", async (req, res) => {
    try {
      const parseResult = insertSubjectLevelSchema.partial().safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ error: "بيانات غير صالحة", details: parseResult.error.errors });
      }
      const updated = await storage.updateSubjectLevel(req.params.levelId, parseResult.data);
      if (!updated) {
        return res.status(404).json({ error: "المستوى غير موجود" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Error updating subject level:", error);
      res.status(500).json({ error: "فشل في تحديث المستوى" });
    }
  });

  app.delete("/api/subject-levels/:levelId", async (req, res) => {
    try {
      const deleted = await storage.deleteSubjectLevel(req.params.levelId);
      if (!deleted) {
        return res.status(404).json({ error: "المستوى غير موجود" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting subject level:", error);
      res.status(500).json({ error: "فشل في حذف المستوى" });
    }
  });

  // Student level API routes
  app.post("/api/students/:studentId/level", async (req, res) => {
    try {
      const parseResult = insertStudentsLevelSchema.safeParse({
        studentId: req.params.studentId,
        ...req.body,
      });
      if (!parseResult.success) {
        return res.status(400).json({ error: "بيانات غير صالحة", details: parseResult.error.errors });
      }
      const level = await storage.setStudentLevel(parseResult.data);
      res.status(201).json(level);
    } catch (error) {
      console.error("Error setting student level:", error);
      res.status(500).json({ error: "فشل في تعيين المستوى" });
    }
  });

  app.get("/api/students/:studentId/level/current", async (req, res) => {
    try {
      const level = await storage.getCurrentStudentLevel(req.params.studentId);
      if (!level) {
        return res.status(404).json({ error: "لم يتم تعيين مستوى للطالب" });
      }
      res.json(level);
    } catch (error) {
      console.error("Error fetching current level:", error);
      res.status(500).json({ error: "فشل في جلب المستوى الحالي" });
    }
  });

  app.get("/api/students/:studentId/level/history", async (req, res) => {
    try {
      const history = await storage.getStudentLevelHistory(req.params.studentId);
      res.json(history);
    } catch (error) {
      console.error("Error fetching level history:", error);
      res.status(500).json({ error: "فشل في جلب سجل تغيير المستوى" });
    }
  });

  app.get("/api/students/:studentId/level/for-date/:date", async (req, res) => {
    try {
      const date = new Date(req.params.date);
      if (isNaN(date.getTime())) {
        return res.status(400).json({ error: "تاريخ غير صحيح" });
      }
      const level = await storage.getStudentLevelForDate(req.params.studentId, date);
      if (!level) {
        return res.status(404).json({ error: "لم يتم العثور على مستوى للتاريخ المحدد" });
      }
      res.json(level);
    } catch (error) {
      console.error("Error fetching level for date:", error);
      res.status(500).json({ error: "فشل في جلب المستوى للتاريخ المحدد" });
    }
  });

  // Attendance API routes
  app.post("/api/attendance", async (req, res) => {
    try {
      const parseResult = insertAttendanceSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ error: "بيانات غير صالحة", details: parseResult.error.errors });
      }
      const att = await storage.recordAttendance(parseResult.data);
      res.status(201).json(att);
    } catch (error) {
      console.error("Error recording attendance:", error);
      res.status(500).json({ error: "فشل في تسجيل الحضور" });
    }
  });

  app.get("/api/attendance/student/:studentId/date/:date", async (req, res) => {
    try {
      const date = new Date(req.params.date);
      if (isNaN(date.getTime())) {
        return res.status(400).json({ error: "تاريخ غير صحيح" });
      }
      const att = await storage.getAttendanceByStudentAndDate(req.params.studentId, date);
      if (!att) {
        return res.status(404).json({ error: "لم يتم العثور على حضور" });
      }
      res.json(att);
    } catch (error) {
      console.error("Error fetching attendance:", error);
      res.status(500).json({ error: "فشل في جلب بيانات الحضور" });
    }
  });

  app.get("/api/attendance/class/:classId/date/:date", async (req, res) => {
    try {
      const date = new Date(req.params.date);
      if (isNaN(date.getTime())) {
        return res.status(400).json({ error: "تاريخ غير صحيح" });
      }
      const att = await storage.getAttendanceByClassAndDate(req.params.classId, date);
      res.json(att);
    } catch (error) {
      console.error("Error fetching class attendance:", error);
      res.status(500).json({ error: "فشل في جلب حضور الفصل" });
    }
  });

  app.get("/api/attendance/student/:studentId/history", async (req, res) => {
    try {
      const history = await storage.getStudentAttendanceHistory(req.params.studentId);
      res.json(history);
    } catch (error) {
      console.error("Error fetching attendance history:", error);
      res.status(500).json({ error: "فشل في جلب سجل الحضور" });
    }
  });

  app.put("/api/attendance/:attendanceId", async (req, res) => {
    try {
      const parseResult = insertAttendanceSchema.partial().safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ error: "بيانات غير صالحة", details: parseResult.error.errors });
      }
      const updated = await storage.updateAttendance(req.params.attendanceId, parseResult.data);
      if (!updated) {
        return res.status(404).json({ error: "السجل غير موجود" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Error updating attendance:", error);
      res.status(500).json({ error: "فشل في تحديث الحضور" });
    }
  });

  // Teachers API routes
  
  // Get all teachers
  app.get("/api/teachers", async (req, res) => {
    try {
      const teachers = await storage.getAllTeachers();
      res.json(teachers);
    } catch (error) {
      console.error("Error fetching teachers:", error);
      res.status(500).json({ error: "فشل في جلب المعلمين" });
    }
  });

  // Get single teacher
  app.get("/api/teachers/:id", async (req, res) => {
    try {
      const teacher = await storage.getTeacher(req.params.id);
      if (!teacher) {
        return res.status(404).json({ error: "المعلم غير موجود" });
      }
      res.json(teacher);
    } catch (error) {
      console.error("Error fetching teacher:", error);
      res.status(500).json({ error: "فشل في جلب بيانات المعلم" });
    }
  });

  // Create teacher
  app.post("/api/teachers", async (req, res) => {
    try {
      const parseResult = insertTeacherSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ error: "بيانات غير صالحة", details: parseResult.error.errors });
      }
      const teacher = await storage.createTeacher(parseResult.data);
      res.status(201).json(teacher);
    } catch (error) {
      console.error("Error creating teacher:", error);
      res.status(500).json({ error: "فشل في إنشاء المعلم" });
    }
  });

  // Update teacher
  app.put("/api/teachers/:id", async (req, res) => {
    try {
      const parseResult = updateTeacherSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ error: "بيانات غير صالحة", details: parseResult.error.errors });
      }
      const teacher = await storage.updateTeacher(req.params.id, parseResult.data);
      if (!teacher) {
        return res.status(404).json({ error: "المعلم غير موجود" });
      }
      res.json(teacher);
    } catch (error) {
      console.error("Error updating teacher:", error);
      res.status(500).json({ error: "فشل في تحديث المعلم" });
    }
  });

  // Delete teacher
  app.delete("/api/teachers/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteTeacher(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "المعلم غير موجود" });
      }
      res.json({ message: "تم حذف المعلم بنجاح" });
    } catch (error) {
      console.error("Error deleting teacher:", error);
      res.status(500).json({ error: "فشل في حذف المعلم" });
    }
  });

  // Teacher levels API routes
  app.post("/api/teachers/:teacherId/levels", async (req, res) => {
    try {
      const parseResult = insertTeacherLevelSchema.safeParse({
        teacherId: req.params.teacherId,
        ...req.body,
      });
      if (!parseResult.success) {
        return res.status(400).json({ error: "بيانات غير صالحة", details: parseResult.error.errors });
      }
      const level = await storage.addTeacherLevel(parseResult.data);
      res.status(201).json(level);
    } catch (error) {
      console.error("Error adding teacher level:", error);
      res.status(500).json({ error: "فشل في إضافة المستوى للمعلم" });
    }
  });

  app.get("/api/teachers/:teacherId/levels", async (req, res) => {
    try {
      const levels = await storage.getTeacherLevels(req.params.teacherId);
      res.json(levels);
    } catch (error) {
      console.error("Error fetching teacher levels:", error);
      res.status(500).json({ error: "فشل في جلب مستويات المعلم" });
    }
  });

  // Teacher phones API routes
  app.get("/api/teachers/:teacherId/phones", async (req, res) => {
    try {
      const phones = await storage.getTeacherPhones(req.params.teacherId);
      res.json(phones);
    } catch (error) {
      console.error("Error fetching teacher phones:", error);
      res.status(500).json({ error: "فشل في جلب أرقام هاتف المعلم" });
    }
  });

  app.post("/api/teachers/:teacherId/phones", async (req, res) => {
    try {
      const parseResult = insertTeacherPhoneSchema.safeParse({
        teacherId: req.params.teacherId,
        ...req.body,
      });
      if (!parseResult.success) {
        return res.status(400).json({ error: "بيانات غير صالحة", details: parseResult.error.errors });
      }
      const phone = await storage.addTeacherPhone(parseResult.data);
      res.status(201).json(phone);
    } catch (error) {
      console.error("Error adding teacher phone:", error);
      res.status(500).json({ error: "فشل في إضافة رقم الهاتف" });
    }
  });

  app.delete("/api/teacher-phones/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteTeacherPhone(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "رقم الهاتف غير موجود" });
      }
      res.json({ message: "تم حذف رقم الهاتف بنجاح" });
    } catch (error) {
      console.error("Error deleting teacher phone:", error);
      res.status(500).json({ error: "فشل في حذف رقم الهاتف" });
    }
  });

  // Teacher subjects/levels API route
  app.get("/api/teachers/:teacherId/subjects", async (req, res) => {
    try {
      const subjects = await storage.getTeacherLevels(req.params.teacherId);
      res.json(subjects);
    } catch (error) {
      console.error("Error fetching teacher subjects:", error);
      res.status(500).json({ error: "فشل في جلب مواد المعلم" });
    }
  });

  app.delete("/api/teacher-levels/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteTeacherLevel(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "المستوى غير موجود" });
      }
      res.json({ message: "تم حذف المستوى بنجاح" });
    } catch (error) {
      console.error("Error deleting teacher level:", error);
      res.status(500).json({ error: "فشل في حذف المستوى" });
    }
  });

  // Teacher phones API routes
  app.post("/api/teachers/:teacherId/phones", async (req, res) => {
    try {
      const parseResult = insertTeacherPhoneSchema.safeParse({
        teacherId: req.params.teacherId,
        ...req.body,
      });
      if (!parseResult.success) {
        return res.status(400).json({ error: "بيانات غير صالحة", details: parseResult.error.errors });
      }
      const phone = await storage.addTeacherPhone(parseResult.data);
      res.status(201).json(phone);
    } catch (error) {
      console.error("Error adding teacher phone:", error);
      res.status(500).json({ error: "فشل في إضافة رقم الهاتف" });
    }
  });

  app.get("/api/teachers/:teacherId/phones", async (req, res) => {
    try {
      const phones = await storage.getTeacherPhones(req.params.teacherId);
      res.json(phones);
    } catch (error) {
      console.error("Error fetching teacher phones:", error);
      res.status(500).json({ error: "فشل في جلب أرقام الهاتف" });
    }
  });

  app.delete("/api/teacher-phones/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteTeacherPhone(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "رقم الهاتف غير موجود" });
      }
      res.json({ message: "تم حذف رقم الهاتف بنجاح" });
    } catch (error) {
      console.error("Error deleting teacher phone:", error);
      res.status(500).json({ error: "فشل في حذف رقم الهاتف" });
    }
  });

  return httpServer;
}
