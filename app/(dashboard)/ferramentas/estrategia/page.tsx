"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Sparkles, FileText, Loader2 } from "lucide-react"
import { TOOLS } from "@/lib/content-registry"
import { ThemedIcon } from "@/components/icons/ThemedIcon"
import { FavoriteButton } from "@/components/favorites/FavoriteButton"

export default function FerramentasEstrategiaPage() {
  const [disabledTools, setDisabledTools] = useState<string[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch("/api/tool-settings")
      .then((res) => res.json())
      .then((data) => setDisabledTools(data.disabledTools || []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const tools = TOOLS.filter(
    (t) => t.subpage === "estrategia" && !disabledTools.includes(t.id)
  )

  if (loading) {
    return (
      <main className="flex-1 p-8 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </main>
    )
  }

  return (
    <main className="flex-1 p-8">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-foreground mb-1">Ferramentas - Estratégia</h2>
        <p className="text-muted-foreground">Ferramentas de IA voltadas para estratégia</p>
      </div>

      {tools.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <FileText className="w-12 h-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium text-foreground mb-2">Nenhuma ferramenta disponivel</h3>
            <p className="text-sm text-muted-foreground">
              As ferramentas serao adicionadas em breve
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {tools.map((tool) => (
            <Card key={tool.id} className="border-border hover:shadow-lg transition-shadow relative">
              <FavoriteButton
                itemType="tool"
                itemId={tool.id}
                className="absolute top-4 right-4 z-10"
              />
              <CardHeader>
                <ThemedIcon icon={tool.icon} color={tool.iconColor} className="mb-3" />
                <CardTitle className="text-lg pr-8">{tool.title}</CardTitle>
                <CardDescription>{tool.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <Link href={tool.href || "#"}>
                  <Button className="w-full bg-primary hover:bg-primary/90 text-primary-foreground">
                    <Sparkles className="w-4 h-4 mr-2" />
                    Abrir
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </main>
  )
}
