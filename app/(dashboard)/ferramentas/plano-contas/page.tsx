"use client"

import { useState, useRef } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { MarkdownRenderer } from "@/components/MarkdownRenderer"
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
  Sparkles,
  CheckCircle2,
  Download,
  Copy,
  Edit,
  Check,
  Upload,
  FileSpreadsheet,
  AlertCircle,
  Info,
  RotateCcw,
} from "lucide-react"
import { readExcelFile, getColumnHeaders } from "@/lib/finance/excel-utils"
import { downloadPDF } from "@/lib/pdf-utils"

type Step = "upload" | "configure" | "results"

interface ColumnMapping {
  categoriaFinanceira: string
  fornecedorCliente: string
  cnpjCpf: string
  centroCusto: string
  observacao1: string
  observacao2: string
}

const EMPTY_COLUMNS: ColumnMapping = {
  categoriaFinanceira: "",
  fornecedorCliente: "",
  cnpjCpf: "",
  centroCusto: "",
  observacao1: "",
  observacao2: "",
}

const COLUMN_LABELS: Record<keyof ColumnMapping, { label: string; description: string }> = {
  categoriaFinanceira: {
    label: "Categoria Financeira",
    description: "Coluna com a categoria/classificação dos lançamentos (ex: Aluguel, Folha de Pagamento, Receita de Vendas)",
  },
  fornecedorCliente: {
    label: "Fornecedor / Cliente",
    description: "Coluna com o nome do fornecedor ou cliente de cada lançamento",
  },
  cnpjCpf: {
    label: "CNPJ / CPF",
    description: "Coluna com o documento do fornecedor ou cliente",
  },
  centroCusto: {
    label: "Centro de Custo",
    description: "Coluna com o centro de custo ou departamento",
  },
  observacao1: {
    label: "Observação 1",
    description: "Coluna com observações, histórico ou descrição do lançamento",
  },
  observacao2: {
    label: "Observação 2",
    description: "Segunda coluna de observações, complementos ou detalhes adicionais",
  },
}

const PLACEHOLDER_VALUE = "__none__"

export default function PlanoContasPage() {
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [step, setStep] = useState<Step>("upload")

  // File state
  const [file, setFile] = useState<File | null>(null)
  const [sheetNames, setSheetNames] = useState<string[]>([])
  const [sheets, setSheets] = useState<Record<string, Record<string, unknown>[]>>({})
  const [selectedSheet, setSelectedSheet] = useState("")
  const [columns, setColumns] = useState<string[]>([])

  // Column mapping
  const [columnMapping, setColumnMapping] = useState<ColumnMapping>(EMPTY_COLUMNS)
  const [contexto, setContexto] = useState("")

  // Results
  const [result, setResult] = useState<string | null>(null)
  const [editMode, setEditMode] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (!f) return

    setError(null)

    try {
      const { sheetNames: names, sheets: data } = await readExcelFile(f)
      setFile(f)
      setSheetNames(names)
      setSheets(data)

      if (names.length === 1) {
        setSelectedSheet(names[0])
        setColumns(getColumnHeaders(data, names[0]))
      } else {
        setSelectedSheet("")
        setColumns([])
      }

      setColumnMapping(EMPTY_COLUMNS)
      setStep("configure")
    } catch {
      setError("Erro ao ler o arquivo Excel. Verifique se o formato é válido (.xlsx ou .xls).")
    }
  }

  const handleSheetChange = (sheet: string) => {
    setSelectedSheet(sheet)
    setColumns(getColumnHeaders(sheets, sheet))
    setColumnMapping(EMPTY_COLUMNS)
  }

  const handleColumnChange = (field: keyof ColumnMapping, value: string) => {
    setColumnMapping((prev) => ({
      ...prev,
      [field]: value === PLACEHOLDER_VALUE ? "" : value,
    }))
  }

  const getMappedCount = () => {
    return Object.values(columnMapping).filter(Boolean).length
  }

  const getUnmappedFields = () => {
    return (Object.keys(columnMapping) as (keyof ColumnMapping)[]).filter(
      (key) => !columnMapping[key]
    )
  }

  const handleSubmit = async () => {
    if (!selectedSheet || getMappedCount() === 0) {
      setError("Selecione pelo menos uma coluna para análise.")
      return
    }

    setLoading(true)
    setError(null)
    setResult(null)

    const controller = new AbortController()
    const timeoutId = setTimeout(() => {
      controller.abort(new Error("Timeout: A requisição demorou mais de 5 minutos"))
    }, 300000)

    try {
      const excelData = sheets[selectedSheet]

      const response = await fetch("/api/plano-contas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          excelData,
          columns: columnMapping,
          contexto,
        }),
        signal: controller.signal,
      })

      clearTimeout(timeoutId)

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Erro ao gerar plano de contas")
      }

      setResult(data.resultado)
      setStep("results")
    } catch (err) {
      console.error("Error submitting plano-contas:", err)
      if (err instanceof Error) {
        if (err.name === "AbortError") {
          setError("A requisição demorou muito tempo. Por favor, tente novamente.")
        } else {
          setError(err.message || "Erro ao gerar plano de contas. Tente novamente.")
        }
      } else {
        setError("Erro ao gerar plano de contas. Tente novamente.")
      }
    } finally {
      clearTimeout(timeoutId)
      setLoading(false)
    }
  }

  const handleReset = () => {
    setStep("upload")
    setFile(null)
    setSheetNames([])
    setSheets({})
    setSelectedSheet("")
    setColumns([])
    setColumnMapping(EMPTY_COLUMNS)
    setContexto("")
    setResult(null)
    setError(null)
    setEditMode(false)
    if (fileInputRef.current) fileInputRef.current.value = ""
  }

  const handleCopy = () => {
    if (result) {
      navigator.clipboard.writeText(result)
      alert("Plano de contas copiado para a área de transferência!")
    }
  }

  // Get already used columns for filtering
  const getUsedColumns = (excludeField: keyof ColumnMapping) => {
    return Object.entries(columnMapping)
      .filter(([key, val]) => key !== excludeField && val)
      .map(([, val]) => val)
  }

  return (
    <main className="flex-1 p-8">
      <Button
        variant="ghost"
        onClick={() => router.push("/ferramentas/financas")}
        className="mb-6 text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Voltar para Ferramentas - Finanças
      </Button>

      <div className="max-w-4xl overflow-visible">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-foreground mb-2 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-teal-500/10 dark:bg-teal-500/20 flex items-center justify-center">
              <FileSpreadsheet className="w-5 h-5 text-teal-600 dark:text-teal-400" />
            </div>
            Estruturação de Plano de Contas Gerencial
          </h2>
          <p className="text-muted-foreground">
            Envie a base financeira do cliente e a IA irá analisar os lançamentos, diagnosticar problemas e propor um novo Plano de Contas Gerencial com mapeamento DE-PARA completo
          </p>
        </div>

        {/* STEP 1: Upload */}
        {step === "upload" && (
          <Card className="border-border">
            <CardContent className="pt-6">
              <div className="space-y-6">
                {error && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}

                <div className="space-y-3">
                  <Label className="text-sm font-medium text-foreground">
                    Base Financeira (Excel)
                  </Label>
                  <div className="border-2 border-dashed border-border rounded-lg p-8 text-center hover:border-primary/50 transition-colors">
                    <Upload className="w-10 h-10 mx-auto mb-3 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground mb-3">
                      Arraste ou clique para enviar a planilha com os lançamentos financeiros do cliente
                    </p>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".xlsx,.xls"
                      onChange={handleFileChange}
                      className="block w-full text-sm text-muted-foreground file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-primary file:text-primary-foreground hover:file:bg-primary/90 file:cursor-pointer cursor-pointer"
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Formatos aceitos: .xlsx, .xls — A planilha deve conter os lançamentos financeiros com pelo menos uma coluna de categorias
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* STEP 2: Configure columns */}
        {step === "configure" && (
          <div className="space-y-6">
            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {/* File info */}
            <Card className="border-green-500/20 bg-green-500/5">
              <CardContent className="py-4">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-green-500" />
                  <span className="text-sm font-medium">
                    {file?.name} — {sheets[selectedSheet]?.length || 0} lançamentos encontrados
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* Sheet selection (if multiple) */}
            {sheetNames.length > 1 && (
              <Card className="border-border">
                <CardContent className="pt-6">
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Selecione a aba da planilha</Label>
                    <Select value={selectedSheet} onValueChange={handleSheetChange}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione a aba..." />
                      </SelectTrigger>
                      <SelectContent>
                        {sheetNames.map((name) => (
                          <SelectItem key={name} value={name}>
                            {name} ({sheets[name]?.length || 0} linhas)
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Column mapping */}
            {selectedSheet && columns.length > 0 && (
              <Card className="border-border">
                <CardContent className="pt-6">
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-lg font-semibold text-foreground mb-1">
                        Mapeamento de Colunas
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        Selecione quais colunas da planilha correspondem a cada campo. Você pode selecionar até 5 colunas. Nem todos os campos são obrigatórios.
                      </p>
                    </div>

                    <div className="grid gap-4">
                      {(Object.keys(COLUMN_LABELS) as (keyof ColumnMapping)[]).map((field) => {
                        const used = getUsedColumns(field)
                        const availableColumns = columns.filter((c) => !used.includes(c))
                        return (
                          <div key={field} className="space-y-1.5">
                            <Label className="text-sm font-medium">
                              {COLUMN_LABELS[field].label}
                            </Label>
                            <Select
                              value={columnMapping[field] || PLACEHOLDER_VALUE}
                              onValueChange={(v) => handleColumnChange(field, v)}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Não selecionado" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value={PLACEHOLDER_VALUE}>
                                  — Não selecionado —
                                </SelectItem>
                                {availableColumns.map((col) => (
                                  <SelectItem key={col} value={col}>
                                    {col}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <p className="text-xs text-muted-foreground">
                              {COLUMN_LABELS[field].description}
                            </p>
                          </div>
                        )
                      })}
                    </div>

                    {/* Warning for unmapped columns */}
                    {getUnmappedFields().length > 0 && getMappedCount() > 0 && (
                      <Alert className="border-amber-500/30 bg-amber-500/5">
                        <Info className="h-4 w-4 text-amber-500" />
                        <AlertDescription className="text-amber-700 dark:text-amber-400">
                          <span className="font-medium">Campos não preenchidos:</span>{" "}
                          {getUnmappedFields()
                            .map((f) => COLUMN_LABELS[f].label)
                            .join(", ")}
                          . Para melhores resultados, é ideal preencher o máximo de campos possível. Quanto mais informações, mais preciso será o plano de contas sugerido.
                        </AlertDescription>
                      </Alert>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Context field */}
            {selectedSheet && columns.length > 0 && (
              <Card className="border-border">
                <CardContent className="pt-6">
                  <div className="space-y-3">
                    <div>
                      <Label className="text-sm font-medium text-foreground">
                        Contexto do Cliente
                      </Label>
                      <p className="text-xs text-muted-foreground mt-1">
                        Descreva o contexto do cliente: segmento, porte, modelo de negócio, quantidade de funcionários, faturamento estimado, e qualquer informação relevante para a IA entender o negócio.
                      </p>
                    </div>
                    <Textarea
                      value={contexto}
                      onChange={(e) => setContexto(e.target.value)}
                      placeholder="Ex: Empresa de tecnologia SaaS B2B, ~50 funcionários, faturamento anual de R$ 5M, vende licenças de software de gestão de RH para PMEs. Tem equipe comercial interna e desenvolvedores como custo principal..."
                      rows={5}
                      className="resize-none"
                    />
                    <Alert className="border-blue-500/30 bg-blue-500/5">
                      <Info className="h-4 w-4 text-blue-500" />
                      <AlertDescription className="text-blue-700 dark:text-blue-400">
                        Este campo é essencial para a qualidade do resultado. Quanto mais contexto sobre o modelo de negócio, segmento e porte do cliente, melhor a IA conseguirá separar custos de despesas e adaptar o plano de contas à realidade da empresa.
                      </AlertDescription>
                    </Alert>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Actions */}
            {selectedSheet && columns.length > 0 && (
              <div className="flex gap-3">
                <Button
                  onClick={handleSubmit}
                  disabled={loading || getMappedCount() === 0}
                  className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Gerando Plano de Contas... (pode levar alguns minutos)
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 mr-2" />
                      Gerar Plano de Contas ({getMappedCount()} {getMappedCount() === 1 ? "coluna selecionada" : "colunas selecionadas"})
                    </>
                  )}
                </Button>
                <Button variant="outline" onClick={handleReset} disabled={loading}>
                  <RotateCcw className="w-4 h-4 mr-2" />
                  Recomeçar
                </Button>
              </div>
            )}
          </div>
        )}

        {/* STEP 3: Results */}
        {step === "results" && result && (
          <div className="space-y-4">
            <Card className="border-green-500 bg-green-500/10 dark:border-green-600 dark:bg-green-600/20">
              <CardContent className="pt-6">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-semibold text-green-700 dark:text-green-300 mb-1">
                      Plano de Contas Gerado com Sucesso!
                    </h3>
                    <p className="text-sm text-green-600 dark:text-green-400">
                      O novo Plano de Contas Gerencial foi gerado a partir de{" "}
                      <span className="font-medium">{sheets[selectedSheet]?.length || 0}</span>{" "}
                      lançamentos analisados.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border overflow-visible">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-foreground">Resultado da Análise</h3>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => setEditMode(!editMode)}>
                      <Edit className="w-4 h-4 mr-2" />
                      {editMode ? "Visualizar" : "Editar"}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={async () => {
                        await downloadPDF(
                          result || "",
                          `Plano-de-Contas-${file?.name?.replace(/\.[^.]+$/, "") || "cliente"}.pdf`
                        )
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
                      <Button
                        onClick={() => setEditMode(false)}
                        className="bg-primary hover:bg-primary/90 text-primary-foreground"
                      >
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
              <Button
                onClick={handleReset}
                className="bg-primary hover:bg-primary/90 text-primary-foreground"
              >
                <Sparkles className="w-4 h-4 mr-2" />
                Nova Análise
              </Button>
              <Button
                variant="outline"
                onClick={() => router.push("/ferramentas/financas")}
              >
                Voltar para Ferramentas
              </Button>
            </div>
          </div>
        )}
      </div>
    </main>
  )
}
