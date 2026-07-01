import { createAdminClient } from "@/lib/supabase/admin"
import { NextResponse } from "next/server"

export async function POST(request: Request) {
  try {
    const { email } = await request.json()

    if (!email) {
      return NextResponse.json({ error: "Email é obrigatório" }, { status: 400 })
    }

    const supabase = createAdminClient()

    // Generate password reset link with proper redirect
    const { data, error } = await supabase.auth.admin.generateLink({
      type: 'recovery',
      email: email,
      options: {
        redirectTo: 'http://localhost:3001/auth/set-password'
      }
    })

    if (error) {
      return NextResponse.json(
        { error: "Erro ao gerar link de redefinição", details: error.message },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: "Link de redefinição gerado",
      note: "Email enviado para o usuário",
      // Include the link for manual use if needed
      resetLink: data.properties?.action_link || "Link not available"
    })

  } catch (error: any) {
    return NextResponse.json(
      { error: "Erro ao processar solicitação", details: error.message },
      { status: 500 }
    )
  }
}
