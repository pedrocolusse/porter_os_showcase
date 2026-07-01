"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Loader2, Search } from "lucide-react"
import type { Squad } from "@/types"

interface UserOption {
  id: string
  email: string
  full_name: string | null
}

interface SquadFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editItem?: (Squad & { member_user_ids?: string[] }) | null
  onSuccess: () => void
}

export function SquadForm({ open, onOpenChange, editItem, onSuccess }: SquadFormProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [isActive, setIsActive] = useState(true)
  const [selectedMembers, setSelectedMembers] = useState<string[]>([])

  const [allUsers, setAllUsers] = useState<UserOption[]>([])
  const [loadingUsers, setLoadingUsers] = useState(false)
  const [memberSearch, setMemberSearch] = useState("")

  const isEditing = !!editItem?.id

  useEffect(() => {
    if (open) {
      loadUsers()
    }
  }, [open])

  useEffect(() => {
    if (editItem) {
      setName(editItem.name)
      setDescription(editItem.description || "")
      setIsActive(editItem.is_active)
      setSelectedMembers(editItem.member_user_ids || [])
    } else {
      resetForm()
    }
  }, [editItem, open])

  const resetForm = () => {
    setName("")
    setDescription("")
    setIsActive(true)
    setSelectedMembers([])
    setMemberSearch("")
    setError("")
  }

  const loadUsers = async () => {
    setLoadingUsers(true)
    try {
      const res = await fetch("/api/admin/users")
      const data = await res.json()
      if (data.users) {
        setAllUsers(
          data.users.map((u: { id: string; email: string; full_name: string | null }) => ({
            id: u.id,
            email: u.email,
            full_name: u.full_name,
          }))
        )
      }
    } catch (err) {
      console.error("Error loading users:", err)
    } finally {
      setLoadingUsers(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)

    try {
      if (!name.trim()) {
        setError("Nome do squad é obrigatório")
        setLoading(false)
        return
      }

      const payload = {
        ...(isEditing && { id: editItem!.id }),
        name: name.trim(),
        description: description.trim() || null,
        is_active: isActive,
        members: selectedMembers,
      }

      const response = await fetch("/api/admin/squads", {
        method: isEditing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      const data = await response.json()

      if (!response.ok) {
        setError(data.error || "Erro ao salvar squad")
        setLoading(false)
        return
      }

      onSuccess()
      onOpenChange(false)
      resetForm()
    } catch (err) {
      setError("Erro ao salvar squad")
    } finally {
      setLoading(false)
    }
  }

  const filteredUsers = memberSearch
    ? allUsers.filter(
        (u) =>
          u.full_name?.toLowerCase().includes(memberSearch.toLowerCase()) ||
          u.email.toLowerCase().includes(memberSearch.toLowerCase())
      )
    : allUsers

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Editar Squad" : "Novo Squad"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Atualize as informações do squad e seus membros."
              : "Crie um novo squad e adicione membros."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          {error && (
            <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-md">{error}</div>
          )}

          <div className="space-y-2">
            <Label htmlFor="squad-name">Nome do Squad *</Label>
            <Input
              id="squad-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Squad Alpha"
              required
              disabled={loading}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="squad-description">Descrição</Label>
            <Textarea
              id="squad-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Descreva o propósito do squad..."
              disabled={loading}
              rows={2}
            />
          </div>

          {isEditing && (
            <div className="flex items-center justify-between pt-2">
              <Label htmlFor="squad-active">Ativo</Label>
              <Switch
                id="squad-active"
                checked={isActive}
                onCheckedChange={setIsActive}
                disabled={loading}
              />
            </div>
          )}

          <div className="space-y-2">
            <Label>Membros</Label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                value={memberSearch}
                onChange={(e) => setMemberSearch(e.target.value)}
                placeholder="Buscar usuário..."
                className="pl-9"
                disabled={loading}
              />
            </div>
            {loadingUsers ? (
              <div className="flex items-center justify-center py-4">
                <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto border border-border rounded-md p-3">
                {filteredUsers.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-2">
                    Nenhum usuário encontrado
                  </p>
                ) : (
                  filteredUsers.map((user) => (
                    <label
                      key={user.id}
                      className="flex items-center gap-2 cursor-pointer"
                    >
                      <Checkbox
                        checked={selectedMembers.includes(user.id)}
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setSelectedMembers([...selectedMembers, user.id])
                          } else {
                            setSelectedMembers(selectedMembers.filter((id) => id !== user.id))
                          }
                        }}
                        disabled={loading}
                      />
                      <span className="text-sm">
                        {user.full_name || user.email}
                        {user.full_name && (
                          <span className="text-muted-foreground ml-1">({user.email})</span>
                        )}
                      </span>
                    </label>
                  ))
                )}
              </div>
            )}
            {selectedMembers.length > 0 && (
              <p className="text-xs text-muted-foreground">
                {selectedMembers.length} membro(s) selecionado(s)
              </p>
            )}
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
