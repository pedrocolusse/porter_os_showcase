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
  Loader2,
  FileText,
  FileSpreadsheet,
  Wrench,
  Sparkles,
  TrendingUp,
  Award,
  BookOpen,
  Users,
  Calendar,
  Bell,
  Check,
  type LucideIcon,
} from "lucide-react"
import { cn } from "@/lib/utils"

interface NewsItem {
  id?: string
  title: string
  description: string
  badge_text: string | null
  badge_color: string
  icon_name: string
  icon_color: string
  link_url: string | null
  is_active: boolean
  display_order: number
}

interface NewsFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editItem?: NewsItem | null
  onSuccess: () => void
}

const ICON_OPTIONS: { value: string; label: string; icon: LucideIcon }[] = [
  { value: "FileText", label: "Documento", icon: FileText },
  { value: "FileSpreadsheet", label: "Planilha", icon: FileSpreadsheet },
  { value: "Wrench", label: "Ferramenta", icon: Wrench },
  { value: "Sparkles", label: "Novidade", icon: Sparkles },
  { value: "TrendingUp", label: "Crescimento", icon: TrendingUp },
  { value: "Award", label: "Prêmio", icon: Award },
  { value: "BookOpen", label: "Livro", icon: BookOpen },
  { value: "Users", label: "Usuários", icon: Users },
  { value: "Calendar", label: "Calendário", icon: Calendar },
  { value: "Bell", label: "Notificação", icon: Bell },
]

const COLOR_OPTIONS: { value: string; label: string; bg: string; text: string; ring: string }[] = [
  { value: "rose", label: "Rosa", bg: "bg-rose-500", text: "text-rose-600", ring: "ring-rose-500" },
  { value: "blue", label: "Azul", bg: "bg-blue-500", text: "text-blue-600", ring: "ring-blue-500" },
  { value: "purple", label: "Roxo", bg: "bg-purple-500", text: "text-purple-600", ring: "ring-purple-500" },
  { value: "green", label: "Verde", bg: "bg-green-500", text: "text-green-600", ring: "ring-green-500" },
  { value: "orange", label: "Laranja", bg: "bg-orange-500", text: "text-orange-600", ring: "ring-orange-500" },
  { value: "indigo", label: "Índigo", bg: "bg-indigo-500", text: "text-indigo-600", ring: "ring-indigo-500" },
  { value: "teal", label: "Teal", bg: "bg-teal-500", text: "text-teal-600", ring: "ring-teal-500" },
]

export function NewsForm({ open, onOpenChange, editItem, onSuccess }: NewsFormProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [badgeText, setBadgeText] = useState("")
  const [badgeColor, setBadgeColor] = useState("rose")
  const [iconName, setIconName] = useState("FileText")
  const [iconColor, setIconColor] = useState("rose")
  const [linkUrl, setLinkUrl] = useState("")
  const [isActive, setIsActive] = useState(true)
  const [displayOrder, setDisplayOrder] = useState(0)

  const isEditing = !!editItem?.id

  useEffect(() => {
    if (editItem) {
      setTitle(editItem.title)
      setDescription(editItem.description)
      setBadgeText(editItem.badge_text || "")
      setBadgeColor(editItem.badge_color || "rose")
      setIconName(editItem.icon_name || "FileText")
      setIconColor(editItem.icon_color || "rose")
      setLinkUrl(editItem.link_url || "")
      setIsActive(editItem.is_active)
      setDisplayOrder(editItem.display_order || 0)
    } else {
      resetForm()
    }
  }, [editItem, open])

  const resetForm = () => {
    setTitle("")
    setDescription("")
    setBadgeText("")
    setBadgeColor("rose")
    setIconName("FileText")
    setIconColor("rose")
    setLinkUrl("")
    setIsActive(true)
    setDisplayOrder(0)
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
        description,
        badge_text: badgeText || null,
        badge_color: badgeColor,
        icon_name: iconName,
        icon_color: iconColor,
        link_url: linkUrl || null,
        is_active: isActive,
        display_order: displayOrder,
      }

      const response = await fetch("/api/admin/news", {
        method: isEditing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      const data = await response.json()

      if (!response.ok) {
        setError(data.error || "Erro ao salvar novidade")
        setLoading(false)
        return
      }

      onSuccess()
      onOpenChange(false)
      resetForm()
    } catch (err) {
      setError("Erro ao salvar novidade")
    } finally {
      setLoading(false)
    }
  }

  const selectedIconColor = COLOR_OPTIONS.find((c) => c.value === iconColor) || COLOR_OPTIONS[0]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Editar Novidade" : "Nova Novidade"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Atualize as informações da novidade abaixo."
              : "Preencha as informações para criar uma nova novidade."}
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
              placeholder="Ex: Nova funcionalidade disponível"
              required
              disabled={loading}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Descrição *</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Descreva brevemente a novidade..."
              required
              disabled={loading}
              rows={3}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="badge-text">Texto do Badge</Label>
              <Input
                id="badge-text"
                value={badgeText}
                onChange={(e) => setBadgeText(e.target.value)}
                placeholder="Ex: Novo, Atualizado"
                disabled={loading}
              />
            </div>
            <div className="space-y-2">
              <Label>Cor do Badge</Label>
              <div className="flex gap-2 flex-wrap">
                {COLOR_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={loading}
                    onClick={() => setBadgeColor(opt.value)}
                    className={cn(
                      "w-7 h-7 rounded-full transition-all flex items-center justify-center",
                      opt.bg,
                      badgeColor === opt.value && "ring-2 ring-offset-2 ring-offset-background",
                      badgeColor === opt.value && opt.ring
                    )}
                    title={opt.label}
                  >
                    {badgeColor === opt.value && <Check className="w-4 h-4 text-white" />}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Ícone</Label>
            <div className="grid grid-cols-5 gap-2">
              {ICON_OPTIONS.map((opt) => {
                const Icon = opt.icon
                const isSelected = iconName === opt.value
                return (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={loading}
                    onClick={() => setIconName(opt.value)}
                    className={cn(
                      "p-3 rounded-lg border border-border flex flex-col items-center gap-1 transition-all hover:bg-accent",
                      isSelected && "ring-2 ring-primary bg-primary/5"
                    )}
                    title={opt.label}
                  >
                    <Icon className={cn("w-5 h-5", isSelected ? selectedIconColor.text : "text-muted-foreground")} />
                    <span className="text-[10px] text-muted-foreground truncate w-full text-center">
                      {opt.label}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="space-y-2">
            <Label>Cor do Ícone</Label>
            <div className="flex gap-2 flex-wrap">
              {COLOR_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  disabled={loading}
                  onClick={() => setIconColor(opt.value)}
                  className={cn(
                    "w-7 h-7 rounded-full transition-all flex items-center justify-center",
                    opt.bg,
                    iconColor === opt.value && "ring-2 ring-offset-2 ring-offset-background",
                    iconColor === opt.value && opt.ring
                  )}
                  title={opt.label}
                >
                  {iconColor === opt.value && <Check className="w-4 h-4 text-white" />}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="link-url">Link (opcional)</Label>
            <Input
              id="link-url"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="/ferramentas/nova-ferramenta"
              disabled={loading}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="display-order">Ordem de Exibição</Label>
              <Input
                id="display-order"
                type="number"
                value={displayOrder}
                onChange={(e) => setDisplayOrder(parseInt(e.target.value) || 0)}
                disabled={loading}
              />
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
