import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { NextResponse } from "next/server"

export async function POST(request: Request) {
  try {
    // Get authenticated user
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Não autenticado" }, { status: 401 })
    }

    // Check if requesting user is admin
    const { data: adminData } = await supabase
      .from("admins")
      .select("user_id")
      .eq("user_id", user.id)
      .single()

    if (!adminData) {
      return NextResponse.json(
        { error: "Apenas administradores podem conceder privilégios de admin" },
        { status: 403 }
      )
    }

    // Parse request body
    const { user_id } = await request.json()

    if (!user_id) {
      return NextResponse.json({ error: "user_id é obrigatório" }, { status: 400 })
    }

    // Grant admin rights using admin client to bypass RLS
    const adminClient = createAdminClient()
    const { error: grantError } = await adminClient
      .from("admins")
      .insert({
        user_id: user_id,
        granted_by: user.id,
      })

    if (grantError) {
      if (grantError.code === "23505") { // Unique constraint violation
        return NextResponse.json(
          { error: "Usuário já é administrador" },
          { status: 400 }
        )
      }
      return NextResponse.json(
        { error: "Erro ao conceder privilégios de admin", details: grantError.message },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: "Privilégios de administrador concedidos com sucesso",
    })

  } catch (error: any) {
    console.error("Grant admin error:", error)
    return NextResponse.json(
      { error: "Erro ao conceder privilégios", details: error.message },
      { status: 500 }
    )
  }
}
