import * as XLSX from "xlsx"
import { OFXTransaction } from "@/types"

export async function readExcelFile(file: File): Promise<{
  sheetNames: string[]
  sheets: Record<string, Record<string, unknown>[]>
}> {
  const buffer = await file.arrayBuffer()
  const workbook = XLSX.read(buffer, { type: "array", cellDates: true })

  const sheets: Record<string, Record<string, unknown>[]> = {}
  for (const name of workbook.SheetNames) {
    sheets[name] = XLSX.utils.sheet_to_json(workbook.Sheets[name], { defval: "" })
  }

  return { sheetNames: workbook.SheetNames, sheets }
}

export function getColumnHeaders(
  sheets: Record<string, Record<string, unknown>[]>,
  sheetName?: string
): string[] {
  const name = sheetName || Object.keys(sheets)[0]
  const data = sheets[name]
  if (!data || data.length === 0) return []
  return Object.keys(data[0])
}

export function downloadAsExcel(
  data: Record<string, unknown>[],
  filename: string,
  sheetName = "Dados"
): void {
  const ws = XLSX.utils.json_to_sheet(data)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, sheetName)
  XLSX.writeFile(wb, filename)
}

export function downloadMultiSheetExcel(
  sheets: { name: string; data: Record<string, unknown>[] }[],
  filename: string
): void {
  const wb = XLSX.utils.book_new()
  for (const sheet of sheets) {
    const ws = XLSX.utils.json_to_sheet(sheet.data)
    XLSX.utils.book_append_sheet(wb, ws, sheet.name)
  }
  XLSX.writeFile(wb, filename)
}

export function parseBrazilianNumber(val: unknown): number {
  if (typeof val === "number") return val
  const str = String(val).replace(/\./g, "").replace(",", ".")
  return parseFloat(str) || 0
}

export function formatDateBR(val: unknown): string {
  if (val instanceof Date) {
    const d = val.getDate().toString().padStart(2, "0")
    const m = (val.getMonth() + 1).toString().padStart(2, "0")
    const y = val.getFullYear()
    return `${d}/${m}/${y}`
  }
  return String(val)
}

export function parseBankStatementExcel(
  rows: Record<string, unknown>[],
  dateColumn: string,
  valueColumn: string,
  descriptionColumn?: string
): OFXTransaction[] {
  return rows
    .map((row, index) => {
      const dateVal = row[dateColumn]
      const date = formatDateBR(dateVal)

      const rawValue = row[valueColumn]
      const amount =
        typeof rawValue === "number"
          ? rawValue
          : parseFloat(String(rawValue).replace(/\./g, "").replace(",", ".")) || 0

      if (amount === 0 || !date || date === "undefined") return null

      const description = descriptionColumn
        ? String(row[descriptionColumn] || "").trim()
        : ""

      const type = amount >= 0 ? "Credit" : "Debit"

      return {
        date,
        type,
        description,
        amount,
        id: `excel-bs-${index}`,
      } as OFXTransaction
    })
    .filter((t): t is OFXTransaction => t !== null)
}

export function parseDateToISO(val: unknown): string {
  if (val instanceof Date) {
    const y = val.getFullYear()
    const m = (val.getMonth() + 1).toString().padStart(2, "0")
    const d = val.getDate().toString().padStart(2, "0")
    return `${y}-${m}-${d}`
  }
  const str = String(val)
  // Try DD/MM/YYYY format
  const brMatch = str.match(/^(\d{2})\/(\d{2})\/(\d{4})$/)
  if (brMatch) {
    return `${brMatch[3]}-${brMatch[2]}-${brMatch[1]}`
  }
  // Try YYYY-MM-DD format
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
    return str.substring(0, 10)
  }
  return str
}
