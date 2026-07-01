"use client"

import { useState, useRef, useMemo } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import {
  ArrowLeft,
  Loader2,
  BarChart3,
  Upload,
  RotateCcw,
  CheckCircle2,
} from "lucide-react"
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts"
import { readExcelFile, getColumnHeaders } from "@/lib/finance/excel-utils"
import {
  computeCohortAnalysis,
  RetentionMatrix,
  CohortPeriodConfig,
} from "@/lib/finance/cohort-engine"

const COHORT_COLORS = [
  "#ef4444", "#f97316", "#eab308", "#22c55e", "#14b8a6",
  "#3b82f6", "#6366f1", "#a855f7", "#ec4899", "#f43f5e",
  "#84cc16", "#06b6d4", "#8b5cf6", "#d946ef", "#0ea5e9",
  "#10b981", "#f59e0b", "#64748b", "#dc2626", "#059669",
]

function getRetentionColor(value: number): string {
  if (value <= 25) {
    const r = 239
    const g = Math.round(68 + (value / 25) * 100)
    const b = 68
    return `rgb(${r}, ${g}, ${b})`
  } else if (value <= 50) {
    const ratio = (value - 25) / 25
    const r = Math.round(239 - ratio * 30)
    const g = Math.round(168 + ratio * 30)
    const b = Math.round(68 - ratio * 60)
    return `rgb(${r}, ${g}, ${b})`
  } else if (value <= 75) {
    const ratio = (value - 50) / 25
    const r = Math.round(209 - ratio * 100)
    const g = Math.round(198 - ratio * 10)
    const b = Math.round(8 + ratio * 40)
    return `rgb(${r}, ${g}, ${b})`
  } else {
    const ratio = (value - 75) / 25
    const r = Math.round(109 - ratio * 75)
    const g = Math.round(188 + ratio * 9)
    const b = Math.round(48 + ratio * 46)
    return `rgb(${r}, ${g}, ${b})`
  }
}

export default function AnaliseCohortPage() {
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [file, setFile] = useState<File | null>(null)
  const [sheetNames, setSheetNames] = useState<string[]>([])
  const [sheets, setSheets] = useState<Record<string, Record<string, unknown>[]>>({})
  const [selectedSheet, setSelectedSheet] = useState<string>("")
  const [columns, setColumns] = useState<string[]>([])
  const [dateCol, setDateCol] = useState("")
  const [clientCol, setClientCol] = useState("")
  const [valueCol, setValueCol] = useState("")
  const [period, setPeriod] = useState<CohortPeriodConfig["period"]>("yearly")
  const [retentionData, setRetentionData] = useState<RetentionMatrix | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (!f) return
    setFile(f)
    setError(null)
    setRetentionData(null)

    try {
      const { sheetNames: names, sheets: s } = await readExcelFile(f)
      setSheetNames(names)
      setSheets(s)
      if (names.length > 0) {
        setSelectedSheet(names[0])
        setColumns(getColumnHeaders(s, names[0]))
      }
    } catch (err) {
      setError(`Erro ao ler arquivo: ${err instanceof Error ? err.message : String(err)}`)
    }
  }

  const handleSheetChange = (sheet: string) => {
    setSelectedSheet(sheet)
    setColumns(getColumnHeaders(sheets, sheet))
    setDateCol("")
    setClientCol("")
    setValueCol("")
    setRetentionData(null)
  }

  const handleCompute = () => {
    if (!dateCol || !clientCol || !valueCol) {
      setError("Selecione todas as colunas necessarias.")
      return
    }
    setLoading(true)
    setError(null)

    setTimeout(() => {
      try {
        const data = sheets[selectedSheet]
        const result = computeCohortAnalysis(data, dateCol, clientCol, valueCol, { period })
        if (result.cohorts.length === 0) {
          setError("Nenhum dado valido encontrado. Verifique se as colunas selecionadas estao corretas.")
          setLoading(false)
          return
        }
        setRetentionData(result)
      } catch (err) {
        setError(`Erro no processamento: ${err instanceof Error ? err.message : String(err)}`)
      } finally {
        setLoading(false)
      }
    }, 50)
  }

  const handleReset = () => {
    setFile(null)
    setSheetNames([])
    setSheets({})
    setSelectedSheet("")
    setColumns([])
    setDateCol("")
    setClientCol("")
    setValueCol("")
    setRetentionData(null)
    setError(null)
    if (fileInputRef.current) fileInputRef.current.value = ""
  }

  const periodLabel = period === "monthly" ? "Mensal" : period === "quarterly" ? "Trimestral" : "Anual"

  return (
    <main className="flex-1 p-8 mx-right-auto">
      <Button
        variant="ghost"
        onClick={() => router.push("/ferramentas/financas")}
        className="mb-6 text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Voltar para Ferramentas - Financas
      </Button>

      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 rounded-lg bg-orange-500/10">
          <BarChart3 className="w-6 h-6 text-orange-500" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Analise de Cohort</h1>
          <p className="text-muted-foreground">
            Analise retencao de clientes e receita recorrente por coortes
          </p>
        </div>
      </div>

      <div className="space-y-4">
        {/* Configuration */}
        <Card>
          <CardHeader>
            <CardTitle>Upload e Configuracao</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Arquivo Excel (.xlsx)</Label>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls"
                onChange={handleFileChange}
                className="block w-full text-sm text-muted-foreground file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-primary-foreground hover:file:bg-primary/90 file:cursor-pointer"
              />
            </div>

            {sheetNames.length > 1 && (
              <div className="space-y-2">
                <Label>Aba</Label>
                <Select value={selectedSheet} onValueChange={handleSheetChange}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {sheetNames.map((n) => <SelectItem key={n} value={n}>{n}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            )}

            {columns.length > 0 && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="space-y-2">
                  <Label>Coluna de Data</Label>
                  <Select value={dateCol} onValueChange={(v) => { setDateCol(v); setRetentionData(null) }}>
                    <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                    <SelectContent>
                      {columns.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Coluna de Cliente</Label>
                  <Select value={clientCol} onValueChange={(v) => { setClientCol(v); setRetentionData(null) }}>
                    <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                    <SelectContent>
                      {columns.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Coluna de Valor</Label>
                  <Select value={valueCol} onValueChange={(v) => { setValueCol(v); setRetentionData(null) }}>
                    <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                    <SelectContent>
                      {columns.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Periodo</Label>
                  <Select value={period} onValueChange={(v) => { setPeriod(v as CohortPeriodConfig["period"]); setRetentionData(null) }}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="monthly">Mensal</SelectItem>
                      <SelectItem value="quarterly">Trimestral</SelectItem>
                      <SelectItem value="yearly">Anual</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}

            {error && (
              <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
                {error}
              </div>
            )}

            <Button
              onClick={handleCompute}
              disabled={!dateCol || !clientCol || !valueCol || loading}
              className="w-full"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Processando...
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4 mr-2" />
                  Gerar Analise de Cohort
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Results */}
        {retentionData && (
          <>
            <Card className="border-orange-500/20 bg-orange-500/5">
              <CardContent className="py-4">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle2 className="w-5 h-5 text-orange-500" />
                  <span className="font-semibold text-foreground">
                    Analise de Cohort - {periodLabel}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">
                  {retentionData.cohorts.length} coortes identificadas,{" "}
                  {retentionData.cohortSizes.reduce((a, b) => a + b, 0)} clientes no total
                </p>
              </CardContent>
            </Card>

            <Tabs defaultValue="retencao">
              <TabsList className="w-full grid grid-cols-2">
                <TabsTrigger value="retencao">Heatmap de Retencao</TabsTrigger>
                <TabsTrigger value="receita">Receita Recorrente Cumulativa</TabsTrigger>
              </TabsList>

              <TabsContent value="retencao">
                <Card>
                  <CardContent className="p-4">
                    <CohortHeatmap data={retentionData} />
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="receita">
                <Card>
                  <CardContent className="p-4">
                    <RevenueChart data={retentionData} />
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>

            <Button variant="outline" onClick={handleReset} className="w-full">
              <RotateCcw className="w-4 h-4 mr-2" />
              Nova Analise
            </Button>
          </>
        )}
      </div>
    </main>
  )
}

function CohortHeatmap({ data }: { data: RetentionMatrix }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm border-collapse">
        <thead>
          <tr>
            <th className="p-2 text-left font-medium text-muted-foreground border-b sticky left-0 bg-background z-10">
              Cohort
            </th>
            <th className="p-2 text-center font-medium text-muted-foreground border-b">
              Tamanho
            </th>
            {Array.from({ length: data.maxPeriods }, (_, i) => (
              <th key={i} className="p-2 text-center font-medium text-muted-foreground border-b min-w-[60px]">
                {i}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.cohorts.map((cohort, rowIdx) => (
            <tr key={cohort}>
              <td className="p-2 font-medium whitespace-nowrap border-b sticky left-0 bg-background z-10">
                {cohort}
              </td>
              <td className="p-2 text-center font-medium border-b bg-muted/50">
                {data.cohortSizes[rowIdx]}
              </td>
              {Array.from({ length: data.maxPeriods }, (_, colIdx) => {
                const value = data.matrix[rowIdx]?.[colIdx]
                if (value === undefined || value === null) {
                  return <td key={colIdx} className="p-2 border-b" />
                }
                return (
                  <td
                    key={colIdx}
                    className="p-2 text-center text-xs font-medium border-b"
                    style={{
                      backgroundColor: getRetentionColor(value),
                      color: value > 50 ? "white" : value > 25 ? "#1a1a1a" : "white",
                    }}
                    title={`Cohort: ${cohort} | Periodo: ${colIdx} | Retencao: ${value.toFixed(1)}% | Clientes: ${data.clientCounts[rowIdx]?.[colIdx] ?? 0}`}
                  >
                    {value.toFixed(0)}%
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function RevenueChart({ data }: { data: RetentionMatrix }) {
  const chartData = useMemo(() => data.revenueCumulative, [data])

  return (
    <div className="w-full h-[500px]">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
          <XAxis
            dataKey="period"
            tick={{ fontSize: 12 }}
          />
          <YAxis
            tick={{ fontSize: 12 }}
            tickFormatter={(value) => `R$ ${(value / 1000).toFixed(0)}k`}
          />
          <Tooltip
            formatter={(value: number, name: string) => [
              `R$ ${value.toLocaleString("pt-BR", { minimumFractionDigits: 0 })}`,
              `Cohort ${name}`,
            ]}
            labelFormatter={(label) => `Periodo: ${label}`}
          />
          <Legend />
          {data.cohorts.map((cohort, i) => (
            <Area
              key={cohort}
              type="monotone"
              dataKey={cohort}
              stackId="1"
              fill={COHORT_COLORS[i % COHORT_COLORS.length]}
              stroke={COHORT_COLORS[i % COHORT_COLORS.length]}
              fillOpacity={0.7}
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
