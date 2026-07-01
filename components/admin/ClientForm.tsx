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
import { Loader2 } from "lucide-react"
import type { Client } from "@/types"

interface ClientFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editItem?: Client | null
  onSuccess: () => void
}

const SECTOR_OPTIONS = [
  { value: "tecnologia", label: "Tecnologia" },
  { value: "saude", label: "Saúde" },
  { value: "financeiro", label: "Financeiro" },
  { value: "varejo", label: "Varejo" },
  { value: "industrial", label: "Industrial" },
  { value: "educacao", label: "Educação" },
  { value: "servicos", label: "Serviços" },
  { value: "agro", label: "Agronegócio" },
  { value: "outros", label: "Outros" },
]

export function ClientForm({ open, onOpenChange, editItem, onSuccess }: ClientFormProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const [companyName, setCompanyName] = useState("")
  const [contactName, setContactName] = useState("")
  const [contactEmail, setContactEmail] = useState("")
  const [phone, setPhone] = useState("")
  const [sector, setSector] = useState("")
  const [engagementStartDate, setEngagementStartDate] = useState("")
  const [notes, setNotes] = useState("")
  const [isActive, setIsActive] = useState(true)

  const isEditing = !!editItem?.id

  useEffect(() => {
    if (editItem) {
      setCompanyName(editItem.company_name)
      setContactName(editItem.contact_name || "")
      setContactEmail(editItem.contact_email || "")
      setPhone(editItem.phone || "")
      setSector(editItem.sector || "")
      setEngagementStartDate(editItem.engagement_start_date || "")
      setNotes(editItem.notes || "")
      setIsActive(editItem.is_active)
    } else {
      resetForm()
    }
  }, [editItem, open])

  const resetForm = () => {
    setCompanyName("")
    setContactName("")
    setContactEmail("")
    setPhone("")
    setSector("")
    setEngagementStartDate("")
    setNotes("")
    setIsActive(true)
    setError("")
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)

    try {
      if (!companyName.trim()) {
        setError("Nome da empresa é obrigatório")
        setLoading(false)
        return
      }

      const payload = {
        ...(isEditing && { id: editItem!.id }),
        company_name: companyName.trim(),
        contact_name: contactName.trim() || null,
        contact_email: contactEmail.trim() || null,
        phone: phone.trim() || null,
        sector: sector || null,
        engagement_start_date: engagementStartDate || null,
        notes: notes.trim() || null,
        is_active: isActive,
      }

      const response = await fetch("/api/admin/clientes", {
        method: isEditing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      const data = await response.json()

      if (!response.ok) {
        setError(data.error || "Erro ao salvar cliente")
        setLoading(false)
        return
      }

      onSuccess()
      onOpenChange(false)
      resetForm()
    } catch (err) {
      setError("Erro ao salvar cliente")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Editar Cliente" : "Novo Cliente"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Atualize as informações do cliente."
              : "Cadastre um novo cliente no sistema."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          {error && (
            <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-md">{error}</div>
          )}

          <div className="space-y-2">
            <Label htmlFor="company-name">Nome da Empresa *</Label>
            <Input
              id="company-name"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Ex: Acme Corp"
              required
              disabled={loading}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="contact-name">Contato</Label>
              <Input
                id="contact-name"
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="Nome do contato"
                disabled={loading}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="contact-email">E-mail</Label>
              <Input
                id="contact-email"
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="contato@empresa.com"
                disabled={loading}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="phone">Telefone</Label>
              <Input
                id="phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="(11) 99999-9999"
                disabled={loading}
              />
            </div>
            <div className="space-y-2">
              <Label>Setor</Label>
              <Select
                value={sector || "none"}
                onValueChange={(val) => setSector(val === "none" ? "" : val)}
                disabled={loading}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o setor" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Sem setor</SelectItem>
                  {SECTOR_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="engagement-date">Data de Início do Engajamento</Label>
            <Input
              id="engagement-date"
              type="date"
              value={engagementStartDate}
              onChange={(e) => setEngagementStartDate(e.target.value)}
              disabled={loading}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Observações</Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Informações adicionais sobre o cliente..."
              disabled={loading}
              rows={3}
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            <Label htmlFor="is-active">Ativo</Label>
            <Switch
              id="is-active"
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
