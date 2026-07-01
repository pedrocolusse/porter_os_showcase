"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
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

const CATEGORIES = [
  { value: "operacional", label: "Operacional" },
  { value: "financeiro", label: "Financeiro" },
  { value: "qualidade", label: "Qualidade" },
  { value: "comunicacao", label: "Comunicacao" },
  { value: "comercial", label: "Comercial" },
]

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + " B"
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB"
  return (bytes / (1024 * 1024)).toFixed(1) + " MB"
}

export default function AdminProcessosPage() {
  const router = useRouter()
  const [documents, setDocuments] = useState<DocumentItem[]>([])
  const [loading, setLoading] = useState(true)
  const [isAdmin, setIsAdmin] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [editItem, setEditItem] = useState<DocumentItem | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)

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
      const res = await fetch("/api/admin/documents?section=processos")
      const data = await res.json()
      if (data.documents) {
        setDocuments(data.documents)
      }
    } catch (error) {
      console.error("Error loading documents:", error)
      toast.error("Erro ao carregar documentos")
    } finally {
      setLoading(false)
    }
  }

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

    // Only show novidade prompt for new documents, not edits
    if (!isEditing && createdDocument) {
      setLastCreatedDocument({ title: createdDocument.title, description: createdDocument.description })
      setNovidadePromptOpen(true)
    }
  }

  const handleNovidadeSuccess = () => {
    toast.success("Novidade criada com sucesso!")
  }

  const handleNovidadeSkip = () => {
    // Just close, no action needed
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
            <h2 className="text-2xl font-bold text-foreground mb-1">Processos</h2>
            <p className="text-muted-foreground">
              Gerencie os procedimentos operacionais e diretrizes
            </p>
          </div>
          <Button onClick={() => setFormOpen(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Novo Documento
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </div>
      ) : documents.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <FileText className="w-12 h-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium text-foreground mb-2">Nenhum documento</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Comece adicionando um arquivo ou link
            </p>
            <Button onClick={() => setFormOpen(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Adicionar Documento
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="divide-y divide-border">
              {documents.map((doc) => {
                const Icon = ICON_MAP[doc.icon_name] || FileText
                const categoryLabel = CATEGORIES.find(c => c.value === doc.category)?.label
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
                          {categoryLabel && (
                            <Badge variant="secondary" className="text-xs">
                              {categoryLabel}
                            </Badge>
                          )}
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
        section="processos"
        sectionLabel="Processos"
        categories={CATEGORIES}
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
          suggestedTitle={`Novo processo: ${lastCreatedDocument.title}`}
          suggestedDescription={lastCreatedDocument.description || `Um novo processo "${lastCreatedDocument.title}" foi adicionado a biblioteca de Processos!`}
          suggestedIcon="FileText"
          suggestedBadgeText="Processo"
          suggestedLink="/processos"
        />
      )}
    </main>
  )
}
