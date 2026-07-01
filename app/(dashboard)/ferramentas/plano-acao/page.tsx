"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { MarkdownRenderer } from "@/components/MarkdownRenderer"
import { PlanoAcaoForm } from "@/types"
import { extractPdfText, downloadPDF, initializePdfJs } from "@/lib/pdf-utils"
import {
  ArrowLeft,
  Loader2,
  Sparkles,
  CheckCircle2,
  Download,
  Copy,
  Edit,
  Check,
  ClipboardList,
  Building2,
  Calendar,
} from "lucide-react"

export default function PlanoAcaoPage() {
  const router = useRouter()
  const [form, setForm] = useState<PlanoAcaoForm>({
    nomeEmpresa: "",
    contexto: "",
    problema: "",
    objetivos: "",
    prazo: "",
  })
  const [pdfFile, setPdfFile] = useState<File | null>(null)
  const [result, setResult] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [editMode, setEditMode] = useState(false)

  useEffect(() => {
    const cleanup = initializePdfJs()
    return cleanup
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setResult(null)

    try {
      const formData = new FormData()
      formData.append("nomeEmpresa", form.nomeEmpresa)
      formData.append("contexto", form.contexto)
      formData.append("problema", form.problema)
      formData.append("objetivos", form.objetivos)
      formData.append("prazo", form.prazo)

      if (pdfFile) {
        try {
          const pdfText = await extractPdfText(pdfFile)
          formData.append("pdfContent", pdfText)
        } catch (error) {
          console.error("Error extracting PDF text:", error)
        }
      }

      const response = await fetch("/api/plano-acao", {
        method: "POST",
        body: formData,
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Erro ao gerar plano")
      }

      setResult(data.plano)
    } catch (error) {
      console.error("Error submitting plano-acao:", error)
      alert("Erro ao gerar plano de ação. Tente novamente.")
    } finally {
      setLoading(false)
    }
  }

  const handleReset = () => {
    setForm({
      nomeEmpresa: "",
      contexto: "",
      problema: "",
      objetivos: "",
      prazo: "",
    })
    setPdfFile(null)
    setResult(null)
  }

  const handleCopy = () => {
    if (result) {
      navigator.clipboard.writeText(result)
      alert("Plano copiado para a área de transferência!")
    }
  }

  return (
    <main className="flex-1 p-8">
        <Button variant="ghost" onClick={() => router.push("/ferramentas")} className="mb-6 text-muted-foreground hover:text-foreground">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Voltar para Ferramentas
        </Button>

        <div className="max-w-4xl overflow-visible">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-foreground mb-2 flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-teal-500/10 dark:bg-teal-500/20 flex items-center justify-center">
                <ClipboardList className="w-5 h-5 text-teal-600 dark:text-teal-400" />
              </div>
              Plano de Ação com IA
            </h2>
            <p className="text-muted-foreground">
              Descreva o problema do cliente para gerar um plano de ação detalhado e executável
            </p>
          </div>

          {!result ? (
            <Card className="border-border">
              <CardContent className="pt-6">
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="nomeEmpresa" className="text-sm font-medium text-foreground">
                        Nome da Empresa/Cliente *
                      </Label>
                      <div className="relative">
                        <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                          id="nomeEmpresa"
                          required
                          placeholder="Ex: Indústria ABC"
                          value={form.nomeEmpresa}
                          onChange={(e) => setForm({ ...form, nomeEmpresa: e.target.value })}
                          className="pl-10"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="prazo" className="text-sm font-medium text-foreground">
                        Prazo Desejado
                      </Label>
                      <div className="relative">
                        <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                          id="prazo"
                          placeholder="Ex: 3 meses, 6 semanas"
                          value={form.prazo}
                          onChange={(e) => setForm({ ...form, prazo: e.target.value })}
                          className="pl-10"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="contexto" className="text-sm font-medium text-foreground">
                      Contexto do Cliente
                    </Label>
                    <Textarea
                      id="contexto"
                      placeholder="Descreva o contexto: setor de atuação, tamanho da empresa, situação atual, etc."
                      rows={3}
                      value={form.contexto}
                      onChange={(e) => setForm({ ...form, contexto: e.target.value })}
                      className="resize-none"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="problema" className="text-sm font-medium text-foreground">
                      Problema a Resolver *
                    </Label>
                    <Textarea
                      id="problema"
                      required
                      placeholder="Descreva detalhadamente o problema que precisa ser resolvido. Seja específico sobre sintomas, impactos e desafios."
                      rows={4}
                      value={form.problema}
                      onChange={(e) => setForm({ ...form, problema: e.target.value })}
                      className="resize-none"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="objetivos" className="text-sm font-medium text-foreground">
                      Objetivos Esperados
                    </Label>
                    <Textarea
                      id="objetivos"
                      placeholder="Quais os resultados esperados? O que deve ser alcançado ao resolver este problema?"
                      rows={3}
                      value={form.objetivos}
                      onChange={(e) => setForm({ ...form, objetivos: e.target.value })}
                      className="resize-none"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="pdfFile" className="text-sm font-medium text-foreground">
                      Documento PDF (Opcional)
                    </Label>
                    <div className="flex items-center gap-3">
                      <Input
                        id="pdfFile"
                        type="file"
                        accept=".pdf"
                        onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
                        className="flex-1"
                      />
                      {pdfFile && (
                        <span className="text-xs text-muted-foreground whitespace-nowrap">
                          ✓ {pdfFile.name}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Faça upload de um PDF com documentos relevantes para enriquecer o plano
                    </p>
                  </div>

                  <div className="flex gap-3 pt-4">
                    <Button
                      type="submit"
                      disabled={loading}
                      className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Gerando Plano...
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4 mr-2" />
                          Gerar Plano de Ação
                        </>
                      )}
                    </Button>
                    <Button type="button" variant="outline" onClick={handleReset} disabled={loading}>
                      Cancelar
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4 overflow-visible">
              <Card className="border-green-500 bg-green-500/10 dark:border-green-600 dark:bg-green-600/20 overflow-visible">
                <CardContent className="pt-6">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <h3 className="font-semibold text-green-700 dark:text-green-300 mb-1">Plano de Ação Gerado com Sucesso!</h3>
                      <p className="text-sm text-green-600 dark:text-green-400">
                        O plano de ação para <span className="font-medium">{form.nomeEmpresa}</span> foi criado.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-border overflow-visible">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold text-foreground">Plano de Ação Detalhado</h3>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => setEditMode(!editMode)}>
                        <Edit className="w-4 h-4 mr-2" />
                        {editMode ? "Visualizar" : "Editar"}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={async () => {
                          await downloadPDF(result || "", `Plano-Acao-${form.nomeEmpresa}.pdf`)
                        }}
                      >
                        <Download className="w-4 h-4 mr-2" />
                        PDF
                      </Button>
                      <Button variant="outline" size="sm" onClick={handleCopy}>
                        <Copy className="w-4 h-4 mr-2" />
                        Copiar
                      </Button>
                    </div>
                  </div>

                  {editMode ? (
                    <div className="space-y-3">
                      <Textarea
                        value={result || ""}
                        onChange={(e) => setResult(e.target.value)}
                        className="min-h-96 font-mono text-sm w-full"
                        placeholder="Edite o conteúdo aqui..."
                      />
                      <div className="flex gap-2">
                        <Button onClick={() => setEditMode(false)} className="bg-primary hover:bg-primary/90 text-primary-foreground">
                          <Check className="w-4 h-4 mr-2" />
                          Salvar Alterações
                        </Button>
                        <Button variant="outline" onClick={() => setEditMode(false)}>
                          Cancelar
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <MarkdownRenderer content={result} />
                  )}
                </CardContent>
              </Card>

              <div className="flex gap-3">
                <Button onClick={handleReset} className="bg-primary hover:bg-primary/90 text-primary-foreground">
                  <Sparkles className="w-4 h-4 mr-2" />
                  Novo Plano
                </Button>
                <Button variant="outline" onClick={() => router.push("/ferramentas")}>
                  Voltar para Ferramentas
                </Button>
              </div>
            </div>
          )}
        </div>
      </main>
  )
}
