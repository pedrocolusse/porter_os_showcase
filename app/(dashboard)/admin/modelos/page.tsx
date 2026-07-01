"use client"

import { useState, useEffect, useMemo } from "react"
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
  FileText,
  FileSpreadsheet,
  Presentation,
  File,
  Link as LinkIcon,
  ExternalLink,
  Download,
  ArrowLeft,
  Search,
} from "lucide-react"
import { DocumentForm, type DocumentItem } from "@/components/admin/DocumentForm"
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
import { cn } from "@/lib/utils"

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

const SUBSECTIONS = [
  { value: "estrategia", label: "Estratégia" },
  { value: "financas", label: "Finanças" },
]

const FILTER_OPTIONS = [
  { value: "todos", label: "Todos" },
  ...SUBSECTIONS,
  { value: "none", label: "Sem subpágina" },
]

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + " B"
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB"
  return (bytes / (1024 * 1024)).toFixed(1) + " MB"
}

export default function AdminModelosPage() {
  const router = useRouter()
  const [documents, setDocuments] = useState<DocumentItem[]>([])
  const [loading, setLoading] = useState(true)
  const [isAdmin, setIsAdmin] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [editItem, setEditItem] = useState<DocumentItem | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)

  // Filter & search
  const [activeFilter, setActiveFilter] = useState("todos")
  const [searchQuery, setSearchQuery] = useState("")

  // Novidade prompt state
  const [novidadePromptOpen, setNovidadePromptOpen] = useState(false)
  const [lastCreatedDocument, setLastCreatedDocument] = useState<{ title: string; description: string } | null>(null)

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
      await loadDocuments()
    } catch (error) {
      console.error("Error checking admin:", error)
      router.push("/")
    }
  }

  const loadDocuments = async () => {
    try {
      const res = await fetch("/api/admin/documents?section=modelos")
      const data = await res.json()
      setDocuments(data.documents || [])
    } catch (error) {
      console.error("Error loading documents:", error)
      toast.error("Erro ao carregar documentos")
    } finally {
      setLoading(false)
    }
  }

  const filteredDocuments = useMemo(() => {
    let docs = documents

    if (activeFilter === "none") {
      docs = docs.filter((doc) => !doc.category)
    } else if (activeFilter !== "todos") {
      docs = docs.filter((doc) => doc.category === activeFilter)
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      docs = docs.filter(
        (doc) =>
          doc.title.toLowerCase().includes(q) ||
          (doc.description && doc.description.toLowerCase().includes(q))
      )
    }

    return docs
  }, [documents, activeFilter, searchQuery])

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

  const handleNovidadeSuccess = () => {
    toast.success("Novidade criada com sucesso!")
  }

  const handleNovidadeSkip = () => {}

  const getSubsectionLabel = (category: string | null) => {
    if (!category) return "Sem subpágina"
    return SUBSECTIONS.find((s) => s.value === category)?.label || category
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
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-foreground mb-1">Modelos & Templates</h2>
            <p className="text-muted-foreground">
              Gerencie os arquivos e links disponiveis para todos os usuarios
            </p>
          </div>
          <Button onClick={() => setFormOpen(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Novo Documento
          </Button>
        </div>
      </div>

      {/* Filter tabs + Search */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 mb-6">
        <div className="flex gap-1 bg-muted p-1 rounded-lg">
          {FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setActiveFilter(opt.value)}
              className={cn(
                "px-3 py-1.5 text-sm rounded-md transition-colors",
                activeFilter === opt.value
                  ? "bg-background text-foreground shadow-sm font-medium"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Buscar documentos..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </div>
      ) : filteredDocuments.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <FileText className="w-12 h-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium text-foreground mb-2">
              {documents.length === 0 ? "Nenhum documento" : "Nenhum resultado encontrado"}
            </h3>
            <p className="text-sm text-muted-foreground mb-4">
              {documents.length === 0
                ? "Comece adicionando um arquivo ou link"
                : "Tente ajustar o filtro ou busca"}
            </p>
            {documents.length === 0 && (
              <Button onClick={() => setFormOpen(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Adicionar Documento
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="divide-y divide-border">
              {filteredDocuments.map((doc) => {
                const Icon = ICON_MAP[doc.icon_name] || FileText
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
                          <Badge variant="default" className="text-xs bg-gray-400">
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
                          <Badge variant="outline" className="text-xs">
                            {getSubsectionLabel(doc.category)}
                          </Badge>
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

      <DocumentForm
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open)
          if (!open) setEditItem(null)
        }}
        editItem={editItem}
        onSuccess={handleFormSuccess}
        section="modelos"
        sectionLabel="Modelos & Templates"
        subsections={SUBSECTIONS}
      />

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

      {lastCreatedDocument && (
        <CreateNovidadePrompt
          open={novidadePromptOpen}
          onOpenChange={setNovidadePromptOpen}
          onSkip={handleNovidadeSkip}
          onSuccess={handleNovidadeSuccess}
          suggestedTitle={`Novo modelo: ${lastCreatedDocument.title}`}
          suggestedDescription={lastCreatedDocument.description || `Um novo modelo "${lastCreatedDocument.title}" foi adicionado a biblioteca de Modelos & Templates!`}
          suggestedIcon="FileText"
          suggestedBadgeText="Modelo"
          suggestedLink="/modelos"
        />
      )}
    </main>
  )
}
