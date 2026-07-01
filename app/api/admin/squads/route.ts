import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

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
    return { isAdmin: false, user, error: "Apenas administradores podem gerenciar squads" }
  }

  return { isAdmin: true, user, error: null }
}

// GET /api/admin/squads - List all squads with member count, or single squad with members
export async function GET(request: Request) {
  try {
    const supabase = await createClient()
    const { isAdmin, error: adminError } = await checkAdmin(supabase)

    if (!isAdmin) {
      return NextResponse.json({ error: adminError }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (id) {
      const { data: squad, error } = await supabase
        .from("squads")
        .select("*, squad_members(id, user_id, created_at)")
        .eq("id", id)
        .single()

      if (error) {
        console.error("Error fetching squad:", error)
        return NextResponse.json({ error: "Squad não encontrado" }, { status: 404 })
      }

      return NextResponse.json({ squad })
    }

    const { data: squads, error } = await supabase
      .from("squads")
      .select("*, squad_members(id)")
      .order("name", { ascending: true })

    if (error) {
      console.error("Error fetching squads:", error)
      return NextResponse.json({ error: "Erro ao buscar squads" }, { status: 500 })
    }

    // Add member_count to each squad
    const squadsWithCount = squads.map((s) => ({
      ...s,
      member_count: s.squad_members?.length || 0,
      squad_members: undefined,
    }))

    return NextResponse.json({ squads: squadsWithCount })
  } catch (error) {
    console.error("Error in admin squads GET:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}

// POST /api/admin/squads - Create a new squad
export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { isAdmin, user, error: adminError } = await checkAdmin(supabase)

    if (!isAdmin) {
      return NextResponse.json({ error: adminError }, { status: 403 })
    }

    const body = await request.json()
    const { name, description, members } = body

    if (!name) {
      return NextResponse.json({ error: "Nome do squad é obrigatório" }, { status: 400 })
    }

    const { data: squad, error } = await supabase
      .from("squads")
      .insert({
        name,
        description: description || null,
        created_by: user!.id,
      })
      .select()
      .single()

    if (error) {
      if (error.code === "23505") {
        return NextResponse.json({ error: "Já existe um squad com este nome" }, { status: 400 })
      }
      console.error("Error creating squad:", error)
      return NextResponse.json({ error: "Erro ao criar squad" }, { status: 500 })
    }

    // Add members if provided
    if (members && Array.isArray(members) && members.length > 0) {
      const memberInserts = members.map((userId: string) => ({
        squad_id: squad.id,
        user_id: userId,
      }))

      const { error: membersError } = await supabase
        .from("squad_members")
        .insert(memberInserts)

      if (membersError) {
        console.error("Error adding squad members:", membersError)
      }
    }

    return NextResponse.json({ squad, message: "Squad criado com sucesso" }, { status: 201 })
  } catch (error) {
    console.error("Error in admin squads POST:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}

// PUT /api/admin/squads - Update squad and sync members
export async function PUT(request: Request) {
  try {
    const supabase = await createClient()
    const { isAdmin, error: adminError } = await checkAdmin(supabase)

    if (!isAdmin) {
      return NextResponse.json({ error: adminError }, { status: 403 })
    }

    const body = await request.json()
    const { id, name, description, is_active, members } = body

    if (!id) {
      return NextResponse.json({ error: "ID é obrigatório" }, { status: 400 })
    }

    if (!name) {
      return NextResponse.json({ error: "Nome do squad é obrigatório" }, { status: 400 })
    }

    const { data: squad, error } = await supabase
      .from("squads")
      .update({
        name,
        description: description || null,
        is_active: is_active !== false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single()

    if (error) {
      if (error.code === "23505") {
        return NextResponse.json({ error: "Já existe um squad com este nome" }, { status: 400 })
      }
      console.error("Error updating squad:", error)
      return NextResponse.json({ error: "Erro ao atualizar squad" }, { status: 500 })
    }

    // Sync members if provided (delete all + re-insert)
    if (members && Array.isArray(members)) {
      await supabase.from("squad_members").delete().eq("squad_id", id)

      if (members.length > 0) {
        const memberInserts = members.map((userId: string) => ({
          squad_id: id,
          user_id: userId,
        }))

        const { error: membersError } = await supabase
          .from("squad_members")
          .insert(memberInserts)

        if (membersError) {
          console.error("Error syncing squad members:", membersError)
        }
      }
    }

    return NextResponse.json({ squad, message: "Squad atualizado com sucesso" })
  } catch (error) {
    console.error("Error in admin squads PUT:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}

// DELETE /api/admin/squads - Delete a squad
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

    const { error } = await supabase.from("squads").delete().eq("id", id)

    if (error) {
      console.error("Error deleting squad:", error)
      return NextResponse.json({ error: "Erro ao excluir squad" }, { status: 500 })
    }

    return NextResponse.json({ message: "Squad excluído com sucesso" })
  } catch (error) {
    console.error("Error in admin squads DELETE:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}
