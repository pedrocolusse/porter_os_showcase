import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

// GET /api/clientes/transcripts?client_id=xxx — Non-admin transcript access (RLS-filtered)
export async function GET(request: Request) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Não autenticado" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const clientId = searchParams.get("client_id")
    const id = searchParams.get("id")

    // Single transcript fetch
    if (id) {
      const { data: transcript, error } = await supabase
        .from("client_transcripts")
        .select("*")
        .eq("id", id)
        .eq("is_active", true)
        .single()

      if (error || !transcript) {
        return NextResponse.json({ error: "Transcrição não encontrada" }, { status: 404 })
      }

      // Verify user can access the parent client
      const { data: client } = await supabase
        .from("clients")
        .select("id")
        .eq("id", transcript.client_id)
        .eq("is_active", true)
        .single()

      if (!client) {
        return NextResponse.json({ error: "Sem acesso a esta transcrição" }, { status: 403 })
      }

      return NextResponse.json({ transcript })
    }

    if (!clientId) {
      return NextResponse.json({ error: "client_id é obrigatório" }, { status: 400 })
    }

    // Verify user has access to this client (RLS handles this)
    const { data: client } = await supabase
      .from("clients")
      .select("id")
      .eq("id", clientId)
      .eq("is_active", true)
      .single()

    if (!client) {
      return NextResponse.json({ error: "Cliente não encontrado ou sem acesso" }, { status: 404 })
    }

    // Fetch transcripts (RLS on client_transcripts also checks access)
    const { data: transcripts, error } = await supabase
      .from("client_transcripts")
      .select("id, client_id, title, meeting_date, duration_seconds, participants, summary, keywords, transcript_url, audio_url, synced_at, created_at")
      .eq("client_id", clientId)
      .eq("is_active", true)
      .order("meeting_date", { ascending: false })

    if (error) {
      console.error("Error fetching transcripts:", error)
      return NextResponse.json({ error: "Erro ao buscar transcrições" }, { status: 500 })
    }

    return NextResponse.json({ transcripts: transcripts || [] })
  } catch (error) {
    console.error("Error in clientes transcripts GET:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}
