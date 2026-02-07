# Patente B - Italian Driving License Preparation App

## Overview
Bilingual (Italian/Arabic) web application for Italian driving license (Patente B) preparation. Features quiz engine with multiple modes, user authentication, progress tracking, and full RTL support for Arabic.

## Architecture
- **Frontend**: React + Vite + TailwindCSS + shadcn/ui
- **Backend**: Express.js with express-session for authentication
- **Database**: PostgreSQL with Drizzle ORM
- **Auth**: Local sessions with bcryptjs (NOT Replit Auth)
- **Routing**: wouter (frontend), Express routes (backend)

## Key Files
- `shared/schema.ts` - Database schema (users with profile fields, chapters, lessons, questions, quiz_results, quiz_answers, user_lesson_progress)
- `server/routes.ts` - All API endpoints (auth, chapters, lessons, quiz, dashboard, profile management)
- `server/storage.ts` - Database CRUD operations + seed data
- `server/db.ts` - Database connection
- `client/src/App.tsx` - Main app with routing + Footer
- `client/src/lib/i18n.ts` - Translations (Italian/Arabic)
- `client/src/contexts/LanguageContext.tsx` - Language switching + RTL
- `client/src/contexts/AuthContext.tsx` - Authentication state
- `client/src/components/QuizEngine.tsx` - Quiz engine (true/false, timer, navigation, auto-advance)
- `client/src/components/Navbar.tsx` - Navigation bar with avatar dropdown
- `client/src/components/Footer.tsx` - Site footer (3-column: Info, Links, Contacts + copyright bar)
- `client/src/components/TextToSpeech.tsx` - Text-to-speech lesson reader (play/pause/reset)
- `client/src/pages/profile.tsx` - User profile management page
- `client/src/pages/legal.tsx` - Privacy Policy, Terms, Cookie Policy placeholder pages
- `client/src/pages/` - All pages (home, login, register, chapters, chapter, lesson, quiz, dashboard, profile, privacy, terms, cookie)

## Features
- 25 chapters covering all driving license topics
- True/false quiz format with 30 questions, 20-minute timer
- Three quiz modes: general (random), chapter-specific, error-focused
- Bilingual content (Italian + Arabic) with RTL support
- User dashboard with exam readiness evaluation
- Progress tracking per chapter/lesson with completion confirmation
- Session-based authentication with bcrypt password hashing
- User profile management: editable name/email, profile photo upload, password change with strength meter
- Personalized home page with avatar and greeting ("Ciao, {Nome}" / "مرحبًا، {الاسم}")
- Navbar avatar dropdown with Dashboard/Profile/Logout menu
- Text-to-speech lesson reading mode (play/pause/reset) using Web Speech API
- Quiz auto-advance after answering + submit button at top with confirmation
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

## Recent Changes (2026-02-07)
- Complete app rebuilt: schema, backend, frontend, seed data
- All features implemented and tested end-to-end
- Added user profile management: firstName/lastName/profileImageUrl fields in schema
- Profile page with photo upload, personal info editing, password change with strength meter
- Navbar updated with avatar dropdown menu (Dashboard/Profile/Logout)
- Home page personalized greeting with user avatar for logged-in users
- Full bilingual support for all new profile features (IT/AR)
