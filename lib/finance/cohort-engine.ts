import { format, startOfMonth, startOfYear } from "date-fns"

export interface CohortPeriodConfig {
  period: "monthly" | "quarterly" | "yearly"
}

interface TransactionRow {
  date: Date
  client: string
  value: number
}

export interface RetentionMatrix {
  cohorts: string[]
  maxPeriods: number
  matrix: (number | null)[][] // retention rates 0-100, null for future periods
  clientCounts: (number | null)[][]
  cohortSizes: number[]
  revenueCumulative: Record<string, number | string>[]
}

export function computeCohortAnalysis(
  rawData: Record<string, unknown>[],
  dateColumn: string,
  clientColumn: string,
  valueColumn: string,
  config: CohortPeriodConfig,
  dateStart?: string,
  dateEnd?: string
): RetentionMatrix {
  // Parse raw data into transaction rows
  let data: TransactionRow[] = rawData
    .map((row) => {
      const dateVal = row[dateColumn]
      let date: Date
      if (dateVal instanceof Date) {
        date = dateVal
      } else {
        date = new Date(String(dateVal))
      }

      const rawValue = row[valueColumn]
      const value = typeof rawValue === "number" ? rawValue : parseFloat(String(rawValue).replace(/\./g, "").replace(",", ".")) || 0

      return {
        date,
        client: String(row[clientColumn] || ""),
        value,
      }
    })
    .filter((row) => !isNaN(row.date.getTime()) && row.client)

  // Apply date filters
  if (dateStart) {
    const start = new Date(dateStart)
    data = data.filter((r) => r.date >= start)
  }
  if (dateEnd) {
    const end = new Date(dateEnd)
    data = data.filter((r) => r.date <= end)
  }

  if (data.length === 0) {
    return { cohorts: [], maxPeriods: 0, matrix: [], clientCounts: [], cohortSizes: [], revenueCumulative: [] }
  }

  // Sort by date
  data.sort((a, b) => a.date.getTime() - b.date.getTime())

  const periodFn = getPeriodFunction(config.period)

  // Determine each client's cohort (first period)
  const clientFirstPeriod = new Map<string, string>()
  const clientPeriods = new Map<string, Set<string>>()
  const periodRevenue = new Map<string, Map<string, number>>()

  for (const row of data) {
    const period = periodFn(row.date)

    if (!clientFirstPeriod.has(row.client)) {
      clientFirstPeriod.set(row.client, period)
    }

    if (!clientPeriods.has(row.client)) {
      clientPeriods.set(row.client, new Set())
    }
    clientPeriods.get(row.client)!.add(period)

    // Track revenue by period and cohort
    const cohort = clientFirstPeriod.get(row.client)!
    if (!periodRevenue.has(period)) periodRevenue.set(period, new Map())
    const current = periodRevenue.get(period)!.get(cohort) || 0
    periodRevenue.get(period)!.set(cohort, current + row.value)
  }

  // Get all unique periods sorted
  const allPeriods = new Set<string>()
  for (const row of data) {
    allPeriods.add(periodFn(row.date))
  }
  const sortedPeriods = Array.from(allPeriods).sort()

  // Get unique cohorts
  const cohorts = Array.from(new Set(clientFirstPeriod.values())).sort()

  // Build retention matrix
  const matrix: (number | null)[][] = []
  const clientCounts: (number | null)[][] = []
  const cohortSizes: number[] = []
  let maxPeriods = 0

  for (const cohort of cohorts) {
    const cohortClients = Array.from(clientFirstPeriod.entries())
      .filter(([, c]) => c === cohort)
      .map(([client]) => client)

    const cohortSize = cohortClients.length
    cohortSizes.push(cohortSize)
    const cohortStartIdx = sortedPeriods.indexOf(cohort)
    const periodsAvailable = sortedPeriods.length - cohortStartIdx

    if (periodsAvailable > maxPeriods) maxPeriods = periodsAvailable

    const retentionRow: (number | null)[] = []
    const countRow: (number | null)[] = []

    for (let i = 0; i < periodsAvailable; i++) {
      const targetPeriod = sortedPeriods[cohortStartIdx + i]
      const activeClients = cohortClients.filter(
        (client) => clientPeriods.get(client)!.has(targetPeriod)
      ).length

      retentionRow.push(cohortSize > 0 ? Math.round((activeClients / cohortSize) * 10000) / 100 : 0)
      countRow.push(activeClients)
    }

    matrix.push(retentionRow)
    clientCounts.push(countRow)
  }

  // Build cumulative revenue data for stacked area chart
  const revenueCumulative: Record<string, number | string>[] = []
  const cumulativeByCoho = new Map<string, number>()

  for (const period of sortedPeriods) {
    const entry: Record<string, number | string> = { period }
    for (const cohort of cohorts) {
      const periodValue = periodRevenue.get(period)?.get(cohort) || 0
      const prev = cumulativeByCoho.get(cohort) || 0
      const cumulative = prev + periodValue
      cumulativeByCoho.set(cohort, cumulative)
      entry[cohort] = cumulative
    }
    revenueCumulative.push(entry)
  }

  return {
    cohorts,
    maxPeriods,
    matrix,
    clientCounts,
    cohortSizes,
    revenueCumulative,
  }
}

function getPeriodFunction(period: "monthly" | "quarterly" | "yearly"): (date: Date) => string {
  switch (period) {
    case "monthly":
      return (date) => format(startOfMonth(date), "yyyy-MM")
    case "quarterly":
      return (date) => {
        const q = Math.floor(date.getMonth() / 3) + 1
        return `${date.getFullYear()}-Q${q}`
      }
    case "yearly":
      return (date) => format(startOfYear(date), "yyyy")
  }
}
