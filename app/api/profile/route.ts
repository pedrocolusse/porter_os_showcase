import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

// GET /api/profile - Get current user's profile
export async function GET() {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Não autenticado" }, { status: 401 })
    }

    const { data: profile, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single()

    if (error) {
      return NextResponse.json(
        { error: "Erro ao buscar perfil", details: error.message },
        { status: 500 }
      )
    }

    // Check if user is admin
    const { data: adminData } = await supabase
      .from("admins")
      .select("user_id")
      .eq("user_id", user.id)
      .single()

    const isAdmin = !!adminData

    // Check if user has any clients allocated (direct, via squad, power_user, or admin)
    let hasClients = false
    if (isAdmin) {
      hasClients = true
    } else {
      // Check power_user
      const { data: powerUser } = await supabase
        .from("power_users")
        .select("user_id")
        .eq("user_id", user.id)
        .single()

      if (powerUser) {
        hasClients = true
      } else {
        // Check direct client assignment
        const { count: directCount } = await supabase
          .from("client_users")
          .select("id", { count: "exact", head: true })
          .eq("user_id", user.id)

        if (directCount && directCount > 0) {
          hasClients = true
        } else {
          // Check squad-based client assignment
          const { data: squads } = await supabase
            .from("squad_members")
            .select("squad_id")
            .eq("user_id", user.id)

          if (squads && squads.length > 0) {
            const squadIds = squads.map((s) => s.squad_id)
            const { count: squadClientCount } = await supabase
              .from("client_squads")
              .select("id", { count: "exact", head: true })
              .in("squad_id", squadIds)

            if (squadClientCount && squadClientCount > 0) {
              hasClients = true
            }
          }
        }
      }
    }

    return NextResponse.json({
      ...profile,
      is_admin: isAdmin,
      has_clients: hasClients,
    })
  } catch (error: any) {
    return NextResponse.json(
      { error: "Erro ao buscar perfil", details: error.message },
      { status: 500 }
    )
  }
}

// PUT /api/profile - Update current user's profile
export async function PUT(request: Request) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Não autenticado" }, { status: 401 })
    }

    const updates = await request.json()

    // Don't allow updating id or email through this endpoint
    delete updates.id
    delete updates.email
    delete updates.created_at

    updates.updated_at = new Date().toISOString()

    const { data, error } = await supabase
      .from("profiles")
      .update(updates)
      .eq("id", user.id)
      .select()
      .single()

    if (error) {
      return NextResponse.json(
        { error: "Erro ao atualizar perfil", details: error.message },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      profile: data,
    })
  } catch (error: any) {
    return NextResponse.json(
      { error: "Erro ao atualizar perfil", details: error.message },
      { status: 500 }
    )
  }
}
