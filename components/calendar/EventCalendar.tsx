"use client"

import { useState, useEffect } from "react"
import { CalendarDays, Loader2 } from "lucide-react"
import { DayPicker, useDayPicker, getDefaultClassNames } from "react-day-picker"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import { EventsList } from "./EventsList"
import { cn } from "@/lib/utils"
import { ptBR } from 'react-day-picker/locale'
import { start } from "repl"
import { endOfYear, startOfYear } from "date-fns"

// Custom MonthCaption component with centered < Month Year > layout
function CustomMonthCaption({ calendarMonth }: { calendarMonth: { date: Date } }) {
  const { goToMonth, nextMonth, previousMonth } = useDayPicker()

  const monthName = calendarMonth.date.toLocaleDateString('pt-BR', { month: 'long' })
  const year = calendarMonth.date.getFullYear()
  const formattedCaption = `${monthName.charAt(0).toUpperCase() + monthName.slice(1)} ${year}`

  return (
    <div className="flex items-center justify-center gap-1 h-10">
      <Button
        variant="ghost"
        size="icon"
        className="size-8"
        disabled={!previousMonth}
        onClick={() => previousMonth && goToMonth(previousMonth)}
      >
        <ChevronLeftIcon className="size-4" />
      </Button>
      <span className="text-sm font-medium min-w-[120px] text-center">
        {formattedCaption}
      </span>
      <Button
        variant="ghost"
        size="icon"
        className="size-8"
        disabled={!nextMonth}
        onClick={() => nextMonth && goToMonth(nextMonth)}
      >
        <ChevronRightIcon className="size-4" />
      </Button>
    </div>
  )
}

export interface CalendarEvent {
  id: string
  title: string
  description: string | null
  event_date: string
  event_type: "holiday" | "event" | "deadline"
  color: string
  is_active: boolean
}

export function EventCalendar() {
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date())
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [events, setEvents] = useState<CalendarEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [isTransitioning, setIsTransitioning] = useState(false)

  useEffect(() => {
    fetchEvents()
  }, [currentMonth])

  const fetchEvents = async () => {
    try {
      // Only show full loader on initial load, use subtle transition for month changes
      if (events.length === 0) {
        setLoading(true)
      } else {
        setIsTransitioning(true)
      }
      const month = currentMonth.getMonth() + 1
      const year = currentMonth.getFullYear()

      const response = await fetch(`/api/calendar-events?month=${month}&year=${year}`)
      const data = await response.json()

      if (data.events) {
        setEvents(data.events)
      }
    } catch (error) {
      console.error("Error fetching events:", error)
    } finally {
      setLoading(false)
      setIsTransitioning(false)
    }
  }

  // Get events for selected date
  const selectedDateStr = selectedDate?.toISOString().split("T")[0]
  const eventsForSelectedDate = selectedDateStr
    ? events.filter((event) => event.event_date === selectedDateStr)
    : []

  // Check if a date has events
  const hasEvent = (date: Date) => {
    const dateStr = date.toISOString().split("T")[0]
    return events.some((event) => event.event_date === dateStr)
  }

  // Check if a date is a holiday
  const isHoliday = (date: Date) => {
    const dateStr = date.toISOString().split("T")[0]
    return events.some((event) => event.event_date === dateStr && event.event_type === "holiday")
  }

  const defaultClassNames = getDefaultClassNames()

  return (
    <section className="space-y-4">
      <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
        <CalendarDays className="w-5 h-5 text-primary" />
        Calendário VPx
      </h3>

      <Card className="border-border">
        <CardContent className="p-4">
            <div className={cn(
              "transition-all duration-200",
              (loading || isTransitioning) && "animate-pulse"
            )}>
            <DayPicker
              mode="single"
              selected={selectedDate}
              onSelect={setSelectedDate}
              locale={ptBR}
              startMonth={startOfYear(new Date())}
              endMonth={endOfYear(new Date())}
              month={currentMonth}
              onMonthChange={setCurrentMonth}
              showOutsideDays
              hideNavigation
              className="w-full"
              classNames={{
                root: cn("w-full", defaultClassNames.root),
                months: cn("flex flex-col w-full", defaultClassNames.months),
                month: cn("flex flex-col w-full gap-4", defaultClassNames.month),
                weekdays: cn("flex w-full", defaultClassNames.weekdays),
                weekday: cn(
                  "text-muted-foreground flex-1 font-normal text-xs text-center py-2",
                  defaultClassNames.weekday
                ),
                week: cn("flex w-full mt-1", defaultClassNames.week),
                day: cn(
                  "relative flex-1 text-center p-0 group/day",
                  defaultClassNames.day
                ),
                today: cn(
                  "bg-accent rounded-md",
                  defaultClassNames.today
                ),
                outside: cn(
                  "text-muted-foreground opacity-50",
                  defaultClassNames.outside
                ),
                disabled: cn(
                  "text-muted-foreground opacity-50",
                  defaultClassNames.disabled
                ),
                hidden: cn("invisible", defaultClassNames.hidden),
              }}
              modifiers={{
                hasEvent: (date) => hasEvent(date),
                holiday: (date) => isHoliday(date),
              }}
              modifiersClassNames={{
                holiday: "text-destructive font-medium",
              }}
              components={{
                MonthCaption: CustomMonthCaption,
                DayButton: ({ day, modifiers, className, ...props }) => {
                  const dateHasEvent = hasEvent(day.date)
                  const dateIsHoliday = isHoliday(day.date)
                  const isSelected = modifiers.selected
                  const isToday = modifiers.today
                  const isOutside = modifiers.outside

                  return (
                    <Button
                      variant="ghost"
                      size="icon"
                      className={cn(
                        "h-8 w-8 p-0 font-normal relative",
                        isSelected && "!bg-primary !text-primary-foreground hover:!bg-primary/90 hover:!text-primary-foreground",
                        isToday && !isSelected && "bg-accent",
                        dateIsHoliday && !isSelected && "text-primary font-bold",
                        isOutside && "text-muted-foreground opacity-50",
                        className
                      )}
                      {...props}
                    >
                      {day.date.getDate()}
                      {dateHasEvent && (
                        <span
                          className={cn(
                            "absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full",
                            isSelected
                              ? "bg-primary-foreground"
                              : dateIsHoliday
                                ? "bg-primary"
                                : "bg-primary"
                          )}
                        />
                      )}
                    </Button>
                  )
                },
              }}
            />

            {/* Events list inside the same card */}
            {selectedDate && (
              <div className="mt-4 pt-4 border-t border-border">
                <EventsList
                  date={selectedDate}
                  events={eventsForSelectedDate}
                  loading={false}
                />
              </div>
            )}
            </div>
        </CardContent>
      </Card>
    </section>
  )
}
