import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { NextResponse } from "next/server"

export async function GET() {
  try {
    // Check authentication
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Não autenticado" }, { status: 401 })
    }

    // Check if user is admin
    const { data: adminData } = await supabase
      .from("admins")
      .select("user_id")
      .eq("user_id", user.id)
      .single()

    if (!adminData) {
      return NextResponse.json(
        { error: "Apenas administradores podem visualizar usuários" },
        { status: 403 }
      )
    }

    // Get all users with admin client
    const adminClient = createAdminClient()

    // Get all auth users
    const { data: authUsers, error: authError } = await adminClient.auth.admin.listUsers()

    if (authError) {
      return NextResponse.json(
        { error: "Erro ao buscar usuários", details: authError.message },
        { status: 500 }
      )
    }

    // Get all profiles (using admin client to bypass RLS)
    const { data: profiles, error: profilesError } = await adminClient
      .from("profiles")
      .select("*")

    if (profilesError) {
      console.error("Error fetching profiles:", profilesError)
    }

    // Get all admins (using admin client to bypass RLS)
    const { data: admins, error: adminsError } = await adminClient
      .from("admins")
      .select("user_id")

    if (adminsError) {
      console.error("Error fetching admins:", adminsError)
    }

    // Combine data
    const users = authUsers.users.map((authUser) => {
      const profile = profiles?.find((p) => p.id === authUser.id)
      const isAdmin = admins?.some((a) => a.user_id === authUser.id)

      return {
        id: authUser.id,
        email: authUser.email || "",
        full_name: profile?.full_name || "",
        department: profile?.department || "",
        city: profile?.city || "",
        created_at: authUser.created_at,
        is_admin: isAdmin || false,
      }
    })

    return NextResponse.json({
      success: true,
      users,
    })
  } catch (error: any) {
    console.error("List users error:", error)
    return NextResponse.json(
      { error: "Erro ao listar usuários", details: error.message },
      { status: 500 }
    )
  }
}
