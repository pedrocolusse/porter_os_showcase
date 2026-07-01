"use client"

import { Heart } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"

export function EmptyFavorites() {
  return (
    <Card className="border-border border-dashed">
      <CardContent className="flex flex-col items-center justify-center py-12 text-center">
        <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
          <Heart className="w-8 h-8 text-muted-foreground" />
        </div>
        <h4 className="font-semibold text-foreground mb-2">Nenhum favorito ainda</h4>
        <p className="text-sm text-muted-foreground max-w-sm">
          Clique no ícone <Heart className="w-4 h-4 inline-block mx-1" /> em qualquer ferramenta,
          processo, modelo ou item da base de conhecimento para adicioná-lo aos seus favoritos.
        </p>
      </CardContent>
    </Card>
  )
}
