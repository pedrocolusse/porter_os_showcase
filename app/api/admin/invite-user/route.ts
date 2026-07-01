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

    // Check if user is admin
    const { data: adminData } = await supabase
      .from("admins")
      .select("user_id")
      .eq("user_id", user.id)
      .single()

    if (!adminData) {
      return NextResponse.json(
        { error: "Apenas administradores podem convidar usuários" },
        { status: 403 }
      )
    }

    // Parse request body
    const { email, full_name } = await request.json()

    if (!email) {
      return NextResponse.json({ error: "Email é obrigatório" }, { status: 400 })
    }

    const adminClient = createAdminClient()

    // Get the app URL for redirect (use NEXT_PUBLIC_APP_URL or fallback to VERCEL_URL)
    const appUrl = process.env.NEXT_PUBLIC_APP_URL
      || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null)
      || "http://localhost:3000"

    console.log("[invite-user] Sending invite to:", email)
    console.log("[invite-user] Redirect URL:", `${appUrl}/auth/callback/invite`)

    // Use inviteUserByEmail to create user AND send invitation email via Resend
    const { data: inviteData, error: inviteError } = await adminClient.auth.admin.inviteUserByEmail(
      email,
      {
        data: {
          full_name: full_name || "",
          invited: true,
        },
        redirectTo: `${appUrl}/auth/callback/invite`,
      }
    )

    if (inviteError) {
      console.error("[invite-user] Invite error details:", inviteError)
      if (inviteError.message.includes("already registered") || inviteError.message.includes("already been registered")) {
        return NextResponse.json(
          { error: "Este email já está registrado" },
          { status: 400 }
        )
      }
      return NextResponse.json(
        { error: "Erro ao convidar usuário", details: inviteError.message },
        { status: 500 }
      )
    }

    if (!inviteData.user) {
      return NextResponse.json(
        { error: "Erro ao criar usuário" },
        { status: 500 }
      )
    }

    console.log("[invite-user] User created successfully:", inviteData.user.id)

    // Create profile for new user
    const { error: profileError } = await adminClient
      .from("profiles")
      .insert({
        id: inviteData.user.id,
        email: email,
        full_name: full_name || "",
      })

    if (profileError) {
      console.error("[invite-user] Profile creation error:", profileError)
    }

    return NextResponse.json({
      success: true,
      message: "Convite enviado com sucesso! O usuário receberá um email com instruções.",
      user: {
        id: inviteData.user.id,
        email: email,
        full_name: full_name || "",
      },
      emailSent: true,
    })

  } catch (error: any) {
    console.error("[invite-user] Error:", error)
    return NextResponse.json(
      { error: "Erro ao convidar usuário", details: error.message },
      { status: 500 }
    )
  }
}
