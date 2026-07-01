"use client"

import { useState, useEffect } from "react"
import { Sparkles, Clock, Loader2 } from "lucide-react"
import * as LucideIcons from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ThemedIcon, getThemedBadgeClasses, IconColor } from "@/components/icons/ThemedIcon"
import Link from "next/link"

interface NewsItem {
  id: string
  title: string
  description: string
  badge_text: string | null
  badge_color: string
  icon_name: string
  icon_color: string
  link_url: string | null
  created_at: string
}

export function NewsSection() {
  const [news, setNews] = useState<NewsItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchNews()
  }, [])

  const fetchNews = async () => {
    try {
      const response = await fetch("/api/news")
      const data = await response.json()
      if (data.news) {
        setNews(data.news)
      }
    } catch (error) {
      console.error("Error fetching news:", error)
    } finally {
      setLoading(false)
    }
  }

  const formatTimeAgo = (dateString: string): string => {
    const date = new Date(dateString)
    const now = new Date()
    const diffInMs = now.getTime() - date.getTime()
    const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24))

    if (diffInDays === 0) return "Hoje"
    if (diffInDays === 1) return "Há 1 dia"
    if (diffInDays < 7) return `Há ${diffInDays} dias`
    if (diffInDays < 14) return "Há 1 semana"
    if (diffInDays < 30) return `Há ${Math.floor(diffInDays / 7)} semanas`
    if (diffInDays < 60) return "Há 1 mês"
    return `Há ${Math.floor(diffInDays / 30)} meses`
  }

  // Dynamic icon component getter
  const getIconComponent = (iconName: string) => {
    const icons = LucideIcons as Record<string, React.ComponentType<{ className?: string }>>
    return icons[iconName] || LucideIcons.FileText
  }

  if (loading) {
    return (
      <section>
        <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-rose-500" />
          Novidades
        </h3>
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </div>
      </section>
    )
  }

  if (news.length === 0) {
    return (
      <section>
        <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-rose-500" />
          Novidades
        </h3>
        <Card className="border-border border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-8 text-center">
            <Sparkles className="w-8 h-8 text-muted-foreground mb-2" />
            <p className="text-sm text-muted-foreground">Nenhuma novidade no momento.</p>
          </CardContent>
        </Card>
      </section>
    )
  }

  return (
    <section>
      <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
        <Sparkles className="w-5 h-5 text-rose-500" />
        Novidades
      </h3>
      <Card className="border-border">
        <CardContent className="p-0">
          <div className="divide-y divide-border">
            {news.map((item) => {
              const IconComponent = getIconComponent(item.icon_name)
              const iconColor = (item.icon_color || "rose") as IconColor
              const badgeColor = (item.badge_color || "rose") as IconColor

              const content = (
                <div className="flex items-start gap-4 p-4 hover:bg-accent transition-colors">
                  <ThemedIcon icon={IconComponent} color={iconColor} size="sm" className="flex-shrink-0" />
                  <div className="flex-1">
                    <h4 className="font-medium text-foreground mb-1">{item.title}</h4>
                    <p className="text-sm text-muted-foreground mb-2">{item.description}</p>
                    <div className="flex items-center gap-2">
                      {item.badge_text && (
                        <Badge variant="secondary" className={`text-xs ${getThemedBadgeClasses(badgeColor)}`}>
                          {item.badge_text}
                        </Badge>
                      )}
                      <span className="text-xs text-muted-foreground flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatTimeAgo(item.created_at)}
                      </span>
                    </div>
                  </div>
                </div>
              )

              if (item.link_url) {
                return (
                  <Link key={item.id} href={item.link_url} className="block">
                    {content}
                  </Link>
                )
              }

              return <div key={item.id}>{content}</div>
            })}
          </div>
        </CardContent>
      </Card>
    </section>
  )
}
