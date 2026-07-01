import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

// Helper to check if user is admin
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
    return { isAdmin: false, user, error: "Apenas administradores podem gerenciar novidades" }
  }

  return { isAdmin: true, user, error: null }
}

// GET /api/admin/news - Get all news (including inactive) for admin
export async function GET() {
  try {
    const supabase = await createClient()
    const { isAdmin, error: adminError } = await checkAdmin(supabase)

    if (!isAdmin) {
      return NextResponse.json({ error: adminError }, { status: 403 })
    }

    const { data: news, error } = await supabase
      .from("news")
      .select("*")
      .order("display_order", { ascending: false })
      .order("created_at", { ascending: false })

    if (error) {
      console.error("Error fetching news:", error)
      return NextResponse.json({ error: "Erro ao buscar novidades" }, { status: 500 })
    }

    return NextResponse.json({ news })
  } catch (error) {
    console.error("Error in admin news GET:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}

// POST /api/admin/news - Create news item
export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { isAdmin, user, error: adminError } = await checkAdmin(supabase)

    if (!isAdmin) {
      return NextResponse.json({ error: adminError }, { status: 403 })
    }

    const body = await request.json()
    const { title, description, badge_text, badge_color, icon_name, icon_color, link_url, is_active, display_order } =
      body

    if (!title || !description) {
      return NextResponse.json({ error: "Título e descrição são obrigatórios" }, { status: 400 })
    }

    const { data: news, error } = await supabase
      .from("news")
      .insert({
        title,
        description,
        badge_text: badge_text || null,
        badge_color: badge_color || "rose",
        icon_name: icon_name || "FileText",
        icon_color: icon_color || "rose",
        link_url: link_url || null,
        is_active: is_active !== false,
        display_order: display_order || 0,
        created_by: user!.id,
      })
      .select()
      .single()

    if (error) {
      console.error("Error creating news:", error)
      return NextResponse.json({ error: "Erro ao criar novidade" }, { status: 500 })
    }

    return NextResponse.json({ news, message: "Novidade criada com sucesso" })
  } catch (error) {
    console.error("Error in admin news POST:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}

// PUT /api/admin/news - Update news item
export async function PUT(request: Request) {
  try {
    const supabase = await createClient()
    const { isAdmin, error: adminError } = await checkAdmin(supabase)

    if (!isAdmin) {
      return NextResponse.json({ error: adminError }, { status: 403 })
    }

    const body = await request.json()
    const { id, title, description, badge_text, badge_color, icon_name, icon_color, link_url, is_active, display_order } =
      body

    if (!id) {
      return NextResponse.json({ error: "ID é obrigatório" }, { status: 400 })
    }

    if (!title || !description) {
      return NextResponse.json({ error: "Título e descrição são obrigatórios" }, { status: 400 })
    }

    const { data: news, error } = await supabase
      .from("news")
      .update({
        title,
        description,
        badge_text: badge_text || null,
        badge_color: badge_color || "rose",
        icon_name: icon_name || "FileText",
        icon_color: icon_color || "rose",
        link_url: link_url || null,
        is_active: is_active !== false,
        display_order: display_order || 0,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("Error updating news:", error)
      return NextResponse.json({ error: "Erro ao atualizar novidade" }, { status: 500 })
    }

    return NextResponse.json({ news, message: "Novidade atualizada com sucesso" })
  } catch (error) {
    console.error("Error in admin news PUT:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}

// DELETE /api/admin/news - Delete news item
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

    const { error } = await supabase.from("news").delete().eq("id", id)

    if (error) {
      console.error("Error deleting news:", error)
      return NextResponse.json({ error: "Erro ao excluir novidade" }, { status: 500 })
    }

    return NextResponse.json({ message: "Novidade excluída com sucesso" })
  } catch (error) {
    console.error("Error in admin news DELETE:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}
