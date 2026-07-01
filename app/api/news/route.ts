import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

// GET /api/news - Get active news for display
export async function GET() {
  try {
    const supabase = await createClient()

    const { data: news, error } = await supabase
      .from("news")
      .select("*")
      .eq("is_active", true)
      .order("display_order", { ascending: false })
      .order("created_at", { ascending: false })

    if (error) {
      console.error("Error fetching news:", error)
      return NextResponse.json({ error: "Erro ao buscar novidades" }, { status: 500 })
    }

    return NextResponse.json({ news })
  } catch (error) {
    console.error("Error in news GET:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}
