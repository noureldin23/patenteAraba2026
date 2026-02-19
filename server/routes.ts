import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import session from "express-session";
import pgSession from "connect-pg-simple";
import bcrypt from "bcryptjs";
import multer from "multer";
import path from "path";
import fs from "fs";

declare module "express-session" {
  interface SessionData {
    userId?: number;
  }
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  const PgStore = pgSession(session);

  app.use(
    session({
      store: new PgStore({
        conString: process.env.DATABASE_URL,
        createTableIfMissing: true,
      }),
      secret: process.env.SESSION_SECRET || "patente-b-secret-key-2024",
      resave: false,
      saveUninitialized: false,
      cookie: {
        maxAge: 30 * 24 * 60 * 60 * 1000,
        httpOnly: true,
        secure: false,
        sameSite: "lax",
      },
    })
  );

  function requireAuth(req: Request, res: Response, next: Function) {
    if (!req.session.userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    next();
  }

  app.post("/api/auth/register", async (req: Request, res: Response) => {
    try {
      const { username, email, password, firstName, lastName, languagePreference, phone, teacherId } = req.body;
      if (!username || !email || !password) {
        return res.status(400).json({ message: "Missing fields" });
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({ message: "Invalid email format", code: "INVALID_EMAIL" });
      }
      if (password.length < 8) {
        return res.status(400).json({ message: "Password must be at least 8 characters" });
      }
      if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password) || !/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
        return res.status(400).json({ message: "Password must contain uppercase, lowercase, number, and special character" });
      }

      const existingUsername = await storage.getUserByUsername(username);
      if (existingUsername) {
        return res.status(409).json({ message: "Username already exists", code: "USERNAME_TAKEN" });
      }

      const existingEmail = await storage.getUserByEmail(email);
      if (existingEmail) {
        return res.status(409).json({ message: "Email already registered", code: "EMAIL_TAKEN" });
      }

      const user = await storage.createUser({ username, email, password });
      const profileData: Record<string, any> = {};
      if (firstName) profileData.firstName = firstName;
      if (lastName) profileData.lastName = lastName;
      if (phone) profileData.phone = phone;
      if (languagePreference === "ar" || languagePreference === "it") {
        profileData.languagePreference = languagePreference;
      }

      if (Object.keys(profileData).length > 0) {
        const updated = await storage.updateUserProfile(user.id, profileData);
        if (updated) {
          req.session.userId = updated.id;
          if (teacherId) {
            const teacher = await storage.getUser(teacherId);
            if (teacher && teacher.role === "teacher") {
              await storage.createEnrollmentRequest(teacherId, updated.id);
              await storage.createTeacherNotification(teacherId, updated.id, "enrollment_request",
                `${updated.firstName || updated.username} ${updated.lastName || ""} vuole iscriversi come tuo studente.`);
            }
          }
          const { password: _, ...safeUser } = updated;
          return res.json(safeUser);
        }
      }
      req.session.userId = user.id;
      if (teacherId) {
        const teacher = await storage.getUser(teacherId);
        if (teacher && teacher.role === "teacher") {
          await storage.createEnrollmentRequest(teacherId, user.id);
          await storage.createTeacherNotification(teacherId, user.id, "enrollment_request",
            `${user.firstName || user.username} ${user.lastName || ""} vuole iscriversi come tuo studente.`);
        }
      }
      const { password: _, ...safeUser } = user;
      res.json(safeUser);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/auth/login", async (req: Request, res: Response) => {
    try {
      const { username, password } = req.body;
      if (!username || !password) {
        return res.status(400).json({ message: "Missing fields" });
      }

      let user = await storage.getUserByUsername(username);
      if (!user) {
        user = await storage.getUserByEmail(username);
      }
      if (!user) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      const valid = await bcrypt.compare(password, user.password);
      if (!valid) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      if (user.isBlocked) {
        return res.status(403).json({ message: "Account bloccato" });
      }

      req.session.userId = user.id;
      const { password: _, ...safeUser } = user;
      res.json(safeUser);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/auth/logout", (req: Request, res: Response) => {
    req.session.destroy(() => {
      res.json({ ok: true });
    });
  });

  app.get("/api/auth/me", async (req: Request, res: Response) => {
    if (!req.session.userId) {
      return res.status(401).json({ message: "Not logged in" });
    }
    const user = await storage.getUser(req.session.userId);
    if (!user) {
      return res.status(401).json({ message: "User not found" });
    }
    const { password: _, ...safeUser } = user;
    res.json(safeUser);
  });

  app.get("/api/chapters", async (req: Request, res: Response) => {
    try {
      const allChapters = await storage.getAllChapters();
      const publishedChapters = allChapters.filter(ch => ch.published);
      const result = await Promise.all(
        publishedChapters.map(async (ch) => {
          const qCount = await storage.getQuestionsCount(ch.id);
          let progress = 0;
          if (req.session.userId) {
            progress = await storage.getChapterProgress(req.session.userId, ch.id);
          }
          return { ...ch, questionsCount: qCount, progress };
        })
      );
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.get("/api/chapters/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const chapter = await storage.getChapter(id);
      if (!chapter || !chapter.published) {
        return res.status(404).json({ message: "Chapter not found" });
      }
      const chapterLessons = (await storage.getLessonsByChapter(id)).filter(l => l.published);
      const questionsCount = await storage.getQuestionsCount(id);
      let completedLessonIds: number[] = [];
      if (req.session.userId) {
        completedLessonIds = await storage.getCompletedLessonsForChapter(req.session.userId, id);
      }
      res.json({ chapter, lessons: chapterLessons, questionsCount, completedLessonIds });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.get("/api/lessons/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const lesson = await storage.getLesson(id);
      if (!lesson || !lesson.published) {
        return res.status(404).json({ message: "Lesson not found" });
      }
      const chapter = await storage.getChapter(lesson.chapterId);
      if (!chapter || !chapter.published) {
        return res.status(404).json({ message: "Lesson not found" });
      }
      res.json({ lesson, chapter });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/lessons/:id/visit", requireAuth, async (req: Request, res: Response) => {
    try {
      const lessonId = parseInt(req.params.id);
      await storage.markLessonVisited(req.session.userId!, lessonId);
      res.json({ ok: true });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/lessons/:id/complete", requireAuth, async (req: Request, res: Response) => {
    try {
      const lessonId = parseInt(req.params.id);
      await storage.markLessonCompleted(req.session.userId!, lessonId);
      res.json({ ok: true });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.get("/api/lessons/:id/status", requireAuth, async (req: Request, res: Response) => {
    try {
      const lessonId = parseInt(req.params.id);
      const completed = await storage.isLessonCompleted(req.session.userId!, lessonId);
      res.json({ completed });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.get("/api/quiz/questions", async (req: Request, res: Response) => {
    try {
      const mode = req.query.mode as string;
      const chapterId = req.query.chapterId ? parseInt(req.query.chapterId as string) : undefined;
      let quizQuestions;

      if (mode === "chapter" && chapterId) {
        const allChapterQs = await storage.getQuestionsByChapter(chapterId);
        quizQuestions = shuffleArray(allChapterQs).slice(0, 30);
      } else if (mode === "errors" && req.session.userId) {
        const errorIds = await storage.getUserErrorQuestionIds(req.session.userId, 30);
        if (errorIds.length === 0) {
          return res.json([]);
        }
        quizQuestions = await storage.getQuestionsByIds(errorIds);
        quizQuestions = shuffleArray(quizQuestions);
      } else {
        quizQuestions = await storage.getRandomQuestions(30);
      }

      res.json(quizQuestions);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/quiz/submit", requireAuth, async (req: Request, res: Response) => {
    try {
      const { mode, score, total, timeSpent, answers } = req.body;
      const result = await storage.saveQuizResult(req.session.userId!, mode, score, total, timeSpent);
      await storage.saveQuizAnswers(result.id, answers);
      res.json({ ok: true, resultId: result.id });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.get("/api/dashboard", requireAuth, async (req: Request, res: Response) => {
    try {
      const userId = req.session.userId!;
      const progress = await storage.getUserProgress(userId);
      const recentQuizzes = await storage.getQuizResults(userId, 10);
      const topErrors = await storage.getUserErrors(userId, 10);
      const allChapters = await storage.getAllChapters();

      const totalChapters = allChapters.length;
      const overallProgress = totalChapters > 0 ? Math.round((progress.chaptersStarted / totalChapters) * 100) : 0;

      let readinessStatus: "ready" | "almost" | "not_ready" = "not_ready";
      let message = "Fai più quiz per ottenere una valutazione accurata.";
      let messageAr = "قم بإجراء المزيد من الاختبارات للحصول على تقييم دقيق.";
      const suggestions: string[] = [];
      const suggestionsAr: string[] = [];

      if (progress.totalQuizzes >= 5) {
        if (progress.avgScore >= 85 && progress.totalQuizzes >= 10) {
          readinessStatus = "ready";
          message = "Ottimo lavoro! I tuoi risultati sono molto buoni.";
          messageAr = "عمل ممتاز! نتائجك جيدة جدًا.";
        } else if (progress.avgScore >= 70) {
          readinessStatus = "almost";
          message = "Sei quasi pronto! Continua a esercitarti.";
          messageAr = "أنت شبه جاهز! استمر في التمرين.";
        } else {
          message = "Hai bisogno di più pratica. Concentrati sui capitoli difficili.";
          messageAr = "تحتاج إلى المزيد من التمرين. ركز على الفصول الصعبة.";
        }

        if (progress.avgScore < 85) {
          suggestions.push("Porta la media sopra 85%");
          suggestionsAr.push("ارفع المعدل فوق 85%");
        }
        if (topErrors.length > 0) {
          suggestions.push("Fai il quiz sui tuoi errori");
          suggestionsAr.push("قم بإجراء اختبار أخطائك");
        }
        if (progress.totalQuizzes < 10) {
          suggestions.push("Completa almeno 10 quiz");
          suggestionsAr.push("أكمل 10 اختبارات على الأقل");
        }
      } else {
        suggestions.push("Completa almeno 5 quiz per la valutazione");
        suggestionsAr.push("أكمل 5 اختبارات على الأقل للتقييم");
      }

      res.json({
        totalQuizzes: progress.totalQuizzes,
        averageScore: progress.avgScore,
        totalStudyTime: progress.totalTime,
        overallProgress,
        recentQuizzes,
        topErrors,
        readiness: {
          status: readinessStatus,
          message,
          messageAr,
          suggestions,
          suggestionsAr,
        },
      });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  const uploadsDir = path.join(process.cwd(), "uploads", "profiles");
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  const lessonMediaDir = path.join(process.cwd(), "uploads", "lessons");
  if (!fs.existsSync(lessonMediaDir)) {
    fs.mkdirSync(lessonMediaDir, { recursive: true });
  }

  const logoDir = path.join(process.cwd(), "uploads", "logo");
  if (!fs.existsSync(logoDir)) {
    fs.mkdirSync(logoDir, { recursive: true });
  }

  const upload = multer({
    storage: multer.diskStorage({
      destination: (_req, _file, cb) => cb(null, uploadsDir),
      filename: (_req, file, cb) => {
        const ext = path.extname(file.originalname) || ".jpg";
        cb(null, `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`);
      },
    }),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"];
      cb(null, allowed.includes(file.mimetype));
    },
  });

  const logoUpload = multer({
    storage: multer.diskStorage({
      destination: (_req, _file, cb) => cb(null, logoDir),
      filename: (_req, file, cb) => {
        const ext = path.extname(file.originalname) || ".png";
        cb(null, `logo${ext}`);
      },
    }),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/svg+xml"];
      cb(null, allowed.includes(file.mimetype));
    },
  });

  const lessonMediaUpload = multer({
    storage: multer.diskStorage({
      destination: (_req, _file, cb) => cb(null, lessonMediaDir),
      filename: (_req, file, cb) => {
        const ext = path.extname(file.originalname) || ".jpg";
        cb(null, `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`);
      },
    }),
    limits: { fileSize: 50 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif", "video/mp4", "video/webm", "video/quicktime"];
      cb(null, allowed.includes(file.mimetype));
    },
  });

  app.use("/uploads", (await import("express")).default.static(path.join(process.cwd(), "uploads")));

  app.get("/api/profile", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = await storage.getUser(req.session.userId!);
      if (!user) return res.status(404).json({ message: "User not found" });
      const { password: _, ...safeUser } = user;
      res.json(safeUser);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.put("/api/profile", requireAuth, async (req: Request, res: Response) => {
    try {
      const { firstName, lastName, languagePreference } = req.body;
      const profileData: Record<string, any> = {};
      if (firstName !== undefined) profileData.firstName = firstName;
      if (lastName !== undefined) profileData.lastName = lastName;
      if (languagePreference === "ar" || languagePreference === "it") {
        profileData.languagePreference = languagePreference;
      }
      const updated = await storage.updateUserProfile(req.session.userId!, profileData);
      if (!updated) return res.status(404).json({ message: "User not found" });
      const { password: _, ...safeUser } = updated;
      res.json(safeUser);
    } catch (err: any) {
      if (err.message?.includes("unique")) {
        return res.status(409).json({ message: "Email already in use" });
      }
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/profile/photo", requireAuth, upload.single("photo"), async (req: Request, res: Response) => {
    try {
      if (!req.file) return res.status(400).json({ message: "No file uploaded" });
      const imageUrl = `/uploads/profiles/${req.file.filename}`;
      const user = await storage.getUser(req.session.userId!);
      if (user?.profileImageUrl) {
        const oldPath = path.join(process.cwd(), user.profileImageUrl);
        if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
      }
      const updated = await storage.updateUserProfile(req.session.userId!, { profileImageUrl: imageUrl });
      if (!updated) return res.status(404).json({ message: "User not found" });
      const { password: _, ...safeUser } = updated;
      res.json(safeUser);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.delete("/api/profile/photo", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = await storage.getUser(req.session.userId!);
      if (user?.profileImageUrl) {
        const oldPath = path.join(process.cwd(), user.profileImageUrl);
        if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
      }
      const updated = await storage.updateUserProfile(req.session.userId!, { profileImageUrl: null });
      if (!updated) return res.status(404).json({ message: "User not found" });
      const { password: _, ...safeUser } = updated;
      res.json(safeUser);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  const PUBLIC_SETTING_PREFIXES = [
    "exam_", "feature_", "home_message_", "footer_",
    "color_", "site_logo",
  ];

  app.get("/api/settings/public", async (_req: Request, res: Response) => {
    try {
      const allSettings = await storage.getAllSettings();
      const publicSettings: Record<string, string> = {};
      for (const s of allSettings) {
        if (PUBLIC_SETTING_PREFIXES.some(prefix => s.key.startsWith(prefix))) {
          publicSettings[s.key] = s.value;
        }
      }
      res.json(publicSettings);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.put("/api/profile/password", requireAuth, async (req: Request, res: Response) => {
    try {
      const { currentPassword, newPassword } = req.body;
      if (!currentPassword || !newPassword) {
        return res.status(400).json({ message: "Missing fields" });
      }
      const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]).{8,}$/;
      if (!passwordRegex.test(newPassword)) {
        return res.status(400).json({ message: "Password does not meet requirements" });
      }
      const user = await storage.getUser(req.session.userId!);
      if (!user) return res.status(404).json({ message: "User not found" });
      const valid = await bcrypt.compare(currentPassword, user.password);
      if (!valid) return res.status(401).json({ message: "Current password is incorrect" });
      const hashed = await bcrypt.hash(newPassword, 10);
      await storage.updateUserPassword(req.session.userId!, hashed);
      res.json({ ok: true });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  async function requireAdmin(req: Request, res: Response, next: Function) {
    if (!req.session.userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    const user = await storage.getUser(req.session.userId);
    if (!user || user.role !== "admin") {
      return res.status(403).json({ message: "Forbidden" });
    }
    next();
  }

  app.get("/api/admin/stats", requireAdmin, async (_req: Request, res: Response) => {
    try {
      const stats = await storage.getGlobalStats();
      res.json(stats);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.get("/api/admin/most-wrong", requireAdmin, async (req: Request, res: Response) => {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 20;
      const result = await storage.getMostWrongQuestions(limit);
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.get("/api/admin/users", requireAdmin, async (_req: Request, res: Response) => {
    try {
      const allUsers = await storage.getAllUsers();
      res.json(allUsers.map(u => { const { password: _, ...safe } = u; return safe; }));
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.put("/api/admin/users/:id/block", requireAdmin, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const { blocked } = req.body;
      const updated = await storage.blockUser(id, blocked);
      if (!updated) return res.status(404).json({ message: "User not found" });
      const { password: _, ...safe } = updated;
      res.json(safe);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.delete("/api/admin/users/:id", requireAdmin, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const user = await storage.getUser(id);
      if (!user) return res.status(404).json({ message: "User not found" });
      if (user.role === "admin") return res.status(400).json({ message: "Cannot delete admin" });
      await storage.deleteUser(id);
      res.json({ ok: true });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.put("/api/admin/users/:id", requireAdmin, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const { username, email, firstName, lastName, role } = req.body;
      const user = await storage.getUser(id);
      if (!user) return res.status(404).json({ message: "User not found" });
      if (username && username !== user.username) {
        const existing = await storage.getUserByUsername(username);
        if (existing && existing.id !== id) return res.status(409).json({ message: "Username already taken" });
      }
      if (email && email !== user.email) {
        const existing = await storage.getUserByEmail(email);
        if (existing && existing.id !== id) return res.status(409).json({ message: "Email already taken" });
      }
      const updated = await storage.adminUpdateUser(id, { username, email, firstName, lastName, role });
      if (!updated) return res.status(404).json({ message: "User not found" });
      const { password: _, ...safe } = updated;
      res.json(safe);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.put("/api/admin/users/:id/password", requireAdmin, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const { newPassword } = req.body;
      if (!newPassword || newPassword.length < 6) {
        return res.status(400).json({ message: "Password must be at least 6 characters" });
      }
      const user = await storage.getUser(id);
      if (!user) return res.status(404).json({ message: "User not found" });
      const hashed = await bcrypt.hash(newPassword, 10);
      await storage.updateUserPassword(id, hashed);
      res.json({ ok: true });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/admin/users", requireAdmin, async (req: Request, res: Response) => {
    try {
      const { username, email, password, firstName, lastName, role } = req.body;
      if (!username || !email || !password) {
        return res.status(400).json({ message: "Username, email, and password are required" });
      }
      if (password.length < 8) {
        return res.status(400).json({ message: "Password must be at least 8 characters" });
      }
      if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password) || !/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
        return res.status(400).json({ message: "Password must contain uppercase, lowercase, number, and special character" });
      }
      const existingUsername = await storage.getUserByUsername(username);
      if (existingUsername) return res.status(409).json({ message: "Username already taken" });
      const existingEmail = await storage.getUserByEmail(email);
      if (existingEmail) return res.status(409).json({ message: "Email already registered" });
      const user = await storage.adminCreateUser({ username, email, password, firstName, lastName, role });
      const { password: _, ...safe } = user;
      res.json(safe);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/admin/logo", requireAdmin, logoUpload.single("logo"), async (req: Request, res: Response) => {
    try {
      if (!req.file) return res.status(400).json({ message: "No file uploaded" });
      const oldFiles = fs.readdirSync(logoDir).filter(f => f !== req.file!.filename);
      for (const f of oldFiles) {
        const oldPath = path.join(logoDir, f);
        if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
      }
      const logoUrl = `/uploads/logo/${req.file.filename}`;
      await storage.setSetting("site_logo", logoUrl);
      res.json({ logoUrl });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.delete("/api/admin/logo", requireAdmin, async (_req: Request, res: Response) => {
    try {
      const files = fs.readdirSync(logoDir);
      for (const f of files) {
        fs.unlinkSync(path.join(logoDir, f));
      }
      await storage.setSetting("site_logo", "");
      res.json({ ok: true });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/auth/reset-password-request", async (req: Request, res: Response) => {
    try {
      const { email } = req.body;
      if (!email) return res.status(400).json({ message: "Email is required" });
      const user = await storage.getUserByEmail(email);
      if (!user) return res.status(404).json({ message: "No account found with this email" });
      const token = Math.random().toString(36).slice(2) + Date.now().toString(36);
      await storage.setSetting(`reset_token_${user.id}`, `${token}|${Date.now() + 3600000}`);
      res.json({ ok: true, message: "Password reset request sent. Contact admin to complete the reset." });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.get("/api/admin/reset-requests", requireAdmin, async (_req: Request, res: Response) => {
    try {
      const allSettings = await storage.getAllSettings();
      const resetRequests: any[] = [];
      for (const s of allSettings) {
        if (s.key.startsWith("reset_token_")) {
          const userId = parseInt(s.key.replace("reset_token_", ""));
          const [token, expires] = s.value.split("|");
          if (Date.now() < parseInt(expires)) {
            const user = await storage.getUser(userId);
            if (user) {
              resetRequests.push({
                userId: user.id,
                username: user.username,
                email: user.email,
                firstName: user.firstName,
                lastName: user.lastName,
                requestedAt: new Date(parseInt(expires) - 3600000).toISOString(),
              });
            }
          }
        }
      }
      res.json(resetRequests);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.get("/api/admin/chapters", requireAdmin, async (_req: Request, res: Response) => {
    try {
      const allChapters = await storage.getAllChapters();
      res.json(allChapters);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/admin/chapters", requireAdmin, async (req: Request, res: Response) => {
    try {
      const chapter = await storage.createChapter(req.body);
      res.json(chapter);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.put("/api/admin/chapters/:id", requireAdmin, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const updated = await storage.updateChapter(id, req.body);
      if (!updated) return res.status(404).json({ message: "Chapter not found" });
      res.json(updated);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.delete("/api/admin/chapters/:id", requireAdmin, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteChapter(id);
      res.json({ ok: true });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.get("/api/admin/lessons", requireAdmin, async (req: Request, res: Response) => {
    try {
      const chapterId = req.query.chapterId ? parseInt(req.query.chapterId as string) : undefined;
      if (chapterId) {
        const chapterLessons = await storage.getLessonsByChapter(chapterId);
        return res.json(chapterLessons);
      }
      const allChapters = await storage.getAllChapters();
      const allLessons: any[] = [];
      for (const ch of allChapters) {
        const ls = await storage.getLessonsByChapter(ch.id);
        allLessons.push(...ls);
      }
      res.json(allLessons);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/admin/lessons", requireAdmin, async (req: Request, res: Response) => {
    try {
      const lesson = await storage.createLesson(req.body);
      res.json(lesson);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.put("/api/admin/lessons/:id", requireAdmin, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const updated = await storage.updateLesson(id, req.body);
      if (!updated) return res.status(404).json({ message: "Lesson not found" });
      res.json(updated);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.delete("/api/admin/lessons/:id", requireAdmin, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteLesson(id);
      res.json({ ok: true });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/admin/lessons/:id/media", requireAdmin, lessonMediaUpload.single("media"), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (!req.file) return res.status(400).json({ message: "No file uploaded" });
      const mediaUrl = `/uploads/lessons/${req.file.filename}`;
      const mediaType = req.file.mimetype.startsWith("video/") ? "video" : "image";
      const lesson = await storage.getLesson(id);
      if (!lesson) return res.status(404).json({ message: "Lesson not found" });
      if (lesson.mediaUrl) {
        const oldPath = path.join(process.cwd(), lesson.mediaUrl.replace(/^\//, ""));
        if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
      }
      const updated = await storage.updateLesson(id, { mediaUrl, mediaType });
      res.json(updated);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.delete("/api/admin/lessons/:id/media", requireAdmin, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const lesson = await storage.getLesson(id);
      if (!lesson) return res.status(404).json({ message: "Lesson not found" });
      if (lesson.mediaUrl) {
        const oldPath = path.join(process.cwd(), lesson.mediaUrl.replace(/^\//, ""));
        if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
      }
      const updated = await storage.updateLesson(id, { mediaUrl: null, mediaType: null });
      res.json(updated);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.get("/api/admin/questions", requireAdmin, async (req: Request, res: Response) => {
    try {
      const chapterId = req.query.chapterId ? parseInt(req.query.chapterId as string) : undefined;
      if (chapterId) {
        const result = await storage.getQuestionsByChapter(chapterId);
        return res.json(result);
      }
      const allQuestions = await storage.getAllQuestions();
      res.json(allQuestions);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/admin/questions", requireAdmin, async (req: Request, res: Response) => {
    try {
      const question = await storage.createQuestion(req.body);
      res.json(question);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.put("/api/admin/questions/:id", requireAdmin, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const updated = await storage.updateQuestion(id, req.body);
      if (!updated) return res.status(404).json({ message: "Question not found" });
      res.json(updated);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.delete("/api/admin/questions/:id", requireAdmin, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteQuestion(id);
      res.json({ ok: true });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.get("/api/admin/settings", requireAdmin, async (_req: Request, res: Response) => {
    try {
      const allSettings = await storage.getAllSettings();
      const settingsMap: Record<string, string> = {};
      for (const s of allSettings) {
        settingsMap[s.key] = s.value;
      }
      res.json(settingsMap);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.put("/api/admin/settings", requireAdmin, async (req: Request, res: Response) => {
    try {
      const settings = req.body as Record<string, string>;
      for (const [key, value] of Object.entries(settings)) {
        await storage.setSetting(key, value);
      }
      res.json({ ok: true });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  // Teacher routes
  async function requireTeacher(req: Request, res: Response, next: Function) {
    if (!req.session.userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    const user = await storage.getUser(req.session.userId);
    if (!user || user.role !== "teacher") {
      return res.status(403).json({ message: "Forbidden" });
    }
    next();
  }

  app.get("/api/teachers", async (_req: Request, res: Response) => {
    try {
      const teachers = await storage.getTeachersWithStudentCounts();
      res.json(teachers);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.get("/api/teacher/students", requireTeacher, async (req: Request, res: Response) => {
    try {
      const students = await storage.getTeacherStudents(req.session.userId!);
      res.json(students);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.get("/api/teacher/pending", requireTeacher, async (req: Request, res: Response) => {
    try {
      const pending = await storage.getPendingRequests(req.session.userId!);
      res.json(pending);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.put("/api/teacher/enrollment/:id/accept", requireTeacher, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const result = await storage.updateEnrollmentStatus(id, "accepted", req.session.userId!);
      if (!result) return res.status(404).json({ message: "Request not found or not yours" });
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.put("/api/teacher/enrollment/:id/reject", requireTeacher, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const result = await storage.updateEnrollmentStatus(id, "rejected", req.session.userId!);
      if (!result) return res.status(404).json({ message: "Request not found or not yours" });
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.delete("/api/teacher/students/:studentId", requireTeacher, async (req: Request, res: Response) => {
    try {
      const studentId = parseInt(req.params.studentId);
      await storage.removeStudent(req.session.userId!, studentId);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.put("/api/teacher/students/:studentId/exam-ready", requireTeacher, async (req: Request, res: Response) => {
    try {
      const studentId = parseInt(req.params.studentId);
      const result = await storage.toggleExamReady(req.session.userId!, studentId);
      if (!result) return res.status(404).json({ message: "Student not found" });
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.get("/api/teacher/students/:studentId/progress", requireTeacher, async (req: Request, res: Response) => {
    try {
      const studentId = parseInt(req.params.studentId);
      const ts = await storage.getTeacherStudentByIds(req.session.userId!, studentId);
      if (!ts || ts.status !== "accepted") return res.status(403).json({ message: "Not your student" });
      const progress = await storage.getUserProgress(studentId);
      const quizResults = await storage.getQuizResults(studentId, 20);
      const errors = await storage.getUserErrors(studentId, 10);
      res.json({ progress, quizResults, errors });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.get("/api/teacher/notifications", requireTeacher, async (req: Request, res: Response) => {
    try {
      const notifications = await storage.getTeacherNotifications(req.session.userId!);
      res.json(notifications);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.get("/api/teacher/notifications/count", requireTeacher, async (req: Request, res: Response) => {
    try {
      const count = await storage.getUnreadNotificationCount(req.session.userId!);
      res.json({ count });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.put("/api/teacher/notifications/:id/read", requireTeacher, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      await storage.markNotificationRead(id, req.session.userId!);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.get("/api/teacher/messages/:studentId", requireTeacher, async (req: Request, res: Response) => {
    try {
      const studentId = parseInt(req.params.studentId);
      const ts = await storage.getTeacherStudentByIds(req.session.userId!, studentId);
      if (!ts || ts.status !== "accepted") return res.status(403).json({ message: "Not your student" });
      const messages = await storage.getTeacherMessages(req.session.userId!, studentId);
      res.json(messages);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/teacher/messages/:studentId", requireTeacher, async (req: Request, res: Response) => {
    try {
      const studentId = parseInt(req.params.studentId);
      const { message } = req.body;
      if (!message?.trim()) return res.status(400).json({ message: "Message required" });
      const ts = await storage.getTeacherStudentByIds(req.session.userId!, studentId);
      if (!ts || ts.status !== "accepted") return res.status(403).json({ message: "Not your student" });
      const msg = await storage.sendTeacherMessage(req.session.userId!, studentId, "teacher", message.trim());
      res.json(msg);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.get("/api/student/messages", requireAuth, async (req: Request, res: Response) => {
    try {
      const messages = await storage.getStudentMessagesForStudent(req.session.userId!);
      res.json(messages);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/student/messages", requireAuth, async (req: Request, res: Response) => {
    try {
      const { message } = req.body;
      if (!message?.trim()) return res.status(400).json({ message: "Message required" });
      const teacher = await storage.getStudentTeacher(req.session.userId!);
      if (!teacher) return res.status(404).json({ message: "No teacher assigned" });
      const msg = await storage.sendTeacherMessage(teacher.id, req.session.userId!, "student", message.trim());
      res.json(msg);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.get("/api/student/teacher", requireAuth, async (req: Request, res: Response) => {
    try {
      const teacher = await storage.getStudentTeacher(req.session.userId!);
      if (!teacher) return res.json(null);
      res.json({ id: teacher.id, firstName: teacher.firstName, lastName: teacher.lastName, email: teacher.email });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.get("/api/student/enrollment", requireAuth, async (req: Request, res: Response) => {
    try {
      const enrollment = await storage.getStudentEnrollment(req.session.userId!);
      if (!enrollment) return res.json(null);
      res.json(enrollment);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/student/change-teacher", requireAuth, async (req: Request, res: Response) => {
    try {
      const { teacherId } = req.body;
      if (!teacherId) return res.status(400).json({ message: "Teacher ID required" });
      const teacher = await storage.getUser(teacherId);
      if (!teacher || teacher.role !== "teacher") return res.status(404).json({ message: "Teacher not found" });
      const enrollment = await storage.changeStudentTeacher(req.session.userId!, teacherId);
      await storage.createTeacherNotification(teacherId, req.session.userId!, "enrollment_request", `New enrollment request`);
      res.json(enrollment);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  await storage.seedDatabase();

  return httpServer;
}

function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}
