"use client"

import { useState, useEffect, useRef } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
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
  BookOpen,
  RefreshCw,
  Pencil,
  Download,
  ChevronDown,
  Sparkles,
  Save,
  X,
} from "lucide-react"
import { toast } from "sonner"
import { MarkdownRenderer } from "@/components/MarkdownRenderer"
import type { Client, ClientDossier } from "@/types"

interface DossierSectionProps {
  client: Client
  dossier: ClientDossier | null
  onDossierChange: (dossier: ClientDossier | null) => void
}

export function DossierSection({
  client,
  dossier,
  onDossierChange,
}: DossierSectionProps) {
  const [expanded, setExpanded] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [editing, setEditing] = useState(false)
  const [editContent, setEditContent] = useState("")
  const [saving, setSaving] = useState(false)
  const [showGenerateDialog, setShowGenerateDialog] = useState(false)
  const [customInput, setCustomInput] = useState("")
  const [generateMode, setGenerateMode] = useState<"create" | "update">("create")
  const pollRef = useRef<NodeJS.Timeout | null>(null)

  // Poll for generation completion — only when user initiated generation this session
  useEffect(() => {
    if (!generating) return

    pollRef.current = setInterval(async () => {
      try {
        const res = await fetch(`/api/clientes/dossier?client_id=${client.id}`)
        const data = await res.json()
        if (data.dossier && data.dossier.generation_status !== "generating") {
          setGenerating(false)
          onDossierChange(data.dossier)
          if (data.dossier.generation_status === "completed") {
            toast.success("Dossiê gerado com sucesso!")
          } else {
            toast.error("Falha na geração do dossiê.")
          }
        }
      } catch {
        // Ignore polling errors
      }
    }, 5000)

    return () => {
      if (pollRef.current) {
        clearInterval(pollRef.current)
        pollRef.current = null
      }
    }
  }, [generating, client.id])

  const handleGenerate = async () => {
    setShowGenerateDialog(false)
    setGenerating(true)

    try {
      const res = await fetch("/api/clientes/dossier/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client_id: client.id,
          custom_input: customInput.trim() || undefined,
          mode: generateMode,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        toast.error(data.error || "Erro ao gerar dossiê")
        setGenerating(false)
        return
      }

      onDossierChange(data.dossier)
      setGenerating(false)
      toast.success(
        generateMode === "create"
          ? "Dossiê criado com sucesso!"
          : "Dossiê atualizado com sucesso!"
      )
    } catch (error) {
      console.error("Error generating dossier:", error)
      toast.error("Erro ao gerar dossiê. Tente novamente.")
      setGenerating(false)
    }

    setCustomInput("")
  }

  const handleSaveEdit = async () => {
    if (!dossier) return
    setSaving(true)

    try {
      const res = await fetch("/api/clientes/dossier", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: dossier.id, content: editContent }),
      })

      const data = await res.json()

      if (!res.ok) {
        toast.error(data.error || "Erro ao salvar dossiê")
        setSaving(false)
        return
      }

      onDossierChange(data.dossier)
      setEditing(false)
      toast.success("Dossiê salvo com sucesso!")
    } catch {
      toast.error("Erro ao salvar dossiê")
    } finally {
      setSaving(false)
    }
  }

  const handleStartEdit = () => {
    if (!dossier) return
    setEditContent(dossier.content)
    setEditing(true)
  }

  const handleCancelEdit = () => {
    setEditing(false)
    setEditContent("")
  }

  const handleDownloadPDF = async () => {
    if (!dossier) return
    try {
      const { generateDossierPDF } = await import("@/lib/markdown-to-pdf")
      await generateDossierPDF(dossier.content, `Dossiê - ${client.company_name}`)
      toast.success("PDF baixado com sucesso!")
    } catch (error) {
      console.error("Error generating PDF:", error)
      toast.error("Erro ao gerar PDF. Tente novamente.")
    }
  }

  const openCreateDialog = () => {
    setGenerateMode("create")
    setCustomInput("")
    setShowGenerateDialog(true)
  }

  const openUpdateDialog = () => {
    setGenerateMode("update")
    setCustomInput("")
    setShowGenerateDialog(true)
  }

  const isGenerating = generating
  const hasCompletedDossier = dossier && dossier.generation_status === "completed" && dossier.content

  return (
    <div className="mb-6">
      {/* Section Header */}
      <div
        className="flex items-center gap-2 mb-4 cursor-pointer select-none"
        onClick={() => setExpanded(!expanded)}
      >
        <ChevronDown
          className={`w-5 h-5 text-muted-foreground transition-transform duration-200 ${
            expanded ? "rotate-0" : "-rotate-90"
          }`}
        />
        {/* <BookOpen className="w-5 h-5 text-primary" /> */}
        <h3 className="text-lg font-semibold">Dossiê do Cliente</h3>
        {dossier && dossier.generation_status === "completed" && (
          <Badge variant="secondary">v{dossier.version}</Badge>
        )}
      </div>

      {/* Collapsible Content */}
      <div
        className="grid transition-[grid-template-rows] duration-300 ease-in-out"
        style={{ gridTemplateRows: expanded ? "1fr" : "0fr" }}
      >
        <div className="overflow-hidden">
          {/* State: Generating */}
          {isGenerating && (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-16">
                <Loader2 className="w-10 h-10 animate-spin text-primary mb-4" />
                <h3 className="text-lg font-medium text-foreground mb-2">
                  Gerando dossiê...
                </h3>
                <p className="text-sm text-muted-foreground text-center max-w-md">
                  O agente está analisando todos os documentos e transcrições do cliente.
                  Isso pode levar alguns minutos.
                </p>
              </CardContent>
            </Card>
          )}

          {/* State: No dossier yet */}
          {!isGenerating && !hasCompletedDossier && (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center py-12">
                <div className="p-4 rounded-full bg-primary/10 mb-4">
                  <Sparkles className="w-8 h-8 text-primary" />
                </div>
                <h3 className="text-lg font-medium text-foreground mb-2">
                  Nenhum dossiê criado
                </h3>
                <p className="text-sm text-muted-foreground text-center max-w-md mb-6">
                  Crie o dossiê do cliente utilizando IA para sintetizar todos os documentos
                  e transcrições de reuniões em um documento completo.
                </p>
                <Button onClick={openCreateDialog}>
                  <Sparkles className="w-4 h-4 mr-2" />
                  Criar Dossiê
                </Button>
              </CardContent>
            </Card>
          )}

          {/* State: Has dossier */}
          {!isGenerating && hasCompletedDossier && (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <div className="flex items-center gap-2">
                    <CardTitle className="text-base">Dossiê do Cliente</CardTitle>
                    <Badge variant="secondary">v{dossier.version}</Badge>
                    <span className="text-xs text-muted-foreground">
                      Atualizado em{" "}
                      {new Date(dossier.updated_at).toLocaleDateString("pt-BR", {
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {editing ? (
                      <>
                        <Button
                          size="sm"
                          onClick={handleSaveEdit}
                          disabled={saving}
                        >
                          {saving ? (
                            <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                          ) : (
                            <Save className="w-4 h-4 mr-1" />
                          )}
                          Salvar
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={handleCancelEdit}
                          disabled={saving}
                        >
                          <X className="w-4 h-4 mr-1" />
                          Cancelar
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={openUpdateDialog}
                        >
                          <RefreshCw className="w-4 h-4 mr-1" />
                          Atualizar
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={handleStartEdit}
                        >
                          <Pencil className="w-4 h-4 mr-1" />
                          Editar
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={handleDownloadPDF}
                        >
                          <Download className="w-4 h-4 mr-1" />
                          PDF
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {editing ? (
                  <Textarea
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                    className="min-h-[500px] font-mono text-sm resize-y"
                    disabled={saving}
                  />
                ) : (
                  <div className="max-h-[800px] overflow-y-auto pr-2">
                    <MarkdownRenderer content={dossier.content} />
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Generate Dialog */}
      <Dialog open={showGenerateDialog} onOpenChange={setShowGenerateDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {generateMode === "create"
                ? "Criar Dossiê do Cliente"
                : "Atualizar Dossiê do Cliente"}
            </DialogTitle>
            <DialogDescription>
              {generateMode === "create"
                ? "O agente irá analisar todos os documentos e transcrições para gerar o dossiê."
                : "O agente irá reanalisar todos os documentos e transcrições, atualizando o dossiê existente com as novas informações."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 mt-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">
                Contexto adicional (opcional)
              </label>
              <Textarea
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                placeholder="Insira informações adicionais, instruções ou contexto para o agente considerar na geração do dossiê..."
                rows={4}
              />
              <p className="text-xs text-muted-foreground">
                Use este campo para adicionar contexto que não está nos documentos ou transcrições.
              </p>
            </div>

            <div className="flex gap-3 pt-2">
              <Button onClick={handleGenerate}>
                <Sparkles className="w-4 h-4 mr-2" />
                {generateMode === "create" ? "Gerar Dossiê" : "Atualizar Dossiê"}
              </Button>
              <Button
                variant="outline"
                onClick={() => setShowGenerateDialog(false)}
              >
                Cancelar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
