import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

export async function GET(request: Request) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get("code")
  const error = requestUrl.searchParams.get("error")
  const errorDescription = requestUrl.searchParams.get("error_description")
  const next = requestUrl.searchParams.get("next") || "/"

  if (error) {
    console.error("[auth-callback] Error from Supabase:", error, errorDescription)
    return NextResponse.redirect(
      new URL(`/auth/login?error=${encodeURIComponent(errorDescription || error)}`, requestUrl.origin)
    )
  }

  if (code) {
    const supabase = await createClient()
    const { data, error: exchangeError } = await supabase.auth.exchangeCodeForSession(code)

    if (exchangeError) {
      console.error("[auth-callback] Error exchanging code:", exchangeError)
      return NextResponse.redirect(
        new URL(`/auth/login?error=${encodeURIComponent(exchangeError.message)}`, requestUrl.origin)
      )
    }

    if (data.session) {
      // Check if this is an invited user who needs to complete registration
      const isInvitedUser = data.user?.user_metadata?.invited === true
      const hasPassword = data.user?.user_metadata?.has_set_password === true

      if (isInvitedUser && !hasPassword) {
        // Redirect invited users to complete their registration
        return NextResponse.redirect(new URL("/auth/accept-invite", requestUrl.origin))
      }

      // If there's a 'next' parameter, respect it
      // This handles both invite and password recovery flows
      if (next && next !== "/") {
        return NextResponse.redirect(new URL(next, requestUrl.origin))
      }

      // Default: redirect to home
      return NextResponse.redirect(new URL("/", requestUrl.origin))
    }
  }

  // If no code, redirect to login
  return NextResponse.redirect(new URL("/auth/login", requestUrl.origin))
}
