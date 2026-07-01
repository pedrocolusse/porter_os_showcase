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
        { error: "Apenas administradores podem revogar privilégios de admin" },
        { status: 403 }
      )
    }

    // Parse request body
    const { user_id } = await request.json()

    if (!user_id) {
      return NextResponse.json({ error: "user_id é obrigatório" }, { status: 400 })
    }

    // Prevent self-revocation
    if (user_id === user.id) {
      return NextResponse.json(
        { error: "Você não pode revogar seus próprios privilégios de administrador" },
        { status: 400 }
      )
    }

    // Revoke admin rights using admin client to bypass RLS
    const adminClient = createAdminClient()
    const { error: revokeError } = await adminClient
      .from("admins")
      .delete()
      .eq("user_id", user_id)

    if (revokeError) {
      return NextResponse.json(
        { error: "Erro ao revogar privilégios de admin", details: revokeError.message },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: "Privilégios de administrador revogados com sucesso",
    })

  } catch (error: any) {
    console.error("Revoke admin error:", error)
    return NextResponse.json(
      { error: "Erro ao revogar privilégios", details: error.message },
      { status: 500 }
    )
  }
}
