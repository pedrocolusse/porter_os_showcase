"use client"

import { useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Loader2,
  Upload,
  RefreshCw,
  Plus,
  FileText,
  FileSpreadsheet,
  Presentation,
  File,
  Image as ImageIcon,
  X,
} from "lucide-react"
import { toast } from "sonner"

interface UploadSectionProps {
  clientId: string
  hasDossier: boolean
  onUploadComplete: () => void
  onSyncComplete: () => void
  mode: "upload" | "sync"
}

const FILE_TYPE_ICONS: Record<string, typeof FileText> = {
  excel: FileSpreadsheet,
  powerpoint: Presentation,
  word: FileText,
  pdf: File,
  image: ImageIcon,
  other: File,
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + " B"
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB"
  return (bytes / (1024 * 1024)).toFixed(1) + " MB"
}

export function UploadSection({
  clientId,
  hasDossier,
  onUploadComplete,
  onSyncComplete,
  mode,
}: UploadSectionProps) {
  const [showUploadDialog, setShowUploadDialog] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [error, setError] = useState("")
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Upload form state
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [tagsInput, setTagsInput] = useState("")
  const [filePath, setFilePath] = useState<string | null>(null)
  const [fileName, setFileName] = useState<string | null>(null)
  const [fileSize, setFileSize] = useState<number | null>(null)
  const [fileType, setFileType] = useState<string | null>(null)
  const [mimeType, setMimeType] = useState<string | null>(null)

  const resetForm = () => {
    setTitle("")
    setDescription("")
    setTagsInput("")
    setFilePath(null)
    setFileName(null)
    setFileSize(null)
    setFileType(null)
    setMimeType(null)
    setError("")
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setUploading(true)
    setError("")

    try {
      const formData = new FormData()
      formData.append("file", file)
      formData.append("client_id", clientId)

      const response = await fetch("/api/admin/clientes/documents/upload", {
        method: "POST",
        body: formData,
      })

      const data = await response.json()

      if (!response.ok) {
        setError(data.error || "Erro ao fazer upload")
        setUploading(false)
        return
      }

      setFilePath(data.file_path)
      setFileName(data.file_name)
      setFileSize(data.file_size)
      setFileType(data.file_type)
      setMimeType(data.mime_type)

      if (!title) {
        const nameWithoutExt = file.name.replace(/\.[^/.]+$/, "").replace(/_/g, " ")
        setTitle(nameWithoutExt)
      }
    } catch {
      setError("Erro ao fazer upload do arquivo")
    } finally {
      setUploading(false)
    }
  }

  const handleRemoveFile = () => {
    setFilePath(null)
    setFileName(null)
    setFileSize(null)
    setFileType(null)
    setMimeType(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setSaving(true)

    try {
      if (!filePath) {
        setError("Por favor, faça upload de um arquivo")
        setSaving(false)
        return
      }

      if (!title.trim()) {
        setError("Título é obrigatório")
        setSaving(false)
        return
      }

      const tags = tagsInput
        .split(",")
        .map((t) => t.trim())
        .filter((t) => t.length > 0)

      const payload = {
        client_id: clientId,
        title: title.trim(),
        description: description.trim() || null,
        file_path: filePath,
        file_name: fileName,
        file_size: fileSize,
        file_type: fileType,
        mime_type: mimeType,
        tags,
      }

      const response = await fetch("/api/admin/clientes/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      const data = await response.json()

      if (!response.ok) {
        setError(data.error || "Erro ao criar documento")
        setSaving(false)
        return
      }

      setShowUploadDialog(false)
      resetForm()
      onUploadComplete()
      toast.success("Documento enviado com sucesso!")

      if (hasDossier) {
        toast("Novo documento adicionado. Considere atualizar o Dossiê.", {
          duration: 8000,
          action: {
            label: "Entendi",
            onClick: () => {},
          },
        })
      }
    } catch {
      setError("Erro ao salvar documento")
    } finally {
      setSaving(false)
    }
  }

  const handleSync = async () => {
    setSyncing(true)
    try {
      const res = await fetch("/api/clientes/transcripts/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ client_id: clientId }),
      })

      const data = await res.json()

      if (!res.ok) {
        toast.error(data.error || "Erro ao sincronizar transcrições")
        setSyncing(false)
        return
      }

      const synced = data.stats?.synced || 0
      toast.success(`Sincronização concluída! ${synced} nova(s) transcrição(ões) adicionada(s).`)
      onSyncComplete()

      if (hasDossier && synced > 0) {
        toast("Novas transcrições adicionadas. Considere atualizar o Dossiê.", {
          duration: 8000,
          action: {
            label: "Entendi",
            onClick: () => {},
          },
        })
      }
    } catch {
      toast.error("Erro ao sincronizar transcrições")
    } finally {
      setSyncing(false)
    }
  }

  const FileIcon =
    fileType && FILE_TYPE_ICONS[fileType] ? FILE_TYPE_ICONS[fileType] : File

  // Sync mode: just render the sync button (matches admin Transcripts header)
  if (mode === "sync") {
    return (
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
    )
  }

  // Upload mode: render the upload button + dialog (matches admin Documents header)
  return (
    <>
      <Button onClick={(e) => { e.stopPropagation(); resetForm(); setShowUploadDialog(true) }}>
        <Plus className="w-4 h-4 mr-2" />
        Novo Documento
      </Button>

      {/* Upload Document Dialog */}
      <Dialog open={showUploadDialog} onOpenChange={setShowUploadDialog}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Novo Documento</DialogTitle>
            <DialogDescription>
              Faça upload de um arquivo para o dossiê do cliente.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 mt-4">
            {error && (
              <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-md">
                {error}
              </div>
            )}

            {/* File Upload */}
            <div className="space-y-2">
              <Label>Arquivo *</Label>
              {filePath ? (
                <div className="flex items-center justify-between p-3 border border-border rounded-md bg-muted/50">
                  <div className="flex items-center gap-2 min-w-0">
                    <FileIcon className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{fileName}</p>
                      {fileSize && (
                        <p className="text-xs text-muted-foreground">
                          {formatFileSize(fileSize)}
                        </p>
                      )}
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleRemoveFile}
                    disabled={saving}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              ) : (
                <div className="relative">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.ppt,.pptx,.png,.jpg,.jpeg,.gif,.txt"
                    onChange={handleFileUpload}
                    disabled={saving || uploading}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <div className="flex items-center justify-center gap-2 p-6 border-2 border-dashed border-border rounded-md hover:border-primary transition-colors">
                    {uploading ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">
                          Enviando...
                        </span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-5 h-5 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">
                          Clique ou arraste um arquivo
                        </span>
                      </>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    PDF, Word, Excel, PowerPoint, imagens ou texto
                  </p>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="upload-title">Título *</Label>
              <Input
                id="upload-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: Contrato de Prestação de Serviços"
                required
                disabled={saving}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="upload-description">Descrição</Label>
              <Textarea
                id="upload-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Descreva brevemente o documento..."
                disabled={saving}
                rows={2}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="upload-tags">Tags</Label>
              <Input
                id="upload-tags"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="contrato, financeiro, 2024 (separados por vírgula)"
                disabled={saving}
              />
            </div>

            <div className="flex gap-3 pt-4">
              <Button type="submit" disabled={saving || uploading}>
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Salvando...
                  </>
                ) : (
                  "Criar"
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowUploadDialog(false)}
                disabled={saving || uploading}
              >
                Cancelar
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
