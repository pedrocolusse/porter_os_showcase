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

async function checkAdmin(supabase: Awaited<ReturnType<typeof createClient>>) {
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { isAdmin: false, user: null, error: "Não autenticado" }
  }

  const { data: adminData } = await supabase
    .from("admins")
    .select("user_id")
    .eq("user_id", user.id)
    .single()

  if (!adminData) {
    return { isAdmin: false, user, error: "Apenas administradores podem sincronizar transcrições" }
  }

  return { isAdmin: true, user, error: null }
}

// POST /api/admin/clientes/transcripts/sync
// Body: { client_id?: string } — if provided, only sync for that client. Otherwise sync all.
export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { isAdmin, error: adminError } = await checkAdmin(supabase)

    if (!isAdmin) {
      return NextResponse.json({ error: adminError }, { status: 403 })
    }

    const body = await request.json().catch(() => ({}))
    const targetClientId = body.client_id || null

    // 1. Fetch all active clients (or just one if client_id provided)
    let clientsQuery = supabase
      .from("clients")
      .select("id, company_name")
      .eq("is_active", true)

    if (targetClientId) {
      clientsQuery = clientsQuery.eq("id", targetClientId)
    }

    const { data: clients, error: clientsError } = await clientsQuery

    if (clientsError || !clients || clients.length === 0) {
      return NextResponse.json({ error: "Nenhum cliente encontrado" }, { status: 404 })
    }

    // 2. Fetch existing fireflies_ids to skip duplicates
    const { data: existingTranscripts } = await supabase
      .from("client_transcripts")
      .select("fireflies_id")
      .not("fireflies_id", "is", null)

    const existingIds = new Set(
      (existingTranscripts || []).map((t) => t.fireflies_id)
    )

    // 3. Fetch transcripts from Fireflies with keyword filter
    // Single client: search by client name. All clients: search "VPx" to match pattern.
    const keyword = targetClientId
      ? clients[0].company_name
      : "VPx"

    let allFirefliesTranscripts: Awaited<ReturnType<typeof listTranscripts>> = []
    let skip = 0
    const limit = 50

    while (true) {
      const batch = await listTranscripts(limit, skip, keyword)
      if (batch.length === 0) break
      allFirefliesTranscripts = [...allFirefliesTranscripts, ...batch]
      skip += limit
      if (batch.length < limit) break // last page
    }

    // 4. Match and sync
    let synced = 0
    let skipped = 0
    let unmatched = 0
    const errors: string[] = []

    for (const transcript of allFirefliesTranscripts) {
      // Skip if already synced
      if (existingIds.has(transcript.id)) {
        skipped++
        continue
      }

      // Match to a client by title pattern
      const matchedClient = matchClientByTitle(transcript.title, clients)

      if (!matchedClient) {
        unmatched++
        continue
      }

      // If targeting a specific client, skip transcripts for other clients
      if (targetClientId && matchedClient.id !== targetClientId) {
        continue
      }

      try {
        // Fetch transcript summary + metadata only (no sentences)
        const detail = await getTranscriptSummaryOnly(transcript.id)

        // Use safe extraction helpers
        const participants = extractParticipants(detail)
        const summary = extractSummary(detail)
        const actionItems = extractActionItems(detail)
        const keywords = extractKeywords(detail)
        const outline = extractOutline(detail)
        const shorthandBullet = extractShorthandBullet(detail)

        // Insert into database
        const { error: insertError } = await supabase
          .from("client_transcripts")
          .insert({
            client_id: matchedClient.id,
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
          // Skip duplicate key errors (already synced)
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
        unmatched,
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
