"use client"

import { useState, useEffect, useMemo } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  UserPlus,
  Shield,
  ShieldOff,
  Search,
  MapPin,
  Plus,
  Edit,
  Trash2,
  Users,
  ChevronDown,
  UsersRound,
} from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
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
import { SquadForm } from "@/components/admin/SquadForm"
import { toast } from "sonner"
import type { Squad } from "@/types"

interface User {
  id: string
  email: string
  full_name: string
  city: string
  created_at: string
  is_admin: boolean
}

type SquadWithCount = Squad & { member_count: number; member_user_ids?: string[] }

export default function AdminPage() {
  const [loading, setLoading] = useState(true)
  const [users, setUsers] = useState<User[]>([])
  const [isAdmin, setIsAdmin] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  const [searchQuery, setSearchQuery] = useState("")

  // Invite user form
  const [inviteOpen, setInviteOpen] = useState(false)
  const [inviting, setInviting] = useState(false)
  const [inviteEmail, setInviteEmail] = useState("")
  const [inviteName, setInviteName] = useState("")

  // Section toggle
  const [usersExpanded, setUsersExpanded] = useState(true)
  const [squadsExpanded, setSquadsExpanded] = useState(true)

  // Squads state
  const [squads, setSquads] = useState<SquadWithCount[]>([])
  const [squadsLoading, setSquadsLoading] = useState(true)
  const [squadFormOpen, setSquadFormOpen] = useState(false)
  const [editSquad, setEditSquad] = useState<SquadWithCount | null>(null)
  const [deleteSquadId, setDeleteSquadId] = useState<string | null>(null)
  const [deletingSquad, setDeletingSquad] = useState(false)
  const [squadSearchTerm, setSquadSearchTerm] = useState("")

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

      // Load all users
      const usersRes = await fetch("/api/admin/users")
      const usersData = await usersRes.json()

      if (usersData.error) {
        setError(usersData.error)
      } else {
        setUsers(usersData.users || [])
      }

      setLoading(false)

      // Load squads in parallel
      loadSquads()
    } catch (err) {
      setError("Erro ao carregar dados")
      setLoading(false)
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
    } finally {
      setSquadsLoading(false)
    }
  }

  // Filter users based on search query
  const filteredUsers = useMemo(() => {
    if (!searchQuery.trim()) return users

    const query = searchQuery.toLowerCase()
    return users.filter(
      (user) =>
        user.full_name.toLowerCase().includes(query) ||
        user.email.toLowerCase().includes(query) ||
        user.city?.toLowerCase().includes(query)
    )
  }, [users, searchQuery])

  const filteredSquads = squadSearchTerm
    ? squads.filter((s) =>
        s.name.toLowerCase().includes(squadSearchTerm.toLowerCase()) ||
        s.description?.toLowerCase().includes(squadSearchTerm.toLowerCase())
      )
    : squads

  const handleInviteUser = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setSuccess("")
    setInviting(true)

    try {
      // Send invite - this will create user AND send email
      const res = await fetch("/api/admin/invite-user", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: inviteEmail,
          full_name: inviteName,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || "Erro ao convidar usuário")
        setInviting(false)
        return
      }

      // Email was sent successfully
      setSuccess(`Convite enviado para ${inviteEmail}! O usuário receberá um email com instruções para definir a senha.`)
      setInviting(false)

      // Reload users list
      loadData()

      // Close dialog after short delay
      setTimeout(() => {
        closeInviteDialog()
      }, 2000)
    } catch (err) {
      setError("Erro ao convidar usuário")
      setInviting(false)
    }
  }

  const closeInviteDialog = () => {
    setInviteOpen(false)
    setInviteEmail("")
    setInviteName("")
  }

  const handleToggleAdmin = async (userId: string, isCurrentlyAdmin: boolean) => {
    setError("")
    setSuccess("")

    const endpoint = isCurrentlyAdmin ? "/api/admin/revoke-admin" : "/api/admin/grant-admin"
    const action = isCurrentlyAdmin ? "revogar" : "conceder"

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ user_id: userId }),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || `Erro ao ${action} privilégios de admin`)
        return
      }

      setSuccess(data.message)

      // Reload users list
      loadData()
    } catch (err) {
      setError(`Erro ao ${action} privilégios de admin`)
    }
  }

  // Squads handlers
  const handleEditSquad = async (squad: SquadWithCount) => {
    try {
      const res = await fetch(`/api/admin/squads?id=${squad.id}`)
      const data = await res.json()
      if (data.squad) {
        const memberUserIds = (data.squad.squad_members || []).map(
          (m: { user_id: string }) => m.user_id
        )
        setEditSquad({ ...data.squad, member_count: squad.member_count, member_user_ids: memberUserIds })
        setSquadFormOpen(true)
      }
    } catch (error) {
      console.error("Error fetching squad:", error)
      toast.error("Erro ao carregar squad")
    }
  }

  const handleDeleteSquad = async () => {
    if (!deleteSquadId) return

    setDeletingSquad(true)
    try {
      const res = await fetch("/api/admin/squads", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: deleteSquadId }),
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
      setDeletingSquad(false)
      setDeleteSquadId(null)
    }
  }

  const handleSquadFormSuccess = () => {
    const isEditingLocal = !!editSquad
    toast.success(isEditingLocal ? "Squad atualizado com sucesso" : "Squad criado com sucesso")
    setEditSquad(null)
    loadSquads()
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
          <h2 className="text-2xl font-bold text-foreground mb-1">Gerenciar Usuários</h2>
          <p className="text-muted-foreground">Convide novos usuários, gerencie permissões e squads</p>
        </div>

        <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
          <DialogTrigger asChild>
            <Button>
              <UserPlus className="w-4 h-4 mr-2" />
              Convidar Usuário
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Convidar Novo Usuário</DialogTitle>
              <DialogDescription>
                O usuário receberá um email com instruções para definir sua senha
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleInviteUser} className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label htmlFor="invite-email">Email *</Label>
                <Input
                  id="invite-email"
                  type="email"
                  placeholder="usuario@vpxcompany.com"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  required
                  disabled={inviting}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="invite-name">Nome Completo</Label>
                <Input
                  id="invite-name"
                  type="text"
                  placeholder="João Silva"
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                  disabled={inviting}
                />
              </div>

              <div className="flex gap-3 pt-4">
                <Button type="submit" disabled={inviting}>
                  {inviting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Enviando convite...
                    </>
                  ) : (
                    "Enviar Convite por Email"
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setInviteOpen(false)}
                  disabled={inviting}
                >
                  Cancelar
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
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

      {/* Users Section - Collapsible */}
      <div className="mb-8">
        <div
          className="flex items-center gap-2 mb-4 cursor-pointer select-none"
          onClick={() => setUsersExpanded(!usersExpanded)}
        >
          <ChevronDown
            className={`w-5 h-5 text-muted-foreground transition-transform duration-200 ${
              usersExpanded ? "rotate-0" : "-rotate-90"
            }`}
          />
          <h3 className="text-lg font-semibold">Usuários</h3>
          <Badge variant="secondary">{users.length}</Badge>
        </div>

        <div
          className="grid transition-[grid-template-rows] duration-300 ease-in-out"
          style={{ gridTemplateRows: usersExpanded ? "1fr" : "0fr" }}
        >
          <div className="overflow-hidden">
            <Card className="border-border">
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Usuários do Sistema</CardTitle>
                    <CardDescription>
                      {filteredUsers.length === users.length
                        ? `Total de ${users.length} usuário(s) cadastrado(s)`
                        : `Mostrando ${filteredUsers.length} de ${users.length} usuário(s)`}
                    </CardDescription>
                  </div>
                </div>
                <div className="relative mt-4">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Buscar por nome, email ou cidade..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {filteredUsers.length === 0 ? (
                  <p className="text-muted-foreground text-center py-8">
                    {searchQuery ? "Nenhum usuário encontrado com essa busca" : "Nenhum usuário encontrado"}
                  </p>
                ) : (
                  <div className="divide-y divide-border">
                    {filteredUsers.map((user) => (
                      <div
                        key={user.id}
                        className="flex items-center justify-between px-6 py-3 hover:bg-accent/50 transition-colors"
                      >
                        <div className="flex items-center gap-4 flex-1 min-w-0">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4 className="font-medium text-foreground truncate">
                                {user.full_name || user.email}
                              </h4>
                              {user.is_admin && (
                                <Badge variant="secondary" className="bg-primary/10 text-primary shrink-0">
                                  <Shield className="w-3 h-3 mr-1" />
                                  Admin
                                </Badge>
                              )}
                              {user.city && (
                                <Badge
                                  variant="secondary"
                                  className="shrink-0"
                                  style={{
                                    backgroundColor: 'rgba(18, 160, 153, 0.1)',
                                    color: '#12A099',
                                    borderColor: 'rgba(18, 160, 153, 0.2)'
                                  }}
                                >
                                  <MapPin className="w-3 h-3 mr-1" />
                                  {user.city}
                                </Badge>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground truncate">{user.email}</p>
                          </div>
                        </div>

                        <Button
                          variant={user.is_admin ? "destructive" : "outline"}
                          size="sm"
                          onClick={() => handleToggleAdmin(user.id, user.is_admin)}
                          className="shrink-0 ml-4"
                        >
                          {user.is_admin ? (
                            <>
                              <ShieldOff className="w-4 h-4 mr-2" />
                              Revogar Admin
                            </>
                          ) : (
                            <>
                              <Shield className="w-4 h-4 mr-2" />
                              Tornar Admin
                            </>
                          )}
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Squads Section - Collapsible */}
      <div className="mb-8">
        <div
          className="flex items-center justify-between mb-4 cursor-pointer select-none"
          onClick={() => setSquadsExpanded(!squadsExpanded)}
        >
          <div className="flex items-center gap-2">
            <ChevronDown
              className={`w-5 h-5 text-muted-foreground transition-transform duration-200 ${
                squadsExpanded ? "rotate-0" : "-rotate-90"
              }`}
            />
            <h3 className="text-lg font-semibold">Squads</h3>
            <Badge variant="secondary">{squads.length}</Badge>
          </div>
          <Button onClick={(e) => { e.stopPropagation(); setSquadFormOpen(true) }}>
            <Plus className="w-4 h-4 mr-2" />
            Novo Squad
          </Button>
        </div>

        <div
          className="grid transition-[grid-template-rows] duration-300 ease-in-out"
          style={{ gridTemplateRows: squadsExpanded ? "1fr" : "0fr" }}
        >
          <div className="overflow-hidden">
            {/* Search */}
            <div className="relative max-w-sm mb-4">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                value={squadSearchTerm}
                onChange={(e) => setSquadSearchTerm(e.target.value)}
                placeholder="Buscar por nome do squad..."
                className="pl-9 h-9"
              />
            </div>

            {squadsLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
              </div>
            ) : filteredSquads.length === 0 ? (
              <Card className="border-dashed">
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <UsersRound className="w-12 h-12 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium text-foreground mb-2">
                    {squadSearchTerm ? "Nenhum squad encontrado" : "Nenhum squad cadastrado"}
                  </h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    {squadSearchTerm
                      ? "Tente buscar com outros termos"
                      : "Comece criando o primeiro squad"}
                  </p>
                  {!squadSearchTerm && (
                    <Button onClick={() => setSquadFormOpen(true)}>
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
                          <Button variant="ghost" size="sm" onClick={() => handleEditSquad(squad)}>
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-destructive hover:text-destructive"
                            onClick={() => setDeleteSquadId(squad.id)}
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
          </div>
        </div>
      </div>

      {/* Squad Form Dialog */}
      <SquadForm
        open={squadFormOpen}
        onOpenChange={(open) => {
          setSquadFormOpen(open)
          if (!open) setEditSquad(null)
        }}
        editItem={editSquad}
        onSuccess={handleSquadFormSuccess}
      />

      {/* Squad Delete Dialog */}
      <AlertDialog open={!!deleteSquadId} onOpenChange={(open) => !open && setDeleteSquadId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir squad?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita. O squad será permanentemente excluído e os membros perderão o acesso aos clientes atribuídos a este squad.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletingSquad}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteSquad}
              disabled={deletingSquad}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deletingSquad ? (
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
