import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

// GET /api/clientes - Get clients accessible to the current user (via RLS)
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
    const search = searchParams.get("search")
    const id = searchParams.get("id")

    // Single client fetch
    if (id) {
      const { data: client, error } = await supabase
        .from("clients")
        .select("*")
        .eq("id", id)
        .eq("is_active", true)
        .single()

      if (error) {
        console.error("Error fetching client:", error)
        return NextResponse.json({ error: "Cliente não encontrado" }, { status: 404 })
      }

      return NextResponse.json({ client })
    }

    // List accessible clients (RLS handles filtering)
    let query = supabase
      .from("clients")
      .select("*")
      .eq("is_active", true)
      .order("company_name", { ascending: true })

    if (search) {
      query = query.ilike("company_name", `%${search}%`)
    }

    const { data: clients, error } = await query

    if (error) {
      console.error("Error fetching clients:", error)
      return NextResponse.json({ error: "Erro ao buscar clientes" }, { status: 500 })
    }

    return NextResponse.json({ clients })
  } catch (error) {
    console.error("Error in clientes GET:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}
