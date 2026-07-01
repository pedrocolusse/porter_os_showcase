"use client"

import { useState, useEffect } from "react"
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card"
import {
  Download,
  ExternalLink,
  Loader2,
  FileText,
  FileSpreadsheet,
  Presentation,
  File,
  Link as LinkIcon,
  Users,
  GraduationCap,
  FileCheck,
  ScrollText,
  Heart,
  CalendarCheck,
  Megaphone,
} from "lucide-react"
import { getThemedTextClass, getThemedDotClass, type IconColor } from "@/components/icons/ThemedIcon"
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

const CATEGORY_CONFIG: Record<string, { label: string; icon: typeof GraduationCap; color: IconColor; description: string }> = {
  cursos: {
    label: "Cursos & Treinamentos",
    icon: GraduationCap,
    color: "blue",
    description: "Cursos e capacitacoes disponiveis",
  },
  formularios: {
    label: "Formularios",
    icon: FileCheck,
    color: "green",
    description: "Formularios de rotinas de RH",
  },
  politicas: {
    label: "Politicas & Diretrizes",
    icon: ScrollText,
    color: "purple",
    description: "Politicas internas e diretrizes",
  },
  beneficios: {
    label: "Beneficios",
    icon: Heart,
    color: "rose",
    description: "Informacoes sobre beneficios",
  },
  rotinas: {
    label: "Rotinas de RH",
    icon: CalendarCheck,
    color: "orange",
    description: "Procedimentos de rotina de RH",
  },
  comunicados: {
    label: "Comunicados",
    icon: Megaphone,
    color: "indigo",
    description: "Comunicados e avisos importantes",
  },
}

export default function GenteGestaoPage() {
  const [documents, setDocuments] = useState<Document[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadDocuments()
  }, [])

  const loadDocuments = async () => {
    try {
      const res = await fetch("/api/documents?section=gente-gestao")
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

  // Group documents by category
  const groupedDocuments = documents.reduce(
    (acc, doc) => {
      const category = doc.category || "outros"
      if (!acc[category]) {
        acc[category] = []
      }
      acc[category].push(doc)
      return acc
    },
    {} as Record<string, Document[]>
  )

  // Documents without category
  const uncategorizedDocs = groupedDocuments["outros"] || []
  delete groupedDocuments["outros"]

  if (loading) {
    return (
      <main className="flex-1 p-8">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-foreground mb-1">Gente & Gestão</h2>
          <p className="text-muted-foreground">Cursos, formularios e documentos de RH</p>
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
          <h2 className="text-2xl font-bold text-foreground mb-1">Gente & Gestão</h2>
          <p className="text-muted-foreground">Cursos, formularios e documentos de RH</p>
        </div>
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Users className="w-12 h-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium text-foreground mb-2">Nenhum documento disponivel</h3>
            <p className="text-sm text-muted-foreground">
              Os documentos de RH serao adicionados em breve
            </p>
          </CardContent>
        </Card>
      </main>
    )
  }

  return (
    <main className="flex-1 p-8">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-foreground mb-1">Gente & Gestão</h2>
        <p className="text-muted-foreground">Cursos, formularios e documentos de RH</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {Object.entries(groupedDocuments).map(([category, docs]) => {
          const config = CATEGORY_CONFIG[category]
          if (!config) return null

          const Icon = config.icon
          const color = config.color

          return (
            <Card key={category} className="border-border">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Icon className={`w-5 h-5 ${getThemedTextClass(color)}`} />
                  {config.label}
                </CardTitle>
                <CardDescription>{config.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {docs.map((doc) => {
                    const downloadUrl = getDownloadUrl(doc)
                    const docUrl = doc.document_type === "link" ? doc.link_url : downloadUrl

                    return (
                      <li key={doc.id} className="group">
                        <div className="flex items-center justify-between">
                          <a
                            href={docUrl || "#"}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm text-foreground hover:text-primary flex items-center gap-2 flex-1"
                          >
                            <div className={`w-1.5 h-1.5 rounded-full ${getThemedDotClass(color)}`} />
                            {doc.title}
                            {doc.document_type === "link" && (
                              <ExternalLink className="w-3 h-3 opacity-50" />
                            )}
                            {doc.document_type === "file" && (
                              <Download className="w-3 h-3 opacity-50" />
                            )}
                          </a>
                          <FavoriteButton
                            itemType="knowledge"
                            itemId={doc.id}
                            size="sm"
                            className="opacity-0 group-hover:opacity-100 transition-opacity"
                          />
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Uncategorized documents */}
      {uncategorizedDocs.length > 0 && (
        <div className="mt-6">
          <Card className="border-border">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <FileText className="w-5 h-5 text-muted-foreground" />
                Outros Documentos
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {uncategorizedDocs.map((doc) => {
                  const downloadUrl = getDownloadUrl(doc)
                  const docUrl = doc.document_type === "link" ? doc.link_url : downloadUrl

                  return (
                    <li key={doc.id} className="group">
                      <div className="flex items-center justify-between">
                        <a
                          href={docUrl || "#"}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-foreground hover:text-primary flex items-center gap-2 flex-1"
                        >
                          <div className="w-1.5 h-1.5 rounded-full bg-muted-foreground" />
                          {doc.title}
                        </a>
                        <FavoriteButton
                          itemType="knowledge"
                          itemId={doc.id}
                          size="sm"
                          className="opacity-0 group-hover:opacity-100 transition-opacity"
                        />
                      </div>
                    </li>
                  )
                })}
              </ul>
            </CardContent>
          </Card>
        </div>
      )}
    </main>
  )
}
