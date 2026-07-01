"use client"

import { useState, useRef } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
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
  FileSpreadsheet,
  Download,
  Upload,
  CheckCircle2,
  RotateCcw,
} from "lucide-react"
import { OFXTransaction } from "@/types"
import { parseOFX } from "@/lib/finance/ofx-parser"
import { downloadAsExcel } from "@/lib/finance/excel-utils"

export default function ConversorOFXPage() {
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [files, setFiles] = useState<File[]>([])
  const [transactions, setTransactions] = useState<OFXTransaction[] | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFiles(Array.from(e.target.files))
      setError(null)
    }
  }

  const handleConvert = async () => {
    if (files.length === 0) return
    setLoading(true)
    setError(null)

    try {
      const allTransactions: OFXTransaction[] = []
      for (const file of files) {
        const buffer = await file.arrayBuffer()
        const parsed = parseOFX(buffer)
        allTransactions.push(...parsed)
      }

      if (allTransactions.length === 0) {
        setError("Nenhuma transacao encontrada nos arquivos OFX.")
        setLoading(false)
        return
      }

      setTransactions(allTransactions)
    } catch (err) {
      setError(`Erro ao processar os arquivos: ${err instanceof Error ? err.message : String(err)}`)
    } finally {
      setLoading(false)
    }
  }

  const handleDownload = () => {
    if (!transactions) return
    const data = transactions.map((t) => ({
      Data: t.date,
      Tipo: t.type,
      "Descricao": t.description,
      Valor: t.amount,
      ID: t.id,
    }))
    const filename = files.length === 1
      ? files[0].name.replace(/\.ofx$/i, ".xlsx")
      : "transacoes_ofx.xlsx"
    downloadAsExcel(data, filename, "Transacoes")
  }

  const handleReset = () => {
    setFiles([])
    setTransactions(null)
    setError(null)
    if (fileInputRef.current) fileInputRef.current.value = ""
  }

  const totalPositive = transactions?.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0) || 0
  const totalNegative = transactions?.filter((t) => t.amount < 0).reduce((s, t) => s + t.amount, 0) || 0
  const totalBalance = transactions?.reduce((s, t) => s + t.amount, 0) || 0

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
        <div className="p-2 rounded-lg bg-green-500/10">
          <FileSpreadsheet className="w-6 h-6 text-green-500" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Conversor OFX → XLSX</h1>
          <p className="text-muted-foreground">Converta arquivos OFX (extrato bancario) para planilhas Excel</p>
        </div>
      </div>

      {!transactions ? (
        <Card>
          <CardHeader>
            <CardTitle>Upload de Arquivos OFX</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="ofx-files">Selecione um ou mais arquivos OFX</Label>
              <div className="flex items-center gap-4">
                <input
                  ref={fileInputRef}
                  id="ofx-files"
                  type="file"
                  accept=".ofx"
                  multiple
                  onChange={handleFilesChange}
                  className="block w-full text-sm text-muted-foreground file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-primary-foreground hover:file:bg-primary/90 file:cursor-pointer"
                />
              </div>
              {files.length > 0 && (
                <p className="text-sm text-muted-foreground">
                  {files.length} arquivo(s) selecionado(s): {files.map((f) => f.name).join(", ")}
                </p>
              )}
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
                {error}
              </div>
            )}

            <Button
              onClick={handleConvert}
              disabled={files.length === 0 || loading}
              className="w-full"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Convertendo...
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4 mr-2" />
                  Converter
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          <Card className="border-green-500/20 bg-green-500/5">
            <CardContent className="py-4">
              <div className="flex items-center gap-2 mb-3">
                <CheckCircle2 className="w-5 h-5 text-green-500" />
                <span className="font-semibold text-foreground">
                  {transactions.length} transacao(oes) convertida(s)
                </span>
              </div>
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">Entradas: </span>
                  <span className="font-medium text-green-600">
                    R$ {totalPositive.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">Saidas: </span>
                  <span className="font-medium text-red-500">
                    R$ {totalNegative.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">Saldo: </span>
                  <span className={`font-medium ${totalBalance >= 0 ? "text-green-600" : "text-red-500"}`}>
                    R$ {totalBalance.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                  </span>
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
                      <TableHead>Data</TableHead>
                      <TableHead>Tipo</TableHead>
                      <TableHead>Descricao</TableHead>
                      <TableHead className="text-right">Valor</TableHead>
                      <TableHead>ID</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {transactions.map((t, i) => (
                      <TableRow key={i}>
                        <TableCell className="whitespace-nowrap">{t.date}</TableCell>
                        <TableCell>{t.type}</TableCell>
                        <TableCell className="max-w-[300px] truncate">{t.description}</TableCell>
                        <TableCell className={`text-right whitespace-nowrap font-medium ${t.amount >= 0 ? "text-green-600" : "text-red-500"}`}>
                          R$ {t.amount.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                        </TableCell>
                        <TableCell className="text-muted-foreground text-xs">{t.id}</TableCell>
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
              Baixar Excel
            </Button>
            <Button variant="outline" onClick={handleReset}>
              <RotateCcw className="w-4 h-4 mr-2" />
              Nova Conversao
            </Button>
          </div>
        </div>
      )}
    </main>
  )
}
