import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp, boolean, bigint, uniqueIndex } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// Students table - Basic info only
export const students = pgTable("students", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  firstName: text("first_name").notNull(),
  secondName: text("second_name").notNull(),
  thirdName: text("third_name").notNull(),
  fourthName: text("fourth_name").notNull(),
  dateOfBirth: text("date_of_birth").notNull(),
  enrollmentDate: timestamp("enrollment_date").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  profilePicture: text("profile_picture"),
  qrCode: text("qr_code"),
  gender: text("gender"),
});

// Phone numbers table
export const phoneNumbers = pgTable("phone_numbers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  studentId: varchar("student_id")
    .notNull()
    .references(() => students.id, { onDelete: "cascade" }),
  phoneNumber: text("phone_number").notNull(),
  type: text("type").notNull().default("personal"), // personal, guardian, etc.
});

// Family members table
export const familyMembers = pgTable("family_members", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  studentId: varchar("student_id")
    .notNull()
    .references(() => students.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  relationship: text("relationship").notNull(), // parent, sibling, guardian, etc.
  phoneNumber: text("phone_number"),
  email: text("email"),
});

// Validation for Egyptian phone numbers
export const egyptianPhoneSchema = z
  .string()
  .regex(/^01[0-2,5]\d{8}$/, "رقم الهاتف يجب أن يكون صحيحاً وفقاً للمعايير المصرية (01X XXXXXXXX)");

// Student schemas
const baseInsertSchema = createInsertSchema(students).omit({
  id: true,
  enrollmentDate: true,
  updatedAt: true,
});

export const insertStudentSchema = baseInsertSchema;
export const updateStudentSchema = baseInsertSchema.partial();

export type InsertStudent = z.infer<typeof insertStudentSchema>;
export type Student = typeof students.$inferSelect;

// Phone number schemas
export const insertPhoneNumberSchema = createInsertSchema(phoneNumbers).omit({
  id: true,
});

export type InsertPhoneNumber = z.infer<typeof insertPhoneNumberSchema>;
export type PhoneNumber = typeof phoneNumbers.$inferSelect;

// Family member schemas
export const insertFamilyMemberSchema = createInsertSchema(familyMembers).omit({
  id: true,
});

export type InsertFamilyMember = z.infer<typeof insertFamilyMemberSchema>;
export type FamilyMember = typeof familyMembers.$inferSelect;

// Monthly fees table - Global fees that can change over time
export const monthlyFees = pgTable("monthly_fees", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  amount: integer("amount").notNull(),
  effectiveDate: timestamp("effective_date").notNull(), // When this fee starts being used
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Monthly fees schemas
export const insertMonthlyFeeSchema = createInsertSchema(monthlyFees).omit({
  id: true,
  createdAt: true,
});

export type InsertMonthlyFee = z.infer<typeof insertMonthlyFeeSchema>;
export type MonthlyFee = typeof monthlyFees.$inferSelect;

// Student discounts table - Per-student discounts that can change over time
export const studentDiscounts = pgTable("student_discounts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  studentId: varchar("student_id")
    .notNull()
    .references(() => students.id, { onDelete: "cascade" }),
  discountPercentage: integer("discount_percentage").notNull().default(0), // 0-100
  effectiveDate: timestamp("effective_date").notNull(), // When this discount starts being used
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Student discounts schemas
export const insertStudentDiscountSchema = createInsertSchema(studentDiscounts).omit({
  id: true,
  createdAt: true,
});

export type InsertStudentDiscount = z.infer<typeof insertStudentDiscountSchema>;
export type StudentDiscount = typeof studentDiscounts.$inferSelect;

// Classes table - Contains class information
export const classes = pgTable("classes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull().unique(), // e.g., "الصف التاسع أ"
  capacity: integer("capacity"), // Maximum students in class
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Classes schemas
export const insertClassSchema = createInsertSchema(classes).omit({
  id: true,
  createdAt: true,
});

export type InsertClass = z.infer<typeof insertClassSchema>;
export type Class = typeof classes.$inferSelect;

// Student classes junction table - Track when student is assigned to a class
export const studentClasses = pgTable("student_classes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  studentId: varchar("student_id")
    .notNull()
    .references(() => students.id, { onDelete: "cascade" }),
  className: text("class_name").notNull(), // Class name (e.g., "الصف التاسع أ")
  effectiveDate: timestamp("effective_date").notNull(), // When student joins this class
  createdAt: timestamp("created_at").defaultNow().notNull(),
  classId: varchar("class_id")
    .references(() => classes.id, { onDelete: "cascade" }),
});

// Student classes schemas
export const insertStudentClassSchema = createInsertSchema(studentClasses).omit({
  id: true,
  createdAt: true,
});

export type InsertStudentClass = z.infer<typeof insertStudentClassSchema>;
export type StudentClass = typeof studentClasses.$inferSelect;

// Students level table - Track student level assignments with history
export const studentsLevel = pgTable("students_level", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  studentId: varchar("student_id")
    .notNull()
    .references(() => students.id, { onDelete: "cascade" }),
  subjectId: varchar("subject_id")
    .notNull()
    .references(() => subjects.id, { onDelete: "cascade" }),
  levelId: varchar("level_id")
    .notNull()
    .references(() => levels.id, { onDelete: "cascade" }),
  effectiveDate: timestamp("effective_date").notNull(), // When this level assignment takes effect
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Students level schemas
export const insertStudentsLevelSchema = createInsertSchema(studentsLevel).omit({
  id: true,
  createdAt: true,
});

export type InsertStudentsLevel = z.infer<typeof insertStudentsLevelSchema>;
export type StudentsLevel = typeof studentsLevel.$inferSelect;

// Subjects table - Basic subject information only
export const subjects = pgTable("subjects", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull().unique(), // e.g., "الرياضيات", "العلوم"
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Subjects schemas
export const insertSubjectSchema = createInsertSchema(subjects).omit({
  id: true,
  createdAt: true,
});

export type InsertSubject = z.infer<typeof insertSubjectSchema>;
export type Subject = typeof subjects.$inferSelect;

// Levels table - Available levels
export const levels = pgTable("levels", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  levelName: text("level_name").notNull().unique(), // e.g., "متقدم", "متوسط", "أساسي"
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Levels schemas
export const insertLevelSchema = createInsertSchema(levels).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertLevel = z.infer<typeof insertLevelSchema>;
export type Level = typeof levels.$inferSelect;

// Subject levels table - Relationship between subjects and levels
export const subjectLevels = pgTable("subject_levels", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  subjectId: varchar("subject_id")
    .notNull()
    .references(() => subjects.id, { onDelete: "cascade" }),
  levelId: varchar("level_id")
    .notNull()
    .references(() => levels.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Subject levels schemas
export const insertSubjectLevelSchema = createInsertSchema(subjectLevels).omit({
  id: true,
  createdAt: true,
});

export type InsertSubjectLevel = z.infer<typeof insertSubjectLevelSchema>;
export type SubjectLevel = typeof subjectLevels.$inferSelect;

// Attendance table - Track student attendance
export const attendance = pgTable("attendance", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  studentId: varchar("student_id")
    .notNull()
    .references(() => students.id, { onDelete: "cascade" }),
  classId: varchar("class_id")
    .notNull()
    .references(() => classes.id, { onDelete: "cascade" }),
  date: timestamp("date").notNull(), // Date of attendance
  status: text("status").notNull(), // present, absent, late, excused
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Attendance schemas
export const insertAttendanceSchema = createInsertSchema(attendance).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertAttendance = z.infer<typeof insertAttendanceSchema>;
export type Attendance = typeof attendance.$inferSelect;

// Teachers table - only contains teacher info, no subjects or phones
export const teachers = pgTable("teachers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  firstName: text("first_name").notNull(),
  secondName: text("second_name").notNull(),
  thirdName: text("third_name").notNull(),
  fourthName: text("fourth_name").notNull(),
  gender: text("gender"),
  dateOfBirth: text("date_of_birth"),
  salary: bigint("salary", { mode: "number" }),
  imageUrl: text("image_url"),
  qualification: text("qualification"),
  experience: integer("experience"),
  createdAt: timestamp("created_at").defaultNow().notNull(), // Hire date
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Teacher phones table - links teachers to phone numbers (one-to-many)
export const teacherPhones = pgTable("teacher_phones", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  teacherId: varchar("teacher_id")
    .notNull()
    .references(() => teachers.id, { onDelete: "cascade" }),
  phoneNumber: text("phone_number").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Class subjects junction table - links classes to subjects with level and teacher
export const classSubjects = pgTable("class_subjects", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  classId: varchar("class_id")
    .notNull()
    .references(() => classes.id, { onDelete: "cascade" }),
  subjectId: varchar("subject_id")
    .notNull()
    .references(() => subjects.id, { onDelete: "cascade" }),
  levelId: varchar("level_id")
    .notNull()
    .references(() => levels.id, { onDelete: "cascade" }),
  teacherId: varchar("teacher_id")
    .notNull()
    .references(() => teachers.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Class subjects schemas
export const insertClassSubjectSchema = createInsertSchema(classSubjects).omit({
  id: true,
  createdAt: true,
});

export type InsertClassSubject = z.infer<typeof insertClassSubjectSchema>;
export type ClassSubject = typeof classSubjects.$inferSelect;

// Student status history table - Track status changes over time (event-based)
export const studentStatusHistory = pgTable("student_status_history", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  studentId: varchar("student_id")
    .notNull()
    .references(() => students.id, { onDelete: "cascade" }),
  status: text("status").notNull(), // active, inactive, suspended, graduated, etc.
  effectiveAt: timestamp("effective_at").defaultNow().notNull(), // When this status became effective
  notes: text("notes"), // Optional notes about status change
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Student status history schemas
export const insertStudentStatusHistorySchema = createInsertSchema(studentStatusHistory).omit({
  id: true,
  effectiveAt: true,
  createdAt: true,
}).extend({
  effectiveAt: z.date().optional(), // Allow clients to optionally specify timestamp
});

export type InsertStudentStatusHistory = z.infer<typeof insertStudentStatusHistorySchema>;
export type StudentStatusHistory = typeof studentStatusHistory.$inferSelect;

// Teacher levels junction table - links teachers to levels and subjects
export const teacherLevels = pgTable("teacher_levels", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  teacherId: varchar("teacher_id")
    .notNull()
    .references(() => teachers.id, { onDelete: "cascade" }),
  subjectId: varchar("subject_id")
    .notNull()
    .references(() => subjects.id, { onDelete: "cascade" }),
  levelId: varchar("level_id")
    .notNull()
    .references(() => levels.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Teacher levels schemas
export const insertTeacherLevelSchema = createInsertSchema(teacherLevels).omit({
  id: true,
  createdAt: true,
});

export type InsertTeacherLevel = z.infer<typeof insertTeacherLevelSchema>;
export type TeacherLevel = typeof teacherLevels.$inferSelect;

export const insertTeacherSchema = createInsertSchema(teachers).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateTeacherSchema = insertTeacherSchema.partial();

export type InsertTeacher = z.infer<typeof insertTeacherSchema>;
export type Teacher = typeof teachers.$inferSelect;

// Teacher phones schemas
export const insertTeacherPhoneSchema = createInsertSchema(teacherPhones).omit({
  id: true,
  createdAt: true,
});

export type InsertTeacherPhone = z.infer<typeof insertTeacherPhoneSchema>;
export type TeacherPhone = typeof teacherPhones.$inferSelect;
