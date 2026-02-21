# Patente B - Italian Driving License Preparation App

## Overview
Bilingual (Italian/Arabic) web application for Italian driving license (Patente B) preparation. Features quiz engine with multiple modes, user authentication, progress tracking, and full RTL support for Arabic. Includes comprehensive admin panel for content management.

## Architecture
- **Frontend**: React + Vite + TailwindCSS + shadcn/ui
- **Backend**: Express.js with express-session for authentication
- **Database**: PostgreSQL with Drizzle ORM
- **Auth**: Local sessions with bcryptjs (NOT Replit Auth)
- **Routing**: wouter (frontend), Express routes (backend)

## Key Files
- `shared/schema.ts` - Database schema (users, chapters, lessons, questions, quiz_results, quiz_answers, user_lesson_progress, site_settings, teacher_students, teacher_notifications, teacher_messages)
- `server/routes.ts` - All API endpoints (auth, chapters, lessons, quiz, dashboard, profile, admin, teacher)
- `server/storage.ts` - Database CRUD operations + seed data + admin operations + teacher operations
- `server/db.ts` - Database connection
- `client/src/App.tsx` - Main app with routing + Footer
- `client/src/lib/i18n.ts` - Translations (Italian/Arabic)
- `client/src/contexts/LanguageContext.tsx` - Language switching + RTL
- `client/src/contexts/AuthContext.tsx` - Authentication state
- `client/src/components/QuizEngine.tsx` - Quiz engine (true/false, timer, navigation, auto-advance)
- `client/src/components/Navbar.tsx` - Navigation bar with avatar dropdown + admin link
- `client/src/components/Footer.tsx` - Site footer (3-column: Info, Links, Contacts + copyright bar)
- `client/src/components/TextToSpeech.tsx` - Text-to-speech lesson reader (play/pause/reset)
- `client/src/components/MotivationalBanner.tsx` - Hadith/motivational banner with dynamic colors
- `client/src/contexts/SiteSettingsContext.tsx` - Dynamic site settings context (colors, logo, features)
- `client/src/pages/admin.tsx` - Admin panel with 7 management tabs
- `client/src/pages/profile.tsx` - User profile management page
- `client/src/pages/forgot-password.tsx` - Password reset request page
- `client/src/pages/legal.tsx` - Privacy Policy, Terms, Cookie Policy placeholder pages

## Admin Panel (/admin)
Admin account: khonourkho@gmail.com (role: admin)
Tabs:
1. Dashboard - Global statistics (users, quizzes, chapters, lessons, questions, avg score)
2. Capitoli - CRUD chapters with publish/hide toggle
3. Lezioni - CRUD lessons with chapter filter and publish/hide
4. Domande - CRUD questions with chapter filter and publish/hide
5. Utenti - User management (view, edit details, reset passwords, create new users, block/unblock, delete) + password reset requests display
6. Statistiche - Most wrong questions with error count/rate
7. Impostazioni - Exam criteria, home messages, feature toggles, footer text, site logo upload, color customization (navbar, footer, hadith banner)

## Admin API Routes
- GET /api/admin/stats - Global statistics
- GET /api/admin/most-wrong - Most wrong questions
- GET/POST /api/admin/chapters - Chapter CRUD
- PUT/DELETE /api/admin/chapters/:id
- GET/POST /api/admin/lessons - Lesson CRUD
- PUT/DELETE /api/admin/lessons/:id
- POST /api/admin/lessons/:id/media - Upload lesson media (photo/video)
- DELETE /api/admin/lessons/:id/media - Remove lesson media
- GET/POST /api/admin/questions - Question CRUD
- PUT/DELETE /api/admin/questions/:id
- GET /api/admin/users - User list
- PUT /api/admin/users/:id - Edit user details (username, email, name, role)
- PUT /api/admin/users/:id/password - Admin reset user password
- PUT /api/admin/users/:id/block - Block/unblock user
- DELETE /api/admin/users/:id - Delete user
- POST /api/admin/users - Create new user
- GET /api/admin/reset-requests - Get pending password reset requests
- POST /api/admin/logo - Upload site logo
- DELETE /api/admin/logo - Remove site logo
- GET/PUT /api/admin/settings - Site settings
- GET /api/settings/public - Public settings (allowlist filtered, no sensitive data)
- POST /api/auth/reset-password-request - User password reset request (public)

## Database Tables
- users: id, username, email, password, firstName, lastName, profileImageUrl, role, languagePreference, isBlocked, createdAt
- chapters: id, titleIt, titleAr, descriptionIt, descriptionAr, categoryIt, categoryAr, orderNum, iconName, published
- lessons: id, chapterId, titleIt, titleAr, contentIt, contentAr, mediaUrl, mediaType, orderNum, published
- questions: id, chapterId, textIt, textAr, isTrue, explanationIt, explanationAr, blockCode, published
- quiz_results: id, userId, mode, score, total, timeSpent, createdAt
- quiz_answers: id, quizResultId, questionId, userAnswer, isCorrect
- user_lesson_progress: id, userId, lessonId, visitedAt, completed
- site_settings: id, key, value

## Features
- 25 chapters covering all driving license topics
- True/false quiz format with 30 questions, 20-minute timer
- Three quiz modes: general (random), chapter-specific, error-focused
- Bilingual content (Italian + Arabic) with RTL support
- User dashboard with exam readiness evaluation
- Progress tracking per chapter/lesson with completion confirmation
- Session-based authentication with bcrypt password hashing
- User profile management: editable name/email, profile photo upload, password change with strength meter
- Admin panel with full content management
- Publish/hide content (chapters, lessons, questions)
- User management (block, delete, edit details, create, reset passwords)
- Password reset request from login page (admin reviews and resets)
- Site logo upload/management from admin settings
- Color customization: navbar, footer, hadith banner (background/text), primary/accent colors
- Dynamic site settings via SiteSettingsContext (colors, logo, features applied globally)
- Configurable exam readiness criteria
- Feature toggles (TTS, quiz, dashboard)
- Footer with 3-column layout (Info, Links, Contacts) + copyright bar + dynamic colors/logo
- Legal pages: Privacy Policy, Terms, Cookie Policy (placeholder)

## Running
- `npm run dev` starts the Express + Vite development server on port 5000
- `npm run db:push` syncs database schema

## User Preferences
- Local authentication (express-session + bcrypt), NOT Replit Auth
- Quiz format: true/false with 30 questions per quiz
- Pass threshold: 87% (4 errors max out of 30)
- Bilingual: Italian primary, Arabic secondary with full RTL

## Teacher System
- Teachers created by admin (role: "teacher") via admin panel
- Students select teacher during registration; creates pending enrollment request
- Teacher dashboard (/teacher): manage students, view pending requests, messaging, notifications
- Enrollment workflow: pending -> accepted/rejected by teacher
- Exam readiness: teacher can toggle student's exam-ready status
- Bidirectional messaging between teacher and accepted students
- Teacher notifications for enrollment requests
- Student can view their teacher and send messages

### Teacher API Routes
- GET /api/teachers - Public list of teachers (for registration selector)
- GET /api/teacher/students - Teacher's accepted students with stats
- GET /api/teacher/pending - Pending enrollment requests
- PUT /api/teacher/enrollment/:id/accept - Accept enrollment (ownership verified)
- PUT /api/teacher/enrollment/:id/reject - Reject enrollment (ownership verified)
- DELETE /api/teacher/students/:studentId - Remove student
- PUT /api/teacher/students/:studentId/exam-ready - Toggle exam readiness
- GET /api/teacher/students/:studentId/progress - View student progress/quiz history
- GET /api/teacher/notifications - Teacher notifications
- GET /api/teacher/notifications/count - Unread notification count
- PUT /api/teacher/notifications/:id/read - Mark notification read
- GET/POST /api/teacher/messages/:studentId - Teacher-student messages
- GET /api/student/messages - Student's messages with teacher
- POST /api/student/messages - Student sends message to teacher
- GET /api/student/teacher - Get student's assigned teacher

### Teacher Database Tables
- teacher_students: id, teacherId, studentId, status (pending/accepted/rejected), examReady, createdAt
- teacher_notifications: id, teacherId, studentId, type, message, isRead, createdAt
- teacher_messages: id, teacherId, studentId, senderRole (teacher/student), message, isRead, createdAt

## Recent Changes (2026-02-21)
- Imported 7,106 official driving license questions from Ministry PDF (590 pages)
- Added imageUrl field to questions table for question images (road signs, panels, etc.)
- Extracted ~3,946 question images to client/public/question-images/
- Questions organized into 25+ chapters by topic (segnali di pericolo, divieto, obbligo, indicazione, etc.)
- QuizEngine displays question images above question text during quiz and in results
- Admin questions table shows image thumbnails
- Import script: scripts/import-questions.ts (PDF parser with chapter mapping)
- Added /api/student/enrollment endpoint for enrollment status tracking
- Select-teacher page shows "Richiedi" button and pending enrollment status

## Recent Changes (2026-02-13)
- Added complete teacher management system (schema, storage, routes, UI)
- Phone field added to users table and registration form
- Teacher selector on registration page with enrollment request workflow
- Teacher dashboard page with student management, messaging, notifications
- Admin panel: teacher role option in user creation and editing
- Navbar shows "I miei studenti" link for teacher accounts
- i18n: Added teacher-related translations in Italian and Arabic

## Recent Changes (2026-02-12)
- Enhanced admin user management: edit user details (username, email, firstName, lastName, role), create new users, admin password reset
- Added password reset request system: /forgot-password route, admin sees pending requests in Users tab
- Site logo upload/management in admin Settings tab (stored in uploads/logo/)
- Color customization: navbar, footer, hadith banner bg/text colors from admin Settings
- SiteSettingsContext provides dynamic settings to Navbar, Footer, MotivationalBanner
- Security: Public settings endpoint uses allowlist (only safe prefixes exposed)
- All admin routes protected with requireAdmin middleware

## Recent Changes (2026-02-08)
- Added comprehensive admin panel with 7 tabs
- Schema updated: isBlocked, createdAt on users; published on chapters/lessons/questions; site_settings table
- Admin account seeded on startup
- Admin API routes with requireAdmin middleware
- Navbar shows "Pannello Admin" link for admin users
- Blocked users cannot login
- Public settings API for frontend feature toggles
