"use client"

import { useState, useEffect, useRef } from "react"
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
  FileText,
  FileSpreadsheet,
  Presentation,
  File,
  Image as ImageIcon,
  Upload,
  X,
} from "lucide-react"
import { cn } from "@/lib/utils"
import type { ClientDocument } from "@/types"

interface ClientDocumentFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editItem?: ClientDocument | null
  clientId: string
  onSuccess: () => void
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

export function ClientDocumentForm({
  open,
  onOpenChange,
  editItem,
  clientId,
  onSuccess,
}: ClientDocumentFormProps) {
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState("")
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [tagsInput, setTagsInput] = useState("")
  const [filePath, setFilePath] = useState<string | null>(null)
  const [fileName, setFileName] = useState<string | null>(null)
  const [fileSize, setFileSize] = useState<number | null>(null)
  const [fileType, setFileType] = useState<string | null>(null)
  const [mimeType, setMimeType] = useState<string | null>(null)

  const isEditing = !!editItem?.id

  useEffect(() => {
    if (editItem) {
      setTitle(editItem.title)
      setDescription(editItem.description || "")
      setTagsInput(editItem.tags?.map((t) => t.tag).join(", ") || "")
      setFilePath(editItem.file_path)
      setFileName(editItem.file_name)
      setFileSize(editItem.file_size)
      setFileType(editItem.file_type)
      setMimeType(editItem.mime_type)
    } else {
      resetForm()
    }
  }, [editItem, open])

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

      // Auto-fill title if empty
      if (!title) {
        const nameWithoutExt = file.name.replace(/\.[^/.]+$/, "").replace(/_/g, " ")
        setTitle(nameWithoutExt)
      }
    } catch (err) {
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
    setLoading(true)

    try {
      if (!filePath && !isEditing) {
        setError("Por favor, faça upload de um arquivo")
        setLoading(false)
        return
      }

      if (!title.trim()) {
        setError("Título é obrigatório")
        setLoading(false)
        return
      }

      // Parse tags from comma-separated input
      const tags = tagsInput
        .split(",")
        .map((t) => t.trim())
        .filter((t) => t.length > 0)

      if (isEditing) {
        const payload = {
          id: editItem!.id,
          title: title.trim(),
          description: description.trim() || null,
          tags,
        }

        const response = await fetch("/api/admin/clientes/documents", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        })

        const data = await response.json()

        if (!response.ok) {
          setError(data.error || "Erro ao atualizar documento")
          setLoading(false)
          return
        }
      } else {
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
          setLoading(false)
          return
        }
      }

      onSuccess()
      onOpenChange(false)
      resetForm()
    } catch (err) {
      setError("Erro ao salvar documento")
    } finally {
      setLoading(false)
    }
  }

  const FileIcon = fileType && FILE_TYPE_ICONS[fileType] ? FILE_TYPE_ICONS[fileType] : File

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Editar Documento" : "Novo Documento"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Atualize as informações do documento."
              : "Faça upload de um arquivo para o dossiê do cliente."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          {error && (
            <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-md">{error}</div>
          )}

          {/* File Upload */}
          {!isEditing && (
            <div className="space-y-2">
              <Label>Arquivo *</Label>
              {filePath ? (
                <div className="flex items-center justify-between p-3 border border-border rounded-md bg-muted/50">
                  <div className="flex items-center gap-2 min-w-0">
                    <FileIcon className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{fileName}</p>
                      {fileSize && (
                        <p className="text-xs text-muted-foreground">{formatFileSize(fileSize)}</p>
                      )}
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleRemoveFile}
                    disabled={loading}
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
                    disabled={loading || uploading}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <div className="flex items-center justify-center gap-2 p-6 border-2 border-dashed border-border rounded-md hover:border-primary transition-colors">
                    {uploading ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">Enviando...</span>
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
          )}

          {/* Show current file info when editing */}
          {isEditing && fileName && (
            <div className="flex items-center gap-2 p-3 border border-border rounded-md bg-muted/50">
              <FileIcon className="w-5 h-5 text-muted-foreground flex-shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-medium truncate">{fileName}</p>
                {fileSize && (
                  <p className="text-xs text-muted-foreground">{formatFileSize(fileSize)}</p>
                )}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="doc-title">Título *</Label>
            <Input
              id="doc-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Contrato de Prestação de Serviços"
              required
              disabled={loading}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="doc-description">Descrição</Label>
            <Textarea
              id="doc-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Descreva brevemente o documento..."
              disabled={loading}
              rows={2}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="doc-tags">Tags</Label>
            <Input
              id="doc-tags"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="contrato, financeiro, 2024 (separados por vírgula)"
              disabled={loading}
            />
            <p className="text-xs text-muted-foreground">
              Separe as tags por vírgula
            </p>
          </div>

          <div className="flex gap-3 pt-4">
            <Button type="submit" disabled={loading || uploading}>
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
              disabled={loading || uploading}
            >
              Cancelar
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
