"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { variableFonts } from "@/app/fonts"
import { AlertCircle, Moon, Sun, Eye, EyeOff } from "lucide-react"
import Image from "next/image"

export default function AcceptInvitePage() {
  const router = useRouter()
  const [fullName, setFullName] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [userEmail, setUserEmail] = useState("")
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

  useEffect(() => {
    const checkAuth = async () => {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()

      if (!user) {
        setError("Sessão inválida. Por favor, clique no link do email novamente.")
        return
      }

      setIsAuthenticated(true)
      setUserEmail(user.email || "")

      // Pre-fill full name if available
      if (user.user_metadata?.full_name) {
        setFullName(user.user_metadata.full_name)
      }
    }

    checkAuth()
  }, [])

  const handleCompleteRegistration = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")

    if (!fullName.trim()) {
      setError("Por favor, informe seu nome completo")
      return
    }

    if (password.length < 8) {
      setError("A senha deve ter pelo menos 8 caracteres")
      return
    }

    if (password !== confirmPassword) {
      setError("As senhas não coincidem")
      return
    }

    setLoading(true)

    try {
      const supabase = createClient()

      // Update password and user metadata
      const { error: updateError } = await supabase.auth.updateUser({
        password: password,
        data: {
          full_name: fullName,
          has_set_password: true,
        },
      })

      if (updateError) {
        setError(updateError.message)
        setLoading(false)
        return
      }

      // Update profile in database
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        await supabase
          .from("profiles")
          .update({ full_name: fullName })
          .eq("id", user.id)
      }

      // Success - redirect to dashboard
      router.push("/")
      router.refresh()
    } catch (err: any) {
      setError("Erro ao completar registro. Tente novamente.")
      setLoading(false)
    }
  }

  if (!isAuthenticated && error) {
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

        {/* Glassmorphism Error Card */}
        <Card className="w-full max-w-md relative z-10 bg-white/10 backdrop-blur-xl border-white/20 shadow-2xl">
          <CardHeader className="text-center space-y-2">
            <div className={`${variableFonts.geist.className} text-[36px] ${isDark ? 'text-white' : 'text-gray-900'} mb-2`}>
              <span className="font-[200] [font-variation-settings:'wdth'_100]">Porter</span>
              <span className="font-[800]">OS</span>
            </div>
            <div className="flex justify-center">
              <AlertCircle className={`w-12 h-12 ${isDark ? 'text-red-300' : 'text-red-600'}`} />
            </div>
            <CardTitle className={isDark ? 'text-white' : 'text-gray-900'}>Sessão Inválida</CardTitle>
            <CardDescription className={isDark ? 'text-white/80' : 'text-gray-700'}>{error}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild className="w-full">
              <a href="/auth/login">Ir para o login</a>
            </Button>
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

      {/* Glassmorphism Registration Card */}
      <Card className="w-full max-w-md relative z-10 bg-white/10 backdrop-blur-xl border-white/20 shadow-2xl">
        <CardHeader className="text-center space-y-2">
          <div className={`${variableFonts.geist.className} text-[36px] ${isDark ? 'text-white' : 'text-gray-900'} mb-2`}>
            <span className="font-[200] [font-variation-settings:'wdth'_100]">Porter</span>
            <span className="font-[800]">OS</span>
          </div>
          <CardTitle className={isDark ? 'text-white' : 'text-gray-900'}>Complete seu Cadastro</CardTitle>
          <CardDescription className={isDark ? 'text-white/80' : 'text-gray-700'}>
            Bem-vindo ao PorterOS! Complete seu cadastro para começar.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCompleteRegistration} className="space-y-4">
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
                value={userEmail}
                disabled
                className={
                  isDark
                    ? 'bg-white/5 border-white/10 text-white/60'
                    : 'bg-gray-100 border-gray-200 text-gray-600'
                }
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="fullName" className={isDark ? 'text-white' : 'text-gray-900'}>Nome Completo</Label>
              <Input
                id="fullName"
                type="text"
                placeholder="Seu nome completo"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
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
                  placeholder="Mínimo 8 caracteres"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={loading}
                  minLength={8}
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

            <div className="space-y-2">
              <Label htmlFor="confirmPassword" className={isDark ? 'text-white' : 'text-gray-900'}>Confirmar Senha</Label>
              <div className="relative">
                <Input
                  id="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Digite a senha novamente"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  disabled={loading}
                  minLength={8}
                  className={`pr-10 ${
                    isDark
                      ? 'bg-white/10 border-white/20 text-white placeholder:text-white/50 focus:bg-white/20'
                      : 'bg-white/80 border-gray-300 text-gray-900 placeholder:text-gray-500'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className={`absolute right-3 top-1/2 -translate-y-1/2 ${
                    isDark ? 'text-white/60 hover:text-white' : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className={`text-xs space-y-1 ${isDark ? 'text-white/70' : 'text-gray-600'}`}>
              <p>Sua senha deve conter:</p>
              <ul className="list-disc list-inside space-y-0.5">
                <li>Pelo menos 8 caracteres</li>
                <li>Letras maiúsculas e minúsculas</li>
                <li>Números e caracteres especiais</li>
              </ul>
            </div>

            <Button type="submit" className="w-full" size="lg" disabled={loading}>
              {loading ? "Completando cadastro..." : "Completar cadastro e entrar"}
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
