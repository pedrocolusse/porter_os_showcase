"use client"

import { useState, useCallback } from "react"
import JSZip from "jszip"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  ArrowLeft,
  Loader2,
  Download,
  Search,
  Calendar,
  Building2,
  FileType,
  Clock,
  Mic,
  Users,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
} from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"

interface TranscriptItem {
  id: string
  title: string
  date: number | null
  duration: number | null
  durationFormatted: string | null
  client: string | null
  participants: string[]
  transcriptUrl: string | null
}

type FileFormat = "markdown" | "json" | "txt"

export default function FirefliesTranscriptsPage() {
  const router = useRouter()

  // Filters
  const [keyword, setKeyword] = useState("")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const [clientFilter, setClientFilter] = useState("")
  const [minDuration, setMinDuration] = useState("")
  const [fileFormat, setFileFormat] = useState<FileFormat>("markdown")

  // State
  const [transcripts, setTranscripts] = useState<TranscriptItem[]>([])
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [searched, setSearched] = useState(false)

  // Clustered client names from the API (fuzzy-grouped)
  const [clusteredClients, setClusteredClients] = useState<string[]>([])

  const handleSearch = useCallback(async () => {
    setLoading(true)
    setError(null)
    setSelectedIds(new Set())

    const params = new URLSearchParams()
    if (keyword.trim()) params.set("keyword", keyword.trim())
    if (dateFrom) params.set("dateFrom", dateFrom)
    if (dateTo) params.set("dateTo", dateTo)
    if (clientFilter.trim()) params.set("client", clientFilter.trim())
    if (minDuration) params.set("minDuration", minDuration)

    try {
      const res = await fetch(`/api/fireflies?${params.toString()}`)
      const data = await res.json()

      if (!res.ok) throw new Error(data.error || "Erro ao buscar transcrições")

      setTranscripts(data.transcripts)
      setClusteredClients(data.clusteredClients || [])
      setSearched(true)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erro ao buscar transcrições"
      )
    } finally {
      setLoading(false)
    }
  }, [keyword, dateFrom, dateTo, clientFilter, minDuration])

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleSelectAll = () => {
    if (selectedIds.size === transcripts.length) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(transcripts.map((t) => t.id)))
    }
  }

  const handleDownload = async () => {
    if (selectedIds.size === 0) return
    setDownloading(true)
    setError(null)

    try {
      const res = await fetch("/api/fireflies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transcriptIds: Array.from(selectedIds),
          format: fileFormat,
        }),
      })
      const data = await res.json()

      if (!res.ok) throw new Error(data.error || "Erro ao baixar transcrições")

      if (!data.downloads?.length) {
        throw new Error("Nenhuma transcrição pôde ser baixada. Tente novamente.")
      }

      // Pack all files into a ZIP
      const zip = new JSZip()
      for (const item of data.downloads) {
        zip.file(item.fileName, item.content)
      }
      const zipBlob = await zip.generateAsync({ type: "blob" })
      const url = URL.createObjectURL(zipBlob)
      const a = document.createElement("a")
      a.href = url
      a.download = `fireflies-transcripts.zip`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)

      if (data.skipped > 0) {
        setError(`${data.downloads.length} transcrições baixadas com sucesso. ${data.skipped} falharam e foram ignoradas.`)
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erro ao baixar transcrições"
      )
    } finally {
      setDownloading(false)
    }
  }

  const handleReset = () => {
    setKeyword("")
    setDateFrom("")
    setDateTo("")
    setClientFilter("")
    setMinDuration("")
    setFileFormat("markdown")
    setTranscripts([])
    setClusteredClients([])
    setSelectedIds(new Set())
    setSearched(false)
    setError(null)
  }

  const formatDate = (timestamp: number | null) => {
    if (!timestamp) return "—"
    return new Date(timestamp).toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    })
  }

  return (
    <main className="flex-1 p-8">
      <Button
        variant="ghost"
        onClick={() => router.push("/ferramentas")}
        className="mb-6 text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Voltar para Ferramentas
      </Button>

      <div className="max-w-5xl overflow-visible">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-foreground mb-2 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-orange-500/10 dark:bg-orange-500/20 flex items-center justify-center">
              <Mic className="w-5 h-5 text-orange-600 dark:text-orange-400" />
            </div>
            Transcrições Fireflies
          </h2>
          <p className="text-muted-foreground">
            Busque e baixe transcrições de reuniões do Fireflies.ai com filtros
            por data, cliente, duração e palavra-chave
          </p>
        </div>

        {/* Filters */}
        <Card className="border-border mb-6">
          <CardContent className="pt-6">
            <div className="space-y-4">
              {error && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <div className="grid grid-cols-2 gap-4">
                {/* Keyword */}
                <div className="space-y-2">
                  <Label
                    htmlFor="keyword"
                    className="text-sm font-medium text-foreground"
                  >
                    Busca por palavra-chave
                  </Label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="keyword"
                      placeholder="Ex: estratégia, onboarding..."
                      value={keyword}
                      onChange={(e) => setKeyword(e.target.value)}
                      className="pl-10"
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleSearch()
                      }}
                    />
                  </div>
                </div>

                {/* Client */}
                <div className="space-y-2">
                  <Label
                    htmlFor="client"
                    className="text-sm font-medium text-foreground"
                  >
                    Cliente
                  </Label>
                  <div className="relative">
                    <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="client"
                      placeholder="Nome do cliente (ex: Acme Corp)"
                      value={clientFilter}
                      onChange={(e) => setClientFilter(e.target.value)}
                      className="pl-10"
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleSearch()
                      }}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Filtra pelo padrão [Cliente | VPx] no título da reunião
                  </p>
                </div>

                {/* Date From */}
                <div className="space-y-2">
                  <Label
                    htmlFor="dateFrom"
                    className="text-sm font-medium text-foreground"
                  >
                    Data inicial
                  </Label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="dateFrom"
                      type="date"
                      value={dateFrom}
                      onChange={(e) => setDateFrom(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>

                {/* Date To */}
                <div className="space-y-2">
                  <Label
                    htmlFor="dateTo"
                    className="text-sm font-medium text-foreground"
                  >
                    Data final
                  </Label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="dateTo"
                      type="date"
                      value={dateTo}
                      onChange={(e) => setDateTo(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>

                {/* Min Duration */}
                <div className="space-y-2">
                  <Label
                    htmlFor="minDuration"
                    className="text-sm font-medium text-foreground"
                  >
                    Duração mínima (minutos)
                  </Label>
                  <div className="relative">
                    <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="minDuration"
                      type="number"
                      min="0"
                      placeholder="Ex: 15"
                      value={minDuration}
                      onChange={(e) => setMinDuration(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>

                {/* File Format */}
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-foreground">
                    Formato do arquivo
                  </Label>
                  <div className="relative">
                    <FileType className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground z-10 pointer-events-none" />
                    <Select
                      value={fileFormat}
                      onValueChange={(v) => setFileFormat(v as FileFormat)}
                    >
                      <SelectTrigger className="pl-10">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="markdown">
                          Markdown (.md)
                        </SelectItem>
                        <SelectItem value="json">JSON (.json)</SelectItem>
                        <SelectItem value="txt">
                          Texto Puro (.txt)
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              {/* Client quick-filter chips */}
              {clusteredClients.length > 0 && !clientFilter && (
                <div className="flex flex-wrap gap-2">
                  <span className="text-xs text-muted-foreground self-center">
                    Clientes encontrados:
                  </span>
                  {clusteredClients.map((c) => (
                    <button
                      key={c}
                      onClick={() => {
                        setClientFilter(c)
                      }}
                      className="text-xs px-2.5 py-1 rounded-full bg-muted hover:bg-muted/80 text-foreground transition-colors"
                    >
                      {c}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <Button
                  onClick={handleSearch}
                  disabled={loading}
                  className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Buscando...
                    </>
                  ) : (
                    <>
                      <Search className="w-4 h-4 mr-2" />
                      Buscar Transcrições
                    </>
                  )}
                </Button>
                <Button
                  variant="outline"
                  onClick={handleReset}
                  disabled={loading}
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Limpar
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Results */}
        {searched && (
          <div className="space-y-4">
            {transcripts.length === 0 ? (
              <Card className="border-border">
                <CardContent className="pt-6">
                  <p className="text-center text-muted-foreground py-8">
                    Nenhuma transcrição encontrada com os filtros aplicados.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <>
                {/* Actions bar */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Checkbox
                      checked={
                        selectedIds.size === transcripts.length &&
                        transcripts.length > 0
                      }
                      onCheckedChange={toggleSelectAll}
                    />
                    <span className="text-sm text-muted-foreground">
                      {selectedIds.size > 0
                        ? `${selectedIds.size} de ${transcripts.length} selecionadas`
                        : `${transcripts.length} transcrições encontradas`}
                    </span>
                  </div>

                  <Button
                    onClick={handleDownload}
                    disabled={selectedIds.size === 0 || downloading}
                    className="bg-primary hover:bg-primary/90 text-primary-foreground"
                  >
                    {downloading ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Baixando...
                      </>
                    ) : (
                      <>
                        <Download className="w-4 h-4 mr-2" />
                        Baixar {selectedIds.size > 0 ? `(${selectedIds.size})` : ""}
                      </>
                    )}
                  </Button>
                </div>

                {/* Transcript list */}
                <div className="space-y-2">
                  {transcripts.map((t) => (
                    <Card
                      key={t.id}
                      className={`border-border cursor-pointer transition-colors hover:bg-muted/50 ${
                        selectedIds.has(t.id)
                          ? "ring-2 ring-primary/50 bg-primary/5"
                          : ""
                      }`}
                      onClick={() => toggleSelect(t.id)}
                    >
                      <CardContent className="py-4">
                        <div className="flex items-start gap-3">
                          <Checkbox
                            checked={selectedIds.has(t.id)}
                            onCheckedChange={() => toggleSelect(t.id)}
                            onClick={(e) => e.stopPropagation()}
                            className="mt-0.5"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <h4 className="font-medium text-foreground truncate">
                                {t.title}
                              </h4>
                            </div>
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <Calendar className="w-3 h-3" />
                                {formatDate(t.date)}
                              </span>
                              {t.durationFormatted && (
                                <span className="flex items-center gap-1">
                                  <Clock className="w-3 h-3" />
                                  {t.durationFormatted}
                                </span>
                              )}
                              {t.client && (
                                <span className="flex items-center gap-1">
                                  <Building2 className="w-3 h-3" />
                                  {t.client}
                                </span>
                              )}
                              {t.participants.length > 0 && (
                                <span className="flex items-center gap-1">
                                  <Users className="w-3 h-3" />
                                  {t.participants.length} participantes
                                </span>
                              )}
                            </div>
                          </div>
                          {selectedIds.has(t.id) && (
                            <CheckCircle2 className="w-5 h-5 text-primary flex-shrink-0" />
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </main>
  )
}
