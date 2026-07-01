import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

// GET /api/calendar-events - Get events for a specific month or date range
export async function GET(request: Request) {
  try {
    const supabase = await createClient()
    const { searchParams } = new URL(request.url)

    const month = searchParams.get("month")
    const year = searchParams.get("year")
    const date = searchParams.get("date") // Optional: get events for specific date

    let query = supabase
      .from("calendar_events")
      .select("*")
      .eq("is_active", true)
      .order("event_date", { ascending: true })

    // If specific date is provided
    if (date) {
      query = query.eq("event_date", date)
    }
    // If month and year are provided, get events for that month
    else if (month && year) {
      const startDate = `${year}-${month.padStart(2, "0")}-01`
      const endDate = new Date(parseInt(year), parseInt(month), 0)
        .toISOString()
        .split("T")[0]
      query = query.gte("event_date", startDate).lte("event_date", endDate)
    }

    const { data: events, error } = await query

    if (error) {
      console.error("Error fetching calendar events:", error)
      return NextResponse.json({ error: "Erro ao buscar eventos" }, { status: 500 })
    }

    return NextResponse.json({ events })
  } catch (error) {
    console.error("Error in calendar-events GET:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}
