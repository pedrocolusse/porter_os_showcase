"use client"

import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Download, ExternalLink, Loader2, FileText, FileSpreadsheet, Presentation, File, Link as LinkIcon } from "lucide-react"
import { ThemedIcon, getThemedBadgeClasses, type IconColor } from "@/components/icons/ThemedIcon"
import { FavoriteButton } from "@/components/favorites/FavoriteButton"

interface Document {
  id: string
  title: string
  description: string | null
  document_type: "file" | "link"
  file_type: string | null
  file_path: string | null
  file_name: string | null
  link_url: string | null
  category: string | null
  icon_name: string
  icon_color: string
}

const ICON_MAP: Record<string, typeof FileText> = {
  FileText,
  FileSpreadsheet,
  Presentation,
  File,
  Link: LinkIcon,
}

const CATEGORY_LABELS: Record<string, string> = {
  operacional: "Operacional",
  financeiro: "Financeiro",
  qualidade: "Qualidade",
  comunicacao: "Comunicacao",
  comercial: "Comercial",
}

export default function ProcessosPage() {
  const [documents, setDocuments] = useState<Document[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadDocuments()
  }, [])

  const loadDocuments = async () => {
    try {
      const res = await fetch("/api/documents?section=processos")
      const data = await res.json()
      if (data.documents) {
        setDocuments(data.documents)
      }
    } catch (error) {
      console.error("Error loading documents:", error)
    } finally {
      setLoading(false)
    }
  }

  const getDownloadUrl = (doc: Document) => {
    if (doc.document_type === "file" && doc.file_path) {
      return `/api/documents/download?id=${doc.id}`
    }
    return null
  }

  const getPreviewUrl = (doc: Document) => {
    if (doc.document_type === "file" && doc.file_path) {
      return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/documents/${doc.file_path}`
    }
    return null
  }

  if (loading) {
    return (
      <main className="flex-1 p-8">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-foreground mb-1">Processos</h2>
          <p className="text-muted-foreground">Procedimentos operacionais padrao e diretrizes</p>
        </div>
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </div>
      </main>
    )
  }

  if (documents.length === 0) {
    return (
      <main className="flex-1 p-8">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-foreground mb-1">Processos</h2>
          <p className="text-muted-foreground">Procedimentos operacionais padrao e diretrizes</p>
        </div>
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <FileText className="w-12 h-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium text-foreground mb-2">Nenhum processo disponivel</h3>
            <p className="text-sm text-muted-foreground">
              Os processos serao adicionados em breve
            </p>
          </CardContent>
        </Card>
      </main>
    )
  }

  return (
    <main className="flex-1 p-8">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-foreground mb-1">Processos</h2>
        <p className="text-muted-foreground">Procedimentos operacionais padrao e diretrizes</p>
      </div>

      <Card className="border-border">
        <CardContent className="p-0">
          <div className="divide-y divide-border">
            {documents.map((doc) => {
              const Icon = ICON_MAP[doc.icon_name] || FileText
              const downloadUrl = getDownloadUrl(doc)
              const previewUrl = getPreviewUrl(doc)
              const categoryLabel = doc.category ? CATEGORY_LABELS[doc.category] : null

              return (
                <div
                  key={doc.id}
                  className="flex items-center justify-between p-4 hover:bg-accent transition-colors"
                >
                  <div className="flex items-center gap-4 flex-1">
                    <ThemedIcon icon={Icon} color={doc.icon_color as IconColor} size="sm" />
                    <div>
                      <h4 className="font-semibold text-foreground mb-1">{doc.title}</h4>
                      {doc.description && (
                        <p className="text-sm text-muted-foreground">{doc.description}</p>
                      )}
                      {categoryLabel && (
                        <div className="flex gap-2 mt-2">
                          <Badge
                            variant="secondary"
                            className={`text-xs ${getThemedBadgeClasses(doc.icon_color as IconColor)}`}
                          >
                            {categoryLabel}
                          </Badge>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <FavoriteButton itemType="process" itemId={doc.id} />
                    {doc.document_type === "file" && downloadUrl ? (
                      <>
                        <Button variant="outline" size="sm" asChild>
                          <a href={downloadUrl}>
                            <Download className="w-4 h-4 mr-2" />
                            Download
                          </a>
                        </Button>
                        <Button variant="outline" size="sm" asChild>
                          <a href={previewUrl || "#"} target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        </Button>
                      </>
                    ) : doc.document_type === "link" && doc.link_url ? (
                      <Button variant="outline" size="sm" asChild>
                        <a href={doc.link_url} target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="w-4 h-4 mr-2" />
                          Ver
                        </a>
                      </Button>
                    ) : null}
                  </div>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>
    </main>
  )
}
