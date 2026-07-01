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
    return { isAdmin: false, user, error: "Apenas administradores podem gerenciar eventos" }
  }

  return { isAdmin: true, user, error: null }
}

// GET /api/admin/calendar-events - Get all events for admin
export async function GET() {
  try {
    const supabase = await createClient()
    const { isAdmin, error: adminError } = await checkAdmin(supabase)

    if (!isAdmin) {
      return NextResponse.json({ error: adminError }, { status: 403 })
    }

    const { data: events, error } = await supabase
      .from("calendar_events")
      .select("*")
      .order("event_date", { ascending: false })

    if (error) {
      console.error("Error fetching calendar events:", error)
      return NextResponse.json({ error: "Erro ao buscar eventos" }, { status: 500 })
    }

    return NextResponse.json({ events })
  } catch (error) {
    console.error("Error in admin calendar-events GET:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}

// POST /api/admin/calendar-events - Create event
export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { isAdmin, user, error: adminError } = await checkAdmin(supabase)

    if (!isAdmin) {
      return NextResponse.json({ error: adminError }, { status: 403 })
    }

    const body = await request.json()
    const { title, description, event_date, event_type, color, is_active } = body

    if (!title || !event_date || !event_type) {
      return NextResponse.json(
        { error: "Título, data e tipo são obrigatórios" },
        { status: 400 }
      )
    }

    // Validate event_type
    const validTypes = ["holiday", "event", "deadline"]
    if (!validTypes.includes(event_type)) {
      return NextResponse.json({ error: "Tipo de evento inválido" }, { status: 400 })
    }

    const { data: event, error } = await supabase
      .from("calendar_events")
      .insert({
        title,
        description: description || null,
        event_date,
        event_type,
        color: color || "primary",
        is_active: is_active !== false,
        created_by: user!.id,
      })
      .select()
      .single()

    if (error) {
      console.error("Error creating calendar event:", error)
      return NextResponse.json({ error: "Erro ao criar evento" }, { status: 500 })
    }

    return NextResponse.json({ event, message: "Evento criado com sucesso" })
  } catch (error) {
    console.error("Error in admin calendar-events POST:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}

// PUT /api/admin/calendar-events - Update event
export async function PUT(request: Request) {
  try {
    const supabase = await createClient()
    const { isAdmin, error: adminError } = await checkAdmin(supabase)

    if (!isAdmin) {
      return NextResponse.json({ error: adminError }, { status: 403 })
    }

    const body = await request.json()
    const { id, title, description, event_date, event_type, color, is_active } = body

    if (!id) {
      return NextResponse.json({ error: "ID é obrigatório" }, { status: 400 })
    }

    if (!title || !event_date || !event_type) {
      return NextResponse.json(
        { error: "Título, data e tipo são obrigatórios" },
        { status: 400 }
      )
    }

    const { data: event, error } = await supabase
      .from("calendar_events")
      .update({
        title,
        description: description || null,
        event_date,
        event_type,
        color: color || "primary",
        is_active: is_active !== false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("Error updating calendar event:", error)
      return NextResponse.json({ error: "Erro ao atualizar evento" }, { status: 500 })
    }

    return NextResponse.json({ event, message: "Evento atualizado com sucesso" })
  } catch (error) {
    console.error("Error in admin calendar-events PUT:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}

// DELETE /api/admin/calendar-events - Delete event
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

    const { error } = await supabase.from("calendar_events").delete().eq("id", id)

    if (error) {
      console.error("Error deleting calendar event:", error)
      return NextResponse.json({ error: "Erro ao excluir evento" }, { status: 500 })
    }

    return NextResponse.json({ message: "Evento excluído com sucesso" })
  } catch (error) {
    console.error("Error in admin calendar-events DELETE:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}
