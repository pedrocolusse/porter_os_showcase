"use client"

import { useState } from "react"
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

interface CreateNovidadePromptProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSkip: () => void
  onSuccess: () => void
  suggestedTitle: string
  suggestedDescription: string
  suggestedIcon?: string
  suggestedBadgeText?: string
  suggestedLink?: string
}

const ICON_OPTIONS: { value: string; label: string; icon: LucideIcon }[] = [
  { value: "FileText", label: "Documento", icon: FileText },
  { value: "FileSpreadsheet", label: "Planilha", icon: FileSpreadsheet },
  { value: "Wrench", label: "Ferramenta", icon: Wrench },
  { value: "Sparkles", label: "Novidade", icon: Sparkles },
  { value: "TrendingUp", label: "Crescimento", icon: TrendingUp },
  { value: "Award", label: "Premio", icon: Award },
  { value: "BookOpen", label: "Livro", icon: BookOpen },
  { value: "Users", label: "Usuarios", icon: Users },
  { value: "Calendar", label: "Calendario", icon: Calendar },
  { value: "Bell", label: "Notificacao", icon: Bell },
]

const COLOR_OPTIONS: { value: string; label: string; bg: string; text: string; ring: string }[] = [
  { value: "rose", label: "Rosa", bg: "bg-rose-500", text: "text-rose-600", ring: "ring-rose-500" },
  { value: "blue", label: "Azul", bg: "bg-blue-500", text: "text-blue-600", ring: "ring-blue-500" },
  { value: "purple", label: "Roxo", bg: "bg-purple-500", text: "text-purple-600", ring: "ring-purple-500" },
  { value: "green", label: "Verde", bg: "bg-green-500", text: "text-green-600", ring: "ring-green-500" },
  { value: "orange", label: "Laranja", bg: "bg-orange-500", text: "text-orange-600", ring: "ring-orange-500" },
  { value: "indigo", label: "Indigo", bg: "bg-indigo-500", text: "text-indigo-600", ring: "ring-indigo-500" },
  { value: "teal", label: "Teal", bg: "bg-teal-500", text: "text-teal-600", ring: "ring-teal-500" },
]

export function CreateNovidadePrompt({
  open,
  onOpenChange,
  onSkip,
  onSuccess,
  suggestedTitle,
  suggestedDescription,
  suggestedIcon = "Sparkles",
  suggestedBadgeText = "Novo",
  suggestedLink = "",
}: CreateNovidadePromptProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [step, setStep] = useState<"ask" | "form">("ask")

  const [title, setTitle] = useState(suggestedTitle)
  const [description, setDescription] = useState(suggestedDescription)
  const [badgeText, setBadgeText] = useState(suggestedBadgeText)
  const [badgeColor, setBadgeColor] = useState("rose")
  const [iconName, setIconName] = useState(suggestedIcon)
  const [iconColor, setIconColor] = useState("rose")
  const [linkUrl, setLinkUrl] = useState(suggestedLink)
  const [isActive, setIsActive] = useState(true)

  const resetForm = () => {
    setTitle(suggestedTitle)
    setDescription(suggestedDescription)
    setBadgeText(suggestedBadgeText)
    setBadgeColor("rose")
    setIconName(suggestedIcon)
    setIconColor("rose")
    setLinkUrl(suggestedLink)
    setIsActive(true)
    setError("")
    setStep("ask")
  }

  const handleClose = () => {
    resetForm()
    onOpenChange(false)
  }

  const handleSkip = () => {
    handleClose()
    onSkip()
  }

  const handleProceed = () => {
    setTitle(suggestedTitle)
    setDescription(suggestedDescription)
    setLinkUrl(suggestedLink)
    setIconName(suggestedIcon)
    setStep("form")
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)

    try {
      const payload = {
        title,
        description,
        badge_text: badgeText || null,
        badge_color: badgeColor,
        icon_name: iconName,
        icon_color: iconColor,
        link_url: linkUrl || null,
        is_active: isActive,
        display_order: 0,
      }

      const response = await fetch("/api/admin/news", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      const data = await response.json()

      if (!response.ok) {
        setError(data.error || "Erro ao criar novidade")
        setLoading(false)
        return
      }

      handleClose()
      onSuccess()
    } catch (err) {
      setError("Erro ao criar novidade")
    } finally {
      setLoading(false)
    }
  }

  const selectedIconColor = COLOR_OPTIONS.find((c) => c.value === iconColor) || COLOR_OPTIONS[0]

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && handleClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        {step === "ask" ? (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-rose-500" />
                Criar uma Novidade?
              </DialogTitle>
              <DialogDescription>
                Deseja criar uma novidade para informar os usuarios sobre este novo conteudo?
              </DialogDescription>
            </DialogHeader>
            <div className="mt-4 p-4 bg-muted/50 rounded-lg border border-border">
              <p className="text-sm font-medium text-foreground mb-1">{suggestedTitle}</p>
              <p className="text-sm text-muted-foreground">{suggestedDescription}</p>
            </div>
            <div className="flex gap-3 mt-6">
              <Button onClick={handleProceed} className="flex-1">
                <Sparkles className="w-4 h-4 mr-2" />
                Sim, criar novidade
              </Button>
              <Button variant="outline" onClick={handleSkip} className="flex-1">
                Nao, obrigado
              </Button>
            </div>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Nova Novidade</DialogTitle>
              <DialogDescription>
                Personalize a novidade que sera exibida para os usuarios.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="space-y-4 mt-4">
              {error && (
                <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-md">{error}</div>
              )}

              <div className="space-y-2">
                <Label htmlFor="novidade-title">Titulo *</Label>
                <Input
                  id="novidade-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex: Nova funcionalidade disponivel"
                  required
                  disabled={loading}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="novidade-description">Descricao *</Label>
                <Textarea
                  id="novidade-description"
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
                  <Label htmlFor="novidade-badge-text">Texto do Badge</Label>
                  <Input
                    id="novidade-badge-text"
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
                          "w-6 h-6 rounded-full transition-all flex items-center justify-center",
                          opt.bg,
                          badgeColor === opt.value && "ring-2 ring-offset-2 ring-offset-background",
                          badgeColor === opt.value && opt.ring
                        )}
                        title={opt.label}
                      >
                        {badgeColor === opt.value && <Check className="w-3 h-3 text-white" />}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Icone</Label>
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
                          "p-2 rounded-lg border border-border flex flex-col items-center gap-1 transition-all hover:bg-accent",
                          isSelected && "ring-2 ring-primary bg-primary/5"
                        )}
                        title={opt.label}
                      >
                        <Icon className={cn("w-4 h-4", isSelected ? selectedIconColor.text : "text-muted-foreground")} />
                        <span className="text-[9px] text-muted-foreground truncate w-full text-center">
                          {opt.label}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <Label>Cor do Icone</Label>
                <div className="flex gap-2 flex-wrap">
                  {COLOR_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      disabled={loading}
                      onClick={() => setIconColor(opt.value)}
                      className={cn(
                        "w-6 h-6 rounded-full transition-all flex items-center justify-center",
                        opt.bg,
                        iconColor === opt.value && "ring-2 ring-offset-2 ring-offset-background",
                        iconColor === opt.value && opt.ring
                      )}
                      title={opt.label}
                    >
                      {iconColor === opt.value && <Check className="w-3 h-3 text-white" />}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="novidade-link-url">Link (opcional)</Label>
                <Input
                  id="novidade-link-url"
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  placeholder="/ferramentas/nova-ferramenta"
                  disabled={loading}
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <Label htmlFor="novidade-is-active">Ativo</Label>
                <Switch
                  id="novidade-is-active"
                  checked={isActive}
                  onCheckedChange={setIsActive}
                  disabled={loading}
                />
              </div>

              <div className="flex gap-3 pt-4">
                <Button type="submit" disabled={loading}>
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Criando...
                    </>
                  ) : (
                    "Criar Novidade"
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setStep("ask")}
                  disabled={loading}
                >
                  Voltar
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={handleSkip}
                  disabled={loading}
                >
                  Pular
                </Button>
              </div>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
