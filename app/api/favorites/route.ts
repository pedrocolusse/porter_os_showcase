import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

// GET /api/favorites - Get user's favorites
export async function GET() {
  try {
    const supabase = await createClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Não autenticado" }, { status: 401 })
    }

    const { data: favorites, error } = await supabase
      .from("favorites")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })

    if (error) {
      console.error("Error fetching favorites:", error)
      return NextResponse.json({ error: "Erro ao buscar favoritos" }, { status: 500 })
    }

    return NextResponse.json({ favorites })
  } catch (error) {
    console.error("Error in favorites GET:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}

// POST /api/favorites - Add a favorite
export async function POST(request: Request) {
  try {
    const supabase = await createClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Não autenticado" }, { status: 401 })
    }

    const body = await request.json()
    const { item_type, item_id } = body

    if (!item_type || !item_id) {
      return NextResponse.json({ error: "item_type e item_id são obrigatórios" }, { status: 400 })
    }

    // Validate item_type
    const validTypes = ["tool", "process", "template", "knowledge"]
    if (!validTypes.includes(item_type)) {
      return NextResponse.json({ error: "item_type inválido" }, { status: 400 })
    }

    const { data: favorite, error } = await supabase
      .from("favorites")
      .insert({
        user_id: user.id,
        item_type,
        item_id,
      })
      .select()
      .single()

    if (error) {
      // Check if it's a duplicate error
      if (error.code === "23505") {
        return NextResponse.json({ error: "Item já está nos favoritos" }, { status: 409 })
      }
      console.error("Error adding favorite:", error)
      return NextResponse.json({ error: "Erro ao adicionar favorito" }, { status: 500 })
    }

    return NextResponse.json({ favorite, message: "Adicionado aos favoritos" })
  } catch (error) {
    console.error("Error in favorites POST:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}

// DELETE /api/favorites - Remove a favorite
export async function DELETE(request: Request) {
  try {
    const supabase = await createClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Não autenticado" }, { status: 401 })
    }

    const body = await request.json()
    const { item_type, item_id } = body

    if (!item_type || !item_id) {
      return NextResponse.json({ error: "item_type e item_id são obrigatórios" }, { status: 400 })
    }

    const { error } = await supabase
      .from("favorites")
      .delete()
      .eq("user_id", user.id)
      .eq("item_type", item_type)
      .eq("item_id", item_id)

    if (error) {
      console.error("Error removing favorite:", error)
      return NextResponse.json({ error: "Erro ao remover favorito" }, { status: 500 })
    }

    return NextResponse.json({ message: "Removido dos favoritos" })
  } catch (error) {
    console.error("Error in favorites DELETE:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}
