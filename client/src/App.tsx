import { Switch, Route } from "wouter";
import { useEffect, useRef } from "react";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { LanguageProvider, useLanguage } from "@/contexts/LanguageContext";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { SiteSettingsProvider } from "@/contexts/SiteSettingsContext";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import NotFound from "@/pages/not-found";
import HomePage from "@/pages/home";
import LoginPage from "@/pages/login";
import RegisterPage from "@/pages/register";
import ChapterPage from "@/pages/chapter";
import LessonPage from "@/pages/lesson";
import QuizPage from "@/pages/quiz";
import DashboardPage from "@/pages/dashboard";
import ChaptersListPage from "@/pages/chapters-list";
import ProfilePage from "@/pages/profile";
import { PrivacyPage, TermsPage, CookiePage } from "@/pages/legal";
import AdminPage from "@/pages/admin";
import ForgotPasswordPage from "@/pages/forgot-password";
import TeacherPage from "@/pages/teacher";
import SelectTeacherPage from "@/pages/select-teacher";

function LanguageSync() {
  const { user } = useAuth();
  const { syncFromUser } = useLanguage();
  const lastSyncedId = useRef<number | null>(null);

  useEffect(() => {
    if (user && user.languagePreference && user.id !== lastSyncedId.current) {
      lastSyncedId.current = user.id;
      syncFromUser(user.languagePreference);
    }
    if (!user) {
      lastSyncedId.current = null;
    }
  }, [user, syncFromUser]);

  return null;
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={HomePage} />
      <Route path="/login" component={LoginPage} />
      <Route path="/register" component={RegisterPage} />
      <Route path="/chapters" component={ChaptersListPage} />
      <Route path="/chapter/:id" component={ChapterPage} />
      <Route path="/lesson/:id" component={LessonPage} />
      <Route path="/quiz/general" component={QuizPage} />
      <Route path="/quiz/chapter/:id" component={QuizPage} />
      <Route path="/quiz/errors" component={QuizPage} />
      <Route path="/dashboard" component={DashboardPage} />
      <Route path="/profile" component={ProfilePage} />
      <Route path="/privacy" component={PrivacyPage} />
      <Route path="/terms" component={TermsPage} />
      <Route path="/cookie" component={CookiePage} />
      <Route path="/admin" component={AdminPage} />
      <Route path="/forgot-password" component={ForgotPasswordPage} />
      <Route path="/teacher" component={TeacherPage} />
      <Route path="/select-teacher" component={SelectTeacherPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <LanguageProvider>
          <AuthProvider>
            <LanguageSync />
            <SiteSettingsProvider>
              <div className="min-h-screen bg-background text-foreground flex flex-col">
                <Navbar />
                <main className="flex-1">
                  <Router />
                </main>
                <Footer />
              </div>
            </SiteSettingsProvider>
          </AuthProvider>
        </LanguageProvider>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
