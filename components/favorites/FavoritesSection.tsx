"use client"

import { useState, useEffect } from "react"
import { Heart, Loader2, FileText, FileSpreadsheet, Presentation, File, Link as LinkIcon } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { useFavorites } from "@/hooks/useFavorites"
import { findItem, ContentItem, ItemType } from "@/lib/content-registry"
import { ThemedIcon, IconColor } from "@/components/icons/ThemedIcon"
import { FavoriteButton } from "./FavoriteButton"
import { EmptyFavorites } from "./EmptyFavorites"
import Link from "next/link"
import { LucideIcon } from "lucide-react"

const ICON_MAP: Record<string, LucideIcon> = {
  FileText,
  FileSpreadsheet,
  Presentation,
  File,
  Link: LinkIcon,
}

export function FavoritesSection() {
  const { favorites, loading } = useFavorites()
  const [dynamicItems, setDynamicItems] = useState<ContentItem[]>([])
  const [loadingDynamic, setLoadingDynamic] = useState(false)

  // Map item types to their API sections and fallback hrefs
  const TYPE_SECTION_MAP: Record<string, { section: string; fallbackHref: string }> = {
    process: { section: "processos", fallbackHref: "/processos" },
    template: { section: "modelos", fallbackHref: "/modelos" },
    knowledge: { section: "gente-gestao", fallbackHref: "/conhecimento" },
  }

  // Fetch dynamic documents from database for favorites not found in static registry
  useEffect(() => {
    const fetchDynamicItems = async () => {
      // Find all favorites not in the static registry, grouped by type
      const missingByType: Record<string, string[]> = {}
      for (const fav of favorites) {
        if (!findItem(fav.item_type, fav.item_id) && TYPE_SECTION_MAP[fav.item_type]) {
          if (!missingByType[fav.item_type]) missingByType[fav.item_type] = []
          missingByType[fav.item_type].push(fav.item_id)
        }
      }

      const types = Object.keys(missingByType)
      if (types.length === 0) {
        setDynamicItems([])
        return
      }

      setLoadingDynamic(true)
      try {
        const allItems: ContentItem[] = []

        // Fetch documents for each missing type in parallel
        const fetches = types.map(async (type) => {
          const { section, fallbackHref } = TYPE_SECTION_MAP[type]
          const res = await fetch(`/api/documents?section=${section}`)
          const data = await res.json()

          if (data.documents) {
            const ids = missingByType[type]
            return data.documents
              .filter((doc: any) => ids.includes(doc.id))
              .map((doc: any) => {
                // Determine href based on type and document properties
                let href = fallbackHref

                // For templates, redirect to category subpage if available
                if (type === "template" && doc.category) {
                  const categorySlug = doc.category.toLowerCase()
                    .normalize("NFD")
                    .replace(/[\u0300-\u036f]/g, "") // Remove accents
                    .replace(/[^a-z0-9]+/g, "-") // Replace non-alphanumeric with hyphens
                  href = `/modelos/${categorySlug}`
                }
                // For tools, use individual page if available (from static registry)
                // For link-type documents, use the link URL
                else if (doc.document_type === "link") {
                  href = doc.link_url
                }

                return {
                  id: doc.id,
                  type: type as ItemType,
                  title: doc.title,
                  description: doc.description || "",
                  icon: ICON_MAP[doc.icon_name] || FileText,
                  iconColor: (doc.icon_color || "blue") as IconColor,
                  href,
                }
              })
          }
          return []
        })

        const results = await Promise.all(fetches)
        for (const items of results) {
          allItems.push(...items)
        }

        setDynamicItems(allItems)
      } catch (error) {
        console.error("Error fetching dynamic items:", error)
      } finally {
        setLoadingDynamic(false)
      }
    }

    if (!loading && favorites.length > 0) {
      fetchDynamicItems()
    }
  }, [favorites, loading])

  // Get full content items for favorites (static registry)
  const staticItems: ContentItem[] = favorites
    .map((fav) => findItem(fav.item_type, fav.item_id))
    .filter((item): item is ContentItem => item !== undefined)

  // Combine static and dynamic items
  const favoriteItems = [...staticItems, ...dynamicItems]

  if (loading || loadingDynamic) {
    return (
      <section>
        <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
          <Heart className="w-5 h-5 text-rose-500" />
          Meus Favoritos
        </h3>
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </div>
      </section>
    )
  }

  return (
    <section>
      <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
        <Heart className="w-5 h-5 text-rose-500" />
        Meus Favoritos
      </h3>

      {favoriteItems.length === 0 ? (
        <EmptyFavorites />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {favoriteItems.map((item) => (
            <FavoriteCard key={`${item.type}-${item.id}`} item={item} />
          ))}
        </div>
      )}
    </section>
  )
}

function FavoriteCard({ item }: { item: ContentItem }) {
  const cardContent = (
    <Card className="hover:shadow-lg transition-shadow cursor-pointer border-border h-full">
      <CardContent className="pt-4 pb-4 relative">
        <FavoriteButton
          itemType={item.type}
          itemId={item.id}
          className="absolute top-2 right-2"
        />
        <div className="flex items-start gap-3">
          <ThemedIcon icon={item.icon} color={item.iconColor} size="sm" />
          <div className="flex-1 min-w-0">
            <h4 className="font-semibold text-foreground text-sm mb-1 truncate pr-6">
              {item.title}
            </h4>
            <p className="text-xs text-muted-foreground line-clamp-2">{item.description}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  )

  if (item.href) {
    const isExternal = item.href.startsWith("http")
    if (isExternal) {
      return <a href={item.href} target="_blank" rel="noopener noreferrer">{cardContent}</a>
    }
    return <Link href={item.href}>{cardContent}</Link>
  }

  return <div>{cardContent}</div>
}
