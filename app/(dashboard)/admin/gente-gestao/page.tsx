"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Plus,
  Edit,
  Trash2,
  Loader2,
  FileText,
  FileSpreadsheet,
  Presentation,
  File,
  Link as LinkIcon,
  ExternalLink,
  Download,
  ArrowLeft,
  Users,
  Pencil,
  CalendarDays,
  Flag,
  Calendar,
  AlertCircle,
  ChevronDown,
} from "lucide-react"
import { DocumentForm, type DocumentItem } from "@/components/admin/DocumentForm"
import { EventForm } from "@/components/admin/EventForm"
import { CreateNovidadePrompt } from "@/components/admin/CreateNovidadePrompt"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { toast } from "sonner"
import Link from "next/link"

const ICON_MAP: Record<string, typeof FileText> = {
  FileText,
  FileSpreadsheet,
  Presentation,
  File,
  Link: LinkIcon,
}

const FILE_TYPE_LABELS: Record<string, string> = {
  excel: "Excel",
  powerpoint: "PowerPoint",
  word: "Word",
  pdf: "PDF",
}

const CATEGORIES = [
  { value: "cursos", label: "Cursos & Treinamentos" },
  { value: "formularios", label: "Formularios" },
  { value: "politicas", label: "Politicas & Diretrizes" },
  { value: "beneficios", label: "Beneficios" },
  { value: "rotinas", label: "Rotinas de RH" },
  { value: "comunicados", label: "Comunicados" },
]

interface CalendarEvent {
  id: string
  title: string
  description: string | null
  event_date: string
  event_type: "holiday" | "event" | "deadline"
  color: string
  is_active: boolean
  created_at: string
}

const EVENT_TYPE_CONFIG = {
  holiday: {
    label: "Feriado",
    icon: Flag,
    badgeClass: "bg-red-500/10 text-red-600 border-red-500/20 dark:bg-red-500/20 dark:text-red-400 dark:border-red-500/30",
  },
  event: {
    label: "Evento",
    icon: CalendarDays,
    badgeClass: "bg-blue-500/10 text-blue-600 border-blue-500/20 dark:bg-blue-500/20 dark:text-blue-400 dark:border-blue-500/30",
  },
  deadline: {
    label: "Prazo",
    icon: AlertCircle,
    badgeClass: "bg-orange-500/10 text-orange-600 border-orange-500/20 dark:bg-orange-500/20 dark:text-orange-400 dark:border-orange-500/30",
  },
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + " B"
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB"
  return (bytes / (1024 * 1024)).toFixed(1) + " MB"
}

export default function AdminGenteGestaoPage() {
  const router = useRouter()

  // Documents state
  const [documents, setDocuments] = useState<DocumentItem[]>([])
  const [loading, setLoading] = useState(true)
  const [isAdmin, setIsAdmin] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [editItem, setEditItem] = useState<DocumentItem | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)

  // Calendar state
  const [events, setEvents] = useState<CalendarEvent[]>([])
  const [eventsLoading, setEventsLoading] = useState(true)
  const [eventFormOpen, setEventFormOpen] = useState(false)
  const [editEvent, setEditEvent] = useState<CalendarEvent | null>(null)
  const [deleteEvent, setDeleteEvent] = useState<CalendarEvent | null>(null)
  const [deletingEvent, setDeletingEvent] = useState(false)

  // Collapsible sections
  const [docsExpanded, setDocsExpanded] = useState(true)
  const [calendarExpanded, setCalendarExpanded] = useState(true)

  // Novidade prompt state
  const [novidadePromptOpen, setNovidadePromptOpen] = useState(false)
  const [lastCreatedDocument, setLastCreatedDocument] = useState<{ title: string; description: string } | null>(null)
  const [eventNovidadePromptOpen, setEventNovidadePromptOpen] = useState(false)
  const [lastCreatedEvent, setLastCreatedEvent] = useState<{ title: string; description: string; date: string } | null>(null)

  useEffect(() => {
    checkAdminAndLoad()
  }, [])

  const checkAdminAndLoad = async () => {
    try {
      const profileRes = await fetch("/api/profile")
      const profileData = await profileRes.json()

      if (!profileData.is_admin) {
        router.push("/")
        return
      }

      setIsAdmin(true)
      await Promise.all([loadDocuments(), loadEvents()])
    } catch (error) {
      console.error("Error checking admin:", error)
      router.push("/")
    }
  }

  // === Documents ===
  const loadDocuments = async () => {
    try {
      const res = await fetch("/api/admin/documents?section=gente-gestao")
      const data = await res.json()
      if (data.documents) {
        setDocuments(data.documents)
      }
    } catch (error) {
      console.error("Error loading documents:", error)
      toast.error("Erro ao carregar documentos")
    } finally {
      setLoading(false)
    }
  }

  const handleEdit = (item: DocumentItem) => {
    setEditItem(item)
    setFormOpen(true)
  }

  const handleDelete = async () => {
    if (!deleteId) return

    setDeleting(true)
    try {
      const res = await fetch("/api/admin/documents", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: deleteId }),
      })

      if (res.ok) {
        toast.success("Documento excluido com sucesso")
        loadDocuments()
      } else {
        const data = await res.json()
        toast.error(data.error || "Erro ao excluir documento")
      }
    } catch (error) {
      toast.error("Erro ao excluir documento")
    } finally {
      setDeleting(false)
      setDeleteId(null)
    }
  }

  const handleFormSuccess = (createdDocument?: { title: string; description: string; section: string }) => {
    const isEditing = !!editItem
    toast.success(isEditing ? "Documento atualizado com sucesso" : "Documento criado com sucesso")
    setEditItem(null)
    loadDocuments()

    if (!isEditing && createdDocument) {
      setLastCreatedDocument({ title: createdDocument.title, description: createdDocument.description })
      setNovidadePromptOpen(true)
    }
  }

  // === Calendar ===
  const loadEvents = async () => {
    try {
      const eventsRes = await fetch("/api/admin/calendar-events")
      const eventsData = await eventsRes.json()
      if (!eventsData.error) {
        setEvents(eventsData.events || [])
      }
    } catch (error) {
      console.error("Error loading events:", error)
    } finally {
      setEventsLoading(false)
    }
  }

  const handleEditEvent = (item: CalendarEvent) => {
    setEditEvent(item)
    setEventFormOpen(true)
  }

  const handleDeleteEvent = async () => {
    if (!deleteEvent) return

    setDeletingEvent(true)
    try {
      const res = await fetch("/api/admin/calendar-events", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: deleteEvent.id }),
      })

      if (res.ok) {
        toast.success("Evento excluído com sucesso")
        loadEvents()
      } else {
        const data = await res.json()
        toast.error(data.error || "Erro ao excluir evento")
      }
    } catch (error) {
      toast.error("Erro ao excluir evento")
    } finally {
      setDeletingEvent(false)
      setDeleteEvent(null)
    }
  }

  const handleEventFormSuccess = (createdEvent?: { title: string; description: string; date: string }) => {
    const isEditing = !!editEvent
    toast.success(isEditing ? "Evento atualizado com sucesso" : "Evento criado com sucesso")
    setEditEvent(null)
    loadEvents()

    if (!isEditing && createdEvent) {
      setLastCreatedEvent(createdEvent)
      setEventNovidadePromptOpen(true)
    }
  }

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString + "T00:00:00")
    return date.toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    })
  }

  const handleNovidadeSuccess = () => {
    toast.success("Novidade criada com sucesso!")
  }

  const handleNovidadeSkip = () => {
    // Just close, no action needed
  }

  if (!isAdmin) {
    return (
      <main className="flex-1 p-8 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </main>
    )
  }

  return (
    <main className="flex-1 p-8">
      <div className="mb-8">
        <Link
          href="/admin"
          className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1 mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar para Administracao
        </Link>
        <div>
          <h2 className="text-2xl font-bold text-foreground mb-1">Gente & Gestão</h2>
          <p className="text-muted-foreground">
            Gerencie cursos, formularios, documentos de RH e o calendário
          </p>
        </div>
      </div>

      {/* Documents Section - Collapsible */}
      <div className="mb-8">
        <div
          className="flex items-center justify-between mb-4 cursor-pointer select-none"
          onClick={() => setDocsExpanded(!docsExpanded)}
        >
          <div className="flex items-center gap-2">
            <ChevronDown
              className={`w-5 h-5 text-muted-foreground transition-transform duration-200 ${
                docsExpanded ? "rotate-0" : "-rotate-90"
              }`}
            />
            <h3 className="text-lg font-semibold">Documentos</h3>
            <Badge variant="secondary">{documents.length}</Badge>
          </div>
          <Button onClick={(e) => { e.stopPropagation(); setFormOpen(true) }}>
            <Plus className="w-4 h-4 mr-2" />
            Novo Documento
          </Button>
        </div>

        <div
          className="grid transition-[grid-template-rows] duration-300 ease-in-out"
          style={{ gridTemplateRows: docsExpanded ? "1fr" : "0fr" }}
        >
          <div className="overflow-hidden">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
              </div>
            ) : documents.length === 0 ? (
              <Card className="border-dashed">
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <Users className="w-12 h-12 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium text-foreground mb-2">Nenhum documento</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    Comece adicionando cursos, formularios ou documentos de RH
                  </p>
                  <Button onClick={() => setFormOpen(true)}>
                    <Plus className="w-4 h-4 mr-2" />
                    Adicionar Documento
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="p-0">
                  <div className="divide-y divide-border">
                    {documents.map((doc) => {
                      const Icon = ICON_MAP[doc.icon_name] || FileText
                      const categoryLabel = CATEGORIES.find(c => c.value === doc.category)?.label
                      return (
                        <div
                          key={doc.id}
                          className="flex items-center justify-between p-4 hover:bg-accent/50 transition-colors"
                        >
                          <div className="flex items-center gap-4 flex-1 min-w-0">
                            <div className={`p-2 rounded-lg bg-${doc.icon_color}-500/10`}>
                              <Icon className={`w-5 h-5 text-${doc.icon_color}-600`} />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <h4 className="font-medium text-foreground truncate">{doc.title}</h4>
                                {!doc.is_active && (
                                  <Badge variant="secondary" className="text-xs">
                                    Inativo
                                  </Badge>
                                )}
                              </div>
                              {doc.description && (
                                <p className="text-sm text-muted-foreground truncate">{doc.description}</p>
                              )}
                              <div className="flex items-center gap-2 mt-1">
                                <Badge variant="outline" className="text-xs">
                                  {doc.document_type === "file" ? (
                                    <>
                                      {doc.file_type && FILE_TYPE_LABELS[doc.file_type]
                                        ? FILE_TYPE_LABELS[doc.file_type]
                                        : "Arquivo"}
                                      {doc.file_size && ` - ${formatFileSize(doc.file_size)}`}
                                    </>
                                  ) : (
                                    "Link"
                                  )}
                                </Badge>
                                {categoryLabel && (
                                  <Badge variant="secondary" className="text-xs">
                                    {categoryLabel}
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {doc.document_type === "link" && doc.link_url && (
                              <Button variant="ghost" size="sm" asChild>
                                <a href={doc.link_url} target="_blank" rel="noopener noreferrer">
                                  <ExternalLink className="w-4 h-4" />
                                </a>
                              </Button>
                            )}
                            {doc.document_type === "file" && doc.file_path && (
                              <Button variant="ghost" size="sm" asChild>
                                <a
                                  href={`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/documents/${doc.file_path}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                >
                                  <Download className="w-4 h-4" />
                                </a>
                              </Button>
                            )}
                            <Button variant="ghost" size="sm" onClick={() => handleEdit(doc)}>
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-destructive hover:text-destructive"
                              onClick={() => setDeleteId(doc.id!)}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>

      {/* Calendar Section - Collapsible */}
      <div className="mb-8">
        <div
          className="flex items-center justify-between mb-4 cursor-pointer select-none"
          onClick={() => setCalendarExpanded(!calendarExpanded)}
        >
          <div className="flex items-center gap-2">
            <ChevronDown
              className={`w-5 h-5 text-muted-foreground transition-transform duration-200 ${
                calendarExpanded ? "rotate-0" : "-rotate-90"
              }`}
            />
            <h3 className="text-lg font-semibold">Calendário</h3>
            <Badge variant="secondary">{events.length}</Badge>
          </div>
          <Button onClick={(e) => { e.stopPropagation(); setEditEvent(null); setEventFormOpen(true) }}>
            <Plus className="w-4 h-4 mr-2" />
            Novo Evento
          </Button>
        </div>

        <div
          className="grid transition-[grid-template-rows] duration-300 ease-in-out"
          style={{ gridTemplateRows: calendarExpanded ? "1fr" : "0fr" }}
        >
          <div className="overflow-hidden">
            {eventsLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
              </div>
            ) : events.length === 0 ? (
              <Card className="border-dashed">
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <Calendar className="w-12 h-12 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium text-foreground mb-2">Nenhum evento</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    Clique em &quot;Novo Evento&quot; para adicionar feriados e eventos ao calendário
                  </p>
                  <Button onClick={() => { setEditEvent(null); setEventFormOpen(true) }}>
                    <Plus className="w-4 h-4 mr-2" />
                    Novo Evento
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="pt-6">
                  <div className="space-y-4">
                    {events.map((item) => {
                      const config = EVENT_TYPE_CONFIG[item.event_type]
                      const EvIcon = config.icon

                      return (
                        <div
                          key={item.id}
                          className="flex items-start justify-between p-4 border-border border rounded-lg hover:bg-accent/50 transition-colors"
                        >
                          <div className="flex items-start gap-4 flex-1">
                            <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center">
                              <EvIcon className="w-5 h-5 text-muted-foreground" />
                            </div>
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <h4 className="font-medium text-foreground">{item.title}</h4>
                                <Badge variant="secondary" className={`text-xs ${config.badgeClass}`}>
                                  {config.label}
                                </Badge>
                                {!item.is_active && (
                                  <Badge variant="outline" className="text-xs">
                                    Inativo
                                  </Badge>
                                )}
                              </div>
                              <p className="text-sm text-muted-foreground mb-1">
                                {formatDate(item.event_date)}
                              </p>
                              {item.description && (
                                <p className="text-sm text-muted-foreground">{item.description}</p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <Button variant="outline" size="sm" onClick={() => handleEditEvent(item)}>
                              <Pencil className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => setDeleteEvent(item)}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>

      {/* Document Form */}
      <DocumentForm
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open)
          if (!open) setEditItem(null)
        }}
        editItem={editItem}
        onSuccess={handleFormSuccess}
        section="gente-gestao"
        sectionLabel="Gente & Gestão"
        categories={CATEGORIES}
      />

      {/* Document Delete Dialog */}
      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir documento?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acao nao pode ser desfeita. O documento sera permanentemente excluido.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Excluindo...
                </>
              ) : (
                "Excluir"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Event Form */}
      <EventForm
        open={eventFormOpen}
        onOpenChange={setEventFormOpen}
        editItem={editEvent}
        onSuccess={handleEventFormSuccess}
      />

      {/* Event Delete Dialog */}
      <AlertDialog open={!!deleteEvent} onOpenChange={(open) => !open && setDeleteEvent(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir evento?</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir &quot;{deleteEvent?.title}&quot;? Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletingEvent}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteEvent}
              disabled={deletingEvent}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deletingEvent ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Excluindo...
                </>
              ) : (
                "Excluir"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Document Novidade Prompt */}
      {lastCreatedDocument && (
        <CreateNovidadePrompt
          open={novidadePromptOpen}
          onOpenChange={setNovidadePromptOpen}
          onSkip={handleNovidadeSkip}
          onSuccess={handleNovidadeSuccess}
          suggestedTitle={`Novo documento: ${lastCreatedDocument.title}`}
          suggestedDescription={lastCreatedDocument.description || `Um novo documento "${lastCreatedDocument.title}" foi adicionado a Gente & Gestao!`}
          suggestedIcon="Users"
          suggestedBadgeText="RH"
          suggestedLink="/gente-gestao"
        />
      )}

      {/* Event Novidade Prompt */}
      {lastCreatedEvent && (
        <CreateNovidadePrompt
          open={eventNovidadePromptOpen}
          onOpenChange={setEventNovidadePromptOpen}
          onSkip={handleNovidadeSkip}
          onSuccess={handleNovidadeSuccess}
          suggestedTitle={`Novo evento: ${lastCreatedEvent.title}`}
          suggestedDescription={lastCreatedEvent.description || `Confira o novo evento "${lastCreatedEvent.title}" no calendario!`}
          suggestedIcon="Calendar"
          suggestedBadgeText="Calendario"
          suggestedLink=""
        />
      )}
    </main>
  )
}
