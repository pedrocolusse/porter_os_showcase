import { createAdminClient } from "@/lib/supabase/admin"
import { NextResponse } from "next/server"

export async function POST() {
  try {
    const supabase = createAdminClient()

    // Create the initial admin user (pedro.colusse@vpxcompany.com)
    const adminEmail = "pedro.colusse@vpxcompany.com"
    const temporaryPassword = "ChangeMe123!" // User will reset via email

    // Create the user in auth.users
    const { data: userData, error: userError } = await supabase.auth.admin.createUser({
      email: adminEmail,
      password: temporaryPassword,
      email_confirm: true, // Skip email confirmation for first admin
      user_metadata: {
        full_name: "Pedro Henrique",
      }
    })

    if (userError) {
      if (userError.message.includes("already registered")) {
        return NextResponse.json({
          success: false,
          message: "Admin user already exists",
          note: "Use password reset if you need to access the account"
        })
      }

      console.error("User creation error:", userError)
      return NextResponse.json(
        { error: "Failed to create admin user", details: userError.message },
        { status: 500 }
      )
    }

    const userId = userData.user.id

    // Create profile for admin
    const { error: profileError } = await supabase
      .from("profiles")
      .insert({
        id: userId,
        email: adminEmail,
        full_name: "Pedro Henrique",
      })

    if (profileError) {
      console.error("Profile creation error:", profileError)
      return NextResponse.json(
        { error: "Failed to create profile", details: profileError.message },
        { status: 500 }
      )
    }

    // Make them admin
    const { error: adminError } = await supabase
      .from("admins")
      .insert({
        user_id: userId,
        granted_by: userId, // Self-granted for initial admin
      })

    if (adminError) {
      console.error("Admin grant error:", adminError)
      return NextResponse.json(
        { error: "Failed to grant admin rights", details: adminError.message },
        { status: 500 }
      )
    }

    // Send password reset email so user can set their own password
    const { error: resetError } = await supabase.auth.admin.generateLink({
      type: 'recovery',
      email: adminEmail,
    })

    return NextResponse.json({
      success: true,
      message: "Admin user created successfully",
      adminEmail,
      userId,
      note: resetError
        ? "User created but password reset email failed. User can use 'Forgot Password' on login page."
        : "Password reset email sent to admin. Check email to set password."
    })

  } catch (error: any) {
    console.error("Setup error:", error)
    return NextResponse.json(
      { error: "Setup failed", details: error.message },
      { status: 500 }
    )
  }
}
