"use client"

import { useState, useEffect } from "react"
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Download, ExternalLink, Loader2, FileText, FileSpreadsheet, Presentation, File, Link as LinkIcon } from "lucide-react"
import { ThemedIcon, type IconColor } from "@/components/icons/ThemedIcon"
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
  icon_name: string
  icon_color: string
  category: string | null
}

const ICON_MAP: Record<string, typeof FileText> = {
  FileText,
  FileSpreadsheet,
  Presentation,
  File,
  Link: LinkIcon,
}

export default function ModelosFinancasPage() {
  const [documents, setDocuments] = useState<Document[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadDocuments()
  }, [])

  const loadDocuments = async () => {
    try {
      const res = await fetch("/api/documents?section=modelos")
      const data = await res.json()
      if (data.documents) {
        setDocuments(data.documents.filter((doc: Document) => doc.category === "financas" || !doc.category))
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
          <h2 className="text-2xl font-bold text-foreground mb-1">Modelos & Templates - Finanças</h2>
          <p className="text-muted-foreground">Modelos e templates voltados para finanças</p>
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
          <h2 className="text-2xl font-bold text-foreground mb-1">Modelos & Templates - Finanças</h2>
          <p className="text-muted-foreground">Modelos e templates voltados para finanças</p>
        </div>
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <FileText className="w-12 h-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium text-foreground mb-2">Nenhum modelo disponivel</h3>
            <p className="text-sm text-muted-foreground">
              Os modelos serao adicionados em breve
            </p>
          </CardContent>
        </Card>
      </main>
    )
  }

  return (
    <main className="flex-1 p-8">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-foreground mb-1">Modelos & Templates - Finanças</h2>
        <p className="text-muted-foreground">Modelos e templates voltados para finanças</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {documents.map((doc) => {
          const Icon = ICON_MAP[doc.icon_name] || FileText
          const downloadUrl = getDownloadUrl(doc)
          const previewUrl = getPreviewUrl(doc)

          return (
            <Card key={doc.id} className="border-border hover:shadow-lg transition-shadow relative">
              <FavoriteButton
                itemType="template"
                itemId={doc.id}
                className="absolute top-4 right-4 z-10"
              />
              <CardHeader>
                <ThemedIcon icon={Icon} color={doc.icon_color as IconColor} className="mb-3" />
                <CardTitle className="text-lg pr-8">{doc.title}</CardTitle>
                {doc.description && <CardDescription>{doc.description}</CardDescription>}
              </CardHeader>
              <CardContent>
                <div className="flex gap-2">
                  {doc.document_type === "file" && downloadUrl ? (
                    <>
                      <Button
                        className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground"
                        size="sm"
                        asChild
                      >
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
                    <Button
                      className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
                      size="sm"
                      asChild
                    >
                      <a href={doc.link_url} target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="w-4 h-4 mr-2" />
                        Acessar
                      </a>
                    </Button>
                  ) : null}
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </main>
  )
}
