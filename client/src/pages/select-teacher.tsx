import { useLanguage } from "@/contexts/LanguageContext";
import { useAuth } from "@/contexts/AuthContext";
import { t } from "@/lib/i18n";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import {
  GraduationCap,
  Users,
  Check,
  Clock,
  ArrowLeft,
  Loader2,
} from "lucide-react";

export default function SelectTeacherPage() {
  const { lang, isRtl } = useLanguage();
  const { user } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  const { data: teachers = [], isLoading: loadingTeachers } = useQuery<any[]>({
    queryKey: ["/api/teachers"],
  });

  const { data: currentTeacher, isLoading: loadingCurrent } = useQuery<any>({
    queryKey: ["/api/student/teacher"],
    enabled: !!user,
  });

  const { data: enrollment } = useQuery<any>({
    queryKey: ["/api/student/enrollment"],
    enabled: !!user,
  });

  const changeMutation = useMutation({
    mutationFn: async (teacherId: number) => {
      const res = await apiRequest("POST", "/api/student/change-teacher", { teacherId });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/student/teacher"] });
      queryClient.invalidateQueries({ queryKey: ["/api/student/enrollment"] });
      queryClient.invalidateQueries({ queryKey: ["/api/teachers"] });
      toast({
        title: t(lang, "requestSent"),
        description: lang === "ar" ? "تم إرسال طلب التسجيل بنجاح. في انتظار موافقة المعلم" : "Richiesta inviata con successo. In attesa di approvazione dall'insegnante",
      });
    },
    onError: (err: any) => {
      toast({
        title: lang === "ar" ? "خطأ" : "Errore",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  if (!user) {
    setLocation("/login");
    return null;
  }

  if (user.role === "admin" || user.role === "teacher") {
    setLocation("/");
    return null;
  }

  const isLoading = loadingTeachers || loadingCurrent;
  const pendingTeacherId = enrollment?.status === "pending" ? enrollment.teacherId : null;

  return (
    <div className="max-w-3xl mx-auto px-4 py-8" dir={isRtl ? "rtl" : "ltr"}>
      <Button
        variant="ghost"
        size="sm"
        className="mb-4 gap-2"
        onClick={() => setLocation("/")}
        data-testid="button-back-home"
      >
        <ArrowLeft className="w-4 h-4" />
        {lang === "ar" ? "العودة" : "Indietro"}
      </Button>

      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-md bg-primary/10 flex items-center justify-center">
          <GraduationCap className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h1 className="text-xl font-bold" data-testid="text-page-title">
            {t(lang, "selectTeacher")}
          </h1>
          <p className="text-sm text-muted-foreground">
            {lang === "ar" ? "اختر معلمك للتحضير للامتحان" : "Scegli il tuo insegnante per prepararti all'esame"}
          </p>
        </div>
      </div>

      {currentTeacher && (
        <Card className="mb-6 border-primary/30">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <Avatar className="w-10 h-10">
                <AvatarFallback className="bg-primary/10 text-primary text-sm">
                  {(currentTeacher.firstName?.[0] || currentTeacher.username?.[0] || "T").toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-muted-foreground">{t(lang, "currentTeacher")}</p>
                <p className="font-semibold truncate" data-testid="text-current-teacher">
                  {currentTeacher.firstName && currentTeacher.lastName
                    ? `${currentTeacher.firstName} ${currentTeacher.lastName}`
                    : currentTeacher.username || ""}
                </p>
              </div>
              <Badge variant="outline" className="gap-1 shrink-0">
                <Check className="w-3 h-3" />
                {lang === "ar" ? "نشط" : "Attivo"}
              </Badge>
            </div>
          </CardContent>
        </Card>
      )}

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardContent className="p-4">
                <div className="animate-pulse flex items-center gap-3">
                  <div className="w-12 h-12 bg-muted rounded-full" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-muted rounded w-1/3" />
                    <div className="h-3 bg-muted rounded w-1/4" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : teachers.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center">
            <GraduationCap className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
            <p className="text-muted-foreground" data-testid="text-no-teachers">
              {t(lang, "noTeachersAvailable")}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {teachers.map((teacher: any) => {
            const isCurrentTeacher = currentTeacher?.id === teacher.id;
            const isPending = pendingTeacherId === teacher.id;
            const displayName = teacher.first_name && teacher.last_name
              ? `${teacher.first_name} ${teacher.last_name}`
              : teacher.username;

            return (
              <Card
                key={teacher.id}
                className={isCurrentTeacher ? "border-primary/40" : isPending ? "border-yellow-400/40" : ""}
                data-testid={`card-teacher-${teacher.id}`}
              >
                <CardContent className="p-4">
                  <div className="flex items-center gap-3 flex-wrap">
                    <Avatar className="w-12 h-12 shrink-0">
                      <AvatarFallback className="bg-primary/10 text-primary">
                        {(teacher.first_name?.[0] || teacher.username?.[0] || "T").toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold truncate" data-testid={`text-teacher-name-${teacher.id}`}>
                        {displayName}
                      </p>
                      <div className="flex items-center gap-1 text-sm text-muted-foreground">
                        <Users className="w-3.5 h-3.5" />
                        <span data-testid={`text-student-count-${teacher.id}`}>
                          {teacher.student_count} {t(lang, "students")}
                        </span>
                      </div>
                    </div>
                    <div className="shrink-0">
                      {isCurrentTeacher ? (
                        <Badge variant="outline" className="gap-1">
                          <Check className="w-3 h-3" />
                          {lang === "ar" ? "معلمك" : "Il tuo"}
                        </Badge>
                      ) : isPending ? (
                        <Badge variant="secondary" className="gap-1" data-testid={`badge-pending-${teacher.id}`}>
                          <Clock className="w-3 h-3" />
                          {t(lang, "enrollmentPending")}
                        </Badge>
                      ) : (
                        <Button
                          size="sm"
                          onClick={() => changeMutation.mutate(teacher.id)}
                          disabled={changeMutation.isPending}
                          data-testid={`button-select-teacher-${teacher.id}`}
                        >
                          {changeMutation.isPending ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            lang === "ar" ? "طلب" : "Richiedi"
                          )}
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
