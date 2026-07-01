import { OFXTransaction, ComparisonRow, StrongKeyRow } from "@/types"
import { formatDateBR } from "./excel-utils"

export interface ERPRow {
  date: string // DD/MM/YYYY
  value: number
  category: string
  bankAccount: string
}

export function normalizeERPData(
  rawData: Record<string, unknown>[],
  dateColumn: string,
  valueColumn: string,
  categoryColumn: string,
  bankAccountColumn: string
): ERPRow[] {
  return rawData.map((row) => {
    const dateVal = row[dateColumn]
    const date = formatDateBR(dateVal)
    const rawValue = row[valueColumn]
    const value = typeof rawValue === "number" ? rawValue : parseFloat(String(rawValue).replace(/\./g, "").replace(",", ".")) || 0

    return {
      date,
      value,
      category: String(row[categoryColumn] || ""),
      bankAccount: String(row[bankAccountColumn] || ""),
    }
  })
}

export function getUniqueBankAccounts(data: ERPRow[]): string[] {
  return Array.from(new Set(data.map((r) => r.bankAccount))).filter(Boolean).sort()
}

export function filterERPData(
  data: ERPRow[],
  bankAccount?: string,
  dateStart?: string,
  dateEnd?: string
): ERPRow[] {
  let filtered = data
  if (bankAccount) {
    filtered = filtered.filter((r) => r.bankAccount === bankAccount)
  }
  if (dateStart) {
    filtered = filtered.filter((r) => compareBRDates(r.date, dateStart) >= 0)
  }
  if (dateEnd) {
    filtered = filtered.filter((r) => compareBRDates(r.date, dateEnd) <= 0)
  }
  return filtered
}

function compareBRDates(a: string, b: string): number {
  const toSortable = (d: string) => {
    const parts = d.split("/")
    if (parts.length === 3) return `${parts[2]}-${parts[1]}-${parts[0]}`
    return d
  }
  return toSortable(a).localeCompare(toSortable(b))
}

function sortByBRDate(rows: { date: string }[]): void {
  rows.sort((a, b) => compareBRDates(a.date, b.date))
}

// Analysis 1: Sum comparison per day
export function compareValuesByDay(
  ofxData: OFXTransaction[],
  erpData: ERPRow[]
): ComparisonRow[] {
  const allDates = new Set([
    ...ofxData.map((t) => t.date),
    ...erpData.map((r) => r.date),
  ])

  const rows: ComparisonRow[] = Array.from(allDates).map((date) => {
    const ofxValue = ofxData
      .filter((t) => t.date === date)
      .reduce((sum, t) => sum + t.amount, 0)
    const erpValue = erpData
      .filter((r) => r.date === date)
      .reduce((sum, r) => sum + r.value, 0)
    const difference = Math.round((ofxValue - erpValue) * 100) / 100

    return {
      date,
      ofxValue: Math.round(ofxValue * 100) / 100,
      erpValue: Math.round(erpValue * 100) / 100,
      difference,
      status: Math.abs(difference) < 0.01 ? "CHECK" : "DIFF",
    }
  })

  sortByBRDate(rows)
  return rows
}

// Analysis 2: Count comparison per day
export function compareMovementsByDay(
  ofxData: OFXTransaction[],
  erpData: ERPRow[]
): ComparisonRow[] {
  const allDates = new Set([
    ...ofxData.map((t) => t.date),
    ...erpData.map((r) => r.date),
  ])

  const rows: ComparisonRow[] = Array.from(allDates).map((date) => {
    const ofxCount = ofxData.filter((t) => t.date === date).length
    const erpCount = erpData.filter((r) => r.date === date).length
    const difference = ofxCount - erpCount

    return {
      date,
      ofxValue: ofxCount,
      erpValue: erpCount,
      difference,
      status: difference === 0 ? "CHECK" : "DIFF",
    }
  })

  sortByBRDate(rows)
  return rows
}

// Analysis 3: Strong key matching (Date+Value)
export function compareByStrongKey(
  ofxData: OFXTransaction[],
  erpData: ERPRow[]
): StrongKeyRow[] {
  const makeKey = (date: string, value: number) => `${date}|${value.toFixed(2)}`

  // Track ERP entries with usage counts for duplicate handling
  const erpByKey = new Map<string, { row: ERPRow; used: boolean }[]>()
  for (const row of erpData) {
    const key = makeKey(row.date, row.value)
    if (!erpByKey.has(key)) erpByKey.set(key, [])
    erpByKey.get(key)!.push({ row, used: false })
  }

  const results: StrongKeyRow[] = []

  // Match OFX transactions
  for (const txn of ofxData) {
    const key = makeKey(txn.date, txn.amount)
    const erpEntries = erpByKey.get(key) || []
    const available = erpEntries.find((e) => !e.used)

    if (available) {
      available.used = true
      results.push({
        date: txn.date,
        value: txn.amount,
        strongKey: key,
        descriptionOFX: txn.description,
        descriptionERP: available.row.category,
        status: "CHECK",
      })
    } else {
      results.push({
        date: txn.date,
        value: txn.amount,
        strongKey: key,
        descriptionOFX: txn.description,
        descriptionERP: "",
        status: "DIFF - Apenas no OFX",
      })
    }
  }

  // Add unmatched ERP entries
  for (const [, entries] of erpByKey) {
    for (const entry of entries) {
      if (!entry.used) {
        results.push({
          date: entry.row.date,
          value: entry.row.value,
          strongKey: makeKey(entry.row.date, entry.row.value),
          descriptionOFX: "",
          descriptionERP: entry.row.category,
          status: "DIFF - Apenas no Excel",
        })
      }
    }
  }

  sortByBRDate(results)
  return results
}
