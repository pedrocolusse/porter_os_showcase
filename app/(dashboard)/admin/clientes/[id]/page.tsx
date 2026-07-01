"use client"

import { useState, useEffect } from "react"
import { useRouter, useParams } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Plus,
  Edit,
  Trash2,
  Loader2,
  Building2,
  ArrowLeft,
  Download,
  FileText,
  FileSpreadsheet,
  Presentation,
  File,
  Image as ImageIcon,
  Mail,
  Phone,
  Calendar,
  MapPin,
  Users,
  Shield,
  Mic,
  RefreshCw,
  Clock,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Search,
} from "lucide-react"
import { ClientForm } from "@/components/admin/ClientForm"
import { ClientDocumentForm } from "@/components/admin/ClientDocumentForm"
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
import type { Client, ClientDocument, ClientTranscript } from "@/types"

const SECTOR_LABELS: Record<string, string> = {
  tecnologia: "Tecnologia",
  saude: "Saúde",
  financeiro: "Financeiro",
  varejo: "Varejo",
  industrial: "Industrial",
  educacao: "Educação",
  servicos: "Serviços",
  agro: "Agronegócio",
  outros: "Outros",
}

const FILE_TYPE_ICONS: Record<string, typeof FileText> = {
  excel: FileSpreadsheet,
  powerpoint: Presentation,
  word: FileText,
  pdf: File,
  image: ImageIcon,
  other: File,
}

const FILE_TYPE_LABELS: Record<string, string> = {
  excel: "Excel",
  powerpoint: "PowerPoint",
  word: "Word",
  pdf: "PDF",
  image: "Imagem",
  other: "Arquivo",
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + " B"
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB"
  return (bytes / (1024 * 1024)).toFixed(1) + " MB"
}

interface SquadOption {
  id: string
  name: string
}

interface UserOption {
  id: string
  email: string
  full_name: string | null
}

export default function ClientDossierPage() {
  const router = useRouter()
  const params = useParams()
  const clientId = params.id as string

  const [loading, setLoading] = useState(true)
  const [isAdmin, setIsAdmin] = useState(false)
  const [client, setClient] = useState<Client | null>(null)
  const [documents, setDocuments] = useState<ClientDocument[]>([])

  // Client form
  const [clientFormOpen, setClientFormOpen] = useState(false)

  // Document form
  const [docFormOpen, setDocFormOpen] = useState(false)
  const [editDoc, setEditDoc] = useState<ClientDocument | null>(null)
  const [deleteDocId, setDeleteDocId] = useState<string | null>(null)
  const [deletingDoc, setDeletingDoc] = useState(false)

  // Access management
  const [accessDialogOpen, setAccessDialogOpen] = useState(false)
  const [allSquads, setAllSquads] = useState<SquadOption[]>([])
  const [allUsers, setAllUsers] = useState<UserOption[]>([])
  const [selectedSquadIds, setSelectedSquadIds] = useState<string[]>([])
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([])
  const [assignedSquadNames, setAssignedSquadNames] = useState<string[]>([])
  const [assignedUserNames, setAssignedUserNames] = useState<string[]>([])
  const [savingAccess, setSavingAccess] = useState(false)

  // Transcripts
  const [transcripts, setTranscripts] = useState<ClientTranscript[]>([])
  const [syncing, setSyncing] = useState(false)
  const [expandedTranscriptId, setExpandedTranscriptId] = useState<string | null>(null)
  const [fullTranscript, setFullTranscript] = useState<ClientTranscript | null>(null)
  const [loadingTranscript, setLoadingTranscript] = useState(false)
  const [deleteTranscriptId, setDeleteTranscriptId] = useState<string | null>(null)
  const [deletingTranscript, setDeletingTranscript] = useState(false)

  // Filters & section state
  const [tagFilter, setTagFilter] = useState("")
  const [docSearch, setDocSearch] = useState("")
  const [transcriptSearch, setTranscriptSearch] = useState("")
  const [docsExpanded, setDocsExpanded] = useState(true)
  const [transcriptsExpanded, setTranscriptsExpanded] = useState(true)

  useEffect(() => {
    checkAdminAndLoad()
  }, [clientId])

  const checkAdminAndLoad = async () => {
    try {
      const profileRes = await fetch("/api/profile")
      const profileData = await profileRes.json()

      if (!profileData.is_admin) {
        router.push("/")
        return
      }

      setIsAdmin(true)
      await Promise.all([loadClient(), loadDocuments(), loadAccess(), loadTranscripts()])
    } catch (error) {
      console.error("Error checking admin:", error)
      router.push("/")
    }
  }

  const loadClient = async () => {
    try {
      const res = await fetch(`/api/admin/clientes?id=${clientId}`)
      const data = await res.json()
      if (data.client) {
        setClient(data.client)
      } else {
        toast.error("Cliente não encontrado")
        router.push("/admin/clientes")
      }
    } catch (error) {
      console.error("Error loading client:", error)
      toast.error("Erro ao carregar cliente")
    } finally {
      setLoading(false)
    }
  }

  const loadDocuments = async () => {
    try {
      const res = await fetch(`/api/admin/clientes/documents?client_id=${clientId}`)
      const data = await res.json()
      if (data.documents) {
        setDocuments(data.documents)
      }
    } catch (error) {
      console.error("Error loading documents:", error)
    }
  }

  const loadAccess = async () => {
    try {
      const res = await fetch(`/api/admin/clientes/access?client_id=${clientId}`)
      const data = await res.json()

      const squadIds = (data.squads || []).map((s: { squad_id: string }) => s.squad_id)
      const userIds = (data.users || []).map((u: { user_id: string }) => u.user_id)
      setSelectedSquadIds(squadIds)
      setSelectedUserIds(userIds)

      // Extract names for display
      const squadNames = (data.squads || [])
        .map((s: { squads?: { name: string } }) => s.squads?.name)
        .filter(Boolean)
      setAssignedSquadNames(squadNames)
    } catch (error) {
      console.error("Error loading access:", error)
    }
  }

  const openAccessDialog = async () => {
    // Load all squads and users for selection
    try {
      const [squadsRes, usersRes] = await Promise.all([
        fetch("/api/admin/squads"),
        fetch("/api/admin/users"),
      ])
      const squadsData = await squadsRes.json()
      const usersData = await usersRes.json()

      setAllSquads(
        (squadsData.squads || [])
          .filter((s: { is_active: boolean }) => s.is_active)
          .map((s: { id: string; name: string }) => ({ id: s.id, name: s.name }))
      )
      setAllUsers(
        (usersData.users || []).map((u: { id: string; email: string; full_name: string | null }) => ({
          id: u.id,
          email: u.email,
          full_name: u.full_name,
        }))
      )

      setAccessDialogOpen(true)
    } catch (error) {
      console.error("Error loading access options:", error)
      toast.error("Erro ao carregar opções de acesso")
    }
  }

  const saveAccess = async () => {
    setSavingAccess(true)
    try {
      const res = await fetch("/api/admin/clientes/access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client_id: clientId,
          squad_ids: selectedSquadIds,
          user_ids: selectedUserIds,
        }),
      })

      if (res.ok) {
        toast.success("Acesso atualizado com sucesso")
        setAccessDialogOpen(false)
        loadAccess()
      } else {
        const data = await res.json()
        toast.error(data.error || "Erro ao atualizar acesso")
      }
    } catch (error) {
      toast.error("Erro ao atualizar acesso")
    } finally {
      setSavingAccess(false)
    }
  }

  const loadTranscripts = async () => {
    try {
      const res = await fetch(`/api/admin/clientes/transcripts?client_id=${clientId}`)
      const data = await res.json()
      if (data.transcripts) {
        setTranscripts(data.transcripts)
      }
    } catch (error) {
      console.error("Error loading transcripts:", error)
    }
  }

  const handleSync = async () => {
    setSyncing(true)
    try {
      const res = await fetch("/api/admin/clientes/transcripts/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ client_id: clientId }),
      })

      const data = await res.json()

      if (!res.ok) {
        toast.error(data.error || "Erro ao sincronizar")
        return
      }

      const { stats } = data
      toast.success(
        `Sincronização concluída: ${stats.synced} nova(s), ${stats.skipped} já existente(s), ${stats.unmatched} sem correspondência`
      )
      loadTranscripts()
    } catch (error) {
      toast.error("Erro ao sincronizar com Fireflies")
    } finally {
      setSyncing(false)
    }
  }

  const handleExpandTranscript = async (transcript: ClientTranscript) => {
    if (expandedTranscriptId === transcript.id) {
      setExpandedTranscriptId(null)
      setFullTranscript(null)
      return
    }

    setExpandedTranscriptId(transcript.id)

    // If we already have the full text, use it from the list
    if (transcript.transcript_text) {
      setFullTranscript(transcript)
      return
    }

    // Otherwise fetch full detail
    setLoadingTranscript(true)
    try {
      const res = await fetch(`/api/admin/clientes/transcripts?id=${transcript.id}`)
      const data = await res.json()
      if (data.transcript) {
        setFullTranscript(data.transcript)
      }
    } catch (error) {
      console.error("Error loading transcript:", error)
    } finally {
      setLoadingTranscript(false)
    }
  }

  const handleDeleteTranscript = async () => {
    if (!deleteTranscriptId) return

    setDeletingTranscript(true)
    try {
      const res = await fetch("/api/admin/clientes/transcripts", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: deleteTranscriptId }),
      })

      if (res.ok) {
        toast.success("Transcrição excluída com sucesso")
        loadTranscripts()
        if (expandedTranscriptId === deleteTranscriptId) {
          setExpandedTranscriptId(null)
          setFullTranscript(null)
        }
      } else {
        const data = await res.json()
        toast.error(data.error || "Erro ao excluir transcrição")
      }
    } catch (error) {
      toast.error("Erro ao excluir transcrição")
    } finally {
      setDeletingTranscript(false)
      setDeleteTranscriptId(null)
    }
  }

  function formatDuration(seconds: number): string {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    if (hours > 0) return `${hours}h ${minutes}min`
    return `${minutes}min`
  }

  const handleEditDoc = (doc: ClientDocument) => {
    setEditDoc(doc)
    setDocFormOpen(true)
  }

  const handleDeleteDoc = async () => {
    if (!deleteDocId) return

    setDeletingDoc(true)
    try {
      const res = await fetch("/api/admin/clientes/documents", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: deleteDocId }),
      })

      if (res.ok) {
        toast.success("Documento excluído com sucesso")
        loadDocuments()
      } else {
        const data = await res.json()
        toast.error(data.error || "Erro ao excluir documento")
      }
    } catch (error) {
      toast.error("Erro ao excluir documento")
    } finally {
      setDeletingDoc(false)
      setDeleteDocId(null)
    }
  }

  const handleDocFormSuccess = () => {
    const isEditingDoc = !!editDoc
    toast.success(isEditingDoc ? "Documento atualizado" : "Documento criado com sucesso")
    setEditDoc(null)
    loadDocuments()
  }

  const handleClientFormSuccess = () => {
    toast.success("Cliente atualizado com sucesso")
    loadClient()
  }

  // Filter documents by tag and search
  const filteredDocs = documents.filter((doc) => {
    const matchesTag = !tagFilter || doc.tags?.some((t) => t.tag.toLowerCase().includes(tagFilter.toLowerCase()))
    const search = docSearch.toLowerCase().trim()
    const matchesSearch = !search ||
      doc.title.toLowerCase().includes(search) ||
      doc.description?.toLowerCase().includes(search) ||
      doc.file_name?.toLowerCase().includes(search) ||
      doc.tags?.some((t) => t.tag.toLowerCase().includes(search))
    return matchesTag && matchesSearch
  })

  // Filter transcripts by search
  const filteredTranscripts = transcripts.filter((t) => {
    const search = transcriptSearch.toLowerCase().trim()
    if (!search) return true
    return (
      t.title.toLowerCase().includes(search) ||
      t.summary?.toLowerCase().includes(search) ||
      t.keywords?.some((k) => k.toLowerCase().includes(search)) ||
      t.participants?.some((p) => p.toLowerCase().includes(search))
    )
  })

  // Collect all unique tags
  const allTags = Array.from(
    new Set(documents.flatMap((doc) => doc.tags?.map((t) => t.tag) || []))
  ).sort()

  if (!isAdmin || loading) {
    return (
      <main className="flex-1 p-8 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </main>
    )
  }

  if (!client) {
    return (
      <main className="flex-1 p-8">
        <p className="text-muted-foreground">Cliente não encontrado.</p>
      </main>
    )
  }

  return (
    <main className="flex-1 p-8">
      {/* Back link */}
      <Link
        href="/admin/clientes"
        className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1 mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Voltar para Clientes
      </Link>

      {/* Client Info Card */}
      <Card className="mb-8">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-lg bg-primary/10">
                <Building2 className="w-6 h-6 text-primary" />
              </div>
              <div>
                <CardTitle className="text-2xl">{client.company_name}</CardTitle>
                <div className="flex items-center gap-2 mt-1">
                  {client.sector && SECTOR_LABELS[client.sector] && (
                    <Badge variant="secondary">{SECTOR_LABELS[client.sector]}</Badge>
                  )}
                  <Badge variant={client.is_active ? "default" : "secondary"}>
                    {client.is_active ? "Ativo" : "Arquivado"}
                  </Badge>
                </div>
              </div>
            </div>
            <Button variant="outline" onClick={() => setClientFormOpen(true)}>
              <Edit className="w-4 h-4 mr-2" />
              Editar
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {client.contact_name && (
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground font-medium">Contato</p>
                <p className="text-sm">{client.contact_name}</p>
              </div>
            )}
            {client.contact_email && (
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground font-medium">E-mail</p>
                <p className="text-sm flex items-center gap-1">
                  <Mail className="w-3 h-3" />
                  {client.contact_email}
                </p>
              </div>
            )}
            {client.phone && (
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground font-medium">Telefone</p>
                <p className="text-sm flex items-center gap-1">
                  <Phone className="w-3 h-3" />
                  {client.phone}
                </p>
              </div>
            )}
            {client.engagement_start_date && (
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground font-medium">Início do Engajamento</p>
                <p className="text-sm flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {new Date(client.engagement_start_date + "T00:00:00").toLocaleDateString("pt-BR")}
                </p>
              </div>
            )}
          </div>
          {client.notes && (
            <div className="mt-4 pt-4 border-t border-border">
              <p className="text-xs text-muted-foreground font-medium mb-1">Observações</p>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">{client.notes}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Access Management */}
      <Card className="mb-8">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-muted-foreground" />
              <CardTitle className="text-lg">Controle de Acesso</CardTitle>
            </div>
            <Button variant="outline" size="sm" onClick={openAccessDialog}>
              <Users className="w-4 h-4 mr-2" />
              Gerenciar Acesso
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-6">
            <div>
              <p className="text-sm font-medium mb-2">Squads com Acesso</p>
              {assignedSquadNames.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {assignedSquadNames.map((name) => (
                    <Badge key={name} variant="secondary">
                      <Users className="w-3 h-3 mr-1" />
                      {name}
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Nenhum squad atribuído</p>
              )}
            </div>
            <div>
              <p className="text-sm font-medium mb-2">Usuários Individuais</p>
              {selectedUserIds.length > 0 ? (
                <p className="text-sm text-muted-foreground">
                  {selectedUserIds.length} usuário(s) com acesso direto
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">Nenhum usuário individual</p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Documents Section */}
      <div className="mb-6">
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
          <Button onClick={(e) => { e.stopPropagation(); setDocFormOpen(true) }}>
            <Plus className="w-4 h-4 mr-2" />
            Novo Documento
          </Button>
        </div>

        <div
          className="grid transition-[grid-template-rows] duration-300 ease-in-out"
          style={{ gridTemplateRows: docsExpanded ? "1fr" : "0fr" }}
        >
          <div className="overflow-hidden">
        {/* Search + Tag filter */}
        <div className="flex items-center gap-3 mb-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Buscar documentos..."
              value={docSearch}
              onChange={(e) => setDocSearch(e.target.value)}
              className="pl-9 h-9"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
          {allTags.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={() => setTagFilter("")}
                className={`px-2 py-1 text-xs rounded-md transition-colors ${
                  !tagFilter
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground hover:bg-accent"
                }`}
              >
                Todas
              </button>
              {allTags.map((tag) => (
                <button
                  key={tag}
                  onClick={() => setTagFilter(tagFilter === tag ? "" : tag)}
                  className={`px-2 py-1 text-xs rounded-md transition-colors ${
                    tagFilter === tag
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground hover:bg-accent"
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
          )}
        </div>

        {filteredDocs.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <FileText className="w-12 h-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium text-foreground mb-2">Nenhum documento</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Clique em &quot;Novo Documento&quot; para adicionar
              </p>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="p-0">
              <div className="divide-y divide-border">
                {filteredDocs.map((doc) => {
                  const Icon = FILE_TYPE_ICONS[doc.file_type || "other"] || File
                  return (
                    <div
                      key={doc.id}
                      className="flex items-center justify-between p-4 hover:bg-accent/50 transition-colors"
                    >
                      <div className="flex items-center gap-4 flex-1 min-w-0">
                        <div className="p-2 rounded-lg bg-blue-500/10">
                          <Icon className="w-5 h-5 text-blue-600" />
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
                          <div className="flex items-center gap-2 mt-1 flex-wrap">
                            <Badge variant="default" className="text-xs bg-gray-400">
                              {doc.file_type && FILE_TYPE_LABELS[doc.file_type]
                                ? FILE_TYPE_LABELS[doc.file_type]
                                : "Arquivo"}
                              {doc.file_size && ` - ${formatFileSize(doc.file_size)}`}
                            </Badge>
                            {doc.tags?.map((t) => (
                              <Badge key={t.id} variant="outline" className="text-xs">
                                {t.tag}
                              </Badge>
                            ))}
                            <span className="text-xs text-muted-foreground">
                              {new Date(doc.created_at).toLocaleDateString("pt-BR")}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button variant="ghost" size="sm" asChild>
                          <a
                            href={`/api/admin/clientes/documents/download?id=${doc.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <Download className="w-4 h-4" />
                          </a>
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => handleEditDoc(doc)}>
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive"
                          onClick={() => setDeleteDocId(doc.id)}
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

      {/* Transcripts Section */}
      <div className="mb-6">
        <div
          className="flex items-center justify-between mb-4 cursor-pointer select-none"
          onClick={() => setTranscriptsExpanded(!transcriptsExpanded)}
        >
          <div className="flex items-center gap-2">
            <ChevronDown
              className={`w-5 h-5 text-muted-foreground transition-transform duration-200 ${
                transcriptsExpanded ? "rotate-0" : "-rotate-90"
              }`}
            />
            <h3 className="text-lg font-semibold">Transcrições</h3>
            <Badge variant="secondary">{transcripts.length}</Badge>
          </div>
          <Button onClick={(e) => { e.stopPropagation(); handleSync() }} disabled={syncing} variant="outline">
            {syncing ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Sincronizando...
              </>
            ) : (
              <>
                <RefreshCw className="w-4 h-4 mr-2" />
                Sincronizar Fireflies
              </>
            )}
          </Button>
        </div>

        <div
          className="grid transition-[grid-template-rows] duration-300 ease-in-out"
          style={{ gridTemplateRows: transcriptsExpanded ? "1fr" : "0fr" }}
        >
          <div className="overflow-hidden">
        {/* Search bar */}
        {transcripts.length > 0 && (
          <div className="relative max-w-sm mb-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Buscar transcrições..."
              value={transcriptSearch}
              onChange={(e) => setTranscriptSearch(e.target.value)}
              className="pl-9 h-9"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        )}

        {filteredTranscripts.length === 0 && transcripts.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Mic className="w-12 h-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium text-foreground mb-2">Nenhuma transcrição</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Clique em &quot;Sincronizar Fireflies&quot; para importar transcrições de reuniões.
              </p>
              <p className="text-xs text-muted-foreground">
                Padrão de nome: [NomeCliente | VPx] Descrição da Reunião
              </p>
            </CardContent>
          </Card>
        ) : filteredTranscripts.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-8">
              <Search className="w-8 h-8 text-muted-foreground mb-2" />
              <p className="text-sm text-muted-foreground">Nenhuma transcrição encontrada para &quot;{transcriptSearch}&quot;</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {filteredTranscripts.map((transcript) => (
              <Card key={transcript.id}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div
                      className="flex-1 min-w-0 cursor-pointer"
                      onClick={() => handleExpandTranscript(transcript)}
                    >
                      <div className="flex items-center gap-2">
                        <Mic className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                        <h4 className="font-medium text-foreground truncate">{transcript.title}</h4>
                        {expandedTranscriptId === transcript.id ? (
                          <ChevronUp className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                        )}
                      </div>
                      <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground flex-wrap">
                        {transcript.meeting_date && (
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {new Date(transcript.meeting_date).toLocaleDateString("pt-BR")}
                          </span>
                        )}
                        {transcript.duration_seconds && (
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {formatDuration(transcript.duration_seconds)}
                          </span>
                        )}
                        {transcript.participants && transcript.participants.length > 0 && (
                          <span className="flex items-center gap-1">
                            <Users className="w-3 h-3" />
                            {transcript.participants.length} participante(s)
                          </span>
                        )}
                      </div>
                      {transcript.summary && (
                        <p className="text-sm text-muted-foreground mt-2 line-clamp-2">
                          {transcript.summary}
                        </p>
                      )}
                      {transcript.keywords && transcript.keywords.length > 0 && (
                        <div className="flex items-center gap-1 mt-2 flex-wrap">
                          {transcript.keywords.slice(0, 5).map((kw, i) => (
                            <Badge key={i} variant="outline" className="text-xs">
                              {kw}
                            </Badge>
                          ))}
                          {transcript.keywords.length > 5 && (
                            <span className="text-xs text-muted-foreground">
                              +{transcript.keywords.length - 5}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-1 ml-2 flex-shrink-0">
                      {transcript.transcript_url && (
                        <Button variant="ghost" size="sm" asChild>
                          <a
                            href={transcript.transcript_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Ver no Fireflies"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:text-destructive"
                        onClick={() => setDeleteTranscriptId(transcript.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>

                  {/* Expanded transcript content */}
                  {expandedTranscriptId === transcript.id && (
                    <div className="mt-4 pt-4 border-t border-border space-y-4">
                      {loadingTranscript ? (
                        <div className="flex items-center justify-center py-4">
                          <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                        </div>
                      ) : fullTranscript ? (
                        <>
                          {fullTranscript.participants && fullTranscript.participants.length > 0 && (
                            <div>
                              <p className="text-xs text-muted-foreground font-medium mb-1">Participantes</p>
                              <p className="text-sm">{fullTranscript.participants.join(", ")}</p>
                            </div>
                          )}
                          {fullTranscript.action_items && (
                            <div>
                              <p className="text-xs text-muted-foreground font-medium mb-1">Ações Identificadas</p>
                              <p className="text-sm whitespace-pre-wrap">{fullTranscript.action_items}</p>
                            </div>
                          )}
                          {fullTranscript.transcript_text && (
                            <div>
                              <p className="text-xs text-muted-foreground font-medium mb-1">Transcrição Completa</p>
                              <div className="max-h-96 overflow-y-auto rounded-md bg-muted/50 p-3">
                                <pre className="text-sm whitespace-pre-wrap font-sans">{fullTranscript.transcript_text}</pre>
                              </div>
                            </div>
                          )}
                        </>
                      ) : (
                        <p className="text-sm text-muted-foreground">Sem conteúdo disponível.</p>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
          </div>
        </div>
      </div>

      {/* Client Edit Form */}
      <ClientForm
        open={clientFormOpen}
        onOpenChange={setClientFormOpen}
        editItem={client}
        onSuccess={handleClientFormSuccess}
      />

      {/* Document Form */}
      <ClientDocumentForm
        open={docFormOpen}
        onOpenChange={(open) => {
          setDocFormOpen(open)
          if (!open) setEditDoc(null)
        }}
        editItem={editDoc}
        clientId={clientId}
        onSuccess={handleDocFormSuccess}
      />

      {/* Document Delete Dialog */}
      <AlertDialog open={!!deleteDocId} onOpenChange={(open) => !open && setDeleteDocId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir documento?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita. O documento será permanentemente excluído.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletingDoc}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteDoc}
              disabled={deletingDoc}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deletingDoc ? (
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

      {/* Transcript Delete Dialog */}
      <AlertDialog open={!!deleteTranscriptId} onOpenChange={(open) => !open && setDeleteTranscriptId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir transcrição?</AlertDialogTitle>
            <AlertDialogDescription>
              A transcrição será removida do dossiê. Ela poderá ser re-importada na próxima sincronização.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletingTranscript}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteTranscript}
              disabled={deletingTranscript}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deletingTranscript ? (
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

      {/* Access Management Dialog */}
      <Dialog open={accessDialogOpen} onOpenChange={setAccessDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Gerenciar Acesso</DialogTitle>
            <DialogDescription>
              Defina quais squads e usuários podem visualizar este cliente.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 mt-4">
            {/* Squad Selection */}
            <div className="space-y-3">
              <Label className="text-sm font-medium">Squads</Label>
              {allSquads.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Nenhum squad cadastrado. Crie squads primeiro.
                </p>
              ) : (
                <div className="space-y-2 max-h-40 overflow-y-auto border border-border rounded-md p-3">
                  {allSquads.map((squad) => (
                    <label
                      key={squad.id}
                      className="flex items-center gap-2 cursor-pointer"
                    >
                      <Checkbox
                        checked={selectedSquadIds.includes(squad.id)}
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setSelectedSquadIds([...selectedSquadIds, squad.id])
                          } else {
                            setSelectedSquadIds(selectedSquadIds.filter((id) => id !== squad.id))
                          }
                        }}
                      />
                      <span className="text-sm">{squad.name}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>

            {/* Individual User Selection */}
            <div className="space-y-3">
              <Label className="text-sm font-medium">Usuários Individuais</Label>
              {allUsers.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nenhum usuário encontrado.</p>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto border border-border rounded-md p-3">
                  {allUsers.map((user) => (
                    <label
                      key={user.id}
                      className="flex items-center gap-2 cursor-pointer"
                    >
                      <Checkbox
                        checked={selectedUserIds.includes(user.id)}
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setSelectedUserIds([...selectedUserIds, user.id])
                          } else {
                            setSelectedUserIds(selectedUserIds.filter((id) => id !== user.id))
                          }
                        }}
                      />
                      <span className="text-sm">
                        {user.full_name || user.email}
                        {user.full_name && (
                          <span className="text-muted-foreground ml-1">({user.email})</span>
                        )}
                      </span>
                    </label>
                  ))}
                </div>
              )}
            </div>

            <div className="flex gap-3 pt-2">
              <Button onClick={saveAccess} disabled={savingAccess}>
                {savingAccess ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Salvando...
                  </>
                ) : (
                  "Salvar"
                )}
              </Button>
              <Button
                variant="outline"
                onClick={() => setAccessDialogOpen(false)}
                disabled={savingAccess}
              >
                Cancelar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </main>
  )
}
