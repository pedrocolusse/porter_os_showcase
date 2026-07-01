"use client"

import { useState, useRef } from "react"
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Switch } from "@/components/ui/switch"
import { Input } from "@/components/ui/input"
import {
  ArrowLeft,
  Loader2,
  GitCompareArrows,
  Download,
  Upload,
  RotateCcw,
  Trash2,
  CheckCircle2,
  CalendarIcon,
} from "lucide-react"
import { OFXTransaction, ComparisonRow, StrongKeyRow } from "@/types"
import { parseOFX } from "@/lib/finance/ofx-parser"
import {
  readExcelFile,
  getColumnHeaders,
  downloadMultiSheetExcel,
  parseBankStatementExcel,
} from "@/lib/finance/excel-utils"
import {
  normalizeERPData,
  getUniqueBankAccounts,
  filterERPData,
  compareValuesByDay,
  compareMovementsByDay,
  compareByStrongKey,
  ERPRow,
} from "@/lib/finance/reconciliation"

type Step = "upload" | "configure" | "results"

export default function ConciliacaoPage() {
  const router = useRouter()
  const bsInputRef = useRef<HTMLInputElement>(null)
  const excelInputRef = useRef<HTMLInputElement>(null)
  const excelInput2Ref = useRef<HTMLInputElement>(null)

  // Step control
  const [step, setStep] = useState<Step>("upload")

  // Bank statement state
  const [bsFile, setBsFile] = useState<File | null>(null)
  const [bankStatementType, setBankStatementType] = useState<"ofx" | "excel" | null>(null)
  const [ofxTransactions, setOfxTransactions] = useState<OFXTransaction[]>([])

  // Bank statement Excel data (when bank statement is Excel)
  const [bsSheetNames, setBsSheetNames] = useState<string[]>([])
  const [bsSheets, setBsSheets] = useState<Record<string, Record<string, unknown>[]>>({})
  const [bsSelectedSheet, setBsSelectedSheet] = useState("")
  const [bsColumns, setBsColumns] = useState<string[]>([])
  const [bsDateCol, setBsDateCol] = useState("")
  const [bsValueCol, setBsValueCol] = useState("")
  const [bsDescriptionCol, setBsDescriptionCol] = useState("")

  // ERP Excel state
  const [excelFile, setExcelFile] = useState<File | null>(null)
  const [excelFile2, setExcelFile2] = useState<File | null>(null)
  const [dualBase, setDualBase] = useState(false)

  // ERP Excel data
  const [sheetNames, setSheetNames] = useState<string[]>([])
  const [sheets, setSheets] = useState<Record<string, Record<string, unknown>[]>>({})
  const [selectedSheet, setSelectedSheet] = useState("")
  const [sheetNames2, setSheetNames2] = useState<string[]>([])
  const [sheets2, setSheets2] = useState<Record<string, Record<string, unknown>[]>>({})
  const [selectedSheet2, setSelectedSheet2] = useState("")
  const [columns, setColumns] = useState<string[]>([])
  const [columns2, setColumns2] = useState<string[]>([])

  // ERP Column mapping
  const [dateCol, setDateCol] = useState("")
  const [valueCol, setValueCol] = useState("")
  const [categoryCol, setCategoryCol] = useState("")
  const [bankAccountCol, setBankAccountCol] = useState("")
  const [dateCol2, setDateCol2] = useState("")
  const [valueCol2, setValueCol2] = useState("")
  const [categoryCol2, setCategoryCol2] = useState("")
  const [bankAccountCol2, setBankAccountCol2] = useState("")

  // Filters
  const [bankAccounts, setBankAccounts] = useState<string[]>([])
  const [selectedBankAccount, setSelectedBankAccount] = useState("")
  const [dateStart, setDateStart] = useState("")
  const [dateEnd, setDateEnd] = useState("")

  // Results
  const [erpData, setErpData] = useState<ERPRow[]>([])
  const [filteredOfxForReport, setFilteredOfxForReport] = useState<OFXTransaction[]>([])
  const [filteredErpForReport, setFilteredErpForReport] = useState<ERPRow[]>([])
  const [valueComparison, setValueComparison] = useState<ComparisonRow[]>([])
  const [movementComparison, setMovementComparison] = useState<ComparisonRow[]>([])
  const [strongKeyComparison, setStrongKeyComparison] = useState<StrongKeyRow[]>([])
  const [ofxBalance, setOfxBalance] = useState(0)
  const [erpBalance, setErpBalance] = useState(0)

  // Session persistence
  const [hasErpSession, setHasErpSession] = useState(false)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Convert YYYY-MM-DD (input) to DD/MM/YYYY (data format)
  const isoToBR = (iso: string) => {
    if (!iso) return ""
    const [y, m, d] = iso.split("-")
    return `${d}/${m}/${y}`
  }

  // Filter OFX transactions by date range (dates in DD/MM/YYYY)
  const filterOfxByDate = (txns: OFXTransaction[], start: string, end: string) => {
    const toSortable = (d: string) => {
      const parts = d.split("/")
      if (parts.length === 3) return `${parts[2]}-${parts[1]}-${parts[0]}`
      return d
    }
    let filtered = txns
    if (start) {
      const startBR = isoToBR(start)
      filtered = filtered.filter((t) => toSortable(t.date) >= toSortable(startBR))
    }
    if (end) {
      const endBR = isoToBR(end)
      filtered = filtered.filter((t) => toSortable(t.date) <= toSortable(endBR))
    }
    return filtered
  }

  // Handle bank statement upload (OFX or Excel)
  const handleBankStatementChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (!f) return
    setBsFile(f)
    setError(null)

    const extension = f.name.split(".").pop()?.toLowerCase()

    if (extension === "ofx") {
      setBankStatementType("ofx")
      try {
        const buffer = await f.arrayBuffer()
        const transactions = parseOFX(buffer)
        setOfxTransactions(transactions)
      } catch (err) {
        setError(`Erro ao ler OFX: ${err instanceof Error ? err.message : String(err)}`)
      }
      setBsSheetNames([])
      setBsSheets({})
      setBsSelectedSheet("")
      setBsColumns([])
      setBsDateCol("")
      setBsValueCol("")
      setBsDescriptionCol("")
    } else if (extension === "xls" || extension === "xlsx") {
      setBankStatementType("excel")
      setOfxTransactions([])
      try {
        const { sheetNames: names, sheets: s } = await readExcelFile(f)
        setBsSheetNames(names)
        setBsSheets(s)
        if (names.length > 0) {
          setBsSelectedSheet(names[0])
          setBsColumns(getColumnHeaders(s, names[0]))
        }
      } catch (err) {
        setError(`Erro ao ler Excel (extrato): ${err instanceof Error ? err.message : String(err)}`)
      }
    } else {
      setError("Formato de arquivo nao suportado. Use .ofx, .xls ou .xlsx")
    }
  }

  // Handle ERP Excel upload (base 1)
  const handleExcelChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (!f) return
    setExcelFile(f)
    setError(null)
    try {
      const { sheetNames: names, sheets: s } = await readExcelFile(f)
      setSheetNames(names)
      setSheets(s)
      if (names.length > 0) {
        setSelectedSheet(names[0])
        setColumns(getColumnHeaders(s, names[0]))
      }
    } catch (err) {
      setError(`Erro ao ler Excel: ${err instanceof Error ? err.message : String(err)}`)
    }
  }

  // Handle ERP Excel upload (base 2 - saidas)
  const handleExcel2Change = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (!f) return
    setExcelFile2(f)
    setError(null)
    try {
      const { sheetNames: names, sheets: s } = await readExcelFile(f)
      setSheetNames2(names)
      setSheets2(s)
      if (names.length > 0) {
        setSelectedSheet2(names[0])
        setColumns2(getColumnHeaders(s, names[0]))
      }
    } catch (err) {
      setError(`Erro ao ler Excel (saidas): ${err instanceof Error ? err.message : String(err)}`)
    }
  }

  const handleSheetChange = (sheet: string) => {
    setSelectedSheet(sheet)
    setColumns(getColumnHeaders(sheets, sheet))
    setDateCol("")
    setValueCol("")
    setCategoryCol("")
    setBankAccountCol("")
  }

  const handleSheet2Change = (sheet: string) => {
    setSelectedSheet2(sheet)
    setColumns2(getColumnHeaders(sheets2, sheet))
    setDateCol2("")
    setValueCol2("")
    setCategoryCol2("")
    setBankAccountCol2("")
  }

  const handleBsSheetChange = (sheet: string) => {
    setBsSelectedSheet(sheet)
    setBsColumns(getColumnHeaders(bsSheets, sheet))
    setBsDateCol("")
    setBsValueCol("")
    setBsDescriptionCol("")
  }

  // Move to configure step
  const handleProceedToConfigure = () => {
    if (bankStatementType === "ofx" && ofxTransactions.length === 0) {
      setError("Nenhuma transacao encontrada no OFX.")
      return
    }
    if (bankStatementType === "excel" && bsSheetNames.length === 0) {
      setError("Nenhum dado encontrado no arquivo Excel do extrato.")
      return
    }
    if (!bankStatementType) {
      setError("Faca upload do extrato bancario.")
      return
    }
    if (!excelFile) {
      setError("Faca upload do arquivo Excel da base ERP.")
      return
    }
    if (dualBase && !excelFile2) {
      setError("Faca upload da segunda base Excel (saidas).")
      return
    }
    setStep("configure")
  }

  // Proceed with existing ERP session (skip ERP config)
  const handleProceedWithExistingErp = () => {
    if (bankStatementType === "ofx") {
      if (ofxTransactions.length === 0) {
        setError("Nenhuma transacao encontrada no extrato OFX.")
        return
      }
      setStep("configure")
    } else if (bankStatementType === "excel") {
      setStep("configure")
    } else {
      setError("Faca upload do extrato bancario.")
    }
  }

  // Process and configure bank accounts
  const handleConfigureColumns = () => {
    // Validate bank statement Excel columns (if applicable)
    if (bankStatementType === "excel") {
      if (!bsDateCol || !bsValueCol) {
        setError("Selecione as colunas de Data e Valor do extrato bancario.")
        return
      }
      try {
        const descCol = bsDescriptionCol === "__none__" || !bsDescriptionCol ? undefined : bsDescriptionCol
        const transactions = parseBankStatementExcel(
          bsSheets[bsSelectedSheet],
          bsDateCol,
          bsValueCol,
          descCol
        )
        if (transactions.length === 0) {
          setError("Nenhuma transacao valida encontrada no extrato Excel. Verifique as colunas selecionadas.")
          return
        }
        setOfxTransactions(transactions)
      } catch (err) {
        setError(`Erro ao processar extrato Excel: ${err instanceof Error ? err.message : String(err)}`)
        return
      }
    }

    // Skip ERP configuration if session already exists
    if (!hasErpSession) {
      if (!dateCol || !valueCol || !categoryCol || !bankAccountCol) {
        setError("Selecione todas as colunas necessarias da base ERP.")
        return
      }
      if (dualBase && (!dateCol2 || !valueCol2 || !categoryCol2 || !bankAccountCol2)) {
        setError("Selecione todas as colunas da base de saidas.")
        return
      }

      setError(null)

      let allErpData: ERPRow[]

      if (dualBase) {
        const entradas = normalizeERPData(sheets[selectedSheet], dateCol, valueCol, categoryCol, bankAccountCol)
        let saidas = normalizeERPData(sheets2[selectedSheet2], dateCol2, valueCol2, categoryCol2, bankAccountCol2)
        saidas = saidas.map((r) => ({
          ...r,
          value: r.value > 0 ? -r.value : r.value,
        }))
        allErpData = [...entradas, ...saidas]
      } else {
        allErpData = normalizeERPData(sheets[selectedSheet], dateCol, valueCol, categoryCol, bankAccountCol)
      }

      setErpData(allErpData)
      const accounts = getUniqueBankAccounts(allErpData)
      setBankAccounts(accounts)
      if (accounts.length > 0) setSelectedBankAccount(accounts[0])
      setHasErpSession(true)
    } else {
      setError(null)
    }
  }

  // Run comparison
  const handleRunAnalysis = () => {
    setLoading(true)
    setError(null)

    setTimeout(() => {
      try {
        const filteredOfx = filterOfxByDate(ofxTransactions, dateStart, dateEnd)
        const filteredErp = filterERPData(erpData, selectedBankAccount, isoToBR(dateStart), isoToBR(dateEnd))

        setFilteredOfxForReport(filteredOfx)
        setFilteredErpForReport(filteredErp)

        const ofxBal = filteredOfx.reduce((s, t) => s + t.amount, 0)
        const erpBal = filteredErp.reduce((s, r) => s + r.value, 0)
        setOfxBalance(Math.round(ofxBal * 100) / 100)
        setErpBalance(Math.round(erpBal * 100) / 100)

        setValueComparison(compareValuesByDay(filteredOfx, filteredErp))
        setMovementComparison(compareMovementsByDay(filteredOfx, filteredErp))
        setStrongKeyComparison(compareByStrongKey(filteredOfx, filteredErp))

        setStep("results")
      } catch (err) {
        setError(`Erro na analise: ${err instanceof Error ? err.message : String(err)}`)
      } finally {
        setLoading(false)
      }
    }, 50)
  }

  const handleDownloadReport = () => {
    downloadMultiSheetExcel(
      [
        { name: "Valores por Dia", data: valueComparison.map((r) => ({ Data: r.date, "Valor Extrato": r.ofxValue, "Valor Excel": r.erpValue, "Diferenca": r.difference, Status: r.status })) },
        { name: "Movimentacoes por Dia", data: movementComparison.map((r) => ({ Data: r.date, "Qtd Extrato": r.ofxValue, "Qtd Excel": r.erpValue, "Diferenca": r.difference, Status: r.status })) },
        { name: "Chave Forte", data: strongKeyComparison.map((r) => ({ Data: r.date, Valor: r.value, "Chave Forte": r.strongKey, "Descricao Extrato": r.descriptionOFX, "Descricao Excel": r.descriptionERP, Status: r.status })) },
        { name: "Extrato Filtrado", data: filteredOfxForReport.map((t) => ({ Data: t.date, Tipo: t.type, Descricao: t.description, Valor: t.amount, ID: t.id })) },
        { name: "Base Financeira", data: filteredErpForReport.map((r) => ({ Data: r.date, Valor: r.value, Categoria: r.category, "Conta Bancaria": r.bankAccount })) },
      ],
      "relatorio_conciliacao.xlsx"
    )
  }

  // New analysis: keeps all data, goes to filters to change account/dates
  const handleNewAnalysis = () => {
    setStep("configure")
    setValueComparison([])
    setMovementComparison([])
    setStrongKeyComparison([])
    setOfxBalance(0)
    setErpBalance(0)
    setError(null)
  }

  // Full reset: clears everything
  const handleReset = () => {
    setStep("upload")
    setBsFile(null)
    setBankStatementType(null)
    setOfxTransactions([])
    setBsSheetNames([])
    setBsSheets({})
    setBsSelectedSheet("")
    setBsColumns([])
    setBsDateCol("")
    setBsValueCol("")
    setBsDescriptionCol("")
    setExcelFile(null)
    setExcelFile2(null)
    setDualBase(false)
    setSheetNames([])
    setSheets({})
    setSelectedSheet("")
    setSheetNames2([])
    setSheets2({})
    setSelectedSheet2("")
    setColumns([])
    setColumns2([])
    setDateCol("")
    setValueCol("")
    setCategoryCol("")
    setBankAccountCol("")
    setDateCol2("")
    setValueCol2("")
    setCategoryCol2("")
    setBankAccountCol2("")
    setBankAccounts([])
    setSelectedBankAccount("")
    setDateStart("")
    setDateEnd("")
    setErpData([])
    setFilteredOfxForReport([])
    setFilteredErpForReport([])
    setValueComparison([])
    setMovementComparison([])
    setStrongKeyComparison([])
    setOfxBalance(0)
    setErpBalance(0)
    setHasErpSession(false)
    setError(null)
    if (bsInputRef.current) bsInputRef.current.value = ""
    if (excelInputRef.current) excelInputRef.current.value = ""
    if (excelInput2Ref.current) excelInput2Ref.current.value = ""
  }

  const difference = Math.round((ofxBalance - erpBalance) * 100) / 100

  const fileInputClass = "block w-full text-sm text-muted-foreground file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-primary-foreground hover:file:bg-primary/90 file:cursor-pointer"

  const canProceedUpload = bankStatementType === "ofx"
    ? ofxTransactions.length > 0
    : bankStatementType === "excel"
      ? bsSheetNames.length > 0
      : false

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
        <div className="p-2 rounded-lg bg-blue-500/10">
          <GitCompareArrows className="w-6 h-6 text-blue-500" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Conferir Conciliacao</h1>
          <p className="text-muted-foreground">Compare extratos bancarios (OFX ou Excel) com bases do ERP</p>
        </div>
      </div>

      {error && (
        <div className="p-3 mb-4 rounded-lg bg-destructive/10 text-destructive text-sm">
          {error}
        </div>
      )}

      {/* STEP 1: Upload */}
      {step === "upload" && (
        <Card>
          <CardHeader>
            <CardTitle>Upload de Arquivos</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Bank statement upload */}
            <div className="space-y-2">
              <Label>Extrato Bancario (OFX, XLS ou XLSX)</Label>
              <input
                ref={bsInputRef}
                type="file"
                accept=".ofx,.xls,.xlsx"
                onChange={handleBankStatementChange}
                className={fileInputClass}
              />
              {bankStatementType === "ofx" && ofxTransactions.length > 0 && (
                <p className="text-sm text-green-600">{ofxTransactions.length} transacoes encontradas no OFX</p>
              )}
              {bankStatementType === "excel" && bsSheetNames.length > 0 && (
                <p className="text-sm text-green-600">
                  Arquivo Excel carregado ({bsSheetNames.length} aba{bsSheetNames.length > 1 ? "s" : ""})
                  {" — Configuracao de colunas necessaria"}
                </p>
              )}
            </div>

            {/* ERP section: show summary if session exists, or upload inputs */}
            {hasErpSession ? (
              <div className="p-4 rounded-lg border border-green-500/30 bg-green-500/5 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-green-600" />
                    <div>
                      <p className="text-sm font-medium text-green-700 dark:text-green-400">
                        Base ERP carregada
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {excelFile?.name}
                        {dualBase && excelFile2 && ` + ${excelFile2.name}`}
                        {" — "}{erpData.length} registros
                        {" — Conta: "}{selectedBankAccount}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleReset}
                    className="text-muted-foreground text-xs"
                  >
                    Trocar Base ERP
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2">
                  <Switch checked={dualBase} onCheckedChange={setDualBase} id="dual-base" />
                  <Label htmlFor="dual-base">ERP com 2 bases (entradas e saidas separadas)</Label>
                </div>

                <div className="space-y-2">
                  <Label>{dualBase ? "Base de Entradas (Excel)" : "Base Financeira (Excel)"}</Label>
                  <input
                    ref={excelInputRef}
                    type="file"
                    accept=".xlsx,.xls"
                    onChange={handleExcelChange}
                    className={fileInputClass}
                  />
                </div>

                {dualBase && (
                  <div className="space-y-2">
                    <Label>Base de Saidas (Excel)</Label>
                    <input
                      ref={excelInput2Ref}
                      type="file"
                      accept=".xlsx,.xls"
                      onChange={handleExcel2Change}
                      className={fileInputClass}
                    />
                  </div>
                )}
              </>
            )}

            <Button
              onClick={hasErpSession ? handleProceedWithExistingErp : handleProceedToConfigure}
              disabled={!canProceedUpload || (!hasErpSession && (!excelFile || (dualBase && !excelFile2)))}
              className="w-full"
            >
              {hasErpSession ? "Executar Nova Analise" : "Proximo: Configurar Colunas"}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* STEP 2: Configure */}
      {step === "configure" && (
        <div className="space-y-4">
          {/* Bank statement Excel column mapping (only when bank statement is Excel) */}
          {bankStatementType === "excel" && (
            <Card>
              <CardHeader>
                <CardTitle>Configurar Colunas - Extrato Bancario</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {bsSheetNames.length > 1 && (
                  <div className="space-y-2">
                    <Label>Aba</Label>
                    <Select value={bsSelectedSheet} onValueChange={handleBsSheetChange}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {bsSheetNames.map((n) => <SelectItem key={n} value={n}>{n}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Coluna de Data *</Label>
                    <Select value={bsDateCol} onValueChange={setBsDateCol}>
                      <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                      <SelectContent>
                        {bsColumns.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Coluna de Valor *</Label>
                    <Select value={bsValueCol} onValueChange={setBsValueCol}>
                      <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                      <SelectContent>
                        {bsColumns.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2 col-span-2">
                    <Label>Coluna de Descricao (opcional)</Label>
                    <Select value={bsDescriptionCol || "__none__"} onValueChange={setBsDescriptionCol}>
                      <SelectTrigger><SelectValue placeholder="Nenhuma" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none__">Nenhuma</SelectItem>
                        {bsColumns.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* ERP column mapping (or read-only summary if session exists) */}
          {hasErpSession ? (
            <Card className="border-green-500/30 bg-green-500/5">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-green-600" />
                  <CardTitle className="text-green-700 dark:text-green-400">
                    Base ERP (ja configurada)
                  </CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  {excelFile?.name}
                  {dualBase && excelFile2 && ` + ${excelFile2.name}`}
                  {" — "}{erpData.length} registros
                  {" — Conta: "}{selectedBankAccount}
                </p>
              </CardContent>
            </Card>
          ) : (
            <>
              <Card>
                <CardHeader>
                  <CardTitle>{dualBase ? "Configurar Colunas - Entradas" : "Configurar Colunas - Base ERP"}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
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

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Coluna de Data</Label>
                      <Select value={dateCol} onValueChange={setDateCol}>
                        <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                        <SelectContent>
                          {columns.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Coluna de Valor</Label>
                      <Select value={valueCol} onValueChange={setValueCol}>
                        <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                        <SelectContent>
                          {columns.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Coluna de Categoria</Label>
                      <Select value={categoryCol} onValueChange={setCategoryCol}>
                        <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                        <SelectContent>
                          {columns.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Coluna de Conta Bancaria</Label>
                      <Select value={bankAccountCol} onValueChange={setBankAccountCol}>
                        <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                        <SelectContent>
                          {columns.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {dualBase && (
                <Card>
                  <CardHeader>
                    <CardTitle>Configurar Colunas - Saidas</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {sheetNames2.length > 1 && (
                      <div className="space-y-2">
                        <Label>Aba</Label>
                        <Select value={selectedSheet2} onValueChange={handleSheet2Change}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {sheetNames2.map((n) => <SelectItem key={n} value={n}>{n}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Coluna de Data</Label>
                        <Select value={dateCol2} onValueChange={setDateCol2}>
                          <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                          <SelectContent>
                            {columns2.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label>Coluna de Valor</Label>
                        <Select value={valueCol2} onValueChange={setValueCol2}>
                          <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                          <SelectContent>
                            {columns2.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label>Coluna de Categoria</Label>
                        <Select value={categoryCol2} onValueChange={setCategoryCol2}>
                          <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                          <SelectContent>
                            {columns2.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label>Coluna de Conta Bancaria</Label>
                        <Select value={bankAccountCol2} onValueChange={setBankAccountCol2}>
                          <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                          <SelectContent>
                            {columns2.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </>
          )}

          {!hasErpSession && (
            <Button onClick={handleConfigureColumns} className="w-full">
              Confirmar Colunas
            </Button>
          )}

          {(bankAccounts.length > 0 || hasErpSession) && (
            <Card>
              <CardHeader>
                <CardTitle>Filtros</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Conta Bancaria</Label>
                  <Select value={selectedBankAccount} onValueChange={setSelectedBankAccount}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {bankAccounts.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label className="flex items-center gap-1.5">
                    <CalendarIcon className="w-3.5 h-3.5" />
                    Periodo da Analise
                  </Label>
                  <div className="grid grid-cols-2 gap-4">
                    <Input
                      type="date"
                      value={dateStart}
                      onChange={(e) => setDateStart(e.target.value)}
                      placeholder="Data inicial"
                    />
                    <Input
                      type="date"
                      value={dateEnd}
                      onChange={(e) => setDateEnd(e.target.value)}
                      placeholder="Data final"
                    />
                  </div>
                </div>

                <Button onClick={hasErpSession ? handleRunAnalysis : handleConfigureColumns} disabled={loading} className="w-full">
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Analisando...
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4 mr-2" />
                      Executar Analise
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          )}

          <Button variant="ghost" onClick={() => setStep("upload")} className="text-muted-foreground">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Voltar
          </Button>
        </div>
      )}

      {/* STEP 3: Results */}
      {step === "results" && (
        <div className="space-y-4">
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="bg-muted/50">
              <CardContent className="py-4">
                <p className="text-sm text-muted-foreground mb-1">Saldo no Banco (Extrato)</p>
                <p className={`text-xl font-bold ${ofxBalance >= 0 ? "text-green-600" : "text-red-500"}`}>
                  R$ {ofxBalance.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                </p>
              </CardContent>
            </Card>
            <Card className="bg-muted/50">
              <CardContent className="py-4">
                <p className="text-sm text-muted-foreground mb-1">Saldo no ERP (Excel)</p>
                <p className={`text-xl font-bold ${erpBalance >= 0 ? "text-green-600" : "text-red-500"}`}>
                  R$ {erpBalance.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                </p>
              </CardContent>
            </Card>
            <Card className={difference === 0 ? "bg-green-500/5 border-green-500/20" : "bg-red-500/5 border-red-500/20"}>
              <CardContent className="py-4">
                <p className="text-sm text-muted-foreground mb-1">Diferenca</p>
                <p className={`text-xl font-bold ${difference === 0 ? "text-green-600" : "text-red-500"}`}>
                  R$ {difference.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Tabs with 3 analyses */}
          <Tabs defaultValue="valores">
            <TabsList className="w-full grid grid-cols-3">
              <TabsTrigger value="valores">Valores por Dia</TabsTrigger>
              <TabsTrigger value="movimentacoes">Movimentacoes por Dia</TabsTrigger>
              <TabsTrigger value="chave-forte">Chave Forte</TabsTrigger>
            </TabsList>

            <TabsContent value="valores">
              <Card>
                <CardContent className="p-0">
                  <div className="max-h-[500px] overflow-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Data</TableHead>
                          <TableHead className="text-right">Valor Extrato</TableHead>
                          <TableHead className="text-right">Valor Excel</TableHead>
                          <TableHead className="text-right">Diferenca</TableHead>
                          <TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {valueComparison.map((row, i) => (
                          <TableRow
                            key={i}
                            className={row.status === "CHECK" ? "bg-green-500/10" : "bg-red-500/10"}
                          >
                            <TableCell>{row.date}</TableCell>
                            <TableCell className="text-right">{row.ofxValue.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</TableCell>
                            <TableCell className="text-right">{row.erpValue.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</TableCell>
                            <TableCell className="text-right">{row.difference.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</TableCell>
                            <TableCell>
                              <span className={`px-2 py-1 rounded text-xs font-semibold ${row.status === "CHECK" ? "bg-green-500/20 text-green-700 dark:text-green-400" : "bg-red-500/20 text-red-700 dark:text-red-400"}`}>
                                {row.status}
                              </span>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="movimentacoes">
              <Card>
                <CardContent className="p-0">
                  <div className="max-h-[500px] overflow-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Data</TableHead>
                          <TableHead className="text-right">Qtd Extrato</TableHead>
                          <TableHead className="text-right">Qtd Excel</TableHead>
                          <TableHead className="text-right">Diferenca</TableHead>
                          <TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {movementComparison.map((row, i) => (
                          <TableRow
                            key={i}
                            className={row.status === "CHECK" ? "bg-green-500/10" : "bg-red-500/10"}
                          >
                            <TableCell>{row.date}</TableCell>
                            <TableCell className="text-right">{row.ofxValue}</TableCell>
                            <TableCell className="text-right">{row.erpValue}</TableCell>
                            <TableCell className="text-right">{row.difference}</TableCell>
                            <TableCell>
                              <span className={`px-2 py-1 rounded text-xs font-semibold ${row.status === "CHECK" ? "bg-green-500/20 text-green-700 dark:text-green-400" : "bg-red-500/20 text-red-700 dark:text-red-400"}`}>
                                {row.status}
                              </span>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="chave-forte">
              <Card>
                <CardContent className="p-0">
                  <div className="max-h-[500px] overflow-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Data</TableHead>
                          <TableHead className="text-right">Valor</TableHead>
                          <TableHead>Descricao Extrato</TableHead>
                          <TableHead>Descricao Excel</TableHead>
                          <TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {strongKeyComparison.map((row, i) => (
                          <TableRow
                            key={i}
                            className={row.status === "CHECK" ? "bg-green-500/10" : "bg-red-500/10"}
                          >
                            <TableCell>{row.date}</TableCell>
                            <TableCell className="text-right">{row.value.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</TableCell>
                            <TableCell className="max-w-[200px] truncate">{row.descriptionOFX}</TableCell>
                            <TableCell className="max-w-[200px] truncate">{row.descriptionERP}</TableCell>
                            <TableCell>
                              <span className={`px-2 py-1 rounded text-xs font-semibold ${row.status === "CHECK" ? "bg-green-500/20 text-green-700 dark:text-green-400" : "bg-red-500/20 text-red-700 dark:text-red-400"}`}>
                                {row.status}
                              </span>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          <div className="flex gap-3">
            <Button onClick={handleDownloadReport} className="flex-1">
              <Download className="w-4 h-4 mr-2" />
              Baixar Relatorio Completo
            </Button>
            <Button variant="outline" onClick={handleNewAnalysis}>
              <RotateCcw className="w-4 h-4 mr-2" />
              Nova Analise
            </Button>
            <Button variant="ghost" onClick={handleReset} className="text-muted-foreground">
              <Trash2 className="w-4 h-4 mr-2" />
              Limpar Tudo
            </Button>
          </div>
        </div>
      )}
    </main>
  )
}
