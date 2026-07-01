"use client"

import { Heart } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { ItemType } from "@/lib/content-registry"
import { useFavorites } from "@/hooks/useFavorites"
import { useToast } from "@/hooks/use-toast"

interface FavoriteButtonProps {
  itemType: ItemType
  itemId: string
  className?: string
  size?: "sm" | "md"
}

export function FavoriteButton({ itemType, itemId, className, size = "sm" }: FavoriteButtonProps) {
  const { isFavorite, toggleFavorite } = useFavorites()
  const { toast } = useToast()
  const favorited = isFavorite(itemType, itemId)

  const handleClick = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()

    const success = await toggleFavorite(itemType, itemId)

    if (success) {
      toast({
        title: favorited ? "Removido dos favoritos" : "Adicionado aos favoritos",
        description: favorited
          ? "O item foi removido da sua lista de favoritos."
          : "O item foi adicionado à sua lista de favoritos.",
      })
    } else {
      toast({
        variant: "destructive",
        title: "Erro",
        description: "Não foi possível atualizar os favoritos. Tente novamente.",
      })
    }
  }

  return (
    <Button
      variant="ghost"
      size={size === "sm" ? "icon-sm" : "icon"}
      className={cn(
        "hover:bg-rose-500/10 dark:hover:bg-rose-500/20",
        favorited && "text-rose-500 dark:text-rose-400",
        className
      )}
      onClick={handleClick}
      aria-label={favorited ? "Remover dos favoritos" : "Adicionar aos favoritos"}
    >
      <Heart
        className={cn(
          size === "sm" ? "w-4 h-4" : "w-5 h-5",
          favorited && "fill-current"
        )}
      />
    </Button>
  )
}
