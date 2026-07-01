import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

// GET /api/admin/tool-settings - Get all tool settings (admin)
export async function GET() {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Não autenticado" }, { status: 401 })
    }

    // Check admin
    const { data: adminData } = await supabase
      .from("admins")
      .select("user_id")
      .eq("user_id", user.id)
      .single()

    if (!adminData) {
      return NextResponse.json({ error: "Acesso negado" }, { status: 403 })
    }

    const { data: settings, error } = await supabase
      .from("tool_settings")
      .select("*")

    if (error) {
      return NextResponse.json(
        { error: "Erro ao buscar configurações", details: error.message },
        { status: 500 }
      )
    }

    return NextResponse.json({ settings: settings || [] })
  } catch (error: any) {
    return NextResponse.json(
      { error: "Erro interno", details: error.message },
      { status: 500 }
    )
  }
}

// PUT /api/admin/tool-settings - Toggle a tool on/off
export async function PUT(request: Request) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Não autenticado" }, { status: 401 })
    }

    // Check admin
    const { data: adminData } = await supabase
      .from("admins")
      .select("user_id")
      .eq("user_id", user.id)
      .single()

    if (!adminData) {
      return NextResponse.json({ error: "Acesso negado" }, { status: 403 })
    }

    const { tool_id, is_enabled } = await request.json()

    if (!tool_id || typeof is_enabled !== "boolean") {
      return NextResponse.json(
        { error: "tool_id e is_enabled são obrigatórios" },
        { status: 400 }
      )
    }

    const { data, error } = await supabase
      .from("tool_settings")
      .upsert(
        {
          tool_id,
          is_enabled,
          updated_at: new Date().toISOString(),
          updated_by: user.id,
        },
        { onConflict: "tool_id" }
      )
      .select()
      .single()

    if (error) {
      return NextResponse.json(
        { error: "Erro ao atualizar configuração", details: error.message },
        { status: 500 }
      )
    }

    return NextResponse.json({ success: true, setting: data })
  } catch (error: any) {
    return NextResponse.json(
      { error: "Erro interno", details: error.message },
      { status: 500 }
    )
  }
}
