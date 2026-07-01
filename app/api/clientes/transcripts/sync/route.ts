import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"
import {
  listTranscripts,
  getTranscriptSummaryOnly,
  matchClientByTitle,
  extractParticipants,
  extractSummary,
  extractActionItems,
  extractKeywords,
  extractOutline,
  extractShorthandBullet,
} from "@/lib/fireflies"

// POST /api/clientes/transcripts/sync
// Body: { client_id: string } — sync Fireflies transcripts for a specific client
// Available to any authenticated user with access to the client (not admin-only)
export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Não autenticado" }, { status: 401 })
    }

    const body = await request.json().catch(() => ({}))
    const clientId = body.client_id

    if (!clientId) {
      return NextResponse.json({ error: "client_id é obrigatório" }, { status: 400 })
    }

    // Verify user has access to this client (RLS handles this)
    const { data: client } = await supabase
      .from("clients")
      .select("id, company_name")
      .eq("id", clientId)
      .eq("is_active", true)
      .single()

    if (!client) {
      return NextResponse.json({ error: "Cliente não encontrado ou sem acesso" }, { status: 404 })
    }

    // Fetch existing fireflies_ids to skip duplicates
    const { data: existingTranscripts } = await supabase
      .from("client_transcripts")
      .select("fireflies_id")
      .eq("client_id", clientId)
      .not("fireflies_id", "is", null)

    const existingIds = new Set(
      (existingTranscripts || []).map((t) => t.fireflies_id)
    )

    // Fetch transcripts from Fireflies filtered by client name
    let allFirefliesTranscripts: Awaited<ReturnType<typeof listTranscripts>> = []
    let skip = 0
    const limit = 50

    while (true) {
      const batch = await listTranscripts(limit, skip, client.company_name)
      if (batch.length === 0) break
      allFirefliesTranscripts = [...allFirefliesTranscripts, ...batch]
      skip += limit
      if (batch.length < limit) break
    }

    // Match and sync
    let synced = 0
    let skipped = 0
    const errors: string[] = []

    for (const transcript of allFirefliesTranscripts) {
      if (existingIds.has(transcript.id)) {
        skipped++
        continue
      }

      // Match to client by title pattern
      const matchedClient = matchClientByTitle(transcript.title, [client])
      if (!matchedClient) {
        continue
      }

      try {
        const detail = await getTranscriptSummaryOnly(transcript.id)

        const participants = extractParticipants(detail)
        const summary = extractSummary(detail)
        const actionItems = extractActionItems(detail)
        const keywords = extractKeywords(detail)
        const outline = extractOutline(detail)
        const shorthandBullet = extractShorthandBullet(detail)

        const { error: insertError } = await supabase
          .from("client_transcripts")
          .insert({
            client_id: clientId,
            fireflies_id: detail.id,
            title: detail.title,
            meeting_date: detail.date ? new Date(detail.date).toISOString() : null,
            duration_seconds: detail.duration || null,
            participants,
            transcript_text: null,
            summary,
            action_items: actionItems,
            keywords,
            outline,
            shorthand_bullet: shorthandBullet,
            transcript_url: detail.transcript_url || null,
            audio_url: detail.audio_url || null,
          })

        if (insertError) {
          if (insertError.code === "23505") {
            skipped++
          } else {
            console.error(`Error inserting transcript ${detail.id}:`, insertError)
            errors.push(`${detail.title}: ${insertError.message}`)
          }
        } else {
          synced++
        }
      } catch (detailError) {
        console.error(`Error fetching detail for ${transcript.id}:`, detailError)
        errors.push(`${transcript.title}: Erro ao buscar detalhes`)
      }
    }

    return NextResponse.json({
      message: "Sincronização concluída",
      stats: {
        total_fetched: allFirefliesTranscripts.length,
        synced,
        skipped,
        errors: errors.length,
      },
      errors: errors.length > 0 ? errors : undefined,
    })
  } catch (error) {
    console.error("Error in transcript sync:", error)
    const message = error instanceof Error ? error.message : "Erro interno do servidor"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
