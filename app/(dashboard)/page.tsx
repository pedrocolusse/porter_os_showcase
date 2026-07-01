"use client"

import { FavoritesSection } from "@/components/favorites/FavoritesSection"
import { EventCalendar } from "@/components/calendar/EventCalendar"
import { NewsSection } from "@/components/news/NewsSection"

export default function DashboardPage() {
  return (
    <main className="flex-1 p-8">
      {/* Top Section: Favorites + Calendar side by side */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-10">
        {/* Favorites - takes 2 columns on large screens */}
        <div className="lg:col-span-2">
          <FavoritesSection />
        </div>

        {/* Calendar - takes 1 column on large screens */}
        <div className="lg:col-span-1">
          <EventCalendar />
        </div>
      </div>

      {/* News Section */}
      <NewsSection />
    </main>
  )
}
