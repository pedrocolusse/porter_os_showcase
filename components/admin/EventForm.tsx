"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Loader2, Check } from "lucide-react"
import { cn } from "@/lib/utils"

interface CalendarEvent {
  id?: string
  title: string
  description: string | null
  event_date: string
  event_type: "holiday" | "event" | "deadline"
  color: string
  is_active: boolean
}

interface EventFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editItem?: CalendarEvent | null
  onSuccess: (createdEvent?: { title: string; description: string; date: string }) => void
}

const EVENT_TYPES = [
  { value: "holiday", label: "Feriado" },
  { value: "event", label: "Evento" },
  { value: "deadline", label: "Prazo" },
]

const COLOR_OPTIONS: { value: string; label: string; bg: string; ring: string }[] = [
  { value: "primary", label: "Primário", bg: "bg-primary", ring: "ring-primary" },
  { value: "rose", label: "Rosa", bg: "bg-rose-500", ring: "ring-rose-500" },
  { value: "blue", label: "Azul", bg: "bg-blue-500", ring: "ring-blue-500" },
  { value: "green", label: "Verde", bg: "bg-green-500", ring: "ring-green-500" },
  { value: "orange", label: "Laranja", bg: "bg-orange-500", ring: "ring-orange-500" },
  { value: "purple", label: "Roxo", bg: "bg-purple-500", ring: "ring-purple-500" },
]

export function EventForm({ open, onOpenChange, editItem, onSuccess }: EventFormProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [eventDate, setEventDate] = useState("")
  const [eventType, setEventType] = useState<"holiday" | "event" | "deadline">("event")
  const [color, setColor] = useState("primary")
  const [isActive, setIsActive] = useState(true)

  const isEditing = !!editItem?.id

  useEffect(() => {
    if (editItem) {
      setTitle(editItem.title)
      setDescription(editItem.description || "")
      setEventDate(editItem.event_date)
      setEventType(editItem.event_type)
      setColor(editItem.color || "primary")
      setIsActive(editItem.is_active)
    } else {
      resetForm()
    }
  }, [editItem, open])

  const resetForm = () => {
    setTitle("")
    setDescription("")
    setEventDate("")
    setEventType("event")
    setColor("primary")
    setIsActive(true)
    setError("")
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)

    try {
      const payload = {
        ...(isEditing && { id: editItem!.id }),
        title,
        description: description || null,
        event_date: eventDate,
        event_type: eventType,
        color,
        is_active: isActive,
      }

      const response = await fetch("/api/admin/calendar-events", {
        method: isEditing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      const data = await response.json()

      if (!response.ok) {
        setError(data.error || "Erro ao salvar evento")
        setLoading(false)
        return
      }

      // Pass created event data for novidade prompt (only for new events)
      if (!isEditing) {
        onSuccess({ title, description, date: eventDate })
      } else {
        onSuccess()
      }
      onOpenChange(false)
      resetForm()
    } catch (err) {
      setError("Erro ao salvar evento")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Editar Evento" : "Novo Evento"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Atualize as informações do evento abaixo."
              : "Preencha as informações para criar um novo evento ou feriado."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          {error && (
            <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-md">{error}</div>
          )}

          <div className="space-y-2">
            <Label htmlFor="title">Título *</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Carnaval, Reunião de Equipe"
              required
              disabled={loading}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Descrição</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Descrição opcional do evento..."
              disabled={loading}
              rows={2}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="event-date">Data *</Label>
              <Input
                id="event-date"
                type="date"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                required
                disabled={loading}
              />
            </div>
            <div className="space-y-2">
              <Label>Tipo *</Label>
              <Select
                value={eventType}
                onValueChange={(v) => setEventType(v as "holiday" | "event" | "deadline")}
                disabled={loading}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {EVENT_TYPES.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Cor</Label>
              <div className="flex gap-2 flex-wrap pt-1">
                {COLOR_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={loading}
                    onClick={() => setColor(opt.value)}
                    className={cn(
                      "w-7 h-7 rounded-full transition-all flex items-center justify-center",
                      opt.bg,
                      color === opt.value && "ring-2 ring-offset-2 ring-offset-background",
                      color === opt.value && opt.ring
                    )}
                    title={opt.label}
                  >
                    {color === opt.value && <Check className="w-4 h-4 text-white" />}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between space-y-0 pt-6">
              <Label htmlFor="is-active">Ativo</Label>
              <Switch
                id="is-active"
                checked={isActive}
                onCheckedChange={setIsActive}
                disabled={loading}
              />
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <Button type="submit" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Salvando...
                </>
              ) : isEditing ? (
                "Atualizar"
              ) : (
                "Criar"
              )}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Cancelar
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
