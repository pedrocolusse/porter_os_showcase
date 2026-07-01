"use client"

import { useState, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { variableFonts } from "@/app/fonts"
import { AlertCircle, Moon, Sun, Eye, EyeOff } from "lucide-react"
import Link from "next/link"
import Image from "next/image"

export default function LoginPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const redirect = searchParams.get("redirect") || "/"

  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState("")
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

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)

    try {
      const supabase = createClient()
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (error) {
        setError(error.message === "Invalid login credentials"
          ? "Email ou senha incorretos"
          : error.message)
        setLoading(false)
        return
      }

      // Success - redirect to dashboard or original page
      router.push(redirect)
      router.refresh()
    } catch (err: any) {
      setError("Erro ao fazer login. Tente novamente.")
      setLoading(false)
    }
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

      {/* Glassmorphism Login Card */}
      <Card className="w-full max-w-md relative z-10 bg-white/10 backdrop-blur-xl border-white/20 shadow-2xl">
        <CardHeader className="text-center space-y-2">
          <div className={`${variableFonts.geist.className} text-[36px] ${isDark ? 'text-white' : 'text-gray-900'} mb-2`}>
            <span className="font-[200] [font-variation-settings:'wdth'_100]">Porter</span>
            <span className="font-[800]">OS</span>
          </div>
          <CardTitle className={isDark ? 'text-white' : 'text-gray-900'}>Bem-vindo de volta</CardTitle>
          <CardDescription className={isDark ? 'text-white/80' : 'text-gray-700'}>
            Entre com suas credenciais para acessar o sistema
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="space-y-4">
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

            <div className="space-y-2">
              <Label htmlFor="password" className={isDark ? 'text-white' : 'text-gray-900'}>Senha</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={loading}
                  className={`pr-10 ${
                    isDark
                      ? 'bg-white/10 border-white/20 text-white placeholder:text-white/50 focus:bg-white/20'
                      : 'bg-white/80 border-gray-300 text-gray-900 placeholder:text-gray-500'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className={`absolute right-3 top-1/2 -translate-y-1/2 ${
                    isDark ? 'text-white/60 hover:text-white' : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-end">
              <Link
                href="/auth/reset-password"
                className={`text-sm transition-colors ${
                  isDark ? 'text-white/70 hover:text-white' : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Esqueceu a senha?
              </Link>
            </div>

            <Button type="submit" className="w-full" size="lg" disabled={loading}>
              {loading ? "Entrando..." : "Entrar"}
            </Button>
          </form>

          {/* Powered by VPx - adjust width/height here to change size */}
          <div className="mt-6 flex justify-center">
            <Image
              src={isDark ? "/powered_white.svg" : "/powered_black.svg"}
              alt="Powered by VPx"
              width={120}  // Adjust this value to change width
              height={18}  // Adjust this value to change height
              className="opacity-60"
            />
          </div>

          <div className={`mt-4 text-center text-xs ${isDark ? 'text-white/60' : 'text-gray-600'}`}>
            <p>Sistema de acesso restrito</p>
            <p className="mt-1">
              Apenas usuários convidados podem acessar o PorterOS
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
