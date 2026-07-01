import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

// GET /api/clientes/dossier?client_id=xxx — Fetch latest dossier for a client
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

    // Fetch the latest completed dossier (highest version)
    const { data: dossier, error } = await supabase
      .from("client_dossiers")
      .select("*")
      .eq("client_id", clientId)
      .in("generation_status", ["completed", "generating"])
      .order("version", { ascending: false })
      .limit(1)
      .maybeSingle()

    if (error) {
      console.error("Error fetching dossier:", error)
      return NextResponse.json({ error: "Erro ao buscar dossiê" }, { status: 500 })
    }

    // Mark stale "generating" rows as failed (older than 10 min)
    if (dossier && dossier.generation_status === "generating") {
      const createdAt = new Date(dossier.created_at).getTime()
      const tenMinutesAgo = Date.now() - 10 * 60 * 1000
      if (createdAt < tenMinutesAgo) {
        await supabase
          .from("client_dossiers")
          .update({ generation_status: "failed", updated_at: new Date().toISOString() })
          .eq("id", dossier.id)

        // Return the last completed dossier instead
        const { data: completedDossier } = await supabase
          .from("client_dossiers")
          .select("*")
          .eq("client_id", clientId)
          .eq("generation_status", "completed")
          .order("version", { ascending: false })
          .limit(1)
          .maybeSingle()

        return NextResponse.json({ dossier: completedDossier || null })
      }
    }

    return NextResponse.json({ dossier: dossier || null })
  } catch (error) {
    console.error("Error in dossier GET:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}

// PUT /api/clientes/dossier — Save manual edits to dossier content
export async function PUT(request: Request) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Não autenticado" }, { status: 401 })
    }

    const { id, content } = await request.json()

    if (!id || typeof content !== "string") {
      return NextResponse.json({ error: "id e content são obrigatórios" }, { status: 400 })
    }

    const { data: dossier, error } = await supabase
      .from("client_dossiers")
      .update({ content, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("Error updating dossier:", error)
      return NextResponse.json({ error: "Erro ao atualizar dossiê" }, { status: 500 })
    }

    return NextResponse.json({ dossier })
  } catch (error) {
    console.error("Error in dossier PUT:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}
