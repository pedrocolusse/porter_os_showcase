"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { MarkdownRenderer } from "@/components/MarkdownRenderer"
import { AnaliseMercadoForm } from "@/types"
import { extractPdfText, downloadPDF, initializePdfJs } from "@/lib/pdf-utils"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  ArrowLeft,
  Loader2,
  Sparkles,
  CheckCircle2,
  Download,
  Copy,
  Edit,
  Check,
  Search,
  Building2,
  MapPin,
  Target,
  Package,
  AlertCircle,
} from "lucide-react"

export default function AnaliseMercadoPage() {
  const router = useRouter()
  const [form, setForm] = useState<AnaliseMercadoForm>({
    setor: "",
    nicho: "",
    modelo: "",
    produtoPrincipal: "",
    publicoAlvo: "",
    geografia: "",
    descricaoAdicional: "",
    concorrentesDiretos: "",
    concorrentesIndiretos: "",
  })
  const [pdfFile, setPdfFile] = useState<File | null>(null)
  const [result, setResult] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [editMode, setEditMode] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const cleanup = initializePdfJs()
    return cleanup
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setResult(null)
    setError(null)

    const controller = new AbortController()
    const timeoutId = setTimeout(() => {
      controller.abort(new Error("Timeout: A requisição demorou mais de 5 minutos"))
    }, 300000) // 5 minute timeout (Vercel Hobby plan limit)

    try {
      const formData = new FormData()
      formData.append("setor", form.setor)
      formData.append("nicho", form.nicho)
      formData.append("modelo", form.modelo)
      formData.append("produtoPrincipal", form.produtoPrincipal)
      formData.append("publicoAlvo", form.publicoAlvo)
      formData.append("geografia", form.geografia)
      formData.append("descricaoAdicional", form.descricaoAdicional)
      formData.append("concorrentesDiretos", form.concorrentesDiretos)
      formData.append("concorrentesIndiretos", form.concorrentesIndiretos)

      if (pdfFile) {
        try {
          const pdfText = await extractPdfText(pdfFile)
          formData.append("pdfContent", pdfText)
        } catch (pdfError) {
          console.error("Error extracting PDF text:", pdfError)
        }
      }

      const response = await fetch("/api/analise-mercado", {
        method: "POST",
        body: formData,
        signal: controller.signal,
      })

      clearTimeout(timeoutId)

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Erro ao gerar análise")
      }

      setResult(data.analise)
    } catch (err) {
      console.error("Error submitting analise-mercado:", err)
      if (err instanceof Error) {
        if (err.name === "AbortError") {
          setError("A requisição demorou muito tempo. Por favor, tente novamente.")
        } else {
          setError(err.message || "Erro ao gerar análise de mercado. Tente novamente.")
        }
      } else {
        setError("Erro ao gerar análise de mercado. Tente novamente.")
      }
    } finally {
      clearTimeout(timeoutId)
      setLoading(false)
    }
  }

  const handleReset = () => {
    setForm({
      setor: "",
      nicho: "",
      modelo: "",
      produtoPrincipal: "",
      publicoAlvo: "",
      geografia: "",
      descricaoAdicional: "",
      concorrentesDiretos: "",
      concorrentesIndiretos: "",
    })
    setPdfFile(null)
    setResult(null)
    setError(null)
  }

  const handleCopy = () => {
    if (result) {
      navigator.clipboard.writeText(result)
      alert("Análise copiada para a área de transferência!")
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
              <div className="w-10 h-10 rounded-lg bg-rose-500/10 dark:bg-rose-500/20 flex items-center justify-center">
                <Search className="w-5 h-5 text-rose-600 dark:text-rose-400" />
              </div>
              Pesquisa de Mercado Empresarial
            </h2>
            <p className="text-muted-foreground">
              Preencha os dados da empresa para gerar uma pesquisa completa de mercado com análise competitiva, sizing e oportunidades
            </p>
          </div>

          {!result ? (
            <Card className="border-border">
              <CardContent className="pt-6">
                <form onSubmit={handleSubmit} className="space-y-6">
                  {error && (
                    <Alert variant="destructive">
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription>{error}</AlertDescription>
                    </Alert>
                  )}

                  <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="setor" className="text-sm font-medium text-foreground">
                        Setor *
                      </Label>
                      <div className="relative">
                        <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                          id="setor"
                          required
                          placeholder="Ex: Tecnologia, Educação, Saúde"
                          value={form.setor}
                          onChange={(e) => setForm({ ...form, setor: e.target.value })}
                          className="pl-10"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="nicho" className="text-sm font-medium text-foreground">
                        Nicho *
                      </Label>
                      <Input
                        id="nicho"
                        required
                        placeholder="Ex: SaaS B2B, E-learning corporativo"
                        value={form.nicho}
                        onChange={(e) => setForm({ ...form, nicho: e.target.value })}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="modelo" className="text-sm font-medium text-foreground">
                        Modelo de Negócio *
                      </Label>
                      <Input
                        id="modelo"
                        required
                        placeholder="Ex: Assinatura, Marketplace, Freemium"
                        value={form.modelo}
                        onChange={(e) => setForm({ ...form, modelo: e.target.value })}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="produtoPrincipal" className="text-sm font-medium text-foreground">
                        Produto Principal *
                      </Label>
                      <div className="relative">
                        <Package className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                          id="produtoPrincipal"
                          required
                          placeholder="Ex: Plataforma de gestão de RH"
                          value={form.produtoPrincipal}
                          onChange={(e) => setForm({ ...form, produtoPrincipal: e.target.value })}
                          className="pl-10"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="publicoAlvo" className="text-sm font-medium text-foreground">
                        Público-Alvo *
                      </Label>
                      <div className="relative">
                        <Target className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                          id="publicoAlvo"
                          required
                          placeholder="Ex: PMEs com 50-200 funcionários"
                          value={form.publicoAlvo}
                          onChange={(e) => setForm({ ...form, publicoAlvo: e.target.value })}
                          className="pl-10"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="geografia" className="text-sm font-medium text-foreground">
                        Geografia *
                      </Label>
                      <div className="relative">
                        <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                          id="geografia"
                          required
                          placeholder="Ex: Brasil, São Paulo, América Latina"
                          value={form.geografia}
                          onChange={(e) => setForm({ ...form, geografia: e.target.value })}
                          className="pl-10"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="descricaoAdicional" className="text-sm font-medium text-foreground">
                      Descrição Adicional da Empresa
                    </Label>
                    <Textarea
                      id="descricaoAdicional"
                      placeholder="Informe o nome da empresa, website e outras informações importantes que possam enriquecer a análise"
                      rows={4}
                      value={form.descricaoAdicional}
                      onChange={(e) => setForm({ ...form, descricaoAdicional: e.target.value })}
                      className="resize-none"
                    />
                    <p className="text-xs text-muted-foreground">
                      Ex: Nome da empresa, URL do site, diferenciais, histórico, ou qualquer informação relevante
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="concorrentesDiretos" className="text-sm font-medium text-foreground">
                      Concorrentes Diretos
                    </Label>
                    <Textarea
                      id="concorrentesDiretos"
                      placeholder="Liste os principais concorrentes diretos que você conhece, separados por vírgula"
                      rows={2}
                      value={form.concorrentesDiretos}
                      onChange={(e) => setForm({ ...form, concorrentesDiretos: e.target.value })}
                      className="resize-none"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="concorrentesIndiretos" className="text-sm font-medium text-foreground">
                      Concorrentes Indiretos
                    </Label>
                    <Textarea
                      id="concorrentesIndiretos"
                      placeholder="Liste concorrentes indiretos ou substitutos, separados por vírgula"
                      rows={2}
                      value={form.concorrentesIndiretos}
                      onChange={(e) => setForm({ ...form, concorrentesIndiretos: e.target.value })}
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
                      Faça upload de um PDF com documentos relevantes para enriquecer a análise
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
                          Gerando Pesquisa...
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4 mr-2" />
                          Gerar Pesquisa de Mercado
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
            <div className="space-y-4">
              <Card className="border-green-500 bg-green-500/10 dark:border-green-600 dark:bg-green-600/20">
                <CardContent className="pt-6">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <h3 className="font-semibold text-green-700 dark:text-green-300 mb-1">Pesquisa Gerada com Sucesso!</h3>
                      <p className="text-sm text-green-600 dark:text-green-400">
                        A pesquisa de mercado para o setor <span className="font-medium">{form.setor}</span> foi gerada.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-border overflow-visible">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold text-foreground">Resultado da Pesquisa</h3>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => setEditMode(!editMode)}>
                        <Edit className="w-4 h-4 mr-2" />
                        {editMode ? "Visualizar" : "Editar"}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={async () => {
                          await downloadPDF(result || "", `Pesquisa-Mercado-${form.nicho}.pdf`)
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
                  Nova Pesquisa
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
