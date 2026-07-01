"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Plus,
  Pencil,
  Trash2,
  CalendarDays,
  Flag,
  Calendar,
} from "lucide-react"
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

export default function AdminCalendarioPage() {
  const [loading, setLoading] = useState(true)
  const [events, setEvents] = useState<CalendarEvent[]>([])
  const [isAdmin, setIsAdmin] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  const [formOpen, setFormOpen] = useState(false)
  const [editItem, setEditItem] = useState<CalendarEvent | null>(null)
  const [deleteItem, setDeleteItem] = useState<CalendarEvent | null>(null)
  const [deleting, setDeleting] = useState(false)

  // Novidade prompt state
  const [novidadePromptOpen, setNovidadePromptOpen] = useState(false)
  const [lastCreatedEvent, setLastCreatedEvent] = useState<{ title: string; description: string; date: string } | null>(null)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    setLoading(true)
    setError("")

    try {
      // Check if current user is admin
      const profileRes = await fetch("/api/profile")
      const profileData = await profileRes.json()

      if (!profileData.is_admin) {
        setError("Você não tem permissão para acessar esta página")
        setLoading(false)
        return
      }

      setIsAdmin(true)

      // Load events
      const eventsRes = await fetch("/api/admin/calendar-events")
      const eventsData = await eventsRes.json()

      if (eventsData.error) {
        setError(eventsData.error)
      } else {
        setEvents(eventsData.events || [])
      }

      setLoading(false)
    } catch (err) {
      setError("Erro ao carregar dados")
      setLoading(false)
    }
  }

  const handleEdit = (item: CalendarEvent) => {
    setEditItem(item)
    setFormOpen(true)
  }

  const handleDelete = async () => {
    if (!deleteItem) return

    setDeleting(true)
    setError("")

    try {
      const res = await fetch("/api/admin/calendar-events", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: deleteItem.id }),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || "Erro ao excluir evento")
        setDeleting(false)
        return
      }

      setSuccess("Evento excluído com sucesso")
      setDeleteItem(null)
      loadData()
    } catch (err) {
      setError("Erro ao excluir evento")
    } finally {
      setDeleting(false)
    }
  }

  const handleFormSuccess = (createdEvent?: { title: string; description: string; date: string }) => {
    const isEditing = !!editItem
    setSuccess(isEditing ? "Evento atualizado com sucesso" : "Evento criado com sucesso")
    setEditItem(null)
    loadData()

    // Only show novidade prompt for new events, not edits
    if (!isEditing && createdEvent) {
      setLastCreatedEvent(createdEvent)
      setNovidadePromptOpen(true)
    }
  }

  const handleNovidadeSuccess = () => {
    toast.success("Novidade criada com sucesso!")
  }

  const handleNovidadeSkip = () => {
    // Just close, no action needed
  }

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString + "T00:00:00")
    return date.toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    })
  }

  if (loading) {
    return (
      <main className="flex-1 p-8 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </main>
    )
  }

  if (!isAdmin) {
    return (
      <main className="flex-1 p-8">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            {error || "Acesso negado. Apenas administradores podem acessar esta página."}
          </AlertDescription>
        </Alert>
      </main>
    )
  }

  return (
    <main className="flex-1 p-8">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground mb-1">Gerenciar Calendário</h2>
          <p className="text-muted-foreground">Adicione feriados e eventos ao calendário</p>
        </div>

        <Button onClick={() => { setEditItem(null); setFormOpen(true) }}>
          <Plus className="w-4 h-4 mr-2" />
          Novo Evento
        </Button>
      </div>

      {error && (
        <Alert variant="destructive" className="mb-4">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {success && (
        <Alert className="mb-4 border-green-500 bg-green-500/10 text-green-700 dark:border-green-600 dark:bg-green-600/20 dark:text-green-300 [&>svg]:text-green-600 dark:[&>svg]:text-green-400">
          <CheckCircle2 className="h-4 w-4" />
          <AlertDescription>{success}</AlertDescription>
        </Alert>
      )}

      <Card className="border-border">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-rose-500" />
            Eventos e Feriados
          </CardTitle>
          <CardDescription>
            Total de {events.length} evento(s) cadastrado(s)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {events.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">
                Nenhum evento cadastrado. Clique em "Novo Evento" para criar.
              </p>
            ) : (
              events.map((item) => {
                const config = EVENT_TYPE_CONFIG[item.event_type]
                const Icon = config.icon

                return (
                  <div
                    key={item.id}
                    className="flex items-start justify-between p-4 border-border border rounded-lg hover:bg-accent/50 transition-colors"
                  >
                    <div className="flex items-start gap-4 flex-1">
                      <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center">
                        <Icon className="w-5 h-5 text-muted-foreground" />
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
                      <Button variant="outline" size="sm" onClick={() => handleEdit(item)}>
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => setDeleteItem(item)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </CardContent>
      </Card>

      <EventForm
        open={formOpen}
        onOpenChange={setFormOpen}
        editItem={editItem}
        onSuccess={handleFormSuccess}
      />

      <AlertDialog open={!!deleteItem} onOpenChange={(open) => !open && setDeleteItem(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir evento?</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir "{deleteItem?.title}"? Esta ação não pode ser desfeita.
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

      {lastCreatedEvent && (
        <CreateNovidadePrompt
          open={novidadePromptOpen}
          onOpenChange={setNovidadePromptOpen}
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
