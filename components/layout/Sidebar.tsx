"use client"

import Link from "next/link"
import Image from "next/image"
import { usePathname } from "next/navigation"
import { useState, useEffect } from "react"
import { useTheme } from "next-themes"
import { variableFonts } from "@/app/fonts"
import {
  Home,
  Wrench,
  FileText,
  FolderOpen,
  Users as UsersIcon,
  ShieldCheck,
  Users,
  Sparkles,
  ChevronDown,
  TrendingUp,
  DollarSign,
  Building2,
} from "lucide-react"
import { useSidebar } from "./SidebarContext"
import { Separator } from "@/components/ui/separator"
import { cn } from "@/lib/utils"

const navigationItems = [
  { href: "/", label: "Inicio", icon: Home },
  { href: "/processos", label: "Processos", icon: FileText },
  { href: "/clientes", label: "Clientes", icon: Building2 },
  { href: "/conhecimento", label: "Gente & Gestão", icon: UsersIcon },
]

const modelosSubItems = [
  { href: "/modelos/estrategia", label: "Estratégia", icon: TrendingUp },
  { href: "/modelos/financas", label: "Finanças", icon: DollarSign },
]

const ferramentasSubItems = [
  { href: "/ferramentas/estrategia", label: "Estratégia", icon: TrendingUp },
  { href: "/ferramentas/financas", label: "Finanças", icon: DollarSign },
]

const adminSubItems = [
  { href: "/admin", label: "Usuarios", icon: Users },
  { href: "/admin/novidades", label: "Novidades", icon: Sparkles },
  { href: "/admin/clientes", label: "Clientes", icon: Building2 },
  { href: "/admin/modelos", label: "Modelos", icon: FolderOpen },
  { href: "/admin/ferramentas", label: "Ferramentas", icon: Wrench },
  { href: "/admin/processos", label: "Processos", icon: FileText },
  { href: "/admin/gente-gestao", label: "Gente & Gestão", icon: UsersIcon },
]

export function Sidebar() {
  const pathname = usePathname()
  const [isAdmin, setIsAdmin] = useState(false)
  const [hasClients, setHasClients] = useState(false)
  const [adminExpanded, setAdminExpanded] = useState(false)
  const [modelosExpanded, setModelosExpanded] = useState(false)
  const [ferramentasExpanded, setFerramentasExpanded] = useState(false)
  const { isCollapsed } = useSidebar()
  const { theme } = useTheme()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    // Check if user is admin and has clients
    fetch("/api/profile")
      .then((res) => res.json())
      .then((data) => {
        setIsAdmin(data.is_admin || false)
        setHasClients(data.has_clients || false)
      })
      .catch(() => {
        setIsAdmin(false)
        setHasClients(false)
      })
  }, [])

  // Auto-expand sections based on current path
  useEffect(() => {
    if (pathname.startsWith("/admin")) {
      setAdminExpanded(true)
    }
    if (pathname.startsWith("/modelos")) {
      setModelosExpanded(true)
    }
    if (pathname.startsWith("/ferramentas")) {
      setFerramentasExpanded(true)
    }
  }, [pathname])

  const isActive = (href: string) => {
    if (href === "/") {
      return pathname === "/"
    }
    // Exact match for admin subitems
    if (href === "/admin") {
      return pathname === "/admin"
    }
    return pathname.startsWith(href)
  }

  const isAdminSectionActive = pathname.startsWith("/admin")
  const isModelosSectionActive = pathname.startsWith("/modelos")
  const isFerramentasSectionActive = pathname.startsWith("/ferramentas")

  return (
    <aside
      className={`${isCollapsed ? "w-16" : "w-64"} bg-card border-r border-border flex flex-col transition-all duration-0`}
    >
      {/* Logo */}
      <div className="p-6 border-b border-border">
        {isCollapsed ? (
          <div className={`${variableFonts.geist.className} text-[30px] text-foreground text-center`}>
            <span className="font-[800]">P</span>
          </div>
        ) : (
          <>
            <div className={`${variableFonts.geist.className} text-[30px] text-foreground`}>
              <span className="font-[200] [font-variation-settings:'wdth'_100]">Porter</span>
              <span className="font-[800]">OS</span>
            </div>
          </>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-6 px-2 overflow-y-auto overflow-x-hidden">
        {navigationItems.filter((item) => item.href !== "/clientes" || hasClients).map((item) => {
          const Icon = item.icon
          const active = isActive(item.href)

          return (
            <Link
              key={item.href}
              href={item.href}
              title={isCollapsed ? item.label : undefined}
              className={`flex items-center ${isCollapsed ? "justify-center" : "gap-3 px-4"} py-2.5 text-sm rounded-lg w-full mb-1 transition-colors ${
                active ? "bg-primary/10 text-primary font-medium" : "text-foreground hover:bg-accent"
              }`}
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              {!isCollapsed && <span>{item.label}</span>}
            </Link>
          )
        })}

        {/* Modelos & Templates - Collapsible */}
        {isCollapsed ? (
          <Link
            href="/modelos"
            title="Modelos & Templates"
            className={`flex items-center justify-center py-2.5 text-sm rounded-lg w-full mb-1 transition-colors ${
              isModelosSectionActive
                ? "bg-primary/10 text-primary font-medium"
                : "text-foreground hover:bg-accent"
            }`}
          >
            <FolderOpen className="w-4 h-4 flex-shrink-0" />
          </Link>
        ) : (
          <>
            <button
              onClick={() => setModelosExpanded(!modelosExpanded)}
              className={cn(
                "flex items-center gap-3 px-4 py-2.5 text-sm rounded-lg w-full mb-1 transition-colors",
                isModelosSectionActive
                  ? "bg-primary/10 text-primary font-medium"
                  : "text-foreground hover:bg-accent"
              )}
            >
              <FolderOpen className="w-4 h-4 flex-shrink-0" />
              <span className="flex-1 text-left">Modelos & Templates</span>
              <ChevronDown
                className={cn(
                  "w-4 h-4 transition-transform duration-200",
                  modelosExpanded && "rotate-180"
                )}
              />
            </button>

            <div
              className="grid transition-[grid-template-rows] duration-200 ease-in-out"
              style={{ gridTemplateRows: modelosExpanded ? "1fr" : "0fr" }}
            >
              <div className="overflow-hidden">
                <div className="ml-4 border-l border-border pl-2 space-y-1">
                  {modelosSubItems.map((item) => {
                    const Icon = item.icon
                    const active = isActive(item.href)
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={cn(
                          "flex items-center gap-3 px-3 py-2 text-sm rounded-lg w-full transition-colors",
                          active
                            ? "bg-primary/10 text-primary font-medium"
                            : "text-muted-foreground hover:text-foreground hover:bg-accent"
                        )}
                      >
                        <Icon className="w-4 h-4 flex-shrink-0" />
                        <span>{item.label}</span>
                      </Link>
                    )
                  })}
                </div>
              </div>
            </div>
          </>
        )}

        {/* Ferramentas - Collapsible */}
        {isCollapsed ? (
          <Link
            href="/ferramentas"
            title="Ferramentas"
            className={`flex items-center justify-center py-2.5 text-sm rounded-lg w-full mb-1 transition-colors ${
              isFerramentasSectionActive
                ? "bg-primary/10 text-primary font-medium"
                : "text-foreground hover:bg-accent"
            }`}
          >
            <Wrench className="w-4 h-4 flex-shrink-0" />
          </Link>
        ) : (
          <>
            <button
              onClick={() => setFerramentasExpanded(!ferramentasExpanded)}
              className={cn(
                "flex items-center gap-3 px-4 py-2.5 text-sm rounded-lg w-full mb-1 transition-colors",
                isFerramentasSectionActive
                  ? "bg-primary/10 text-primary font-medium"
                  : "text-foreground hover:bg-accent"
              )}
            >
              <Wrench className="w-4 h-4 flex-shrink-0" />
              <span className="flex-1 text-left">Ferramentas</span>
              <ChevronDown
                className={cn(
                  "w-4 h-4 transition-transform duration-200",
                  ferramentasExpanded && "rotate-180"
                )}
              />
            </button>

            <div
              className="grid transition-[grid-template-rows] duration-200 ease-in-out"
              style={{ gridTemplateRows: ferramentasExpanded ? "1fr" : "0fr" }}
            >
              <div className="overflow-hidden">
                <div className="ml-4 border-l border-border pl-2 space-y-1">
                  {ferramentasSubItems.map((item) => {
                    const Icon = item.icon
                    const active = isActive(item.href)
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={cn(
                          "flex items-center gap-3 px-3 py-2 text-sm rounded-lg w-full transition-colors",
                          active
                            ? "bg-primary/10 text-primary font-medium"
                            : "text-muted-foreground hover:text-foreground hover:bg-accent"
                        )}
                      >
                        <Icon className="w-4 h-4 flex-shrink-0" />
                        <span>{item.label}</span>
                      </Link>
                    )
                  })}
                </div>
              </div>
            </div>
          </>
        )}

        {/* Admin Section - Only show if user is admin */}
        {isAdmin && (
          <>
            <Separator className={`my-4 ${isCollapsed ? "mx-2" : "mx-4"}`} />

            {isCollapsed ? (
              // Collapsed mode: show single admin icon linking to main admin page
              <Link
                href="/admin"
                title="Administração"
                className={`flex items-center justify-center py-2.5 text-sm rounded-lg w-full mb-1 transition-colors ${
                  isAdminSectionActive
                    ? "bg-primary/10 text-primary font-medium"
                    : "text-foreground hover:bg-accent"
                }`}
              >
                <ShieldCheck className="w-4 h-4 flex-shrink-0" />
              </Link>
            ) : (
              // Expanded mode: show collapsible admin section
              <>
                <button
                  onClick={() => setAdminExpanded(!adminExpanded)}
                  className={cn(
                    "flex items-center gap-3 px-4 py-2.5 text-sm rounded-lg w-full mb-1 transition-colors",
                    isAdminSectionActive
                      ? "bg-primary/10 text-primary font-medium"
                      : "text-foreground hover:bg-accent"
                  )}
                >
                  <ShieldCheck className="w-4 h-4 flex-shrink-0" />
                  <span className="flex-1 text-left">Administração</span>
                  <ChevronDown
                    className={cn(
                      "w-4 h-4 transition-transform duration-200",
                      adminExpanded && "rotate-180"
                    )}
                  />
                </button>

                <div
                  className="grid transition-[grid-template-rows] duration-200 ease-in-out"
                  style={{ gridTemplateRows: adminExpanded ? "1fr" : "0fr" }}
                >
                  <div className="overflow-hidden">
                    <div className="ml-4 border-l border-border pl-2 space-y-1">
                      {adminSubItems.map((item) => {
                        const Icon = item.icon
                        const active = isActive(item.href)

                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            className={cn(
                              "flex items-center gap-3 px-3 py-2 text-sm rounded-lg w-full transition-colors",
                              active
                                ? "bg-primary/10 text-primary font-medium"
                                : "text-muted-foreground hover:text-foreground hover:bg-accent"
                            )}
                          >
                            <Icon className="w-4 h-4 flex-shrink-0" />
                            <span>{item.label}</span>
                          </Link>
                        )
                      })}
                    </div>
                  </div>
                </div>
              </>
            )}
          </>
        )}
      </nav>

      {/* Quick Links */}
      {!isCollapsed && mounted && (
        <div className="px-4 py-3 border-t border-border">
          <div className="flex items-center justify-center gap-4">
            <a
              href="https://vpxcompany.slack.com/"
              target="_blank"
              rel="noopener noreferrer"
              title="Slack"
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M5.042 15.165a2.528 2.528 0 0 1-2.52 2.523A2.528 2.528 0 0 1 0 15.165a2.527 2.527 0 0 1 2.522-2.52h2.52v2.52zM6.313 15.165a2.527 2.527 0 0 1 2.521-2.52 2.527 2.527 0 0 1 2.521 2.52v6.313A2.528 2.528 0 0 1 8.834 24a2.528 2.528 0 0 1-2.521-2.522v-6.313zM8.834 5.042a2.528 2.528 0 0 1-2.521-2.52A2.528 2.528 0 0 1 8.834 0a2.528 2.528 0 0 1 2.521 2.522v2.52H8.834zM8.834 6.313a2.528 2.528 0 0 1 2.521 2.521 2.528 2.528 0 0 1-2.521 2.521H2.522A2.528 2.528 0 0 1 0 8.834a2.528 2.528 0 0 1 2.522-2.521h6.312zM18.956 8.834a2.528 2.528 0 0 1 2.522-2.521A2.528 2.528 0 0 1 24 8.834a2.528 2.528 0 0 1-2.522 2.521h-2.522V8.834zM17.688 8.834a2.528 2.528 0 0 1-2.523 2.521 2.527 2.527 0 0 1-2.52-2.521V2.522A2.527 2.527 0 0 1 15.165 0a2.528 2.528 0 0 1 2.523 2.522v6.312zM15.165 18.956a2.528 2.528 0 0 1 2.523 2.522A2.528 2.528 0 0 1 15.165 24a2.527 2.527 0 0 1-2.52-2.522v-2.522h2.52zM15.165 17.688a2.527 2.527 0 0 1-2.52-2.523 2.526 2.526 0 0 1 2.52-2.52h6.313A2.527 2.527 0 0 1 24 15.165a2.528 2.528 0 0 1-2.522 2.523h-6.313z"/>
              </svg>
            </a>
            <a
              href="https://www.goodday.work/login"
              target="_blank"
              rel="noopener noreferrer"
              title="GoodDay"
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                {/* GoodDay logo - 2x2 grid with rounded corners */}
                <rect x="2" y="2" width="9" height="20" rx="0" />
                <rect x="13" y="2" width="9" height="9" rx="0" opacity="0.8"/>
                <rect x="13" y="13" width="9" height="9" rx="0" opacity="0.3"/>
              </svg>
            </a>
            <a
              href="https://victoriaos.vpxcompany.com/"
              target="_blank"
              rel="noopener noreferrer"
              title="VictoriaOS"
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                {/* VictoriaOS logo - square in square */}
                <rect x="2" y="2" width="20" height="20" opacity="1"/>
                <rect x="7" y="7" width="10" height="10" fill="white" opacity="0.5"/>
              </svg>
            </a>
            <a
              href="https://app.fireflies.ai/login"
              target="_blank"
              rel="noopener noreferrer"
              title="Fireflies"
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
            <svg className="w-5 h-5" viewBox="0 0 30 30" fill="currentColor">
              {/* Top-left square */}
              <rect x="2" y="2" width="8" height="8" />

              {/* Bottom-left square + quarter circle extending down */}
              <rect x="2" y="12" width="8" height="8" />
              <defs>
                <clipPath id="cut-right">
                  <rect x="2" y="20" width="8" height="8" />
                </clipPath>
              </defs>
              <circle cx="10" cy="20" r="8" clipPath="url(#cut-right)" />
              
              {/* Top-right square + quarter circle extending right */}
              <rect x="12" y="2" width="8" height="8" />
                <defs>
                  <clipPath id="cut-bottom">
                    <rect x="20" y="2" width="8" height="8" />
                  </clipPath>
                </defs>
                <circle cx="20" cy="10" r="8" clipPath="url(#cut-bottom)" />
              
              {/* Bottom-right square */}
              <rect x="12" y="12" width="8" height="8" />
            </svg>
            </a>
          </div>
        </div>
      )}

      {/* Powered by VPx - adjust width/height here to change size */}
      {!isCollapsed && mounted && (
        <div className="p-4 border-t border-border flex justify-center">
          <Image
            src={theme === "dark" ? "/powered_white.svg" : "/powered_black.svg"}
            alt="Powered by VPx"
            width={100} // Adjust this value to change width
            height={15} // Adjust this value to change height
            className="opacity-50"
          />
        </div>
      )}
    </aside>
  )
}
