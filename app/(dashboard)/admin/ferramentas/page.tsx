"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Loader2, ArrowLeft } from "lucide-react"
import { TOOLS } from "@/lib/content-registry"
import { ThemedIcon } from "@/components/icons/ThemedIcon"
import { Switch } from "@/components/ui/switch"
import Link from "next/link"
import { toast } from "sonner"

export default function AdminFerramentasPage() {
  const router = useRouter()
  const [isAdmin, setIsAdmin] = useState(false)
  const [toolSettings, setToolSettings] = useState<Record<string, boolean>>({})
  const [togglingTool, setTogglingTool] = useState<string | null>(null)

  useEffect(() => {
    fetch("/api/profile")
      .then((res) => res.json())
      .then((data) => {
        if (!data.is_admin) {
          router.push("/")
          return
        }
        setIsAdmin(true)
      })
      .catch(() => router.push("/"))
  }, [])

  useEffect(() => {
    if (!isAdmin) return
    fetch("/api/admin/tool-settings")
      .then((res) => res.json())
      .then((data) => {
        const map: Record<string, boolean> = {}
        for (const s of data.settings || []) {
          map[s.tool_id] = s.is_enabled
        }
        setToolSettings(map)
      })
      .catch(() => {})
  }, [isAdmin])

  const isToolEnabled = (toolId: string) => {
    // Default to enabled if not in settings
    return toolSettings[toolId] !== false
  }

  const handleToggle = async (toolId: string, enabled: boolean) => {
    setTogglingTool(toolId)
    try {
      const res = await fetch("/api/admin/tool-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tool_id: toolId, is_enabled: enabled }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)

      setToolSettings((prev) => ({ ...prev, [toolId]: enabled }))
      toast.success(
        enabled ? "Ferramenta ativada" : "Ferramenta desativada"
      )
    } catch {
      toast.error("Erro ao atualizar ferramenta")
    } finally {
      setTogglingTool(null)
    }
  }

  if (!isAdmin) {
    return (
      <main className="flex-1 p-8 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </main>
    )
  }

  const estrategiaTools = TOOLS.filter((t) => t.subpage === "estrategia")
  const financasTools = TOOLS.filter((t) => t.subpage === "financas")
  const unassignedTools = TOOLS.filter((t) => !t.subpage)

  const renderToolRow = (tool: (typeof TOOLS)[0]) => {
    const enabled = isToolEnabled(tool.id)
    const toggling = togglingTool === tool.id

    return (
      <div key={tool.id} className="flex items-center gap-4 p-4">
        <ThemedIcon icon={tool.icon} color={tool.iconColor} />
        <div className="flex-1 min-w-0">
          <h4 className="font-medium text-foreground">{tool.title}</h4>
          <p className="text-sm text-muted-foreground truncate">{tool.description}</p>
        </div>
        <Badge variant="outline" className="text-xs shrink-0">
          {tool.href}
        </Badge>
        <div className="flex items-center gap-2 shrink-0">
          {toggling && <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />}
          <Switch
            checked={enabled}
            onCheckedChange={(checked) => handleToggle(tool.id, checked)}
            disabled={toggling}
          />
        </div>
      </div>
    )
  }

  return (
    <main className="flex-1 p-8">
      <div className="mb-8">
        <Link
          href="/admin"
          className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1 mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar para Administracao
        </Link>
        <div>
          <h2 className="text-2xl font-bold text-foreground mb-1">Ferramentas</h2>
          <p className="text-muted-foreground">
            Ative ou desative ferramentas para os usuarios da plataforma.
          </p>
        </div>
      </div>

      {/* Estratégia */}
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-foreground mb-3">Estratégia</h3>
        {estrategiaTools.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhuma ferramenta nesta subpagina</p>
        ) : (
          <Card>
            <CardContent className="p-0">
              <div className="divide-y divide-border">
                {estrategiaTools.map(renderToolRow)}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Finanças */}
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-foreground mb-3">Finanças</h3>
        {financasTools.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhuma ferramenta nesta subpagina</p>
        ) : (
          <Card>
            <CardContent className="p-0">
              <div className="divide-y divide-border">
                {financasTools.map(renderToolRow)}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Unassigned */}
      {unassignedTools.length > 0 && (
        <div className="mb-6">
          <h3 className="text-lg font-semibold text-foreground mb-3">Sem subpagina</h3>
          <Card>
            <CardContent className="p-0">
              <div className="divide-y divide-border">
                {unassignedTools.map(renderToolRow)}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </main>
  )
}
