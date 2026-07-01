"use client"

import { useState, useEffect } from "react"
import { useRouter, useParams } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import {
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
  Mic,
  Clock,
  Users,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Search,
} from "lucide-react"
import { toast } from "sonner"
import Link from "next/link"
import type { Client, ClientDocument, ClientTranscript, ClientDossier } from "@/types"
import { DossierSection } from "@/components/client/DossierSection"
import { UploadSection } from "@/components/client/UploadSection"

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

export default function ClientDetailPage() {
  const router = useRouter()
  const params = useParams()
  const clientId = params.id as string

  const [loading, setLoading] = useState(true)
  const [client, setClient] = useState<Client | null>(null)
  const [documents, setDocuments] = useState<ClientDocument[]>([])
  const [transcripts, setTranscripts] = useState<ClientTranscript[]>([])
  const [expandedTranscriptId, setExpandedTranscriptId] = useState<string | null>(null)
  const [fullTranscript, setFullTranscript] = useState<ClientTranscript | null>(null)
  const [loadingTranscript, setLoadingTranscript] = useState(false)
  const [tagFilter, setTagFilter] = useState("")
  const [docSearch, setDocSearch] = useState("")
  const [transcriptSearch, setTranscriptSearch] = useState("")
  const [docsExpanded, setDocsExpanded] = useState(true)
  const [transcriptsExpanded, setTranscriptsExpanded] = useState(true)
  const [dossier, setDossier] = useState<ClientDossier | null>(null)

  useEffect(() => {
    loadData()
  }, [clientId])

  const loadData = async () => {
    try {
      const [clientRes, docsRes, transcriptsRes] = await Promise.all([
        fetch(`/api/clientes?id=${clientId}`),
        fetch(`/api/clientes/documents?client_id=${clientId}`),
        fetch(`/api/clientes/transcripts?client_id=${clientId}`),
      ])

      const clientData = await clientRes.json()
      const docsData = await docsRes.json()
      const transcriptsData = await transcriptsRes.json()

      if (clientData.client) {
        setClient(clientData.client)
      } else {
        toast.error("Cliente não encontrado")
        router.push("/clientes")
        return
      }

      if (docsData.documents) {
        setDocuments(docsData.documents)
      }

      if (transcriptsData.transcripts) {
        setTranscripts(transcriptsData.transcripts)
      }

      // Fetch dossier separately — table may not exist yet
      try {
        const dossierRes = await fetch(`/api/clientes/dossier?client_id=${clientId}`)
        if (dossierRes.ok) {
          const dossierData = await dossierRes.json()
          if (dossierData.dossier) {
            setDossier(dossierData.dossier)
          }
        }
      } catch {
        // Dossier table may not exist yet — ignore
      }
    } catch (error) {
      console.error("Error loading client:", error)
      toast.error("Erro ao carregar cliente")
      router.push("/clientes")
    } finally {
      setLoading(false)
    }
  }

  const handleExpandTranscript = async (transcript: ClientTranscript) => {
    if (expandedTranscriptId === transcript.id) {
      setExpandedTranscriptId(null)
      setFullTranscript(null)
      return
    }

    setExpandedTranscriptId(transcript.id)

    if (transcript.transcript_text) {
      setFullTranscript(transcript)
      return
    }

    setLoadingTranscript(true)
    try {
      const res = await fetch(`/api/clientes/transcripts?id=${transcript.id}`)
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

  function formatDuration(seconds: number): string {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    if (hours > 0) return `${hours}h ${minutes}min`
    return `${minutes}min`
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

  if (loading) {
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
        href="/clientes"
        className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1 mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Voltar para Clientes
      </Link>

      {/* Client Info Card */}
      <Card className="mb-8">
        <CardHeader>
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
              </div>
            </div>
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

      {/* Dossier Section */}
      <DossierSection
        client={client}
        dossier={dossier}
        onDossierChange={setDossier}
      />

      {/* Documents Section */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <div
            className="flex items-center gap-2 cursor-pointer select-none"
            onClick={() => setDocsExpanded(!docsExpanded)}
          >
            <ChevronDown
              className={`w-5 h-5 text-muted-foreground transition-transform duration-200 ${
                docsExpanded ? "rotate-0" : "-rotate-90"
              }`}
            />
            <h3 className="text-lg font-semibold">Documentos</h3>
            <Badge variant="secondary">{documents.length}</Badge>
          </div>
          <UploadSection
            clientId={clientId}
            hasDossier={!!dossier && dossier.generation_status === "completed"}
            onUploadComplete={loadData}
            onSyncComplete={loadData}
            mode="upload"
          />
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
              <p className="text-sm text-muted-foreground">
                Ainda não há documentos disponíveis para este cliente.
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
                          <h4 className="font-medium text-foreground truncate">{doc.title}</h4>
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
                      <Button variant="ghost" size="sm" asChild>
                        <a
                          href={`/api/clientes/documents/download?id=${doc.id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Download className="w-4 h-4" />
                        </a>
                      </Button>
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
        <div className="flex items-center justify-between mb-4">
          <div
            className="flex items-center gap-2 cursor-pointer select-none"
            onClick={() => setTranscriptsExpanded(!transcriptsExpanded)}
          >
            <ChevronDown
              className={`w-5 h-5 text-muted-foreground transition-transform duration-200 ${
                transcriptsExpanded ? "rotate-0" : "-rotate-90"
              }`}
            />
            <h3 className="text-lg font-semibold">Transcrições</h3>
            <Badge variant="secondary">{transcripts.length}</Badge>
          </div>
          <UploadSection
            clientId={clientId}
            hasDossier={!!dossier && dossier.generation_status === "completed"}
            onUploadComplete={loadData}
            onSyncComplete={loadData}
            mode="sync"
          />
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
            />
          </div>
        )}

        {filteredTranscripts.length === 0 && transcripts.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Mic className="w-12 h-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium text-foreground mb-2">Nenhuma transcrição</h3>
              <p className="text-sm text-muted-foreground">
                Ainda não há transcrições disponíveis para este cliente.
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
                    {transcript.transcript_url && (
                      <Button variant="ghost" size="sm" asChild className="ml-2 flex-shrink-0">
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
    </main>
  )
}
