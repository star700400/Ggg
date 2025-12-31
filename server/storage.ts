import { type User, type InsertUser, type Student, type InsertStudent, type Teacher, type InsertTeacher, type PhoneNumber, type InsertPhoneNumber, type FamilyMember, type InsertFamilyMember, type MonthlyFee, type InsertMonthlyFee, type StudentDiscount, type InsertStudentDiscount, type Class, type InsertClass, type StudentClass, type InsertStudentClass, type Subject, type InsertSubject, type Level, type InsertLevel, type SubjectLevel, type InsertSubjectLevel, type StudentsLevel, type InsertStudentsLevel, type Attendance, type InsertAttendance, type TeacherLevel, type InsertTeacherLevel, type TeacherPhone, type InsertTeacherPhone, type ClassSubject, type InsertClassSubject, type StudentStatusHistory, type InsertStudentStatusHistory, users, students, teachers, phoneNumbers, familyMembers, monthlyFees, studentDiscounts, classes, studentClasses, subjects, levels, subjectLevels, studentsLevel, attendance, teacherLevels, teacherPhones, classSubjects, studentStatusHistory } from "@shared/schema";
import { db } from "./db";
import { eq, lte, desc, and, sql } from "drizzle-orm";

export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Student methods
  getAllStudents(): Promise<Student[]>;
  getAllStudentsWithClass(): Promise<(Student & { grade: string | null; classId: string | null; status: string })[]>;
  getStudent(id: string): Promise<Student | undefined>;
  createStudent(student: InsertStudent): Promise<Student>;
  updateStudent(id: string, student: Partial<InsertStudent>): Promise<Student | undefined>;
  deleteStudent(id: string): Promise<boolean>;

  // Student status history methods
  addStudentStatus(status: InsertStudentStatusHistory): Promise<StudentStatusHistory>;
  getCurrentStatus(studentId: string): Promise<StudentStatusHistory | undefined>;
  getStatusHistory(studentId: string): Promise<StudentStatusHistory[]>;

  // Phone number methods
  addPhoneNumber(phone: InsertPhoneNumber): Promise<PhoneNumber>;
  getPhoneNumbers(studentId: string): Promise<PhoneNumber[]>;
  deletePhoneNumber(id: string): Promise<boolean>;

  // Family member methods
  addFamilyMember(family: InsertFamilyMember): Promise<FamilyMember>;
  getFamilyMembers(studentId: string): Promise<FamilyMember[]>;
  deleteFamilyMember(id: string): Promise<boolean>;

  // Teacher methods
  getAllTeachers(): Promise<Teacher[]>;
  getTeacher(id: string): Promise<Teacher | undefined>;
  createTeacher(teacher: InsertTeacher): Promise<Teacher>;
  updateTeacher(id: string, teacher: Partial<InsertTeacher>): Promise<Teacher | undefined>;
  deleteTeacher(id: string): Promise<boolean>;

  // Teacher level methods
  addTeacherLevel(level: InsertTeacherLevel): Promise<TeacherLevel>;
  getTeacherLevels(teacherId: string): Promise<TeacherLevel[]>;
  deleteTeacherLevel(id: string): Promise<boolean>;

  // Teacher phone methods
  addTeacherPhone(phone: InsertTeacherPhone): Promise<TeacherPhone>;
  getTeacherPhones(teacherId: string): Promise<TeacherPhone[]>;
  deleteTeacherPhone(id: string): Promise<boolean>;

  // Monthly fees methods
  setMonthlyFee(fee: InsertMonthlyFee): Promise<MonthlyFee>;
  getCurrentFee(): Promise<MonthlyFee | undefined>;
  getFeeHistory(): Promise<MonthlyFee[]>;
  getFeeForDate(date: Date): Promise<MonthlyFee | undefined>;

  // Student discount methods
  setStudentDiscount(discount: InsertStudentDiscount): Promise<StudentDiscount>;
  getCurrentDiscount(studentId: string): Promise<StudentDiscount | undefined>;
  getDiscountHistory(studentId: string): Promise<StudentDiscount[]>;
  getDiscountForDate(studentId: string, date: Date): Promise<StudentDiscount | undefined>;

  // Class management methods
  getAllClasses(): Promise<Class[]>;
  getClass(id: string): Promise<Class | undefined>;
  createClass(classData: InsertClass): Promise<Class>;
  updateClass(id: string, classData: Partial<InsertClass>): Promise<Class | undefined>;
  deleteClass(id: string): Promise<boolean>;

  // Student class assignment methods
  assignStudentToClass(assignment: InsertStudentClass): Promise<StudentClass>;
  getCurrentClass(studentId: string): Promise<StudentClass | undefined>;
  getClassHistory(studentId: string): Promise<StudentClass[]>;
  getClassForDate(studentId: string, date: Date): Promise<StudentClass | undefined>;
  getStudentsInClass(classId: string): Promise<Student[]>;

  // Subject methods
  getAllSubjects(): Promise<Subject[]>;
  getSubject(id: string): Promise<Subject | undefined>;
  createSubject(subject: InsertSubject): Promise<Subject>;
  updateSubject(id: string, subject: Partial<InsertSubject>): Promise<Subject | undefined>;
  deleteSubject(id: string): Promise<boolean>;

  // Level methods
  getAllLevels(): Promise<Level[]>;
  getLevel(id: string): Promise<Level | undefined>;
  createLevel(level: InsertLevel): Promise<Level>;
  updateLevel(id: string, level: Partial<InsertLevel>): Promise<Level | undefined>;
  deleteLevel(id: string): Promise<boolean>;

  // Subject level methods
  getSubjectLevels(subjectId: string): Promise<SubjectLevel[]>;
  getSubjectLevel(id: string): Promise<SubjectLevel | undefined>;
  createSubjectLevel(level: InsertSubjectLevel): Promise<SubjectLevel>;
  updateSubjectLevel(id: string, level: Partial<InsertSubjectLevel>): Promise<SubjectLevel | undefined>;
  deleteSubjectLevel(id: string): Promise<boolean>;
  getAllSubjectsWithLevels(): Promise<any[]>;
  getTeachersForSubjectLevel(subjectId: string, levelId: string): Promise<Teacher[]>;

  // Student level methods
  setStudentLevel(level: InsertStudentsLevel): Promise<StudentsLevel>;
  getCurrentStudentLevel(studentId: string): Promise<StudentsLevel | undefined>;
  getStudentLevelHistory(studentId: string): Promise<StudentsLevel[]>;
  getAllCurrentStudentLevels(studentId: string): Promise<StudentsLevel[]>;
  getStudentLevelForDate(studentId: string, date: Date): Promise<StudentsLevel | undefined>;

  // Attendance methods
  recordAttendance(att: InsertAttendance): Promise<Attendance>;
  getAttendanceByStudentAndDate(studentId: string, date: Date): Promise<Attendance | undefined>;
  getAttendanceByClassAndDate(classId: string, date: Date): Promise<Attendance[]>;
  getStudentAttendanceHistory(studentId: string): Promise<Attendance[]>;
  updateAttendance(id: string, att: Partial<InsertAttendance>): Promise<Attendance | undefined>;

  // Class subject methods
  addSubjectToClass(assignment: InsertClassSubject): Promise<ClassSubject>;
  getClassSubjects(classId: string): Promise<ClassSubject[]>;
  removeSubjectFromClass(id: string): Promise<boolean>;
}

export class DatabaseStorage implements IStorage {
  // User methods
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  // Student methods
  async getAllStudents(): Promise<Student[]> {
    return await db.select().from(students);
  }

  async getAllStudentsWithClass(): Promise<(Student & { grade: string | null; classId: string | null; status: string })[]> {
    const now = new Date();
    const allStudents = await db.select().from(students);
    
    const latestClasses = await db
      .select()
      .from(studentClasses)
      .where(lte(studentClasses.effectiveDate, now))
      .orderBy(desc(studentClasses.effectiveDate));
    
    const studentClassMap = new Map<string, { className: string; classId: string | null }>();
    for (const sc of latestClasses) {
      if (!studentClassMap.has(sc.studentId)) {
        studentClassMap.set(sc.studentId, { className: sc.className, classId: sc.classId });
      }
    }
    
    const latestStatuses = await db
      .select()
      .from(studentStatusHistory)
      .where(lte(studentStatusHistory.effectiveAt, now))
      .orderBy(desc(studentStatusHistory.effectiveAt));
    
    const studentStatusMap = new Map<string, string>();
    for (const sh of latestStatuses) {
      if (!studentStatusMap.has(sh.studentId)) {
        studentStatusMap.set(sh.studentId, sh.status);
      }
    }
    
    return allStudents.map(student => ({
      ...student,
      grade: studentClassMap.get(student.id)?.className || null,
      classId: studentClassMap.get(student.id)?.classId || null,
      status: studentStatusMap.get(student.id) || "active",
    }));
  }

  async getStudent(id: string): Promise<Student | undefined> {
    const [student] = await db.select().from(students).where(eq(students.id, id));
    return student;
  }

  async createStudent(student: InsertStudent): Promise<Student> {
    const [newStudent] = await db.insert(students).values(student).returning();
    return newStudent;
  }

  async updateStudent(id: string, studentData: Partial<InsertStudent>): Promise<Student | undefined> {
    const [updated] = await db
      .update(students)
      .set(studentData)
      .where(eq(students.id, id))
      .returning();
    return updated;
  }

  async deleteStudent(id: string): Promise<boolean> {
    const result = await db.delete(students).where(eq(students.id, id)).returning();
    return result.length > 0;
  }

  // Student status history methods - Event-based tracking
  async addStudentStatus(status: InsertStudentStatusHistory): Promise<StudentStatusHistory> {
    // Insert new status event (no upsert - each change is a new record)
    const [newStatus] = await db
      .insert(studentStatusHistory)
      .values(status)
      .returning();
    return newStatus;
  }

  async getCurrentStatus(studentId: string): Promise<StudentStatusHistory | undefined> {
    const now = new Date();
    const [status] = await db
      .select()
      .from(studentStatusHistory)
      .where(and(eq(studentStatusHistory.studentId, studentId), lte(studentStatusHistory.effectiveAt, now)))
      .orderBy(desc(studentStatusHistory.effectiveAt))
      .limit(1);
    return status;
  }

  async getStatusHistory(studentId: string): Promise<StudentStatusHistory[]> {
    return await db
      .select()
      .from(studentStatusHistory)
      .where(eq(studentStatusHistory.studentId, studentId))
      .orderBy(desc(studentStatusHistory.effectiveAt));
  }

  // Phone number methods
  async addPhoneNumber(phone: InsertPhoneNumber): Promise<PhoneNumber> {
    const [newPhone] = await db.insert(phoneNumbers).values(phone).returning();
    return newPhone;
  }

  async getPhoneNumbers(studentId: string): Promise<PhoneNumber[]> {
    return await db.select().from(phoneNumbers).where(eq(phoneNumbers.studentId, studentId));
  }

  async deletePhoneNumber(id: string): Promise<boolean> {
    const result = await db.delete(phoneNumbers).where(eq(phoneNumbers.id, id)).returning();
    return result.length > 0;
  }

  // Family member methods
  async addFamilyMember(family: InsertFamilyMember): Promise<FamilyMember> {
    const [newFamily] = await db.insert(familyMembers).values(family).returning();
    return newFamily;
  }

  async getFamilyMembers(studentId: string): Promise<FamilyMember[]> {
    return await db.select().from(familyMembers).where(eq(familyMembers.studentId, studentId));
  }

  async deleteFamilyMember(id: string): Promise<boolean> {
    const result = await db.delete(familyMembers).where(eq(familyMembers.id, id)).returning();
    return result.length > 0;
  }

  // Teacher methods
  async getAllTeachers(): Promise<Teacher[]> {
    return await db.select().from(teachers);
  }

  async getTeacher(id: string): Promise<Teacher | undefined> {
    const [teacher] = await db.select().from(teachers).where(eq(teachers.id, id));
    return teacher;
  }

  async createTeacher(teacher: InsertTeacher): Promise<Teacher> {
    const [newTeacher] = await db.insert(teachers).values(teacher).returning();
    return newTeacher;
  }

  async updateTeacher(id: string, teacherData: Partial<InsertTeacher>): Promise<Teacher | undefined> {
    const [updated] = await db
      .update(teachers)
      .set(teacherData)
      .where(eq(teachers.id, id))
      .returning();
    return updated;
  }

  async deleteTeacher(id: string): Promise<boolean> {
    const result = await db.delete(teachers).where(eq(teachers.id, id)).returning();
    return result.length > 0;
  }

  // Teacher level methods
  async addTeacherLevel(level: InsertTeacherLevel): Promise<TeacherLevel> {
    const [newLevel] = await db.insert(teacherLevels).values(level).returning();
    return newLevel;
  }

  async getTeacherLevels(teacherId: string): Promise<any[]> {
    return await db.select({
      id: teacherLevels.id,
      teacherId: teacherLevels.teacherId,
      subjectId: teacherLevels.subjectId,
      levelId: teacherLevels.levelId,
      subjectName: subjects.name,
      levelName: levels.levelName,
      createdAt: teacherLevels.createdAt,
    })
    .from(teacherLevels)
    .leftJoin(subjects, eq(teacherLevels.subjectId, subjects.id))
    .leftJoin(levels, eq(teacherLevels.levelId, levels.id))
    .where(eq(teacherLevels.teacherId, teacherId));
  }

  async deleteTeacherLevel(id: string): Promise<boolean> {
    const result = await db.delete(teacherLevels).where(eq(teacherLevels.id, id)).returning();
    return result.length > 0;
  }

  // Teacher phone methods
  async addTeacherPhone(phone: InsertTeacherPhone): Promise<TeacherPhone> {
    const [newPhone] = await db.insert(teacherPhones).values(phone).returning();
    return newPhone;
  }

  async getTeacherPhones(teacherId: string): Promise<TeacherPhone[]> {
    return await db.select().from(teacherPhones).where(eq(teacherPhones.teacherId, teacherId));
  }

  async deleteTeacherPhone(id: string): Promise<boolean> {
    const result = await db.delete(teacherPhones).where(eq(teacherPhones.id, id)).returning();
    return result.length > 0;
  }

  // Monthly fees methods
  async setMonthlyFee(fee: InsertMonthlyFee): Promise<MonthlyFee> {
    const [newFee] = await db.insert(monthlyFees).values(fee).returning();
    return newFee;
  }

  async getCurrentFee(): Promise<MonthlyFee | undefined> {
    const now = new Date();
    const [fee] = await db
      .select()
      .from(monthlyFees)
      .where(lte(monthlyFees.effectiveDate, now))
      .orderBy(desc(monthlyFees.effectiveDate))
      .limit(1);
    return fee;
  }

  async getFeeHistory(): Promise<MonthlyFee[]> {
    return await db
      .select()
      .from(monthlyFees)
      .orderBy(desc(monthlyFees.effectiveDate));
  }

  async getFeeForDate(date: Date): Promise<MonthlyFee | undefined> {
    const [fee] = await db
      .select()
      .from(monthlyFees)
      .where(lte(monthlyFees.effectiveDate, date))
      .orderBy(desc(monthlyFees.effectiveDate))
      .limit(1);
    return fee;
  }

  // Student discount methods
  async setStudentDiscount(discount: InsertStudentDiscount): Promise<StudentDiscount> {
    const [newDiscount] = await db.insert(studentDiscounts).values(discount).returning();
    return newDiscount;
  }

  async getCurrentDiscount(studentId: string): Promise<StudentDiscount | undefined> {
    const now = new Date();
    const [discount] = await db
      .select()
      .from(studentDiscounts)
      .where(and(eq(studentDiscounts.studentId, studentId), lte(studentDiscounts.effectiveDate, now)))
      .orderBy(desc(studentDiscounts.effectiveDate))
      .limit(1);
    return discount;
  }

  async getDiscountHistory(studentId: string): Promise<StudentDiscount[]> {
    return await db
      .select()
      .from(studentDiscounts)
      .where(eq(studentDiscounts.studentId, studentId))
      .orderBy(desc(studentDiscounts.effectiveDate));
  }

  async getDiscountForDate(studentId: string, date: Date): Promise<StudentDiscount | undefined> {
    const [discount] = await db
      .select()
      .from(studentDiscounts)
      .where(and(eq(studentDiscounts.studentId, studentId), lte(studentDiscounts.effectiveDate, date)))
      .orderBy(desc(studentDiscounts.effectiveDate))
      .limit(1);
    return discount;
  }

  // Class management methods
  async getAllClasses(): Promise<Class[]> {
    return await db.select().from(classes);
  }

  async getClass(id: string): Promise<Class | undefined> {
    const [classData] = await db.select().from(classes).where(eq(classes.id, id));
    return classData;
  }

  async createClass(classData: InsertClass): Promise<Class> {
    const [newClass] = await db.insert(classes).values(classData).returning();
    return newClass;
  }

  async updateClass(id: string, classData: Partial<InsertClass>): Promise<Class | undefined> {
    const [updated] = await db.update(classes).set(classData).where(eq(classes.id, id)).returning();
    return updated;
  }

  async deleteClass(id: string): Promise<boolean> {
    const result = await db.delete(classes).where(eq(classes.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async getClassByName(name: string): Promise<Class | undefined> {
    const [classData] = await db.select().from(classes).where(eq(classes.name, name));
    return classData;
  }

  // Student class assignment methods
  async assignStudentToClass(assignment: InsertStudentClass): Promise<StudentClass> {
    const [newAssignment] = await db.insert(studentClasses).values(assignment).returning();
    return newAssignment;
  }

  async getCurrentClass(studentId: string): Promise<StudentClass | undefined> {
    const now = new Date();
    const [studentClass] = await db
      .select()
      .from(studentClasses)
      .where(and(eq(studentClasses.studentId, studentId), lte(studentClasses.effectiveDate, now)))
      .orderBy(desc(studentClasses.effectiveDate))
      .limit(1);
    return studentClass;
  }

  async getClassHistory(studentId: string): Promise<StudentClass[]> {
    return await db
      .select()
      .from(studentClasses)
      .where(eq(studentClasses.studentId, studentId))
      .orderBy(desc(studentClasses.effectiveDate));
  }

  async getClassForDate(studentId: string, date: Date): Promise<StudentClass | undefined> {
    const [studentClass] = await db
      .select()
      .from(studentClasses)
      .where(and(eq(studentClasses.studentId, studentId), lte(studentClasses.effectiveDate, date)))
      .orderBy(desc(studentClasses.effectiveDate))
      .limit(1);
    return studentClass;
  }

  async getStudentsInClass(classId: string): Promise<Student[]> {
    const now = new Date();
    const results = await db
      .select({
        student: students
      })
      .from(studentClasses)
      .innerJoin(students, eq(studentClasses.studentId, students.id))
      .where(and(eq(studentClasses.classId, classId), lte(studentClasses.effectiveDate, now)))
      .orderBy(desc(studentClasses.effectiveDate));
    return results.map(r => r.student);
  }

  // Subject methods
  async getAllSubjects(): Promise<Subject[]> {
    return await db.select().from(subjects);
  }

  async getSubject(id: string): Promise<Subject | undefined> {
    const [subject] = await db.select().from(subjects).where(eq(subjects.id, id));
    return subject;
  }

  async createSubject(subject: InsertSubject): Promise<Subject> {
    const [newSubject] = await db.insert(subjects).values(subject).returning();
    return newSubject;
  }

  async updateSubject(id: string, subject: Partial<InsertSubject>): Promise<Subject | undefined> {
    const [updated] = await db.update(subjects).set(subject).where(eq(subjects.id, id)).returning();
    return updated;
  }

  async deleteSubject(id: string): Promise<boolean> {
    const result = await db.delete(subjects).where(eq(subjects.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // Level methods
  async getAllLevels(): Promise<Level[]> {
    return await db.select().from(levels);
  }

  async getLevel(id: string): Promise<Level | undefined> {
    const [level] = await db.select().from(levels).where(eq(levels.id, id));
    return level;
  }

  async createLevel(level: InsertLevel): Promise<Level> {
    const [newLevel] = await db.insert(levels).values(level).returning();
    return newLevel;
  }

  async updateLevel(id: string, level: Partial<InsertLevel>): Promise<Level | undefined> {
    const [updated] = await db.update(levels).set(level).where(eq(levels.id, id)).returning();
    return updated;
  }

  async deleteLevel(id: string): Promise<boolean> {
    const result = await db.delete(levels).where(eq(levels.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async getLevelByName(name: string): Promise<Level | undefined> {
    const [level] = await db.select().from(levels).where(eq(levels.levelName, name));
    return level;
  }

  // Subject level methods
  async getSubjectLevels(subjectId: string): Promise<any[]> {
    return await db
      .select({
        id: subjectLevels.id,
        subjectId: subjectLevels.subjectId,
        levelId: subjectLevels.levelId,
        levelName: levels.levelName,
        createdAt: subjectLevels.createdAt,
      })
      .from(subjectLevels)
      .innerJoin(levels, eq(subjectLevels.levelId, levels.id))
      .where(eq(subjectLevels.subjectId, subjectId));
  }

  async getAllSubjectsWithLevels(): Promise<any[]> {
    const result = await db
      .select({
        subjectId: subjects.id,
        subjectName: subjects.name,
        levelId: levels.id,
        levelName: levels.levelName,
      })
      .from(subjects)
      .leftJoin(subjectLevels, eq(subjects.id, subjectLevels.subjectId))
      .leftJoin(levels, eq(subjectLevels.levelId, levels.id));
    
    const grouped = result.reduce((acc: any, item: any) => {
      const existing = acc.find((s: any) => s.subjectId === item.subjectId);
      if (existing) {
        if (item.levelId && !existing.levels.find((l: any) => l.levelId === item.levelId)) {
          existing.levels.push({ levelId: item.levelId, levelName: item.levelName });
        }
      } else {
        acc.push({
          subjectId: item.subjectId,
          subjectName: item.subjectName,
          levels: item.levelId ? [{ levelId: item.levelId, levelName: item.levelName }] : []
        });
      }
      return acc;
    }, []);
    
    return grouped;
  }

  async getSubjectLevel(id: string): Promise<SubjectLevel | undefined> {
    const [level] = await db.select().from(subjectLevels).where(eq(subjectLevels.id, id));
    return level;
  }

  async getSubjectByName(name: string): Promise<Subject | undefined> {
    const [subject] = await db.select().from(subjects).where(eq(subjects.name, name));
    return subject;
  }

  async createSubjectLevel(level: InsertSubjectLevel): Promise<SubjectLevel> {
    const [newLevel] = await db.insert(subjectLevels).values(level).returning();
    return newLevel;
  }

  async updateSubjectLevel(id: string, level: Partial<InsertSubjectLevel>): Promise<SubjectLevel | undefined> {
    const [updated] = await db.update(subjectLevels).set(level).where(eq(subjectLevels.id, id)).returning();
    return updated;
  }

  async deleteSubjectLevel(id: string): Promise<boolean> {
    const result = await db.delete(subjectLevels).where(eq(subjectLevels.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async getTeachersForSubjectLevel(subjectId: string, levelId: string): Promise<Teacher[]> {
    // Get teachers who teach this specific subject at this specific level
    const result = await db
      .selectDistinct({ teacher: teachers })
      .from(teachers)
      .innerJoin(teacherLevels, eq(teachers.id, teacherLevels.teacherId))
      .where(
        and(
          eq(teacherLevels.subjectId, subjectId),
          eq(teacherLevels.levelId, levelId)
        )
      );
    
    return result.map(row => row.teacher);
  }

  // Student level methods
  async setStudentLevel(level: InsertStudentsLevel): Promise<StudentsLevel> {
    const [newLevel] = await db.insert(studentsLevel).values(level).returning();
    return newLevel;
  }

  async getCurrentStudentLevel(studentId: string): Promise<StudentsLevel | undefined> {
    const now = new Date();
    const [level] = await db
      .select()
      .from(studentsLevel)
      .where(eq(studentsLevel.studentId, studentId) && lte(studentsLevel.effectiveDate, now))
      .orderBy(desc(studentsLevel.effectiveDate))
      .limit(1);
    return level;
  }

  async getStudentLevelHistory(studentId: string): Promise<StudentsLevel[]> {
    return await db
      .select()
      .from(studentsLevel)
      .where(eq(studentsLevel.studentId, studentId))
      .orderBy(desc(studentsLevel.effectiveDate));
  }

  async getAllCurrentStudentLevels(studentId: string): Promise<StudentsLevel[]> {
    const now = new Date();
    return await db
      .select()
      .from(studentsLevel)
      .where(and(eq(studentsLevel.studentId, studentId), lte(studentsLevel.effectiveDate, now)))
      .orderBy(desc(studentsLevel.effectiveDate));
  }

  async getStudentLevelForDate(studentId: string, date: Date): Promise<StudentsLevel | undefined> {
    const [level] = await db
      .select()
      .from(studentsLevel)
      .where(and(eq(studentsLevel.studentId, studentId), lte(studentsLevel.effectiveDate, date)))
      .orderBy(desc(studentsLevel.effectiveDate))
      .limit(1);
    return level;
  }

  // Attendance methods
  async recordAttendance(att: InsertAttendance): Promise<Attendance> {
    const [newAttendance] = await db.insert(attendance).values(att).returning();
    return newAttendance;
  }

  async getAttendanceByStudentAndDate(studentId: string, date: Date): Promise<Attendance | undefined> {
    const dateStr = date.toISOString().split('T')[0];
    const [att] = await db
      .select()
      .from(attendance)
      .where(eq(attendance.studentId, studentId) && eq(attendance.date, new Date(dateStr)))
      .limit(1);
    return att;
  }

  async getAttendanceByClassAndDate(classId: string, date: Date): Promise<Attendance[]> {
    const dateStr = date.toISOString().split('T')[0];
    return await db
      .select()
      .from(attendance)
      .where(eq(attendance.classId, classId) && eq(attendance.date, new Date(dateStr)));
  }

  async getStudentAttendanceHistory(studentId: string): Promise<Attendance[]> {
    return await db
      .select()
      .from(attendance)
      .where(eq(attendance.studentId, studentId))
      .orderBy(desc(attendance.date));
  }

  async updateAttendance(id: string, att: Partial<InsertAttendance>): Promise<Attendance | undefined> {
    const [updated] = await db.update(attendance).set(att).where(eq(attendance.id, id)).returning();
    return updated;
  }

  // Save student academic info (class + subject levels)
  async saveStudentAcademicInfo(studentId: string, classId: string, subjectLevelsMap: Record<string, string>, className?: string): Promise<{ studentClass: StudentClass; studentLevels: StudentsLevel[] }> {
    const effectiveDate = new Date();
    
    // Get class name if not provided
    let classNameToUse = className;
    if (!classNameToUse && classId) {
      const classData = await this.getClass(classId);
      classNameToUse = classData?.name;
    }
    
    if (!classNameToUse) {
      throw new Error("Class name is required");
    }
    
    // Assign student to class
    const studentClass = await this.assignStudentToClass({
      studentId,
      className: classNameToUse,
      effectiveDate,
      classId,
    });

    // Assign student to levels for each subject
    const studentLevels: StudentsLevel[] = [];
    for (const [subjectName, levelName] of Object.entries(subjectLevelsMap)) {
      const subject = await this.getSubjectByName(subjectName);
      const level = await this.getLevelByName(levelName);
      
      if (subject && level) {
        const studentLevel = await this.setStudentLevel({
          studentId,
          subjectId: subject.id,
          levelId: level.id,
          effectiveDate,
        });
        studentLevels.push(studentLevel);
      }
    }

    return { studentClass, studentLevels };
  }

  // Class subject methods
  async addSubjectToClass(assignment: InsertClassSubject): Promise<ClassSubject> {
    const [created] = await db.insert(classSubjects).values(assignment).returning();
    return created;
  }

  async getClassSubjects(classId: string): Promise<any[]> {
    const rows = await db.select({
      id: classSubjects.id,
      classId: classSubjects.classId,
      subjectId: classSubjects.subjectId,
      levelId: classSubjects.levelId,
      teacherId: classSubjects.teacherId,
      subjectName: subjects.name,
      levelName: levels.levelName,
      teacherName: sql`CONCAT(${teachers.firstName}, ' ', ${teachers.secondName})`,
      teacherImageUrl: teachers.imageUrl,
      createdAt: classSubjects.createdAt,
    })
    .from(classSubjects)
    .leftJoin(subjects, eq(classSubjects.subjectId, subjects.id))
    .leftJoin(levels, eq(classSubjects.levelId, levels.id))
    .leftJoin(teachers, eq(classSubjects.teacherId, teachers.id))
    .where(eq(classSubjects.classId, classId));
    
    // Group by subject-level to show one entry with multiple teachers
    const grouped = rows.reduce((acc: any, row: any) => {
      const key = `${row.subjectId}-${row.levelId}`;
      const existing = acc.find((item: any) => `${item.subjectId}-${item.levelId}` === key);
      if (existing) {
        // Add teacher to existing subject-level group
        if (row.teacherId && !existing.teachers.find((t: any) => t.teacherId === row.teacherId)) {
          existing.teachers.push({
            teacherId: row.teacherId,
            teacherName: row.teacherName,
            img: row.teacherImageUrl || ""
          });
        }
      } else {
        // Create new subject-level group with teacher
        acc.push({
          id: row.id,
          classId: row.classId,
          subjectId: row.subjectId,
          levelId: row.levelId,
          subjectName: row.subjectName,
          levelName: row.levelName,
          teachers: row.teacherId ? [{ teacherId: row.teacherId, teacherName: row.teacherName, img: row.teacherImageUrl || "" }] : [],
          createdAt: row.createdAt,
        });
      }
      return acc;
    }, []);
    
    return grouped;
  }

  async removeSubjectFromClass(id: string): Promise<boolean> {
    const result = await db.delete(classSubjects).where(eq(classSubjects.id, id)).returning();
    return result.length > 0;
  }
}

export const storage = new DatabaseStorage();
