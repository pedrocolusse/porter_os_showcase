"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Plus,
  Pencil,
  Trash2,
  Sparkles,
} from "lucide-react"
import * as LucideIcons from "lucide-react"
import { ThemedIcon, getThemedBadgeClasses, IconColor } from "@/components/icons/ThemedIcon"
import { NewsForm } from "@/components/admin/NewsForm"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

interface NewsItem {
  id: string
  title: string
  description: string
  badge_text: string | null
  badge_color: string
  icon_name: string
  icon_color: string
  link_url: string | null
  is_active: boolean
  display_order: number
  created_at: string
}

export default function AdminNovidadesPage() {
  const [loading, setLoading] = useState(true)
  const [news, setNews] = useState<NewsItem[]>([])
  const [isAdmin, setIsAdmin] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  const [formOpen, setFormOpen] = useState(false)
  const [editItem, setEditItem] = useState<NewsItem | null>(null)
  const [deleteItem, setDeleteItem] = useState<NewsItem | null>(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    setLoading(true)
    setError("")

    try {
      // Check if current user is admin
      const profileRes = await fetch("/api/profile")
      const profileData = await profileRes.json()

      if (!profileData.is_admin) {
        setError("Você não tem permissão para acessar esta página")
        setLoading(false)
        return
      }

      setIsAdmin(true)

      // Load news
      const newsRes = await fetch("/api/admin/news")
      const newsData = await newsRes.json()

      if (newsData.error) {
        setError(newsData.error)
      } else {
        setNews(newsData.news || [])
      }

      setLoading(false)
    } catch (err) {
      setError("Erro ao carregar dados")
      setLoading(false)
    }
  }

  const handleEdit = (item: NewsItem) => {
    setEditItem(item)
    setFormOpen(true)
  }

  const handleDelete = async () => {
    if (!deleteItem) return

    setDeleting(true)
    setError("")

    try {
      const res = await fetch("/api/admin/news", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: deleteItem.id }),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || "Erro ao excluir novidade")
        setDeleting(false)
        return
      }

      setSuccess("Novidade excluída com sucesso")
      setDeleteItem(null)
      loadData()
    } catch (err) {
      setError("Erro ao excluir novidade")
    } finally {
      setDeleting(false)
    }
  }

  const handleFormSuccess = () => {
    setSuccess(editItem ? "Novidade atualizada com sucesso" : "Novidade criada com sucesso")
    setEditItem(null)
    loadData()
  }

  const getIconComponent = (iconName: string) => {
    const icons = LucideIcons as Record<string, React.ComponentType<{ className?: string }>>
    return icons[iconName] || LucideIcons.FileText
  }

  if (loading) {
    return (
      <main className="flex-1 p-8 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </main>
    )
  }

  if (!isAdmin) {
    return (
      <main className="flex-1 p-8">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            {error || "Acesso negado. Apenas administradores podem acessar esta página."}
          </AlertDescription>
        </Alert>
      </main>
    )
  }

  return (
    <main className="flex-1 p-8">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground mb-1">Gerenciar Novidades</h2>
          <p className="text-muted-foreground">Crie e gerencie as novidades exibidas na página inicial</p>
        </div>

        <Button onClick={() => { setEditItem(null); setFormOpen(true) }}>
          <Plus className="w-4 h-4 mr-2" />
          Nova Novidade
        </Button>
      </div>

      {error && (
        <Alert variant="destructive" className="mb-4">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {success && (
        <Alert className="mb-4 border-green-500 bg-green-500/10 text-green-700 dark:border-green-600 dark:bg-green-600/20 dark:text-green-300 [&>svg]:text-green-600 dark:[&>svg]:text-green-400">
          <CheckCircle2 className="h-4 w-4" />
          <AlertDescription>{success}</AlertDescription>
        </Alert>
      )}

      <Card className="border-border">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-rose-500" />
            Novidades
          </CardTitle>
          <CardDescription>
            Total de {news.length} novidade(s) cadastrada(s)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {news.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">
                Nenhuma novidade cadastrada. Clique em "Nova Novidade" para criar.
              </p>
            ) : (
              news.map((item) => {
                const IconComponent = getIconComponent(item.icon_name)
                const iconColor = (item.icon_color || "rose") as IconColor
                const badgeColor = (item.badge_color || "rose") as IconColor

                return (
                  <div
                    key={item.id}
                    className="flex items-start justify-between p-4 border-border border rounded-lg hover:bg-accent/50 transition-colors"
                  >
                    <div className="flex items-start gap-4 flex-1">
                      <ThemedIcon icon={IconComponent} color={iconColor} size="sm" />
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-medium text-foreground">{item.title}</h4>
                          {!item.is_active && (
                            <Badge variant="outline" className="text-xs">
                              Inativo
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground mb-2">{item.description}</p>
                        <div className="flex items-center gap-2">
                          {item.badge_text && (
                            <Badge variant="secondary" className={`text-xs ${getThemedBadgeClasses(badgeColor)}`}>
                              {item.badge_text}
                            </Badge>
                          )}
                          {item.link_url && (
                            <span className="text-xs text-muted-foreground">
                              Link: {item.link_url}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="sm" onClick={() => handleEdit(item)}>
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => setDeleteItem(item)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </CardContent>
      </Card>

      <NewsForm
        open={formOpen}
        onOpenChange={setFormOpen}
        editItem={editItem}
        onSuccess={handleFormSuccess}
      />

      <AlertDialog open={!!deleteItem} onOpenChange={(open) => !open && setDeleteItem(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir novidade?</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir "{deleteItem?.title}"? Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Excluindo...
                </>
              ) : (
                "Excluir"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  )
}
