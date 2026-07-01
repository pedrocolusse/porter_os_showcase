"use client"

import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Sparkles } from "lucide-react"
import { TOOLS } from "@/lib/content-registry"
import { ThemedIcon } from "@/components/icons/ThemedIcon"
import { FavoriteButton } from "@/components/favorites/FavoriteButton"

export default function FerramentasPage() {
  return (
    <main className="flex-1 p-8">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-foreground mb-1">Ferramentas</h2>
        <p className="text-muted-foreground">Ferramentas de IA para analises e planejamento</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {TOOLS.map((tool) => (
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
    </main>
  )
}
