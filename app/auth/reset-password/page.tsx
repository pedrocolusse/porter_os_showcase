"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { variableFonts } from "@/app/fonts"
import { AlertCircle, CheckCircle2, Moon, Sun } from "lucide-react"
import Link from "next/link"
import Image from "next/image"

export default function ResetPasswordPage() {
  const [email, setEmail] = useState("")
  const [error, setError] = useState("")
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)
  const [isDark, setIsDark] = useState(false)

  // Load theme preference from localStorage on mount
  useEffect(() => {
    const savedTheme = localStorage.getItem("auth-theme")
    if (savedTheme === "dark") {
      setIsDark(true)
    }
  }, [])

  // Save theme preference when it changes
  const toggleTheme = () => {
    const newTheme = !isDark
    setIsDark(newTheme)
    localStorage.setItem("auth-theme", newTheme ? "dark" : "light")
  }

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)

    try {
      const supabase = createClient()
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/callback?next=/auth/set-password`,
      })

      if (error) {
        setError(error.message)
        setLoading(false)
        return
      }

      setSuccess(true)
      setLoading(false)
    } catch (err: any) {
      setError("Erro ao enviar email. Tente novamente.")
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center relative p-4 overflow-hidden">
        {/* Background Image */}
        <div className="absolute inset-0 z-0">
          <Image
            src={isDark ? "/Fundo VPx A01.png" : "/Fundo VPx A02.png"}
            alt="Background"
            fill
            className="object-cover"
            priority
          />
        </div>

        {/* Theme Toggle Button */}
        <Button
          variant="ghost"
          size="icon"
          onClick={toggleTheme}
          className="absolute top-4 right-4 z-20"
        >
          {isDark ? <Sun className="w-5 h-5 text-white" /> : <Moon className="w-5 h-5 text-gray-900" />}
        </Button>

        {/* Glassmorphism Success Card */}
        <Card className="w-full max-w-md relative z-10 bg-white/10 backdrop-blur-xl border-white/20 shadow-2xl">
          <CardHeader className="text-center space-y-2">
            <div className={`${variableFonts.geist.className} text-[36px] ${isDark ? 'text-white' : 'text-gray-900'} mb-2`}>
              <span className="font-[200] [font-variation-settings:'wdth'_100]">Porter</span>
              <span className="font-[800]">OS</span>
            </div>
            <div className="flex justify-center">
              <CheckCircle2 className={`w-12 h-12 ${isDark ? 'text-green-300' : 'text-green-600'}`} />
            </div>
            <CardTitle className={isDark ? 'text-white' : 'text-gray-900'}>Email Enviado</CardTitle>
            <CardDescription className={isDark ? 'text-white/80' : 'text-gray-700'}>
              Verifique sua caixa de entrada e siga as instruções para redefinir sua senha
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild className="w-full">
              <Link href="/auth/login">Voltar para o login</Link>
            </Button>
            <p className={`mt-4 text-center text-xs ${isDark ? 'text-white/60' : 'text-gray-600'}`}>
              Não recebeu o email? Verifique sua pasta de spam ou tente novamente em alguns minutos.
            </p>

            {/* Powered by VPx */}
            <div className="mt-6 flex justify-center">
              <Image
                src={isDark ? "/powered_white.svg" : "/powered_black.svg"}
                alt="Powered by VPx"
                width={120}
                height={18}
                className="opacity-60"
              />
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center relative p-4 overflow-hidden">
      {/* Background Image */}
      <div className="absolute inset-0 z-0">
        <Image
          src={isDark ? "/Fundo VPx A01.png" : "/Fundo VPx A02.png"}
          alt="Background"
          fill
          className="object-cover"
          priority
        />
      </div>

      {/* Theme Toggle Button */}
      <Button
        variant="ghost"
        size="icon"
        onClick={toggleTheme}
        className="absolute top-4 right-4 z-20"
      >
        {isDark ? <Sun className="w-5 h-5 text-white" /> : <Moon className="w-5 h-5 text-gray-900" />}
      </Button>

      {/* Glassmorphism Card */}
      <Card className="w-full max-w-md relative z-10 bg-white/10 backdrop-blur-xl border-white/20 shadow-2xl">
        <CardHeader className="text-center space-y-2">
          <div className={`${variableFonts.geist.className} text-[36px] ${isDark ? 'text-white' : 'text-gray-900'} mb-2`}>
            <span className="font-[200] [font-variation-settings:'wdth'_100]">Porter</span>
            <span className="font-[800]">OS</span>
          </div>
          <CardTitle className={isDark ? 'text-white' : 'text-gray-900'}>Redefinir Senha</CardTitle>
          <CardDescription className={isDark ? 'text-white/80' : 'text-gray-700'}>
            Digite seu email para receber um link de redefinição de senha
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleResetPassword} className="space-y-4">
            {error && (
              <div className={`p-3 rounded-lg flex items-start gap-2 backdrop-blur-sm ${
                isDark
                  ? 'bg-red-500/20 border border-red-500/30'
                  : 'bg-red-50 border border-red-200'
              }`}>
                <AlertCircle className={`w-4 h-4 mt-0.5 flex-shrink-0 ${isDark ? 'text-red-200' : 'text-red-600'}`} />
                <p className={`text-sm ${isDark ? 'text-red-100' : 'text-red-700'}`}>{error}</p>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="email" className={isDark ? 'text-white' : 'text-gray-900'}>Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="seu@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={loading}
                className={
                  isDark
                    ? 'bg-white/10 border-white/20 text-white placeholder:text-white/50 focus:bg-white/20'
                    : 'bg-white/80 border-gray-300 text-gray-900 placeholder:text-gray-500'
                }
              />
            </div>

            <Button type="submit" className="w-full" size="lg" disabled={loading}>
              {loading ? "Enviando..." : "Enviar link de redefinição"}
            </Button>

            <Button variant="ghost" asChild className="w-full">
              <Link href="/auth/login">Voltar para o login</Link>
            </Button>
          </form>

          {/* Powered by VPx */}
          <div className="mt-6 flex justify-center">
            <Image
              src={isDark ? "/powered_white.svg" : "/powered_black.svg"}
              alt="Powered by VPx"
              width={120}
              height={18}
              className="opacity-60"
            />
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
