"use client"

import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import {
  Loader2,
  Building2,
  Search,
  Eye,
  Mail,
  Phone,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import type { Client } from "@/types"

const SECTOR_LABELS: Record<string, string> = {
  tecnologia: "Tecnologia",
  saude: "Saúde",
  financeiro: "Financeiro",
  varejo: "Varejo",
  industrial: "Industrial",
  educacao: "Educação",
  servicos: "Serviços",
  agro: "Agronegócio",
  outros: "Outros",
}

export default function ClientesPage() {
  const [clients, setClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")

  useEffect(() => {
    loadClients()
  }, [])

  useEffect(() => {
    loadClients()
  }, [searchTerm])

  const loadClients = async () => {
    try {
      const params = new URLSearchParams()
      if (searchTerm) params.set("search", searchTerm)

      const res = await fetch(`/api/clientes?${params.toString()}`)
      const data = await res.json()
      if (data.clients) {
        setClients(data.clients)
      }
    } catch (error) {
      console.error("Error loading clients:", error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="flex-1 p-8">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-foreground mb-1">Meus Clientes</h2>
        <p className="text-muted-foreground">
          Visualize os clientes atribuídos a você
        </p>
      </div>

      {/* Search */}
      <div className="flex gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por nome da empresa..."
            className="pl-9"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </div>
      ) : clients.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Building2 className="w-12 h-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium text-foreground mb-2">
              {searchTerm ? "Nenhum cliente encontrado" : "Nenhum cliente atribuído"}
            </h3>
            <p className="text-sm text-muted-foreground">
              {searchTerm
                ? "Tente buscar com outros termos"
                : "Você ainda não tem acesso a nenhum cliente. Fale com o administrador."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="divide-y divide-border">
              {clients.map((client) => (
                <div
                  key={client.id}
                  className="flex items-center justify-between p-4 hover:bg-accent/50 transition-colors"
                >
                  <div className="flex items-center gap-4 flex-1 min-w-0">
                    <div className="p-2 rounded-lg bg-primary/10">
                      <Building2 className="w-5 h-5 text-primary" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h4 className="font-medium text-foreground truncate">
                        {client.company_name}
                      </h4>
                      <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground">
                        {client.contact_name && (
                          <span>{client.contact_name}</span>
                        )}
                        {client.contact_email && (
                          <span className="flex items-center gap-1">
                            <Mail className="w-3 h-3" />
                            {client.contact_email}
                          </span>
                        )}
                        {client.phone && (
                          <span className="flex items-center gap-1">
                            <Phone className="w-3 h-3" />
                            {client.phone}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        {client.sector && SECTOR_LABELS[client.sector] && (
                          <Badge variant="secondary" className="text-xs">
                            {SECTOR_LABELS[client.sector]}
                          </Badge>
                        )}
                        {client.engagement_start_date && (
                          <span className="text-xs text-muted-foreground">
                            Desde {new Date(client.engagement_start_date + "T00:00:00").toLocaleDateString("pt-BR")}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <Button variant="ghost" size="sm" asChild>
                    <Link href={`/clientes/${client.id}`}>
                      <Eye className="w-4 h-4" />
                    </Link>
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </main>
  )
}
