import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

// GET /api/documents - Get active documents by section
export async function GET(request: Request) {
  try {
    const supabase = await createClient()

    // Get section from query params
    const { searchParams } = new URL(request.url)
    const section = searchParams.get("section")

    if (!section) {
      return NextResponse.json({ error: "Seção é obrigatória" }, { status: 400 })
    }

    const { data: documents, error } = await supabase
      .from("documents")
      .select("*")
      .eq("section", section)
      .eq("is_active", true)
      .order("display_order", { ascending: false })
      .order("created_at", { ascending: false })

    if (error) {
      console.error("Error fetching documents:", error)
      return NextResponse.json({ error: "Erro ao buscar documentos" }, { status: 500 })
    }

    return NextResponse.json({ documents })
  } catch (error) {
    console.error("Error in documents GET:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}
