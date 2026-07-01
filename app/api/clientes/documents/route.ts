import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

// GET /api/clientes/documents?client_id=xxx - Get documents for an accessible client (via RLS)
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

    // Verify user has access to this client (RLS will handle this)
    const { data: client, error: clientError } = await supabase
      .from("clients")
      .select("id")
      .eq("id", clientId)
      .eq("is_active", true)
      .single()

    if (clientError || !client) {
      return NextResponse.json({ error: "Cliente não encontrado ou sem acesso" }, { status: 404 })
    }

    // Fetch documents (RLS on client_documents also checks access)
    const { data: documents, error } = await supabase
      .from("client_documents")
      .select("*, client_document_tags(id, tag)")
      .eq("client_id", clientId)
      .eq("is_active", true)
      .order("created_at", { ascending: false })

    if (error) {
      console.error("Error fetching documents:", error)
      return NextResponse.json({ error: "Erro ao buscar documentos" }, { status: 500 })
    }

    // Rename tags for consistency
    const docsWithTags = (documents || []).map((doc) => ({
      ...doc,
      tags: doc.client_document_tags,
      client_document_tags: undefined,
    }))

    return NextResponse.json({ documents: docsWithTags })
  } catch (error) {
    console.error("Error in clientes documents GET:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}
