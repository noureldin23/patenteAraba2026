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
import { Users, BookOpen, GraduationCap, HelpCircle, BarChart3, Settings, Plus, Pencil, Trash2, Shield, Ban, FileText, Loader2, Upload, X, Image, Video, Key, UserPlus, Palette, RotateCcw, Eye, EyeOff } from "lucide-react";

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
            <TableHead>Img</TableHead>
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
              <TableCell>
                {q.imageUrl ? (
                  <img src={q.imageUrl} alt="" className="w-10 h-10 object-contain rounded" />
                ) : (
                  <span className="text-muted-foreground text-xs">—</span>
                )}
              </TableCell>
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
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editForm, setEditForm] = useState({ username: "", email: "", firstName: "", lastName: "", role: "user" });
  const [createForm, setCreateForm] = useState({ username: "", email: "", password: "", firstName: "", lastName: "", role: "user" });
  const [newPassword, setNewPassword] = useState("");
  const [showCreatePassword, setShowCreatePassword] = useState(false);
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [createFormTouched, setCreateFormTouched] = useState(false);
  const { toast } = useToast();
  const { data: users = [], isLoading } = useQuery<User[]>({ queryKey: ["/api/admin/users"] });
  const { data: resetRequests = [] } = useQuery<any[]>({ queryKey: ["/api/admin/reset-requests"] });

  const blockMutation = useMutation({
    mutationFn: ({ id, blocked }: { id: number; blocked: boolean }) => apiRequest("PUT", `/api/admin/users/${id}/block`, { blocked }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] }); },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/admin/users/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] }); queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] }); setDeleteId(null); },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: typeof editForm }) => apiRequest("PUT", `/api/admin/users/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      setEditDialogOpen(false);
      setEditingUser(null);
      toast({ title: "Utente aggiornato" });
    },
    onError: (err: any) => { toast({ title: err.message || "Errore", variant: "destructive" }); },
  });

  const createMutation = useMutation({
    mutationFn: (data: typeof createForm) => apiRequest("POST", "/api/admin/users", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      setCreateDialogOpen(false);
      setCreateForm({ username: "", email: "", password: "", firstName: "", lastName: "", role: "user" });
      toast({ title: "Utente creato" });
    },
    onError: (err: any) => { toast({ title: err.message || "Errore", variant: "destructive" }); },
  });

  const passwordMutation = useMutation({
    mutationFn: ({ id, newPassword }: { id: number; newPassword: string }) => apiRequest("PUT", `/api/admin/users/${id}/password`, { newPassword }),
    onSuccess: () => {
      setPasswordDialogOpen(false);
      setEditingUser(null);
      setNewPassword("");
      queryClient.invalidateQueries({ queryKey: ["/api/admin/reset-requests"] });
      toast({ title: "Password aggiornata" });
    },
    onError: (err: any) => { toast({ title: err.message || "Errore", variant: "destructive" }); },
  });

  const openEdit = (u: User) => {
    setEditingUser(u);
    setEditForm({ username: u.username, email: u.email, firstName: u.firstName, lastName: u.lastName, role: u.role });
    setEditDialogOpen(true);
  };

  const openPasswordReset = (u: User) => {
    setEditingUser(u);
    setNewPassword("");
    setPasswordDialogOpen(true);
  };

  if (isLoading) return <div className="flex items-center justify-center py-12"><Loader2 className="animate-spin" /></div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h2 className="text-lg font-semibold">Utenti</h2>
        <Button data-testid="button-create-user" onClick={() => { setCreateFormTouched(false); setCreateDialogOpen(true); }}><UserPlus className="h-4 w-4" /> Nuovo utente</Button>
      </div>

      {resetRequests.length > 0 && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2"><RotateCcw className="h-4 w-4" /> Richieste di reset password</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {resetRequests.map((r: any) => (
                <div key={r.userId} className="flex items-center justify-between gap-2 flex-wrap border rounded-md p-2">
                  <div className="text-sm">
                    <span className="font-medium">{r.username}</span> ({r.email})
                  </div>
                  <Button size="sm" data-testid={`button-reset-password-${r.userId}`} onClick={() => {
                    const u = users.find(u => u.id === r.userId);
                    if (u) openPasswordReset(u);
                  }}>
                    <Key className="h-4 w-4" /> Reimposta
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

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
                <Badge variant={u.role === "admin" ? "default" : u.role === "teacher" ? "outline" : "secondary"} className="no-default-hover-elevate">
                  {u.role === "admin" ? "Admin" : u.role === "teacher" ? "Insegnante" : "Utente"}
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
                  <Button size="icon" variant="ghost" data-testid={`button-edit-user-${u.id}`} onClick={() => openEdit(u)} title="Modifica">
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button size="icon" variant="ghost" data-testid={`button-reset-pw-${u.id}`} onClick={() => openPasswordReset(u)} title="Reimposta password">
                    <Key className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    data-testid={`button-toggle-block-${u.id}`}
                    onClick={() => blockMutation.mutate({ id: u.id, blocked: !u.isBlocked })}
                    title={u.isBlocked ? "Sblocca" : "Blocca"}
                  >
                    {u.isBlocked ? <Shield className="h-4 w-4" /> : <Ban className="h-4 w-4" />}
                  </Button>
                  {u.role !== "admin" && (
                    <Button size="icon" variant="ghost" data-testid={`button-delete-user-${u.id}`} onClick={() => setDeleteId(u.id)} title="Elimina">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Modifica Utente</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>Username</Label>
              <Input data-testid="input-edit-user-username" value={editForm.username} onChange={(e) => setEditForm({ ...editForm, username: e.target.value })} />
            </div>
            <div className="grid gap-2">
              <Label>Email</Label>
              <Input data-testid="input-edit-user-email" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label>Nome</Label>
                <Input data-testid="input-edit-user-firstName" value={editForm.firstName} onChange={(e) => setEditForm({ ...editForm, firstName: e.target.value })} />
              </div>
              <div className="grid gap-2">
                <Label>Cognome</Label>
                <Input data-testid="input-edit-user-lastName" value={editForm.lastName} onChange={(e) => setEditForm({ ...editForm, lastName: e.target.value })} />
              </div>
            </div>
            <div className="grid gap-2">
              <Label>Ruolo</Label>
              <Select value={editForm.role} onValueChange={(v) => setEditForm({ ...editForm, role: v })}>
                <SelectTrigger data-testid="select-edit-user-role">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="user">Utente</SelectItem>
                  <SelectItem value="teacher">Insegnante</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)}>Annulla</Button>
            <Button data-testid="button-save-edit-user" onClick={() => editingUser && updateMutation.mutate({ id: editingUser.id, data: editForm })} disabled={updateMutation.isPending}>
              {updateMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Salva
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nuovo Utente</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>Username</Label>
              <Input data-testid="input-create-user-username" value={createForm.username} onChange={(e) => setCreateForm({ ...createForm, username: e.target.value })} className={createFormTouched && !createForm.username.trim() ? "border-destructive" : ""} />
              {createFormTouched && !createForm.username.trim() && <p className="text-xs text-destructive">Username obbligatorio</p>}
            </div>
            <div className="grid gap-2">
              <Label>Email</Label>
              <Input data-testid="input-create-user-email" value={createForm.email} onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })} className={createFormTouched && (!createForm.email.trim() || (createForm.email.trim() && !createForm.email.includes("@"))) ? "border-destructive" : ""} />
              {createFormTouched && !createForm.email.trim() && <p className="text-xs text-destructive">Email obbligatoria</p>}
              {createFormTouched && createForm.email.trim() && !createForm.email.includes("@") && <p className="text-xs text-destructive">Email non valida</p>}
            </div>
            <div className="grid gap-2">
              <Label>Password</Label>
              <div className="relative flex items-center">
                <Input data-testid="input-create-user-password" type={showCreatePassword ? "text" : "password"} value={createForm.password} onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })} className={`pr-10 ${createFormTouched && createForm.password && (createForm.password.length < 8 || !/[A-Z]/.test(createForm.password) || !/[a-z]/.test(createForm.password) || !/[0-9]/.test(createForm.password) || !/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(createForm.password)) ? "border-destructive" : ""} ${createFormTouched && !createForm.password ? "border-destructive" : ""}`} />
                <button type="button" className="absolute right-2 text-muted-foreground hover:text-foreground transition-colors p-1" onClick={() => setShowCreatePassword(!showCreatePassword)} tabIndex={-1} data-testid="button-toggle-create-password">
                  {showCreatePassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {createFormTouched && !createForm.password && <p className="text-xs text-destructive">Password obbligatoria</p>}
              {createFormTouched && createForm.password && (
                <div className="space-y-1">
                  {createForm.password.length < 8 && <p className="text-xs text-destructive">Minimo 8 caratteri</p>}
                  {!/[A-Z]/.test(createForm.password) && <p className="text-xs text-destructive">Deve contenere almeno una lettera maiuscola</p>}
                  {!/[a-z]/.test(createForm.password) && <p className="text-xs text-destructive">Deve contenere almeno una lettera minuscola</p>}
                  {!/[0-9]/.test(createForm.password) && <p className="text-xs text-destructive">Deve contenere almeno un numero</p>}
                  {!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(createForm.password) && <p className="text-xs text-destructive">Deve contenere almeno un carattere speciale (!@#$...)</p>}
                </div>
              )}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label>Nome</Label>
                <Input data-testid="input-create-user-firstName" value={createForm.firstName} onChange={(e) => setCreateForm({ ...createForm, firstName: e.target.value })} />
              </div>
              <div className="grid gap-2">
                <Label>Cognome</Label>
                <Input data-testid="input-create-user-lastName" value={createForm.lastName} onChange={(e) => setCreateForm({ ...createForm, lastName: e.target.value })} />
              </div>
            </div>
            <div className="grid gap-2">
              <Label>Ruolo</Label>
              <Select value={createForm.role} onValueChange={(v) => setCreateForm({ ...createForm, role: v })}>
                <SelectTrigger data-testid="select-create-user-role">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="user">Utente</SelectItem>
                  <SelectItem value="teacher">Insegnante</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setCreateDialogOpen(false); setCreateFormTouched(false); }}>Annulla</Button>
            <Button data-testid="button-save-create-user" onClick={() => {
              setCreateFormTouched(true);
              const p = createForm.password;
              const passwordValid = p.length >= 8 && /[A-Z]/.test(p) && /[a-z]/.test(p) && /[0-9]/.test(p) && /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(p);
              if (createForm.username.trim() && createForm.email.trim() && createForm.email.includes("@") && passwordValid) {
                createMutation.mutate(createForm);
              }
            }} disabled={createMutation.isPending}>
              {createMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Crea utente
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={passwordDialogOpen} onOpenChange={setPasswordDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reimposta Password</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <p className="text-sm text-muted-foreground">
              Reimposta la password per <span className="font-medium">{editingUser?.username}</span> ({editingUser?.email})
            </p>
            <div className="grid gap-2">
              <Label>Nuova password</Label>
              <div className="relative flex items-center">
                <Input data-testid="input-reset-password" type={showResetPassword ? "text" : "password"} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Minimo 6 caratteri" className={`pr-10 ${newPassword && newPassword.length < 6 ? "border-destructive" : ""}`} />
                <button type="button" className="absolute right-2 text-muted-foreground hover:text-foreground transition-colors p-1" onClick={() => setShowResetPassword(!showResetPassword)} tabIndex={-1} data-testid="button-toggle-reset-password">
                  {showResetPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {newPassword && newPassword.length < 6 && <p className="text-xs text-destructive">La password deve avere almeno 6 caratteri</p>}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPasswordDialogOpen(false)}>Annulla</Button>
            <Button data-testid="button-save-reset-password" onClick={() => editingUser && passwordMutation.mutate({ id: editingUser.id, newPassword })} disabled={passwordMutation.isPending || newPassword.length < 6}>
              {passwordMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Reimposta
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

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
  const [logoUploading, setLogoUploading] = useState(false);
  const { toast } = useToast();

  const defaultSettings: Record<string, string> = {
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
    footer_email: "",
    footer_phone: "",
    footer_address: "",
    site_name: "Patente B",
    site_logo: "",
    color_navbar: "#1e3a5f",
    color_footer: "#1e3a5f",
    color_hadith_bg: "#d1fae5",
    color_hadith_text: "#065f46",
    color_primary: "#2563eb",
    color_accent: "#3b82f6",
  };

  if (!initialized && !isLoading) {
    setForm({ ...defaultSettings, ...settings });
    setInitialized(true);
  }

  const saveMutation = useMutation({
    mutationFn: (data: Record<string, string>) => apiRequest("PUT", "/api/admin/settings", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/settings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/settings/public"] });
      toast({ title: "Impostazioni salvate" });
    },
  });

  const updateField = (key: string, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = () => {
    saveMutation.mutate(form);
  };

  const handleLogoUpload = async (file: File) => {
    setLogoUploading(true);
    try {
      const formData = new FormData();
      formData.append("logo", file);
      const res = await fetch("/api/admin/logo", { method: "POST", body: formData, credentials: "include" });
      if (res.ok) {
        const data = await res.json();
        setForm((prev) => ({ ...prev, site_logo: data.logoUrl }));
        queryClient.invalidateQueries({ queryKey: ["/api/admin/settings"] });
        queryClient.invalidateQueries({ queryKey: ["/api/settings/public"] });
        toast({ title: "Logo caricato" });
      } else {
        toast({ title: "Errore nel caricamento", variant: "destructive" });
      }
    } catch {
      toast({ title: "Errore nel caricamento", variant: "destructive" });
    } finally {
      setLogoUploading(false);
    }
  };

  const handleLogoDelete = async () => {
    setLogoUploading(true);
    try {
      const res = await fetch("/api/admin/logo", { method: "DELETE", credentials: "include" });
      if (res.ok) {
        setForm((prev) => ({ ...prev, site_logo: "" }));
        queryClient.invalidateQueries({ queryKey: ["/api/admin/settings"] });
        queryClient.invalidateQueries({ queryKey: ["/api/settings/public"] });
        toast({ title: "Logo rimosso" });
      }
    } catch {
      toast({ title: "Errore", variant: "destructive" });
    } finally {
      setLogoUploading(false);
    }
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
        <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
          <CardTitle className="text-base">Logo e nome del sito</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="grid gap-2">
            <Label>Nome sito</Label>
            <Input data-testid="input-setting-site_name" value={form.site_name ?? ""} onChange={(e) => updateField("site_name", e.target.value)} />
          </div>
          <div className="grid gap-2">
            <Label>Logo</Label>
            {form.site_logo ? (
              <div className="space-y-2">
                <img src={form.site_logo} alt="Logo" className="h-16 object-contain rounded-md border" data-testid="img-site-logo-preview" />
                <Button variant="outline" size="sm" onClick={handleLogoDelete} disabled={logoUploading} data-testid="button-delete-logo">
                  {logoUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <X className="h-4 w-4" />}
                  Rimuovi logo
                </Button>
              </div>
            ) : (
              <label className="flex items-center gap-2 cursor-pointer border border-dashed rounded-md p-4 hover-elevate transition-colors">
                {logoUploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Upload className="h-5 w-5 text-muted-foreground" />}
                <span className="text-sm text-muted-foreground">
                  {logoUploading ? "Caricamento..." : "Clicca per caricare il logo"}
                </span>
                <input
                  type="file"
                  className="hidden"
                  accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml"
                  data-testid="input-logo-upload"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleLogoUpload(file);
                    e.target.value = "";
                  }}
                  disabled={logoUploading}
                />
              </label>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
          <CardTitle className="text-base flex items-center gap-2"><Palette className="h-4 w-4" /> Colori del sito</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label>Navbar</Label>
              <div className="flex items-center gap-2">
                <input type="color" value={form.color_navbar ?? "#1e3a5f"} onChange={(e) => updateField("color_navbar", e.target.value)} className="h-9 w-12 rounded-md border cursor-pointer" data-testid="input-color-navbar" />
                <Input value={form.color_navbar ?? ""} onChange={(e) => updateField("color_navbar", e.target.value)} className="flex-1" />
              </div>
            </div>
            <div className="grid gap-2">
              <Label>Footer</Label>
              <div className="flex items-center gap-2">
                <input type="color" value={form.color_footer ?? "#1e3a5f"} onChange={(e) => updateField("color_footer", e.target.value)} className="h-9 w-12 rounded-md border cursor-pointer" data-testid="input-color-footer" />
                <Input value={form.color_footer ?? ""} onChange={(e) => updateField("color_footer", e.target.value)} className="flex-1" />
              </div>
            </div>
            <div className="grid gap-2">
              <Label>Sfondo banner</Label>
              <div className="flex items-center gap-2">
                <input type="color" value={form.color_hadith_bg ?? "#d1fae5"} onChange={(e) => updateField("color_hadith_bg", e.target.value)} className="h-9 w-12 rounded-md border cursor-pointer" data-testid="input-color-hadith-bg" />
                <Input value={form.color_hadith_bg ?? ""} onChange={(e) => updateField("color_hadith_bg", e.target.value)} className="flex-1" />
              </div>
            </div>
            <div className="grid gap-2">
              <Label>Testo banner</Label>
              <div className="flex items-center gap-2">
                <input type="color" value={form.color_hadith_text ?? "#065f46"} onChange={(e) => updateField("color_hadith_text", e.target.value)} className="h-9 w-12 rounded-md border cursor-pointer" data-testid="input-color-hadith-text" />
                <Input value={form.color_hadith_text ?? ""} onChange={(e) => updateField("color_hadith_text", e.target.value)} className="flex-1" />
              </div>
            </div>
            <div className="grid gap-2">
              <Label>Colore primario</Label>
              <div className="flex items-center gap-2">
                <input type="color" value={form.color_primary ?? "#2563eb"} onChange={(e) => updateField("color_primary", e.target.value)} className="h-9 w-12 rounded-md border cursor-pointer" data-testid="input-color-primary" />
                <Input value={form.color_primary ?? ""} onChange={(e) => updateField("color_primary", e.target.value)} className="flex-1" />
              </div>
            </div>
            <div className="grid gap-2">
              <Label>Colore accento</Label>
              <div className="flex items-center gap-2">
                <input type="color" value={form.color_accent ?? "#3b82f6"} onChange={(e) => updateField("color_accent", e.target.value)} className="h-9 w-12 rounded-md border cursor-pointer" data-testid="input-color-accent" />
                <Input value={form.color_accent ?? ""} onChange={(e) => updateField("color_accent", e.target.value)} className="flex-1" />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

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
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label>Copyright (IT)</Label>
              <Input data-testid="input-setting-footer_copyright_it" value={form.footer_copyright_it ?? ""} onChange={(e) => updateField("footer_copyright_it", e.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label>Copyright (AR)</Label>
              <Input data-testid="input-setting-footer_copyright_ar" value={form.footer_copyright_ar ?? ""} onChange={(e) => updateField("footer_copyright_ar", e.target.value)} />
            </div>
          </div>
          <div className="grid gap-2">
            <Label>Email</Label>
            <Input data-testid="input-setting-footer_email" value={form.footer_email ?? ""} onChange={(e) => updateField("footer_email", e.target.value)} placeholder="info@esempio.it" />
          </div>
          <div className="grid gap-2">
            <Label>Telefono</Label>
            <Input data-testid="input-setting-footer_phone" value={form.footer_phone ?? ""} onChange={(e) => updateField("footer_phone", e.target.value)} placeholder="+39 000 000 0000" />
          </div>
          <div className="grid gap-2">
            <Label>Indirizzo</Label>
            <Input data-testid="input-setting-footer_address" value={form.footer_address ?? ""} onChange={(e) => updateField("footer_address", e.target.value)} placeholder="Via Roma 1, Roma" />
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