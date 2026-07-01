"use client"

import { useState, useRef } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  ArrowLeft,
  Loader2,
  Layers,
  Download,
  Upload,
  CheckCircle2,
  RotateCcw,
} from "lucide-react"
import { readExcelFile, getColumnHeaders, downloadAsExcel } from "@/lib/finance/excel-utils"
import { fuzzyCluster, getClusterSummary, ClusterResult } from "@/lib/finance/fuzzy-cluster"

export default function FuzzyClusteringPage() {
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [sheetNames, setSheetNames] = useState<string[]>([])
  const [selectedSheet, setSelectedSheet] = useState<string>("")
  const [sheets, setSheets] = useState<Record<string, Record<string, unknown>[]>>({})
  const [columns, setColumns] = useState<string[]>([])
  const [selectedColumn, setSelectedColumn] = useState<string>("")
  const [threshold, setThreshold] = useState<number>(80)
  const [results, setResults] = useState<ClusterResult[] | null>(null)
  const [rawData, setRawData] = useState<Record<string, unknown>[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (!f) return
    setFile(f)
    setError(null)
    setResults(null)

    try {
      const { sheetNames: names, sheets: s } = await readExcelFile(f)
      setSheetNames(names)
      setSheets(s)
      if (names.length > 0) {
        setSelectedSheet(names[0])
        const cols = getColumnHeaders(s, names[0])
        setColumns(cols)
        setRawData(s[names[0]])
      }
    } catch (err) {
      setError(`Erro ao ler o arquivo: ${err instanceof Error ? err.message : String(err)}`)
    }
  }

  const handleSheetChange = (sheet: string) => {
    setSelectedSheet(sheet)
    const cols = getColumnHeaders(sheets, sheet)
    setColumns(cols)
    setRawData(sheets[sheet])
    setSelectedColumn("")
    setResults(null)
  }

  const handleProcess = () => {
    if (!selectedColumn || rawData.length === 0) return
    setLoading(true)
    setError(null)

    // Use setTimeout to allow the UI to update before processing
    setTimeout(() => {
      try {
        const values = rawData.map((row) => String(row[selectedColumn] || ""))
        const clusterResults = fuzzyCluster(values, threshold)
        setResults(clusterResults)
      } catch (err) {
        setError(`Erro no clustering: ${err instanceof Error ? err.message : String(err)}`)
      } finally {
        setLoading(false)
      }
    }, 50)
  }

  const handleDownload = () => {
    if (!results) return
    const data = rawData.map((row, i) => ({
      ...row,
      [`${selectedColumn}_Ajustado`]: results[i].clustered,
      Grupo: results[i].groupId >= 0 ? results[i].groupId + 1 : "",
    }))
    downloadAsExcel(
      data,
      `fuzzy_clustered_result_${threshold}.xlsx`,
      "Resultado"
    )
  }

  const handleReset = () => {
    setFile(null)
    setSheetNames([])
    setSelectedSheet("")
    setSheets({})
    setColumns([])
    setSelectedColumn("")
    setResults(null)
    setRawData([])
    setError(null)
    if (fileInputRef.current) fileInputRef.current.value = ""
  }

  const summary = results ? getClusterSummary(results) : null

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
        <div className="p-2 rounded-lg bg-purple-500/10">
          <Layers className="w-6 h-6 text-purple-500" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Fuzzy Clustering</h1>
          <p className="text-muted-foreground">
            Agrupe textos similares para padronizar descricoes e categorias
          </p>
        </div>
      </div>

      <div className="space-y-4">
        {/* File Upload */}
        <Card>
          <CardHeader>
            <CardTitle>Upload e Configuracao</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="excel-file">Arquivo Excel (.xlsx)</Label>
              <input
                ref={fileInputRef}
                id="excel-file"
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
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione a aba" />
                  </SelectTrigger>
                  <SelectContent>
                    {sheetNames.map((name) => (
                      <SelectItem key={name} value={name}>{name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {columns.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Coluna para Clustering</Label>
                  <Select value={selectedColumn} onValueChange={(v) => { setSelectedColumn(v); setResults(null) }}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione a coluna" />
                    </SelectTrigger>
                    <SelectContent>
                      {columns.map((col) => (
                        <SelectItem key={col} value={col}>{col}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Limiar de Similaridade: {threshold}%</Label>
                  <Slider
                    value={[threshold]}
                    onValueChange={(v) => { setThreshold(v[0]); setResults(null) }}
                    min={0}
                    max={100}
                    step={1}
                    className="mt-3"
                  />
                  <p className="text-xs text-muted-foreground">
                    Maior = mais rigoroso. 0 agrupa tudo, 100 exige correspondencia exata.
                  </p>
                </div>
              </div>
            )}

            {error && (
              <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
                {error}
              </div>
            )}

            <Button
              onClick={handleProcess}
              disabled={!selectedColumn || loading}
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
                  Aplicar Clustering
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Results */}
        {results && summary && (
          <>
            <Card className="border-purple-500/20 bg-purple-500/5">
              <CardContent className="py-4">
                <div className="flex items-center gap-2 mb-3">
                  <CheckCircle2 className="w-5 h-5 text-purple-500" />
                  <span className="font-semibold text-foreground">
                    Resultado do Fuzzy Clustering (Threshold: {threshold}%)
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">Total de valores: </span>
                    <span className="font-medium">{summary.totalValues}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Clusters criados: </span>
                    <span className="font-medium">{summary.totalClusters}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Clusters com agrupamento: </span>
                    <span className="font-medium">{summary.clustersWithMultiple}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-0">
                <div className="max-h-[500px] overflow-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>#</TableHead>
                        <TableHead>Original</TableHead>
                        <TableHead>Ajustado</TableHead>
                        <TableHead>Grupo</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {results.map((r, i) => (
                        <TableRow
                          key={i}
                          className={r.original !== r.clustered ? "bg-purple-500/5" : ""}
                        >
                          <TableCell className="text-muted-foreground text-xs">{i + 1}</TableCell>
                          <TableCell>{r.original}</TableCell>
                          <TableCell className={r.original !== r.clustered ? "font-medium text-purple-600 dark:text-purple-400" : ""}>
                            {r.clustered}
                          </TableCell>
                          <TableCell>{r.groupId >= 0 ? r.groupId + 1 : "-"}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>

            <div className="flex gap-3">
              <Button onClick={handleDownload} className="flex-1">
                <Download className="w-4 h-4 mr-2" />
                Baixar Resultado em Excel
              </Button>
              <Button variant="outline" onClick={handleReset}>
                <RotateCcw className="w-4 h-4 mr-2" />
                Recomecar
              </Button>
            </div>
          </>
        )}
      </div>
    </main>
  )
}
