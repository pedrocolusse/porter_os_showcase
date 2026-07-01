import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

// GET /api/tool-settings - Get enabled/disabled tools for current user
export async function GET() {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Não autenticado" }, { status: 401 })
    }

    const { data: settings, error } = await supabase
      .from("tool_settings")
      .select("tool_id, is_enabled")

    if (error) {
      return NextResponse.json(
        { error: "Erro ao buscar configurações", details: error.message },
        { status: 500 }
      )
    }

    // Build a map: tool_id -> is_enabled
    // Tools not in the table are enabled by default
    const disabledTools: string[] = (settings || [])
      .filter((s) => !s.is_enabled)
      .map((s) => s.tool_id)

    return NextResponse.json({ disabledTools })
  } catch (error: any) {
    return NextResponse.json(
      { error: "Erro interno", details: error.message },
      { status: 500 }
    )
  }
}
