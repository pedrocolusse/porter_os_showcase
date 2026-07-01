"use client"

import { useState, useEffect, useRef } from "react"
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
import {
  Loader2,
  FileText,
  FileSpreadsheet,
  Presentation,
  File,
  Link as LinkIcon,
  Upload,
  X,
  Check,
  type LucideIcon,
} from "lucide-react"
import { cn } from "@/lib/utils"

export interface DocumentItem {
  id?: string
  title: string
  description: string | null
  document_type: "file" | "link"
  file_type: string | null
  file_path: string | null
  file_name: string | null
  file_size: number | null
  link_url: string | null
  section: string
  category: string | null
  icon_name: string
  icon_color: string
  is_active: boolean
  display_order: number
}

interface DocumentFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editItem?: DocumentItem | null
  onSuccess: (createdDocument?: { title: string; description: string; section: string }) => void
  section: string
  sectionLabel: string
  categories?: { value: string; label: string }[]
  subsections?: { value: string; label: string }[]
}

const ICON_OPTIONS: { value: string; label: string; icon: LucideIcon }[] = [
  { value: "FileText", label: "Documento", icon: FileText },
  { value: "FileSpreadsheet", label: "Planilha", icon: FileSpreadsheet },
  { value: "Presentation", label: "Apresentacao", icon: Presentation },
  { value: "File", label: "Arquivo", icon: File },
  { value: "Link", label: "Link", icon: LinkIcon },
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

const FILE_TYPE_ICONS: Record<string, LucideIcon> = {
  excel: FileSpreadsheet,
  powerpoint: Presentation,
  word: FileText,
  pdf: File,
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + " B"
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB"
  return (bytes / (1024 * 1024)).toFixed(1) + " MB"
}

export function DocumentForm({
  open,
  onOpenChange,
  editItem,
  onSuccess,
  section,
  sectionLabel,
  categories,
  subsections,
}: DocumentFormProps) {
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState("")
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [documentType, setDocumentType] = useState<"file" | "link">("file")
  const [fileType, setFileType] = useState<string | null>(null)
  const [filePath, setFilePath] = useState<string | null>(null)
  const [fileName, setFileName] = useState<string | null>(null)
  const [fileSize, setFileSize] = useState<number | null>(null)
  const [linkUrl, setLinkUrl] = useState("")
  const [selectedSubsection, setSelectedSubsection] = useState("")
  const [category, setCategory] = useState("")
  const [iconName, setIconName] = useState("FileText")
  const [iconColor, setIconColor] = useState("blue")
  const [isActive, setIsActive] = useState(true)
  const [displayOrder, setDisplayOrder] = useState(0)

  const isEditing = !!editItem?.id

  useEffect(() => {
    if (editItem) {
      setTitle(editItem.title)
      setDescription(editItem.description || "")
      setDocumentType(editItem.document_type)
      setFileType(editItem.file_type)
      setFilePath(editItem.file_path)
      setFileName(editItem.file_name)
      setFileSize(editItem.file_size)
      setLinkUrl(editItem.link_url || "")
      setSelectedSubsection(editItem.category || "")
      setCategory(editItem.category || "")
      setIconName(editItem.icon_name || "FileText")
      setIconColor(editItem.icon_color || "blue")
      setIsActive(editItem.is_active)
      setDisplayOrder(editItem.display_order || 0)
    } else {
      resetForm()
    }
  }, [editItem, open])

  const resetForm = () => {
    setTitle("")
    setDescription("")
    setDocumentType("file")
    setFileType(null)
    setFilePath(null)
    setFileName(null)
    setFileSize(null)
    setLinkUrl("")
    setSelectedSubsection(subsections?.[0]?.value || "")
    setCategory("")
    setIconName("FileText")
    setIconColor("blue")
    setIsActive(true)
    setDisplayOrder(0)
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
      formData.append("section", section)

      const response = await fetch("/api/admin/documents/upload", {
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

      // Auto-set icon based on file type
      if (data.file_type === "excel") {
        setIconName("FileSpreadsheet")
      } else if (data.file_type === "powerpoint") {
        setIconName("Presentation")
      } else if (data.file_type === "word" || data.file_type === "pdf") {
        setIconName("FileText")
      }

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
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)

    try {
      if (documentType === "file" && !filePath) {
        setError("Por favor, faça upload de um arquivo")
        setLoading(false)
        return
      }

      if (documentType === "link" && !linkUrl) {
        setError("Por favor, insira uma URL")
        setLoading(false)
        return
      }

      if (subsections && !selectedSubsection) {
        setError("Por favor, selecione uma subpágina")
        setLoading(false)
        return
      }

      const payload = {
        ...(isEditing && { id: editItem!.id }),
        title,
        description: description || null,
        document_type: documentType,
        file_type: documentType === "file" ? fileType : null,
        file_path: documentType === "file" ? filePath : null,
        file_name: documentType === "file" ? fileName : null,
        file_size: documentType === "file" ? fileSize : null,
        link_url: documentType === "link" ? linkUrl : null,
        section,
        category: subsections && selectedSubsection ? selectedSubsection : (category || null),
        icon_name: iconName,
        icon_color: iconColor,
        is_active: isActive,
        display_order: displayOrder,
      }

      const response = await fetch("/api/admin/documents", {
        method: isEditing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      const data = await response.json()

      if (!response.ok) {
        setError(data.error || "Erro ao salvar documento")
        setLoading(false)
        return
      }

      // Pass created document data for novidade prompt (only for new documents)
      if (!isEditing) {
        onSuccess({ title, description: description || "", section })
      } else {
        onSuccess()
      }
      onOpenChange(false)
      resetForm()
    } catch (err) {
      setError("Erro ao salvar documento")
    } finally {
      setLoading(false)
    }
  }

  const selectedIconColor = COLOR_OPTIONS.find((c) => c.value === iconColor) || COLOR_OPTIONS[0]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Editar Documento" : "Novo Documento"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? `Atualize as informacoes do documento em ${sectionLabel}.`
              : `Adicione um novo documento em ${sectionLabel}.`}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          {error && (
            <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-md">{error}</div>
          )}

          {/* Document Type Selection */}
          <div className="space-y-2">
            <Label>Tipo</Label>
            <div className="flex gap-2">
              <Button
                type="button"
                variant={documentType === "file" ? "default" : "outline"}
                onClick={() => setDocumentType("file")}
                disabled={loading || isEditing}
                className="flex-1"
              >
                <Upload className="w-4 h-4 mr-2" />
                Arquivo
              </Button>
              <Button
                type="button"
                variant={documentType === "link" ? "default" : "outline"}
                onClick={() => setDocumentType("link")}
                disabled={loading || isEditing}
                className="flex-1"
              >
                <LinkIcon className="w-4 h-4 mr-2" />
                Link
              </Button>
            </div>
          </div>

          {/* Subsection Selection (if subsections provided) */}
          {subsections && subsections.length > 0 && (
            <div className="space-y-2">
              <Label>Subpágina *</Label>
              <Select
                value={selectedSubsection || ""}
                onValueChange={setSelectedSubsection}
                disabled={loading}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione a subpágina" />
                </SelectTrigger>
                <SelectContent>
                  {subsections.map((sub) => (
                    <SelectItem key={sub.value} value={sub.value}>
                      {sub.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* File Upload (for file type) */}
          {documentType === "file" && (
            <div className="space-y-2">
              <Label>Arquivo *</Label>
              {filePath ? (
                <div className="flex items-center justify-between p-3 border border-border rounded-md bg-muted/50">
                  <div className="flex items-center gap-2 min-w-0">
                    {fileType && FILE_TYPE_ICONS[fileType] ? (
                      (() => {
                        const Icon = FILE_TYPE_ICONS[fileType]
                        return <Icon className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                      })()
                    ) : (
                      <File className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{fileName}</p>
                      {fileSize && (
                        <p className="text-xs text-muted-foreground">{formatFileSize(fileSize)}</p>
                      )}
                    </div>
                  </div>
                  {!isEditing && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={handleRemoveFile}
                      disabled={loading}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              ) : (
                <div className="relative">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.ppt,.pptx"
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
                    PDF, Word, Excel ou PowerPoint (max 10MB)
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Link URL (for link type) */}
          {documentType === "link" && (
            <div className="space-y-2">
              <Label htmlFor="link-url">URL *</Label>
              <Input
                id="link-url"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="https://exemplo.com/documento"
                required={documentType === "link"}
                disabled={loading}
              />
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="title">Titulo *</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Planilha de Orcamentos"
              required
              disabled={loading}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Descricao</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Descreva brevemente o documento..."
              disabled={loading}
              rows={2}
            />
          </div>

          {/* Category (if categories provided) */}
          {categories && categories.length > 0 && (
            <div className="space-y-2">
              <Label>Categoria</Label>
              <Select
                value={category || "none"}
                onValueChange={(val) => setCategory(val === "none" ? "" : val)}
                disabled={loading}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione uma categoria" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Sem categoria</SelectItem>
                  {categories.map((cat) => (
                    <SelectItem key={cat.value} value={cat.value}>
                      {cat.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Icon Selection */}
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
                      "p-3 rounded-lg border border-border flex flex-col items-center gap-1 transition-all hover:bg-accent",
                      isSelected && "ring-2 ring-primary bg-primary/5"
                    )}
                    title={opt.label}
                  >
                    <Icon className={cn("w-5 h-5", isSelected ? selectedIconColor.text : "text-muted-foreground")} />
                    <span className="text-[10px] text-muted-foreground truncate w-full text-center">
                      {opt.label}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Icon Color */}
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
                    "w-7 h-7 rounded-full transition-all flex items-center justify-center",
                    opt.bg,
                    iconColor === opt.value && "ring-2 ring-offset-2 ring-offset-background",
                    iconColor === opt.value && opt.ring
                  )}
                  title={opt.label}
                >
                  {iconColor === opt.value && <Check className="w-4 h-4 text-white" />}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="display-order">Ordem</Label>
              <Input
                id="display-order"
                type="number"
                value={displayOrder}
                onChange={(e) => setDisplayOrder(parseInt(e.target.value) || 0)}
                disabled={loading}
              />
            </div>
            <div className="flex items-center justify-between space-y-0 pt-6">
              <Label htmlFor="is-active">Ativo</Label>
              <Switch
                id="is-active"
                checked={isActive}
                onCheckedChange={setIsActive}
                disabled={loading}
              />
            </div>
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
