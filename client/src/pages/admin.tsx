import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Redirect } from "wouter";
import type { User, Chapter, Lesson, Question } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Users, BookOpen, GraduationCap, HelpCircle, BarChart3, Settings, Plus, Pencil, Trash2, Shield, Ban, FileText, Loader2, Upload, X, Image, Video } from "lucide-react";

interface AdminStats {
  totalUsers: number;
  totalQuizzes: number;
  totalChapters: number;
  totalLessons: number;
  totalQuestions: number;
  averageScore: number;
}

interface MostWrongQuestion {
  questionId: number;
  textIt: string;
  textAr: string;
  chapterId: number;
  isTrue: boolean;
  errorCount: number;
  errorRate: number;
}

function DashboardTab() {
  const { data: stats, isLoading } = useQuery<AdminStats>({
    queryKey: ["/api/admin/stats"],
  });

  if (isLoading) {
    return <div className="flex items-center justify-center py-12"><Loader2 className="animate-spin" /></div>;
  }

  const cards = [
    { label: "Utenti totali", value: stats?.totalUsers ?? 0, icon: Users },
    { label: "Quiz completati", value: stats?.totalQuizzes ?? 0, icon: GraduationCap },
    { label: "Capitoli", value: stats?.totalChapters ?? 0, icon: BookOpen },
    { label: "Lezioni", value: stats?.totalLessons ?? 0, icon: FileText },
    { label: "Domande", value: stats?.totalQuestions ?? 0, icon: HelpCircle },
    { label: "Punteggio medio", value: stats?.averageScore != null ? `${stats.averageScore.toFixed(1)}%` : "N/A", icon: BarChart3 },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {cards.map((c) => (
        <Card key={c.label}>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{c.label}</CardTitle>
            <c.icon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid={`stat-${c.label.toLowerCase().replace(/\s+/g, "-")}`}>{c.value}</div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function ChaptersTab() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Chapter | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [form, setForm] = useState({ titleIt: "", titleAr: "", descriptionIt: "", descriptionAr: "", categoryIt: "", categoryAr: "", orderNum: 0, iconName: "BookOpen", published: true });

  const { data: chapters = [], isLoading } = useQuery<Chapter[]>({ queryKey: ["/api/admin/chapters"] });

  const createMutation = useMutation({
    mutationFn: (data: typeof form) => apiRequest("POST", "/api/admin/chapters", data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/admin/chapters"] }); queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] }); setDialogOpen(false); },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: typeof form }) => apiRequest("PUT", `/api/admin/chapters/${id}`, data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/admin/chapters"] }); setDialogOpen(false); setEditing(null); },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/admin/chapters/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/admin/chapters"] }); queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] }); setDeleteId(null); },
  });

  const togglePublished = useMutation({
    mutationFn: ({ id, published }: { id: number; published: boolean }) => apiRequest("PUT", `/api/admin/chapters/${id}`, { published }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/admin/chapters"] }); },
  });

  const openCreate = () => {
    setEditing(null);
    setForm({ titleIt: "", titleAr: "", descriptionIt: "", descriptionAr: "", categoryIt: "", categoryAr: "", orderNum: 0, iconName: "BookOpen", published: true });
    setDialogOpen(true);
  };

  const openEdit = (ch: Chapter) => {
    setEditing(ch);
    setForm({ titleIt: ch.titleIt, titleAr: ch.titleAr, descriptionIt: ch.descriptionIt, descriptionAr: ch.descriptionAr, categoryIt: ch.categoryIt, categoryAr: ch.categoryAr, orderNum: ch.orderNum, iconName: ch.iconName, published: ch.published });
    setDialogOpen(true);
  };

  const handleSubmit = () => {
    if (editing) {
      updateMutation.mutate({ id: editing.id, data: form });
    } else {
      createMutation.mutate(form);
    }
  };

  if (isLoading) return <div className="flex items-center justify-center py-12"><Loader2 className="animate-spin" /></div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h2 className="text-lg font-semibold">Capitoli</h2>
        <Button data-testid="button-add-chapter" onClick={openCreate}><Plus className="h-4 w-4" /> Aggiungi</Button>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Ordine</TableHead>
            <TableHead>Titolo (IT)</TableHead>
            <TableHead>Titolo (AR)</TableHead>
            <TableHead>Categoria</TableHead>
            <TableHead>Icona</TableHead>
            <TableHead>Pubblicato</TableHead>
            <TableHead>Azioni</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {chapters.map((ch) => (
            <TableRow key={ch.id}>
              <TableCell>{ch.orderNum}</TableCell>
              <TableCell>{ch.titleIt}</TableCell>
              <TableCell>{ch.titleAr}</TableCell>
              <TableCell>{ch.categoryIt}</TableCell>
              <TableCell>{ch.iconName}</TableCell>
              <TableCell>
                <Switch
                  data-testid={`switch-chapter-published-${ch.id}`}
                  checked={ch.published}
                  onCheckedChange={(checked) => togglePublished.mutate({ id: ch.id, published: checked })}
                />
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-1 flex-wrap">
                  <Button size="icon" variant="ghost" data-testid={`button-edit-chapter-${ch.id}`} onClick={() => openEdit(ch)}><Pencil className="h-4 w-4" /></Button>
                  <Button size="icon" variant="ghost" data-testid={`button-delete-chapter-${ch.id}`} onClick={() => setDeleteId(ch.id)}><Trash2 className="h-4 w-4" /></Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "Modifica Capitolo" : "Nuovo Capitolo"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>Titolo (IT)</Label>
              <Input data-testid="input-chapter-titleIt" value={form.titleIt} onChange={(e) => setForm({ ...form, titleIt: e.target.value })} />
            </div>
            <div className="grid gap-2">
              <Label>Titolo (AR)</Label>
              <Input data-testid="input-chapter-titleAr" value={form.titleAr} onChange={(e) => setForm({ ...form, titleAr: e.target.value })} />
            </div>
            <div className="grid gap-2">
              <Label>Descrizione (IT)</Label>
              <Textarea data-testid="input-chapter-descriptionIt" value={form.descriptionIt} onChange={(e) => setForm({ ...form, descriptionIt: e.target.value })} />
            </div>
            <div className="grid gap-2">
              <Label>Descrizione (AR)</Label>
              <Textarea data-testid="input-chapter-descriptionAr" value={form.descriptionAr} onChange={(e) => setForm({ ...form, descriptionAr: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label>Categoria (IT)</Label>
                <Input data-testid="input-chapter-categoryIt" value={form.categoryIt} onChange={(e) => setForm({ ...form, categoryIt: e.target.value })} />
              </div>
              <div className="grid gap-2">
                <Label>Categoria (AR)</Label>
                <Input data-testid="input-chapter-categoryAr" value={form.categoryAr} onChange={(e) => setForm({ ...form, categoryAr: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label>Ordine</Label>
                <Input data-testid="input-chapter-orderNum" type="number" value={form.orderNum} onChange={(e) => setForm({ ...form, orderNum: parseInt(e.target.value) || 0 })} />
              </div>
              <div className="grid gap-2">
                <Label>Nome Icona</Label>
                <Input data-testid="input-chapter-iconName" value={form.iconName} onChange={(e) => setForm({ ...form, iconName: e.target.value })} />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Switch data-testid="switch-chapter-form-published" checked={form.published} onCheckedChange={(checked) => setForm({ ...form, published: checked })} />
              <Label>Pubblicato</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Annulla</Button>
            <Button data-testid="button-save-chapter" onClick={handleSubmit} disabled={createMutation.isPending || updateMutation.isPending}>
              {(createMutation.isPending || updateMutation.isPending) && <Loader2 className="h-4 w-4 animate-spin" />}
              Salva
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteId !== null} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Conferma eliminazione</AlertDialogTitle>
            <AlertDialogDescription>Sei sicuro di voler eliminare questo capitolo? Questa azione non può essere annullata.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annulla</AlertDialogCancel>
            <AlertDialogAction data-testid="button-confirm-delete-chapter" onClick={() => deleteId && deleteMutation.mutate(deleteId)}>Elimina</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function LessonsTab() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Lesson | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [filterChapter, setFilterChapter] = useState<string>("all");
  const [form, setForm] = useState({ chapterId: 0, titleIt: "", titleAr: "", contentIt: "", contentAr: "", orderNum: 0, published: true });
  const [mediaUploading, setMediaUploading] = useState(false);
  const { toast } = useToast();

  const { data: chapters = [] } = useQuery<Chapter[]>({ queryKey: ["/api/admin/chapters"] });
  const { data: lessons = [], isLoading } = useQuery<Lesson[]>({ queryKey: ["/api/admin/lessons"] });

  const filtered = filterChapter === "all" ? lessons : lessons.filter((l) => l.chapterId === parseInt(filterChapter));

  const createMutation = useMutation({
    mutationFn: (data: typeof form) => apiRequest("POST", "/api/admin/lessons", data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/admin/lessons"] }); queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] }); setDialogOpen(false); },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: typeof form }) => apiRequest("PUT", `/api/admin/lessons/${id}`, data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/admin/lessons"] }); setDialogOpen(false); setEditing(null); },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/admin/lessons/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/admin/lessons"] }); queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] }); setDeleteId(null); },
  });

  const togglePublished = useMutation({
    mutationFn: ({ id, published }: { id: number; published: boolean }) => apiRequest("PUT", `/api/admin/lessons/${id}`, { published }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/admin/lessons"] }); },
  });

  const handleMediaUpload = async (file: File) => {
    if (!editing) return;
    setMediaUploading(true);
    try {
      const formData = new FormData();
      formData.append("media", file);
      const res = await fetch(`/api/admin/lessons/${editing.id}/media`, {
        method: "POST",
        body: formData,
        credentials: "include",
      });
      if (res.ok) {
        const updated = await res.json();
        setEditing(updated);
        queryClient.invalidateQueries({ queryKey: ["/api/admin/lessons"] });
        toast({ title: "Media caricato con successo" });
      } else {
        toast({ title: "Errore nel caricamento", variant: "destructive" });
      }
    } catch {
      toast({ title: "Errore nel caricamento", variant: "destructive" });
    } finally {
      setMediaUploading(false);
    }
  };

  const handleMediaDelete = async () => {
    if (!editing) return;
    setMediaUploading(true);
    try {
      const res = await fetch(`/api/admin/lessons/${editing.id}/media`, {
        method: "DELETE",
        credentials: "include",
      });
      if (res.ok) {
        const updated = await res.json();
        setEditing(updated);
        queryClient.invalidateQueries({ queryKey: ["/api/admin/lessons"] });
        toast({ title: "Media rimosso" });
      } else {
        toast({ title: "Errore nella rimozione", variant: "destructive" });
      }
    } catch {
      toast({ title: "Errore nella rimozione", variant: "destructive" });
    } finally {
      setMediaUploading(false);
    }
  };

  const openCreate = () => {
    setEditing(null);
    setForm({ chapterId: chapters[0]?.id ?? 0, titleIt: "", titleAr: "", contentIt: "", contentAr: "", orderNum: 0, published: true });
    setDialogOpen(true);
  };

  const openEdit = (lesson: Lesson) => {
    setEditing(lesson);
    setForm({ chapterId: lesson.chapterId, titleIt: lesson.titleIt, titleAr: lesson.titleAr, contentIt: lesson.contentIt, contentAr: lesson.contentAr, orderNum: lesson.orderNum, published: lesson.published });
    setDialogOpen(true);
  };

  const handleSubmit = () => {
    if (editing) {
      updateMutation.mutate({ id: editing.id, data: form });
    } else {
      createMutation.mutate(form);
    }
  };

  const getChapterName = (id: number) => chapters.find((c) => c.id === id)?.titleIt ?? `#${id}`;

  if (isLoading) return <div className="flex items-center justify-center py-12"><Loader2 className="animate-spin" /></div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h2 className="text-lg font-semibold">Lezioni</h2>
        <div className="flex items-center gap-2 flex-wrap">
          <Select value={filterChapter} onValueChange={setFilterChapter}>
            <SelectTrigger data-testid="select-filter-lessons-chapter" className="w-[200px]">
              <SelectValue placeholder="Filtra per capitolo" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tutti i capitoli</SelectItem>
              {chapters.map((ch) => (
                <SelectItem key={ch.id} value={String(ch.id)}>{ch.titleIt}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button data-testid="button-add-lesson" onClick={openCreate}><Plus className="h-4 w-4" /> Aggiungi</Button>
        </div>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Ordine</TableHead>
            <TableHead>Capitolo</TableHead>
            <TableHead>Titolo (IT)</TableHead>
            <TableHead>Titolo (AR)</TableHead>
            <TableHead>Media</TableHead>
            <TableHead>Pubblicato</TableHead>
            <TableHead>Azioni</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filtered.map((l) => (
            <TableRow key={l.id}>
              <TableCell>{l.orderNum}</TableCell>
              <TableCell>{getChapterName(l.chapterId)}</TableCell>
              <TableCell>{l.titleIt}</TableCell>
              <TableCell>{l.titleAr}</TableCell>
              <TableCell>
                {l.mediaUrl ? (
                  l.mediaType === "video" ? <Video className="h-4 w-4 text-muted-foreground" /> : <Image className="h-4 w-4 text-muted-foreground" />
                ) : (
                  <span className="text-muted-foreground">-</span>
                )}
              </TableCell>
              <TableCell>
                <Switch
                  data-testid={`switch-lesson-published-${l.id}`}
                  checked={l.published}
                  onCheckedChange={(checked) => togglePublished.mutate({ id: l.id, published: checked })}
                />
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-1 flex-wrap">
                  <Button size="icon" variant="ghost" data-testid={`button-edit-lesson-${l.id}`} onClick={() => openEdit(l)}><Pencil className="h-4 w-4" /></Button>
                  <Button size="icon" variant="ghost" data-testid={`button-delete-lesson-${l.id}`} onClick={() => setDeleteId(l.id)}><Trash2 className="h-4 w-4" /></Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "Modifica Lezione" : "Nuova Lezione"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>Capitolo</Label>
              <Select value={String(form.chapterId)} onValueChange={(v) => setForm({ ...form, chapterId: parseInt(v) })}>
                <SelectTrigger data-testid="select-lesson-chapter">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {chapters.map((ch) => (
                    <SelectItem key={ch.id} value={String(ch.id)}>{ch.titleIt}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>Titolo (IT)</Label>
              <Input data-testid="input-lesson-titleIt" value={form.titleIt} onChange={(e) => setForm({ ...form, titleIt: e.target.value })} />
            </div>
            <div className="grid gap-2">
              <Label>Titolo (AR)</Label>
              <Input data-testid="input-lesson-titleAr" value={form.titleAr} onChange={(e) => setForm({ ...form, titleAr: e.target.value })} />
            </div>
            <div className="grid gap-2">
              <Label>Contenuto (IT)</Label>
              <Textarea data-testid="input-lesson-contentIt" value={form.contentIt} onChange={(e) => setForm({ ...form, contentIt: e.target.value })} rows={5} />
            </div>
            <div className="grid gap-2">
              <Label>Contenuto (AR)</Label>
              <Textarea data-testid="input-lesson-contentAr" value={form.contentAr} onChange={(e) => setForm({ ...form, contentAr: e.target.value })} rows={5} />
            </div>
            {editing && (
              <div className="grid gap-2">
                <Label>Foto / Video</Label>
                {editing.mediaUrl ? (
                  <div className="space-y-2">
                    {editing.mediaType === "video" ? (
                      <video src={editing.mediaUrl} controls className="w-full rounded-md max-h-48" data-testid="video-lesson-preview" />
                    ) : (
                      <img src={editing.mediaUrl} alt="" className="w-full rounded-md max-h-48 object-contain" data-testid="img-lesson-preview" />
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleMediaDelete}
                      disabled={mediaUploading}
                      data-testid="button-delete-lesson-media"
                    >
                      {mediaUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <X className="h-4 w-4" />}
                      Rimuovi media
                    </Button>
                  </div>
                ) : (
                  <div>
                    <label className="flex items-center gap-2 cursor-pointer border border-dashed rounded-md p-4 hover-elevate transition-colors">
                      {mediaUploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Upload className="h-5 w-5 text-muted-foreground" />}
                      <span className="text-sm text-muted-foreground">
                        {mediaUploading ? "Caricamento..." : "Clicca per caricare foto o video"}
                      </span>
                      <input
                        type="file"
                        className="hidden"
                        accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm"
                        data-testid="input-lesson-media"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleMediaUpload(file);
                          e.target.value = "";
                        }}
                        disabled={mediaUploading}
                      />
                    </label>
                    <p className="text-xs text-muted-foreground mt-1">Formati: JPG, PNG, WebP, GIF, MP4, WebM. Max 50MB.</p>
                  </div>
                )}
              </div>
            )}
            {!editing && (
              <p className="text-xs text-muted-foreground">Salva prima la lezione, poi potrai aggiungere foto o video modificandola.</p>
            )}
            <div className="grid gap-2">
              <Label>Ordine</Label>
              <Input data-testid="input-lesson-orderNum" type="number" value={form.orderNum} onChange={(e) => setForm({ ...form, orderNum: parseInt(e.target.value) || 0 })} />
            </div>
            <div className="flex items-center gap-2">
              <Switch data-testid="switch-lesson-form-published" checked={form.published} onCheckedChange={(checked) => setForm({ ...form, published: checked })} />
              <Label>Pubblicato</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Annulla</Button>
            <Button data-testid="button-save-lesson" onClick={handleSubmit} disabled={createMutation.isPending || updateMutation.isPending}>
              {(createMutation.isPending || updateMutation.isPending) && <Loader2 className="h-4 w-4 animate-spin" />}
              Salva
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteId !== null} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Conferma eliminazione</AlertDialogTitle>
            <AlertDialogDescription>Sei sicuro di voler eliminare questa lezione? Questa azione non può essere annullata.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annulla</AlertDialogCancel>
            <AlertDialogAction data-testid="button-confirm-delete-lesson" onClick={() => deleteId && deleteMutation.mutate(deleteId)}>Elimina</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function QuestionsTab() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Question | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [filterChapter, setFilterChapter] = useState<string>("all");
  const [form, setForm] = useState({ chapterId: 0, textIt: "", textAr: "", isTrue: false, explanationIt: "", explanationAr: "", blockCode: "", published: true });

  const { data: chapters = [] } = useQuery<Chapter[]>({ queryKey: ["/api/admin/chapters"] });
  const { data: questions = [], isLoading } = useQuery<Question[]>({ queryKey: ["/api/admin/questions"] });

  const filtered = filterChapter === "all" ? questions : questions.filter((q) => q.chapterId === parseInt(filterChapter));

  const createMutation = useMutation({
    mutationFn: (data: typeof form) => apiRequest("POST", "/api/admin/questions", data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/admin/questions"] }); queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] }); setDialogOpen(false); },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: typeof form }) => apiRequest("PUT", `/api/admin/questions/${id}`, data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/admin/questions"] }); setDialogOpen(false); setEditing(null); },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/admin/questions/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/admin/questions"] }); queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] }); setDeleteId(null); },
  });

  const togglePublished = useMutation({
    mutationFn: ({ id, published }: { id: number; published: boolean }) => apiRequest("PUT", `/api/admin/questions/${id}`, { published }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/admin/questions"] }); },
  });

  const openCreate = () => {
    setEditing(null);
    setForm({ chapterId: chapters[0]?.id ?? 0, textIt: "", textAr: "", isTrue: false, explanationIt: "", explanationAr: "", blockCode: "", published: true });
    setDialogOpen(true);
  };

  const openEdit = (q: Question) => {
    setEditing(q);
    setForm({ chapterId: q.chapterId, textIt: q.textIt, textAr: q.textAr, isTrue: q.isTrue, explanationIt: q.explanationIt, explanationAr: q.explanationAr, blockCode: q.blockCode, published: q.published });
    setDialogOpen(true);
  };

  const handleSubmit = () => {
    if (editing) {
      updateMutation.mutate({ id: editing.id, data: form });
    } else {
      createMutation.mutate(form);
    }
  };

  const getChapterName = (id: number) => chapters.find((c) => c.id === id)?.titleIt ?? `#${id}`;

  if (isLoading) return <div className="flex items-center justify-center py-12"><Loader2 className="animate-spin" /></div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h2 className="text-lg font-semibold">Domande</h2>
        <div className="flex items-center gap-2 flex-wrap">
          <Select value={filterChapter} onValueChange={setFilterChapter}>
            <SelectTrigger data-testid="select-filter-questions-chapter" className="w-[200px]">
              <SelectValue placeholder="Filtra per capitolo" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tutti i capitoli</SelectItem>
              {chapters.map((ch) => (
                <SelectItem key={ch.id} value={String(ch.id)}>{ch.titleIt}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button data-testid="button-add-question" onClick={openCreate}><Plus className="h-4 w-4" /> Aggiungi</Button>
        </div>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>ID</TableHead>
            <TableHead>Capitolo</TableHead>
            <TableHead>Testo (IT)</TableHead>
            <TableHead>Vero/Falso</TableHead>
            <TableHead>Pubblicato</TableHead>
            <TableHead>Azioni</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filtered.map((q) => (
            <TableRow key={q.id}>
              <TableCell>{q.id}</TableCell>
              <TableCell>{getChapterName(q.chapterId)}</TableCell>
              <TableCell className="max-w-[300px] truncate">{q.textIt}</TableCell>
              <TableCell>
                <Badge variant={q.isTrue ? "default" : "secondary"} className="no-default-hover-elevate">
                  {q.isTrue ? "Vero" : "Falso"}
                </Badge>
              </TableCell>
              <TableCell>
                <Switch
                  data-testid={`switch-question-published-${q.id}`}
                  checked={q.published}
                  onCheckedChange={(checked) => togglePublished.mutate({ id: q.id, published: checked })}
                />
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-1 flex-wrap">
                  <Button size="icon" variant="ghost" data-testid={`button-edit-question-${q.id}`} onClick={() => openEdit(q)}><Pencil className="h-4 w-4" /></Button>
                  <Button size="icon" variant="ghost" data-testid={`button-delete-question-${q.id}`} onClick={() => setDeleteId(q.id)}><Trash2 className="h-4 w-4" /></Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "Modifica Domanda" : "Nuova Domanda"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>Capitolo</Label>
              <Select value={String(form.chapterId)} onValueChange={(v) => setForm({ ...form, chapterId: parseInt(v) })}>
                <SelectTrigger data-testid="select-question-chapter">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {chapters.map((ch) => (
                    <SelectItem key={ch.id} value={String(ch.id)}>{ch.titleIt}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>Testo (IT)</Label>
              <Textarea data-testid="input-question-textIt" value={form.textIt} onChange={(e) => setForm({ ...form, textIt: e.target.value })} />
            </div>
            <div className="grid gap-2">
              <Label>Testo (AR)</Label>
              <Textarea data-testid="input-question-textAr" value={form.textAr} onChange={(e) => setForm({ ...form, textAr: e.target.value })} />
            </div>
            <div className="flex items-center gap-2">
              <Switch data-testid="switch-question-isTrue" checked={form.isTrue} onCheckedChange={(checked) => setForm({ ...form, isTrue: checked })} />
              <Label>Risposta Vera</Label>
            </div>
            <div className="grid gap-2">
              <Label>Spiegazione (IT)</Label>
              <Textarea data-testid="input-question-explanationIt" value={form.explanationIt} onChange={(e) => setForm({ ...form, explanationIt: e.target.value })} />
            </div>
            <div className="grid gap-2">
              <Label>Spiegazione (AR)</Label>
              <Textarea data-testid="input-question-explanationAr" value={form.explanationAr} onChange={(e) => setForm({ ...form, explanationAr: e.target.value })} />
            </div>
            <div className="grid gap-2">
              <Label>Codice Blocco</Label>
              <Input data-testid="input-question-blockCode" value={form.blockCode} onChange={(e) => setForm({ ...form, blockCode: e.target.value })} />
            </div>
            <div className="flex items-center gap-2">
              <Switch data-testid="switch-question-form-published" checked={form.published} onCheckedChange={(checked) => setForm({ ...form, published: checked })} />
              <Label>Pubblicato</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Annulla</Button>
            <Button data-testid="button-save-question" onClick={handleSubmit} disabled={createMutation.isPending || updateMutation.isPending}>
              {(createMutation.isPending || updateMutation.isPending) && <Loader2 className="h-4 w-4 animate-spin" />}
              Salva
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteId !== null} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Conferma eliminazione</AlertDialogTitle>
            <AlertDialogDescription>Sei sicuro di voler eliminare questa domanda? Questa azione non può essere annullata.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annulla</AlertDialogCancel>
            <AlertDialogAction data-testid="button-confirm-delete-question" onClick={() => deleteId && deleteMutation.mutate(deleteId)}>Elimina</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function UsersTab() {
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const { data: users = [], isLoading } = useQuery<User[]>({ queryKey: ["/api/admin/users"] });

  const blockMutation = useMutation({
    mutationFn: ({ id, blocked }: { id: number; blocked: boolean }) => apiRequest("PUT", `/api/admin/users/${id}/block`, { blocked }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] }); },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/admin/users/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] }); queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] }); setDeleteId(null); },
  });

  if (isLoading) return <div className="flex items-center justify-center py-12"><Loader2 className="animate-spin" /></div>;

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">Utenti</h2>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Username</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Nome</TableHead>
            <TableHead>Cognome</TableHead>
            <TableHead>Ruolo</TableHead>
            <TableHead>Stato</TableHead>
            <TableHead>Registrato</TableHead>
            <TableHead>Azioni</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map((u) => (
            <TableRow key={u.id}>
              <TableCell data-testid={`text-username-${u.id}`}>{u.username}</TableCell>
              <TableCell>{u.email}</TableCell>
              <TableCell>{u.firstName}</TableCell>
              <TableCell>{u.lastName}</TableCell>
              <TableCell>
                <Badge variant={u.role === "admin" ? "default" : "secondary"} className="no-default-hover-elevate">
                  {u.role === "admin" ? "Admin" : "Utente"}
                </Badge>
              </TableCell>
              <TableCell>
                <Badge variant={u.isBlocked ? "destructive" : "outline"} className="no-default-hover-elevate">
                  {u.isBlocked ? "Bloccato" : "Attivo"}
                </Badge>
              </TableCell>
              <TableCell>{u.createdAt ? new Date(u.createdAt).toLocaleDateString("it-IT") : ""}</TableCell>
              <TableCell>
                <div className="flex items-center gap-1 flex-wrap">
                  <Button
                    size="icon"
                    variant="ghost"
                    data-testid={`button-toggle-block-${u.id}`}
                    onClick={() => blockMutation.mutate({ id: u.id, blocked: !u.isBlocked })}
                  >
                    {u.isBlocked ? <Shield className="h-4 w-4" /> : <Ban className="h-4 w-4" />}
                  </Button>
                  {u.role !== "admin" && (
                    <Button size="icon" variant="ghost" data-testid={`button-delete-user-${u.id}`} onClick={() => setDeleteId(u.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <AlertDialog open={deleteId !== null} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Conferma eliminazione</AlertDialogTitle>
            <AlertDialogDescription>Sei sicuro di voler eliminare questo utente? Questa azione non può essere annullata.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annulla</AlertDialogCancel>
            <AlertDialogAction data-testid="button-confirm-delete-user" onClick={() => deleteId && deleteMutation.mutate(deleteId)}>Elimina</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function StatisticsTab() {
  const { data: wrongQuestions = [], isLoading } = useQuery<MostWrongQuestion[]>({ queryKey: ["/api/admin/most-wrong"] });
  const { data: chapters = [] } = useQuery<Chapter[]>({ queryKey: ["/api/admin/chapters"] });

  const getChapterName = (id: number) => chapters.find((c) => c.id === id)?.titleIt ?? `#${id}`;

  if (isLoading) return <div className="flex items-center justify-center py-12"><Loader2 className="animate-spin" /></div>;

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">Domande con più errori</h2>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>ID</TableHead>
            <TableHead>Capitolo</TableHead>
            <TableHead>Testo (IT)</TableHead>
            <TableHead>Risposta</TableHead>
            <TableHead>Errori</TableHead>
            <TableHead>Tasso errore</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {wrongQuestions.map((q) => (
            <TableRow key={q.questionId}>
              <TableCell>{q.questionId}</TableCell>
              <TableCell>{getChapterName(q.chapterId)}</TableCell>
              <TableCell className="max-w-[300px] truncate">{q.textIt}</TableCell>
              <TableCell>
                <Badge variant={q.isTrue ? "default" : "secondary"} className="no-default-hover-elevate">
                  {q.isTrue ? "Vero" : "Falso"}
                </Badge>
              </TableCell>
              <TableCell data-testid={`text-error-count-${q.questionId}`}>{q.errorCount}</TableCell>
              <TableCell>{(q.errorRate * 100).toFixed(1)}%</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function SettingsTab() {
  const { data: settings = {}, isLoading } = useQuery<Record<string, string>>({ queryKey: ["/api/admin/settings"] });
  const [form, setForm] = useState<Record<string, string>>({});
  const [initialized, setInitialized] = useState(false);

  if (!initialized && !isLoading && Object.keys(settings).length > 0) {
    setForm(settings);
    setInitialized(true);
  }

  if (!initialized && !isLoading && Object.keys(settings).length === 0) {
    setForm({
      exam_pass_threshold: "80",
      exam_min_quizzes: "5",
      exam_min_avg_score: "70",
      home_message_it: "",
      home_message_ar: "",
      feature_tts_enabled: "true",
      feature_quiz_enabled: "true",
      feature_dashboard_enabled: "true",
      footer_copyright_it: "",
      footer_copyright_ar: "",
    });
    setInitialized(true);
  }

  const saveMutation = useMutation({
    mutationFn: (data: Record<string, string>) => apiRequest("PUT", "/api/admin/settings", data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/admin/settings"] }); },
  });

  const updateField = (key: string, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = () => {
    saveMutation.mutate(form);
  };

  if (isLoading) return <div className="flex items-center justify-center py-12"><Loader2 className="animate-spin" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h2 className="text-lg font-semibold">Impostazioni</h2>
        <Button data-testid="button-save-settings" onClick={handleSave} disabled={saveMutation.isPending}>
          {saveMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          Salva impostazioni
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Criteri esame</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="grid gap-2">
              <Label>Soglia superamento (%)</Label>
              <Input data-testid="input-setting-exam_pass_threshold" type="number" value={form.exam_pass_threshold ?? ""} onChange={(e) => updateField("exam_pass_threshold", e.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label>Quiz minimi</Label>
              <Input data-testid="input-setting-exam_min_quizzes" type="number" value={form.exam_min_quizzes ?? ""} onChange={(e) => updateField("exam_min_quizzes", e.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label>Media minima (%)</Label>
              <Input data-testid="input-setting-exam_min_avg_score" type="number" value={form.exam_min_avg_score ?? ""} onChange={(e) => updateField("exam_min_avg_score", e.target.value)} />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Messaggi home</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="grid gap-2">
            <Label>Messaggio (IT)</Label>
            <Textarea data-testid="input-setting-home_message_it" value={form.home_message_it ?? ""} onChange={(e) => updateField("home_message_it", e.target.value)} />
          </div>
          <div className="grid gap-2">
            <Label>Messaggio (AR)</Label>
            <Textarea data-testid="input-setting-home_message_ar" value={form.home_message_ar ?? ""} onChange={(e) => updateField("home_message_ar", e.target.value)} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Funzionalità</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="flex items-center justify-between gap-2">
            <Label>Text-to-Speech</Label>
            <Switch data-testid="switch-setting-feature_tts_enabled" checked={form.feature_tts_enabled === "true"} onCheckedChange={(checked) => updateField("feature_tts_enabled", String(checked))} />
          </div>
          <div className="flex items-center justify-between gap-2">
            <Label>Quiz</Label>
            <Switch data-testid="switch-setting-feature_quiz_enabled" checked={form.feature_quiz_enabled === "true"} onCheckedChange={(checked) => updateField("feature_quiz_enabled", String(checked))} />
          </div>
          <div className="flex items-center justify-between gap-2">
            <Label>Dashboard</Label>
            <Switch data-testid="switch-setting-feature_dashboard_enabled" checked={form.feature_dashboard_enabled === "true"} onCheckedChange={(checked) => updateField("feature_dashboard_enabled", String(checked))} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Footer</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="grid gap-2">
            <Label>Copyright (IT)</Label>
            <Input data-testid="input-setting-footer_copyright_it" value={form.footer_copyright_it ?? ""} onChange={(e) => updateField("footer_copyright_it", e.target.value)} />
          </div>
          <div className="grid gap-2">
            <Label>Copyright (AR)</Label>
            <Input data-testid="input-setting-footer_copyright_ar" value={form.footer_copyright_ar ?? ""} onChange={(e) => updateField("footer_copyright_ar", e.target.value)} />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function AdminPage() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <div className="flex items-center justify-center min-h-screen"><Loader2 className="h-8 w-8 animate-spin" /></div>;
  }

  if (!user || user.role !== "admin") {
    return <Redirect to="/" />;
  }

  return (
    <div className="container mx-auto py-6 px-4 space-y-6">
      <div className="flex items-center gap-2">
        <Shield className="h-6 w-6" />
        <h1 className="text-2xl font-bold">Pannello Amministrazione</h1>
      </div>

      <Tabs defaultValue="dashboard">
        <TabsList className="flex flex-wrap h-auto gap-1">
          <TabsTrigger value="dashboard" data-testid="tab-dashboard">Dashboard</TabsTrigger>
          <TabsTrigger value="chapters" data-testid="tab-chapters">Capitoli</TabsTrigger>
          <TabsTrigger value="lessons" data-testid="tab-lessons">Lezioni</TabsTrigger>
          <TabsTrigger value="questions" data-testid="tab-questions">Domande</TabsTrigger>
          <TabsTrigger value="users" data-testid="tab-users">Utenti</TabsTrigger>
          <TabsTrigger value="statistics" data-testid="tab-statistics">Statistiche</TabsTrigger>
          <TabsTrigger value="settings" data-testid="tab-settings">Impostazioni</TabsTrigger>
        </TabsList>

        <TabsContent value="dashboard"><DashboardTab /></TabsContent>
        <TabsContent value="chapters"><ChaptersTab /></TabsContent>
        <TabsContent value="lessons"><LessonsTab /></TabsContent>
        <TabsContent value="questions"><QuestionsTab /></TabsContent>
        <TabsContent value="users"><UsersTab /></TabsContent>
        <TabsContent value="statistics"><StatisticsTab /></TabsContent>
        <TabsContent value="settings"><SettingsTab /></TabsContent>
      </Tabs>
    </div>
  );
}