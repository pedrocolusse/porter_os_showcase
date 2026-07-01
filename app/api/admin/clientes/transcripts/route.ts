import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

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
    return { isAdmin: false, user, error: "Apenas administradores podem gerenciar transcrições" }
  }

  return { isAdmin: true, user, error: null }
}

// GET /api/admin/clientes/transcripts?client_id=xxx
export async function GET(request: Request) {
  try {
    const supabase = await createClient()
    const { isAdmin, error: adminError } = await checkAdmin(supabase)

    if (!isAdmin) {
      return NextResponse.json({ error: adminError }, { status: 403 })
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
        .single()

      if (error) {
        return NextResponse.json({ error: "Transcrição não encontrada" }, { status: 404 })
      }

      return NextResponse.json({ transcript })
    }

    if (!clientId) {
      return NextResponse.json({ error: "client_id é obrigatório" }, { status: 400 })
    }

    const { data: transcripts, error } = await supabase
      .from("client_transcripts")
      .select("id, client_id, fireflies_id, title, meeting_date, duration_seconds, participants, summary, keywords, transcript_url, audio_url, is_active, synced_at, created_at")
      .eq("client_id", clientId)
      .eq("is_active", true)
      .order("meeting_date", { ascending: false })

    if (error) {
      console.error("Error fetching transcripts:", error)
      return NextResponse.json({ error: "Erro ao buscar transcrições" }, { status: 500 })
    }

    return NextResponse.json({ transcripts: transcripts || [] })
  } catch (error) {
    console.error("Error in admin transcripts GET:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}

// DELETE /api/admin/clientes/transcripts - Soft delete a transcript
export async function DELETE(request: Request) {
  try {
    const supabase = await createClient()
    const { isAdmin, error: adminError } = await checkAdmin(supabase)

    if (!isAdmin) {
      return NextResponse.json({ error: adminError }, { status: 403 })
    }

    const body = await request.json()
    const { id } = body

    if (!id) {
      return NextResponse.json({ error: "ID é obrigatório" }, { status: 400 })
    }

    const { error } = await supabase
      .from("client_transcripts")
      .update({ is_active: false })
      .eq("id", id)

    if (error) {
      console.error("Error deleting transcript:", error)
      return NextResponse.json({ error: "Erro ao excluir transcrição" }, { status: 500 })
    }

    return NextResponse.json({ message: "Transcrição excluída com sucesso" })
  } catch (error) {
    console.error("Error in admin transcripts DELETE:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}
