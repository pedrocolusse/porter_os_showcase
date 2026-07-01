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
    return { isAdmin: false, user, error: "Apenas administradores podem gerenciar acesso" }
  }

  return { isAdmin: true, user, error: null }
}

// GET /api/admin/clientes/access?client_id=xxx - Get access config for a client
export async function GET(request: Request) {
  try {
    const supabase = await createClient()
    const { isAdmin, error: adminError } = await checkAdmin(supabase)

    if (!isAdmin) {
      return NextResponse.json({ error: adminError }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const clientId = searchParams.get("client_id")

    if (!clientId) {
      return NextResponse.json({ error: "client_id é obrigatório" }, { status: 400 })
    }

    // Fetch assigned squads
    const { data: clientSquads, error: squadsError } = await supabase
      .from("client_squads")
      .select("id, squad_id, created_at, squads(id, name)")
      .eq("client_id", clientId)

    if (squadsError) {
      console.error("Error fetching client squads:", squadsError)
    }

    // Fetch assigned individual users
    const { data: clientUsers, error: usersError } = await supabase
      .from("client_users")
      .select("id, user_id, created_at")
      .eq("client_id", clientId)

    if (usersError) {
      console.error("Error fetching client users:", usersError)
    }

    return NextResponse.json({
      squads: clientSquads || [],
      users: clientUsers || [],
    })
  } catch (error) {
    console.error("Error in admin clientes access GET:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}

// POST /api/admin/clientes/access - Set access for a client (replace all)
export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { isAdmin, error: adminError } = await checkAdmin(supabase)

    if (!isAdmin) {
      return NextResponse.json({ error: adminError }, { status: 403 })
    }

    const body = await request.json()
    const { client_id, squad_ids, user_ids } = body

    if (!client_id) {
      return NextResponse.json({ error: "client_id é obrigatório" }, { status: 400 })
    }

    // Replace squad assignments
    if (Array.isArray(squad_ids)) {
      await supabase.from("client_squads").delete().eq("client_id", client_id)

      if (squad_ids.length > 0) {
        const squadInserts = squad_ids.map((squadId: string) => ({
          client_id,
          squad_id: squadId,
        }))

        const { error: squadError } = await supabase
          .from("client_squads")
          .insert(squadInserts)

        if (squadError) {
          console.error("Error setting client squads:", squadError)
          return NextResponse.json({ error: "Erro ao definir squads do cliente" }, { status: 500 })
        }
      }
    }

    // Replace individual user assignments
    if (Array.isArray(user_ids)) {
      await supabase.from("client_users").delete().eq("client_id", client_id)

      if (user_ids.length > 0) {
        const userInserts = user_ids.map((userId: string) => ({
          client_id,
          user_id: userId,
        }))

        const { error: userError } = await supabase
          .from("client_users")
          .insert(userInserts)

        if (userError) {
          console.error("Error setting client users:", userError)
          return NextResponse.json({ error: "Erro ao definir usuários do cliente" }, { status: 500 })
        }
      }
    }

    return NextResponse.json({ message: "Acesso do cliente atualizado com sucesso" })
  } catch (error) {
    console.error("Error in admin clientes access POST:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}
