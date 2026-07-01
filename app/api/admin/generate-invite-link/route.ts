import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { NextResponse } from "next/server"

export async function POST(request: Request) {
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
        { error: "Apenas administradores podem gerar links de convite" },
        { status: 403 }
      )
    }

    // Parse request body
    const { email } = await request.json()

    if (!email) {
      return NextResponse.json({ error: "Email é obrigatório" }, { status: 400 })
    }

    const adminClient = createAdminClient()

    // Get the app URL for redirect
    const appUrl = process.env.NEXT_PUBLIC_APP_URL
      || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null)
      || "http://localhost:3000"

    // Generate invite link
    const { data, error } = await adminClient.auth.admin.generateLink({
      type: "invite",
      email: email,
      options: {
        redirectTo: `${appUrl}/auth/set-password`,
      },
    })

    if (error) {
      return NextResponse.json(
        { error: "Erro ao gerar link", details: error.message },
        { status: 500 }
      )
    }

    // The invite link
    const inviteLink = data.properties?.action_link || ""

    return NextResponse.json({
      success: true,
      inviteLink,
      message: "Link de convite gerado com sucesso",
      note: "Copie este link e envie manualmente para o usuário",
    })
  } catch (error: any) {
    console.error("Generate link error:", error)
    return NextResponse.json(
      { error: "Erro ao gerar link", details: error.message },
      { status: 500 }
    )
  }
}
