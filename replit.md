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
- `shared/schema.ts` - Database schema (users, chapters, lessons, questions, quiz_results, quiz_answers, user_lesson_progress, site_settings)
- `server/routes.ts` - All API endpoints (auth, chapters, lessons, quiz, dashboard, profile, admin)
- `server/storage.ts` - Database CRUD operations + seed data + admin operations
- `server/db.ts` - Database connection
- `client/src/App.tsx` - Main app with routing + Footer
- `client/src/lib/i18n.ts` - Translations (Italian/Arabic)
- `client/src/contexts/LanguageContext.tsx` - Language switching + RTL
- `client/src/contexts/AuthContext.tsx` - Authentication state
- `client/src/components/QuizEngine.tsx` - Quiz engine (true/false, timer, navigation, auto-advance)
- `client/src/components/Navbar.tsx` - Navigation bar with avatar dropdown + admin link
- `client/src/components/Footer.tsx` - Site footer (3-column: Info, Links, Contacts + copyright bar)
- `client/src/components/TextToSpeech.tsx` - Text-to-speech lesson reader (play/pause/reset)
- `client/src/pages/admin.tsx` - Admin panel with 7 management tabs
- `client/src/pages/profile.tsx` - User profile management page
- `client/src/pages/legal.tsx` - Privacy Policy, Terms, Cookie Policy placeholder pages

## Admin Panel (/admin)
Admin account: khonourkho@gmail.com (role: admin)
Tabs:
1. Dashboard - Global statistics (users, quizzes, chapters, lessons, questions, avg score)
2. Capitoli - CRUD chapters with publish/hide toggle
3. Lezioni - CRUD lessons with chapter filter and publish/hide
4. Domande - CRUD questions with chapter filter and publish/hide
5. Utenti - User management (view, block/unblock, delete)
6. Statistiche - Most wrong questions with error count/rate
7. Impostazioni - Exam criteria, home messages, feature toggles, footer text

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
- PUT /api/admin/users/:id/block - Block/unblock user
- DELETE /api/admin/users/:id - Delete user
- GET/PUT /api/admin/settings - Site settings
- GET /api/settings/public - Public settings (for frontend)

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
- User management (block, delete)
- Configurable exam readiness criteria
- Feature toggles (TTS, quiz, dashboard)
- Footer with 3-column layout (Info, Links, Contacts) + copyright bar
- Legal pages: Privacy Policy, Terms, Cookie Policy (placeholder)

## Running
- `npm run dev` starts the Express + Vite development server on port 5000
- `npm run db:push` syncs database schema

## User Preferences
- Local authentication (express-session + bcrypt), NOT Replit Auth
- Quiz format: true/false with 30 questions per quiz
- Pass threshold: 87% (4 errors max out of 30)
- Bilingual: Italian primary, Arabic secondary with full RTL

## Recent Changes (2026-02-08)
- Added comprehensive admin panel with 7 tabs
- Schema updated: isBlocked, createdAt on users; published on chapters/lessons/questions; site_settings table
- Admin account seeded on startup
- Admin API routes with requireAdmin middleware
- Navbar shows "Pannello Admin" link for admin users
- Blocked users cannot login
- Public settings API for frontend feature toggles
