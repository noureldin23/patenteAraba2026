import { useState } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { useAuth } from "@/contexts/AuthContext";
import { t } from "@/lib/i18n";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import {
  Users, Bell, MessageCircle, CheckCircle, XCircle,
  Trash2, Award, Send, Loader2, BarChart3, Clock,
  UserCheck, UserX, ChevronDown, ChevronUp
} from "lucide-react";

function getInitials(firstName?: string, lastName?: string, username?: string) {
  if (firstName || lastName) {
    return `${(firstName || "")[0] || ""}${(lastName || "")[0] || ""}`.toUpperCase();
  }
  return (username || "??").slice(0, 2).toUpperCase();
}

export default function TeacherPage() {
  const { lang } = useLanguage();
  const { user } = useAuth();
  const { toast } = useToast();
  const [expandedStudent, setExpandedStudent] = useState<number | null>(null);
  const [messageStudent, setMessageStudent] = useState<number | null>(null);
  const [messageText, setMessageText] = useState("");

  const { data: students = [], isLoading: loadingStudents } = useQuery<any[]>({
    queryKey: ["/api/teacher/students"],
    enabled: user?.role === "teacher",
  });

  const { data: pending = [], isLoading: loadingPending } = useQuery<any[]>({
    queryKey: ["/api/teacher/pending"],
    enabled: user?.role === "teacher",
  });

  const { data: notifications = [] } = useQuery<any[]>({
    queryKey: ["/api/teacher/notifications"],
    enabled: user?.role === "teacher",
  });

  const { data: notifCount } = useQuery<{ count: number }>({
    queryKey: ["/api/teacher/notifications/count"],
    enabled: user?.role === "teacher",
    refetchInterval: 30000,
  });

  const acceptMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("PUT", `/api/teacher/enrollment/${id}/accept`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/teacher/pending"] });
      queryClient.invalidateQueries({ queryKey: ["/api/teacher/students"] });
      queryClient.invalidateQueries({ queryKey: ["/api/teacher/notifications"] });
      queryClient.invalidateQueries({ queryKey: ["/api/teacher/notifications/count"] });
      toast({ title: lang === "ar" ? "تم قبول الطالب" : "Studente accettato" });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("PUT", `/api/teacher/enrollment/${id}/reject`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/teacher/pending"] });
      queryClient.invalidateQueries({ queryKey: ["/api/teacher/notifications/count"] });
      toast({ title: lang === "ar" ? "تم رفض الطلب" : "Richiesta rifiutata" });
    },
  });

  const removeMutation = useMutation({
    mutationFn: async (studentId: number) => {
      await apiRequest("DELETE", `/api/teacher/students/${studentId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/teacher/students"] });
      toast({ title: lang === "ar" ? "تمت إزالة الطالب" : "Studente rimosso" });
    },
  });

  const examReadyMutation = useMutation({
    mutationFn: async (studentId: number) => {
      await apiRequest("PUT", `/api/teacher/students/${studentId}/exam-ready`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/teacher/students"] });
    },
  });

  const sendMessageMutation = useMutation({
    mutationFn: async ({ studentId, message }: { studentId: number; message: string }) => {
      await apiRequest("POST", `/api/teacher/messages/${studentId}`, { message });
    },
    onSuccess: () => {
      setMessageText("");
      toast({ title: lang === "ar" ? "تم إرسال الرسالة" : "Messaggio inviato" });
      if (messageStudent) {
        queryClient.invalidateQueries({ queryKey: ["/api/teacher/messages", messageStudent] });
      }
    },
  });

  const markReadMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("PUT", `/api/teacher/notifications/${id}/read`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/teacher/notifications"] });
      queryClient.invalidateQueries({ queryKey: ["/api/teacher/notifications/count"] });
    },
  });

  if (!user || user.role !== "teacher") {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <p className="text-muted-foreground">{lang === "ar" ? "غير مصرح" : "Non autorizzato"}</p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-6">
      <div className="flex items-center gap-3 mb-6">
        <Users className="w-6 h-6 text-primary" />
        <h1 className="text-2xl font-bold" data-testid="text-teacher-title">{t(lang, "teacherDashboard")}</h1>
        {(notifCount?.count ?? 0) > 0 && (
          <Badge variant="destructive" data-testid="badge-notif-count">{notifCount?.count}</Badge>
        )}
      </div>

      <Tabs defaultValue="students" className="space-y-4">
        <TabsList className="grid w-full grid-cols-3 gap-1">
          <TabsTrigger value="students" className="gap-2" data-testid="tab-students">
            <Users className="w-4 h-4" />
            <span className="hidden sm:inline">{t(lang, "teacherDashboard")}</span>
            <Badge variant="secondary" className="text-xs">{students.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="pending" className="gap-2" data-testid="tab-pending">
            <Bell className="w-4 h-4" />
            <span className="hidden sm:inline">{t(lang, "pendingRequests")}</span>
            {pending.length > 0 && <Badge variant="destructive" className="text-xs">{pending.length}</Badge>}
          </TabsTrigger>
          <TabsTrigger value="notifications" className="gap-2" data-testid="tab-notifications">
            <Bell className="w-4 h-4" />
            <span className="hidden sm:inline">{t(lang, "notifications")}</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="students" className="space-y-3">
          {loadingStudents ? (
            <div className="flex justify-center py-10"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
          ) : students.length === 0 ? (
            <Card className="p-6 text-center text-muted-foreground" data-testid="text-no-students">
              {t(lang, "noStudents")}
            </Card>
          ) : (
            students.map((student: any) => (
              <StudentCard
                key={student.id}
                student={student}
                lang={lang}
                expanded={expandedStudent === student.id}
                onToggleExpand={() => setExpandedStudent(expandedStudent === student.id ? null : student.id)}
                messageOpen={messageStudent === student.id}
                onToggleMessage={() => setMessageStudent(messageStudent === student.id ? null : student.id)}
                messageText={messageText}
                onMessageChange={setMessageText}
                onSendMessage={() => sendMessageMutation.mutate({ studentId: student.id, message: messageText })}
                sendingMessage={sendMessageMutation.isPending}
                onRemove={() => removeMutation.mutate(student.id)}
                onToggleExamReady={() => examReadyMutation.mutate(student.id)}
                removing={removeMutation.isPending}
              />
            ))
          )}
        </TabsContent>

        <TabsContent value="pending" className="space-y-3">
          {loadingPending ? (
            <div className="flex justify-center py-10"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
          ) : pending.length === 0 ? (
            <Card className="p-6 text-center text-muted-foreground" data-testid="text-no-pending">
              {t(lang, "noPendingRequests")}
            </Card>
          ) : (
            pending.map((req: any) => (
              <Card key={req.tsId} className="p-4" data-testid={`card-pending-${req.id}`}>
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-3">
                    <Avatar className="w-10 h-10">
                      <AvatarFallback className="bg-primary/10 text-primary text-sm">
                        {getInitials(req.firstName, req.lastName, req.username)}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium">{req.firstName} {req.lastName}</p>
                      <p className="text-sm text-muted-foreground">{req.email}</p>
                      {req.phone && <p className="text-sm text-muted-foreground">{req.phone}</p>}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      onClick={() => acceptMutation.mutate(req.tsId)}
                      disabled={acceptMutation.isPending}
                      data-testid={`button-accept-${req.id}`}
                    >
                      <CheckCircle className="w-4 h-4" />
                      <span className="hidden sm:inline ms-1">{t(lang, "acceptRequest")}</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => rejectMutation.mutate(req.tsId)}
                      disabled={rejectMutation.isPending}
                      data-testid={`button-reject-${req.id}`}
                    >
                      <XCircle className="w-4 h-4" />
                      <span className="hidden sm:inline ms-1">{t(lang, "rejectRequest")}</span>
                    </Button>
                  </div>
                </div>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="notifications" className="space-y-3">
          {notifications.length === 0 ? (
            <Card className="p-6 text-center text-muted-foreground">
              {lang === "ar" ? "لا توجد إشعارات" : "Nessuna notifica"}
            </Card>
          ) : (
            notifications.map((notif: any) => (
              <Card key={notif.id} className={`p-4 ${!notif.isRead ? "border-primary/30" : ""}`} data-testid={`card-notif-${notif.id}`}>
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm ${!notif.isRead ? "font-medium" : "text-muted-foreground"}`}>{notif.message}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {new Date(notif.createdAt).toLocaleDateString(lang === "ar" ? "ar" : "it")}
                    </p>
                  </div>
                  {!notif.isRead && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => markReadMutation.mutate(notif.id)}
                      data-testid={`button-read-${notif.id}`}
                    >
                      <CheckCircle className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function StudentCard({
  student, lang, expanded, onToggleExpand,
  messageOpen, onToggleMessage, messageText, onMessageChange, onSendMessage, sendingMessage,
  onRemove, onToggleExamReady, removing
}: {
  student: any;
  lang: "it" | "ar";
  expanded: boolean;
  onToggleExpand: () => void;
  messageOpen: boolean;
  onToggleMessage: () => void;
  messageText: string;
  onMessageChange: (v: string) => void;
  onSendMessage: () => void;
  sendingMessage: boolean;
  onRemove: () => void;
  onToggleExamReady: () => void;
  removing: boolean;
}) {
  const { data: progress } = useQuery<any>({
    queryKey: ["/api/teacher/students", student.id, "progress"],
    enabled: expanded,
  });

  const { data: messages = [] } = useQuery<any[]>({
    queryKey: ["/api/teacher/messages", student.id],
    enabled: messageOpen,
    refetchInterval: messageOpen ? 10000 : false,
  });

  return (
    <Card className="p-4" data-testid={`card-student-${student.id}`}>
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3 min-w-0">
          <Avatar className="w-10 h-10 shrink-0">
            <AvatarFallback className="bg-primary/10 text-primary text-sm">
              {getInitials(student.firstName, student.lastName, student.username)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="font-medium truncate">{student.firstName} {student.lastName}</p>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm text-muted-foreground">{student.email}</span>
              {student.examReady ? (
                <Badge variant="default" className="text-xs bg-green-600" data-testid={`badge-ready-${student.id}`}>
                  <Award className="w-3 h-3 me-1" />
                  {t(lang, "examReady")}
                </Badge>
              ) : (
                <Badge variant="secondary" className="text-xs" data-testid={`badge-not-ready-${student.id}`}>
                  {t(lang, "examNotReady")}
                </Badge>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <div className="flex items-center gap-1" data-testid={`text-quizzes-${student.id}`}>
            <BarChart3 className="w-4 h-4" />
            <span>{student.totalQuizzes}</span>
          </div>
          <div className="flex items-center gap-1" data-testid={`text-avg-${student.id}`}>
            <span>{student.avgScore}%</span>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <Button size="icon" variant="ghost" onClick={onToggleExamReady} title={t(lang, "toggleExamReady")} data-testid={`button-toggle-ready-${student.id}`}>
            {student.examReady ? <UserCheck className="w-4 h-4 text-green-600" /> : <UserX className="w-4 h-4" />}
          </Button>
          <Button size="icon" variant="ghost" onClick={onToggleMessage} data-testid={`button-message-${student.id}`}>
            <MessageCircle className="w-4 h-4" />
          </Button>
          <Button size="icon" variant="ghost" onClick={onToggleExpand} data-testid={`button-expand-${student.id}`}>
            {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </Button>
          <Button size="icon" variant="ghost" onClick={onRemove} disabled={removing} data-testid={`button-remove-${student.id}`}>
            <Trash2 className="w-4 h-4 text-destructive" />
          </Button>
        </div>
      </div>

      {messageOpen && (
        <div className="mt-4 border-t pt-4 space-y-3">
          <h3 className="text-sm font-medium flex items-center gap-2">
            <MessageCircle className="w-4 h-4" />
            {t(lang, "messages")}
          </h3>
          <div className="max-h-48 overflow-y-auto space-y-2">
            {messages.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-2">{t(lang, "noMessages")}</p>
            ) : (
              messages.map((msg: any) => (
                <div
                  key={msg.id}
                  className={`text-sm p-2 rounded-md max-w-[80%] ${
                    msg.senderRole === "teacher"
                      ? "bg-primary/10 ms-auto text-end"
                      : "bg-muted"
                  }`}
                  data-testid={`msg-${msg.id}`}
                >
                  <p>{msg.message}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {new Date(msg.createdAt).toLocaleString(lang === "ar" ? "ar" : "it")}
                  </p>
                </div>
              ))
            )}
          </div>
          <div className="flex gap-2">
            <Input
              value={messageText}
              onChange={(e) => onMessageChange(e.target.value)}
              placeholder={lang === "ar" ? "اكتب رسالة..." : "Scrivi un messaggio..."}
              onKeyDown={(e) => { if (e.key === "Enter" && messageText.trim()) onSendMessage(); }}
              data-testid={`input-message-${student.id}`}
            />
            <Button
              size="icon"
              onClick={onSendMessage}
              disabled={!messageText.trim() || sendingMessage}
              data-testid={`button-send-${student.id}`}
            >
              {sendingMessage ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </Button>
          </div>
        </div>
      )}

      {expanded && progress && (
        <div className="mt-4 border-t pt-4 space-y-3">
          <h3 className="text-sm font-medium flex items-center gap-2">
            <BarChart3 className="w-4 h-4" />
            {t(lang, "studentProgress")}
          </h3>

          {progress.quizResults && progress.quizResults.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground uppercase">{t(lang, "recentQuizzes")}</p>
              <div className="grid gap-2">
                {progress.quizResults.slice(0, 5).map((qr: any) => (
                  <div key={qr.id} className="flex items-center justify-between gap-2 text-sm bg-muted/50 p-2 rounded-md">
                    <div className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-muted-foreground" />
                      <span>{new Date(qr.createdAt).toLocaleDateString(lang === "ar" ? "ar" : "it")}</span>
                    </div>
                    <Badge variant={qr.score / qr.total >= 0.87 ? "default" : "secondary"}>
                      {qr.score}/{qr.total}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          )}

          {progress.errors && progress.errors.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground uppercase">{t(lang, "improvementAreas")}</p>
              <div className="space-y-1">
                {progress.errors.slice(0, 5).map((err: any) => (
                  <p key={err.id} className="text-sm text-muted-foreground">
                    {lang === "ar" ? err.textAr : err.textIt}
                  </p>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
