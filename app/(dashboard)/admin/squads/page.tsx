"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import {
  Plus,
  Edit,
  Trash2,
  Loader2,
  ArrowLeft,
  Search,
  Users,
} from "lucide-react"
import { SquadForm } from "@/components/admin/SquadForm"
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
import type { Squad } from "@/types"

type SquadWithCount = Squad & { member_count: number; member_user_ids?: string[] }

export default function AdminSquadsPage() {
  const router = useRouter()
  const [squads, setSquads] = useState<SquadWithCount[]>([])
  const [loading, setLoading] = useState(true)
  const [isAdmin, setIsAdmin] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [editItem, setEditItem] = useState<SquadWithCount | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)

  const [searchTerm, setSearchTerm] = useState("")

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
      await loadSquads()
    } catch (error) {
      console.error("Error checking admin:", error)
      router.push("/")
    }
  }

  const loadSquads = async () => {
    try {
      const res = await fetch("/api/admin/squads")
      const data = await res.json()
      if (data.squads) {
        setSquads(data.squads)
      }
    } catch (error) {
      console.error("Error loading squads:", error)
      toast.error("Erro ao carregar squads")
    } finally {
      setLoading(false)
    }
  }

  const handleEdit = async (squad: SquadWithCount) => {
    // Fetch full squad with members to populate the form
    try {
      const res = await fetch(`/api/admin/squads?id=${squad.id}`)
      const data = await res.json()
      if (data.squad) {
        const memberUserIds = (data.squad.squad_members || []).map(
          (m: { user_id: string }) => m.user_id
        )
        setEditItem({ ...data.squad, member_count: squad.member_count, member_user_ids: memberUserIds })
        setFormOpen(true)
      }
    } catch (error) {
      console.error("Error fetching squad:", error)
      toast.error("Erro ao carregar squad")
    }
  }

  const handleDelete = async () => {
    if (!deleteId) return

    setDeleting(true)
    try {
      const res = await fetch("/api/admin/squads", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: deleteId }),
      })

      if (res.ok) {
        toast.success("Squad excluído com sucesso")
        loadSquads()
      } else {
        const data = await res.json()
        toast.error(data.error || "Erro ao excluir squad")
      }
    } catch (error) {
      toast.error("Erro ao excluir squad")
    } finally {
      setDeleting(false)
      setDeleteId(null)
    }
  }

  const handleFormSuccess = () => {
    const isEditingLocal = !!editItem
    toast.success(isEditingLocal ? "Squad atualizado com sucesso" : "Squad criado com sucesso")
    setEditItem(null)
    loadSquads()
  }

  const filteredSquads = searchTerm
    ? squads.filter((s) =>
        s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.description?.toLowerCase().includes(searchTerm.toLowerCase())
      )
    : squads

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
          Voltar para Administração
        </Link>
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-foreground mb-1">Squads</h2>
            <p className="text-muted-foreground">
              Gerencie os squads e seus membros
            </p>
          </div>
          <Button onClick={() => setFormOpen(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Novo Squad
          </Button>
        </div>
      </div>

      {/* Search */}
      <div className="flex gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por nome do squad..."
            className="pl-9"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </div>
      ) : filteredSquads.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Users className="w-12 h-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium text-foreground mb-2">
              {searchTerm ? "Nenhum squad encontrado" : "Nenhum squad cadastrado"}
            </h3>
            <p className="text-sm text-muted-foreground mb-4">
              {searchTerm
                ? "Tente buscar com outros termos"
                : "Comece criando o primeiro squad"}
            </p>
            {!searchTerm && (
              <Button onClick={() => setFormOpen(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Novo Squad
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="divide-y divide-border">
              {filteredSquads.map((squad) => (
                <div
                  key={squad.id}
                  className="flex items-center justify-between p-4 hover:bg-accent/50 transition-colors"
                >
                  <div className="flex items-center gap-4 flex-1 min-w-0">
                    <div className="p-2 rounded-lg bg-primary/10">
                      <Users className="w-5 h-5 text-primary" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h4 className="font-medium text-foreground truncate">
                          {squad.name}
                        </h4>
                        {!squad.is_active && (
                          <Badge variant="secondary" className="text-xs">
                            Inativo
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground">
                        {squad.description && (
                          <span className="truncate">{squad.description}</span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="secondary" className="text-xs">
                          {squad.member_count} membro{squad.member_count !== 1 ? "s" : ""}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          Criado em {new Date(squad.created_at).toLocaleDateString("pt-BR")}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="ghost" size="sm" onClick={() => handleEdit(squad)}>
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:text-destructive"
                      onClick={() => setDeleteId(squad.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <SquadForm
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open)
          if (!open) setEditItem(null)
        }}
        editItem={editItem}
        onSuccess={handleFormSuccess}
      />

      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir squad?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita. O squad será permanentemente excluído e os membros perderão o acesso aos clientes atribuídos a este squad.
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
    </main>
  )
}
