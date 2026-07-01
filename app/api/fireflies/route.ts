import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import {
  listTranscripts,
  getTranscriptDetail,
  extractClientName,
  fuzzyClientMatch,
  clusterClientNames,
  extractParticipants,
  extractSummary,
  extractActionItems,
  extractKeywords,
  buildTranscriptText,
  formatDuration,
} from "@/lib/fireflies"

export const maxDuration = 120 // 2 minutes for Fireflies API pagination + downloads

// GET /api/fireflies — list transcripts with filters
export async function GET(request: NextRequest) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 })
  }

  const params = request.nextUrl.searchParams
  const keyword = params.get("keyword") || undefined
  const dateFrom = params.get("dateFrom") || undefined
  const dateTo = params.get("dateTo") || undefined
  const client = params.get("client") || undefined
  const minDuration = params.get("minDuration")
    ? parseInt(params.get("minDuration")!)
    : undefined

  try {
    // Paginate through Fireflies API (max 50 per request)
    // Stop early if we have a dateFrom filter and all results in the batch are older
    const allTranscripts: Awaited<ReturnType<typeof listTranscripts>> = []
    const PAGE_SIZE = 50
    const MAX_PAGES = 20 // Safety cap: up to 1000 transcripts
    const fromTimestamp = dateFrom ? new Date(dateFrom).getTime() : null

    for (let page = 0; page < MAX_PAGES; page++) {
      const batch = await listTranscripts(PAGE_SIZE, page * PAGE_SIZE, keyword)
      if (batch.length === 0) break

      allTranscripts.push(...batch)

      // If all items in this batch are older than dateFrom, no need to fetch more
      if (fromTimestamp && batch.every((t) => t.date && t.date < fromTimestamp)) break

      if (batch.length < PAGE_SIZE) break // No more results
    }

    let filtered = allTranscripts

    // Date range filter (Fireflies date is Unix timestamp in ms)
    if (dateFrom) {
      const from = new Date(dateFrom).getTime()
      filtered = filtered.filter((t) => t.date && t.date >= from)
    }
    if (dateTo) {
      const to = new Date(dateTo)
      to.setHours(23, 59, 59, 999)
      filtered = filtered.filter((t) => t.date && t.date <= to.getTime())
    }

    // Client filter via [ClientName | VPx] pattern (fuzzy matching)
    if (client) {
      filtered = filtered.filter((t) => {
        const extracted = extractClientName(t.title)
        return extracted && fuzzyClientMatch(extracted, client)
      })
    }

    // Min duration filter (in minutes)
    if (minDuration) {
      const minSeconds = minDuration * 60
      filtered = filtered.filter(
        (t) => t.duration && t.duration >= minSeconds
      )
    }

    // Return simplified list
    const results = filtered.map((t) => ({
      id: t.id,
      title: t.title,
      date: t.date,
      duration: t.duration,
      durationFormatted: t.duration ? formatDuration(t.duration) : null,
      client: extractClientName(t.title),
      participants: t.meeting_attendees
        ? t.meeting_attendees.map((a) => a.displayName || a.name || a.email)
        : t.participants || [],
      transcriptUrl: t.transcript_url,
    }))

    // Cluster similar client names for the frontend chips
    const allClientNames = results
      .map((r) => r.client)
      .filter((c): c is string => c !== null)
    const clientClusters = clusterClientNames(allClientNames)
    const clusteredClients = Array.from(clientClusters.keys()).sort()

    return NextResponse.json({ transcripts: results, clusteredClients })
  } catch (error) {
    console.error("Fireflies list error:", error)
    return NextResponse.json(
      { error: "Erro ao buscar transcrições do Fireflies" },
      { status: 500 }
    )
  }
}

// POST /api/fireflies — download transcript(s) in chosen format
export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 })
  }

  const body = await request.json()
  const { transcriptIds, format } = body as {
    transcriptIds: string[]
    format: "markdown" | "json" | "txt"
  }

  if (!transcriptIds?.length) {
    return NextResponse.json(
      { error: "Nenhuma transcrição selecionada" },
      { status: 400 }
    )
  }

  if (!["markdown", "json", "txt"].includes(format)) {
    return NextResponse.json(
      { error: "Formato inválido. Use: markdown, json ou txt" },
      { status: 400 }
    )
  }

  try {
    // Fetch transcripts sequentially to avoid Fireflies API rate limits / ECONNRESET
    const detailResults: { id: string; detail: Awaited<ReturnType<typeof getTranscriptDetail>> | null; error?: string }[] = []

    for (const id of transcriptIds) {
      try {
        const detail = await getTranscriptDetail(id)
        detailResults.push({ id, detail })
      } catch (err) {
        console.warn(`Failed to fetch transcript ${id}:`, err)
        detailResults.push({ id, detail: null, error: String(err) })
      }
      // Small delay between requests to avoid rate limiting
      if (transcriptIds.length > 1) {
        await new Promise((r) => setTimeout(r, 300))
      }
    }

    const results: { id: string; title: string; content: string; fileName: string }[] = []
    const usedFileNames = new Set<string>()

    for (const { detail } of detailResults) {
      if (!detail) continue // Skip failed fetches

      const participants = extractParticipants(detail)
      const summary = extractSummary(detail)
      const actionItems = extractActionItems(detail)
      const keywords = extractKeywords(detail)
      const transcriptText = detail.sentences
        ? buildTranscriptText(detail.sentences)
        : "(Sem transcrição disponível)"
      const dateStr = detail.date
        ? new Date(detail.date).toLocaleDateString("pt-BR")
        : "Data desconhecida"
      const durationStr = detail.duration
        ? formatDuration(detail.duration)
        : "Duração desconhecida"
      const clientName = extractClientName(detail.title)

      // Filename pattern: DD-MM-YYYY_MeetingTitle
      const datePrefix = detail.date
        ? new Date(detail.date).toLocaleDateString("pt-BR", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
          }).replace(/\//g, "-")
        : "sem-data"
      const cleanTitle = detail.title
        .replace(/[^a-zA-Z0-9\s\-_]/g, "")
        .replace(/\s+/g, "_")
        .substring(0, 60)
      const safeTitle = `${datePrefix}_${cleanTitle}`

      let content = ""
      const ext = format === "markdown" ? "md" : format

      if (format === "markdown") {
        content = formatMarkdown({
          title: detail.title,
          dateStr,
          durationStr,
          clientName,
          participants,
          summary,
          actionItems,
          keywords,
          transcriptText,
          transcriptUrl: detail.transcript_url,
          audioUrl: detail.audio_url,
        })
      } else if (format === "json") {
        content = JSON.stringify(
          {
            id: detail.id,
            title: detail.title,
            date: dateStr,
            dateTimestamp: detail.date,
            duration: durationStr,
            durationSeconds: detail.duration,
            client: clientName,
            participants,
            summary,
            actionItems,
            keywords,
            transcript: transcriptText,
            transcriptUrl: detail.transcript_url,
            audioUrl: detail.audio_url,
          },
          null,
          2
        )
      } else {
        content = formatTxt({
          title: detail.title,
          dateStr,
          durationStr,
          clientName,
          participants,
          summary,
          actionItems,
          keywords,
          transcriptText,
        })
      }

      // Deduplicate filenames to prevent ZIP overwrites
      let fileName = `${safeTitle}.${ext}`
      let counter = 1
      while (usedFileNames.has(fileName.toLowerCase())) {
        fileName = `${safeTitle}_${counter}.${ext}`
        counter++
      }
      usedFileNames.add(fileName.toLowerCase())

      results.push({ id: detail.id, title: detail.title, content, fileName })
    }

    const skipped = detailResults.filter((r) => !r.detail).length

    return NextResponse.json({ downloads: results, skipped })
  } catch (error) {
    console.error("Fireflies download error:", error)
    return NextResponse.json(
      { error: "Erro ao baixar transcrições" },
      { status: 500 }
    )
  }
}

// =============================================
// Format helpers
// =============================================

interface FormatData {
  title: string
  dateStr: string
  durationStr: string
  clientName: string | null
  participants: string[]
  summary: string | null
  actionItems: string | null
  keywords: string[]
  transcriptText: string
  transcriptUrl?: string | null
  audioUrl?: string | null
}

function formatMarkdown(d: FormatData): string {
  const lines: string[] = []
  lines.push(`# ${d.title}`)
  lines.push("")
  lines.push(`**Data:** ${d.dateStr}`)
  lines.push(`**Duração:** ${d.durationStr}`)
  if (d.clientName) lines.push(`**Cliente:** ${d.clientName}`)
  if (d.participants.length > 0)
    lines.push(`**Participantes:** ${d.participants.join(", ")}`)
  if (d.transcriptUrl) lines.push(`**Link:** ${d.transcriptUrl}`)
  if (d.audioUrl) lines.push(`**Áudio:** ${d.audioUrl}`)
  lines.push("")

  if (d.summary) {
    lines.push("## Resumo")
    lines.push("")
    lines.push(d.summary)
    lines.push("")
  }

  if (d.actionItems) {
    lines.push("## Itens de Ação")
    lines.push("")
    lines.push(d.actionItems)
    lines.push("")
  }

  if (d.keywords.length > 0) {
    lines.push("## Palavras-chave")
    lines.push("")
    lines.push(d.keywords.map((k) => `\`${k}\``).join(", "))
    lines.push("")
  }

  lines.push("## Transcrição")
  lines.push("")
  lines.push(d.transcriptText)

  return lines.join("\n")
}

function formatTxt(d: Omit<FormatData, "transcriptUrl" | "audioUrl">): string {
  const lines: string[] = []
  lines.push(d.title)
  lines.push("=".repeat(d.title.length))
  lines.push("")
  lines.push(`Data: ${d.dateStr}`)
  lines.push(`Duração: ${d.durationStr}`)
  if (d.clientName) lines.push(`Cliente: ${d.clientName}`)
  if (d.participants.length > 0)
    lines.push(`Participantes: ${d.participants.join(", ")}`)
  lines.push("")

  if (d.summary) {
    lines.push("RESUMO")
    lines.push("-".repeat(30))
    lines.push(d.summary)
    lines.push("")
  }

  if (d.actionItems) {
    lines.push("ITENS DE AÇÃO")
    lines.push("-".repeat(30))
    lines.push(d.actionItems)
    lines.push("")
  }

  if (d.keywords.length > 0) {
    lines.push("PALAVRAS-CHAVE")
    lines.push("-".repeat(30))
    lines.push(d.keywords.join(", "))
    lines.push("")
  }

  lines.push("TRANSCRIÇÃO")
  lines.push("-".repeat(30))
  lines.push(d.transcriptText)

  return lines.join("\n")
}
