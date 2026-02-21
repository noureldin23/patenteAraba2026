import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, boolean, timestamp, serial, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  firstName: text("first_name").notNull().default(""),
  lastName: text("last_name").notNull().default(""),
  phone: text("phone").notNull().default(""),
  profileImageUrl: text("profile_image_url"),
  role: text("role").notNull().default("user"),
  languagePreference: text("language_preference").notNull().default("it"),
  isBlocked: boolean("is_blocked").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const chapters = pgTable("chapters", {
  id: serial("id").primaryKey(),
  titleIt: text("title_it").notNull(),
  titleAr: text("title_ar").notNull(),
  descriptionIt: text("description_it").notNull().default(""),
  descriptionAr: text("description_ar").notNull().default(""),
  categoryIt: text("category_it").notNull().default(""),
  categoryAr: text("category_ar").notNull().default(""),
  orderNum: integer("order_num").notNull().default(0),
  iconName: text("icon_name").notNull().default("BookOpen"),
  published: boolean("published").notNull().default(true),
});

export const lessons = pgTable("lessons", {
  id: serial("id").primaryKey(),
  chapterId: integer("chapter_id").notNull(),
  titleIt: text("title_it").notNull(),
  titleAr: text("title_ar").notNull(),
  contentIt: text("content_it").notNull(),
  contentAr: text("content_ar").notNull(),
  mediaUrl: text("media_url"),
  mediaType: text("media_type"),
  orderNum: integer("order_num").notNull().default(0),
  published: boolean("published").notNull().default(true),
});

export const questions = pgTable("questions", {
  id: serial("id").primaryKey(),
  chapterId: integer("chapter_id").notNull(),
  textIt: text("text_it").notNull(),
  textAr: text("text_ar").notNull(),
  isTrue: boolean("is_true").notNull(),
  explanationIt: text("explanation_it").notNull().default(""),
  explanationAr: text("explanation_ar").notNull().default(""),
  imageUrl: text("image_url"),
  blockCode: text("block_code").notNull().default(""),
  published: boolean("published").notNull().default(true),
});

export const quizResults = pgTable("quiz_results", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  mode: text("mode").notNull(),
  score: integer("score").notNull(),
  total: integer("total").notNull(),
  timeSpent: integer("time_spent").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const quizAnswers = pgTable("quiz_answers", {
  id: serial("id").primaryKey(),
  quizResultId: integer("quiz_result_id").notNull(),
  questionId: integer("question_id").notNull(),
  userAnswer: boolean("user_answer").notNull(),
  isCorrect: boolean("is_correct").notNull(),
});

export const userLessonProgress = pgTable("user_lesson_progress", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  lessonId: integer("lesson_id").notNull(),
  visitedAt: timestamp("visited_at").notNull().defaultNow(),
  completed: boolean("completed").notNull().default(false),
});

export const siteSettings = pgTable("site_settings", {
  id: serial("id").primaryKey(),
  key: text("key").notNull().unique(),
  value: text("value").notNull().default(""),
});

export const teacherStudents = pgTable("teacher_students", {
  id: serial("id").primaryKey(),
  teacherId: integer("teacher_id").notNull(),
  studentId: integer("student_id").notNull(),
  status: text("status").notNull().default("pending"),
  examReady: boolean("exam_ready").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const teacherNotifications = pgTable("teacher_notifications", {
  id: serial("id").primaryKey(),
  teacherId: integer("teacher_id").notNull(),
  studentId: integer("student_id").notNull(),
  type: text("type").notNull().default("enrollment_request"),
  message: text("message").notNull().default(""),
  isRead: boolean("is_read").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const teacherMessages = pgTable("teacher_messages", {
  id: serial("id").primaryKey(),
  teacherId: integer("teacher_id").notNull(),
  studentId: integer("student_id").notNull(),
  senderRole: text("sender_role").notNull(),
  message: text("message").notNull(),
  isRead: boolean("is_read").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  email: true,
  password: true,
});

export const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

export const insertChapterSchema = createInsertSchema(chapters).omit({ id: true });
export const insertLessonSchema = createInsertSchema(lessons).omit({ id: true });
export const insertQuestionSchema = createInsertSchema(questions).omit({ id: true });
export const insertQuizResultSchema = createInsertSchema(quizResults).omit({ id: true, createdAt: true });
export const insertQuizAnswerSchema = createInsertSchema(quizAnswers).omit({ id: true });
export const insertUserLessonProgressSchema = createInsertSchema(userLessonProgress).omit({ id: true, visitedAt: true });
export const insertSiteSettingSchema = createInsertSchema(siteSettings).omit({ id: true });
export const insertTeacherStudentSchema = createInsertSchema(teacherStudents).omit({ id: true, createdAt: true });
export const insertTeacherNotificationSchema = createInsertSchema(teacherNotifications).omit({ id: true, createdAt: true });
export const insertTeacherMessageSchema = createInsertSchema(teacherMessages).omit({ id: true, createdAt: true });

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Chapter = typeof chapters.$inferSelect;
export type Lesson = typeof lessons.$inferSelect;
export type Question = typeof questions.$inferSelect;
export type QuizResult = typeof quizResults.$inferSelect;
export type QuizAnswer = typeof quizAnswers.$inferSelect;
export type UserLessonProgress = typeof userLessonProgress.$inferSelect;
export type SiteSetting = typeof siteSettings.$inferSelect;
export type TeacherStudent = typeof teacherStudents.$inferSelect;
export type TeacherNotification = typeof teacherNotifications.$inferSelect;
export type TeacherMessage = typeof teacherMessages.$inferSelect;
