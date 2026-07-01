"use client"

import { useState, useEffect, useCallback } from "react"
import { ItemType } from "@/lib/content-registry"

interface Favorite {
  id: string
  user_id: string
  item_type: ItemType
  item_id: string
  created_at: string
}

export function useFavorites() {
  const [favorites, setFavorites] = useState<Favorite[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchFavorites = useCallback(async () => {
    try {
      setLoading(true)
      const response = await fetch("/api/favorites")
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Erro ao buscar favoritos")
      }

      setFavorites(data.favorites || [])
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao buscar favoritos")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchFavorites()
  }, [fetchFavorites])

  const isFavorite = useCallback(
    (itemType: ItemType, itemId: string): boolean => {
      return favorites.some((fav) => fav.item_type === itemType && fav.item_id === itemId)
    },
    [favorites]
  )

  const addFavorite = useCallback(
    async (itemType: ItemType, itemId: string): Promise<boolean> => {
      // Optimistic update
      const optimisticFavorite: Favorite = {
        id: `temp-${Date.now()}`,
        user_id: "",
        item_type: itemType,
        item_id: itemId,
        created_at: new Date().toISOString(),
      }
      setFavorites((prev) => [optimisticFavorite, ...prev])

      try {
        const response = await fetch("/api/favorites", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ item_type: itemType, item_id: itemId }),
        })

        const data = await response.json()

        if (!response.ok) {
          // Revert optimistic update
          setFavorites((prev) => prev.filter((fav) => fav.id !== optimisticFavorite.id))
          throw new Error(data.error || "Erro ao adicionar favorito")
        }

        // Replace optimistic favorite with real one
        setFavorites((prev) =>
          prev.map((fav) => (fav.id === optimisticFavorite.id ? data.favorite : fav))
        )
        return true
      } catch (err) {
        setError(err instanceof Error ? err.message : "Erro ao adicionar favorito")
        return false
      }
    },
    []
  )

  const removeFavorite = useCallback(
    async (itemType: ItemType, itemId: string): Promise<boolean> => {
      // Find the favorite to remove
      const favoriteToRemove = favorites.find(
        (fav) => fav.item_type === itemType && fav.item_id === itemId
      )

      if (!favoriteToRemove) return false

      // Optimistic update
      setFavorites((prev) =>
        prev.filter((fav) => !(fav.item_type === itemType && fav.item_id === itemId))
      )

      try {
        const response = await fetch("/api/favorites", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ item_type: itemType, item_id: itemId }),
        })

        const data = await response.json()

        if (!response.ok) {
          // Revert optimistic update
          setFavorites((prev) => [favoriteToRemove, ...prev])
          throw new Error(data.error || "Erro ao remover favorito")
        }

        return true
      } catch (err) {
        setError(err instanceof Error ? err.message : "Erro ao remover favorito")
        return false
      }
    },
    [favorites]
  )

  const toggleFavorite = useCallback(
    async (itemType: ItemType, itemId: string): Promise<boolean> => {
      if (isFavorite(itemType, itemId)) {
        return removeFavorite(itemType, itemId)
      } else {
        return addFavorite(itemType, itemId)
      }
    },
    [isFavorite, addFavorite, removeFavorite]
  )

  return {
    favorites,
    loading,
    error,
    isFavorite,
    addFavorite,
    removeFavorite,
    toggleFavorite,
    refetch: fetchFavorites,
  }
}
