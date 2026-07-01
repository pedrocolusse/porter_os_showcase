"use client"

import { CalendarDays, Flag, AlertCircle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { CalendarEvent } from "./EventCalendar"

interface EventsListProps {
  date: Date
  events: CalendarEvent[]
  loading: boolean
}

const EVENT_TYPE_CONFIG = {
  holiday: {
    label: "Feriado",
    icon: Flag,
    badgeClass: "bg-red-500/10 text-red-600 border-red-500/20 dark:bg-red-500/20 dark:text-red-400 dark:border-red-500/30",
  },
  event: {
    label: "Evento",
    icon: CalendarDays,
    badgeClass: "bg-blue-500/10 text-blue-600 border-blue-500/20 dark:bg-blue-500/20 dark:text-blue-400 dark:border-blue-500/30",
  },
  deadline: {
    label: "Prazo",
    icon: AlertCircle,
    badgeClass: "bg-orange-500/10 text-orange-600 border-orange-500/20 dark:bg-orange-500/20 dark:text-orange-400 dark:border-orange-500/30",
  },
}

export function EventsList({ date, events, loading }: EventsListProps) {
  const formatDate = (date: Date): string => {
    return date.toLocaleDateString("pt-BR", {
      weekday: "long",
      day: "numeric",
      month: "long",
    })
  }

  if (loading) {
    return null
  }

  return (
    <div>
      <h4 className="text-xs font-medium text-muted-foreground mb-3 text-center">
        {formatDate(date)}
      </h4>

      {events.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-2">
          Nenhum evento para este dia.
        </p>
      ) : (
        <div className="space-y-2">
          {events.map((event) => {
            const config = EVENT_TYPE_CONFIG[event.event_type]
            const Icon = config.icon

            return (
              <div
                key={event.id}
                className="flex items-start p-2 rounded-md hover:bg-accent transition-colors"
              >
                <Icon className="w-10 h-4 mt-1 text-muted-foreground" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-0.5">
                    <span className="font-medium text-sm text-foreground truncate">
                      {event.title}
                    </span>
                    <Badge variant="secondary" className={`text-xs ${config.badgeClass}`}>
                      {config.label}
                    </Badge>
                  </div>
                  {event.description && (
                    <p className="text-xs text-muted-foreground line-clamp-2">
                      {event.description}
                    </p>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
