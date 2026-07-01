"use client"

import { PanelLeft, PanelLeftClose } from "lucide-react"
import { useSidebar } from "./SidebarContext"

export function SidebarToggle() {
  const { isCollapsed, toggleSidebar } = useSidebar()

  return (
    <button
      onClick={toggleSidebar}
      className="flex items-center justify-center w-9 h-9 text-muted-foreground hover:text-foreground hover:bg-accent rounded-lg transition-colors"
      title={isCollapsed ? "Expandir menu" : "Recolher menu"}
    >
      {isCollapsed ? <PanelLeft className="w-5 h-5" /> : <PanelLeftClose className="w-5 h-5" />}
    </button>
  )
}
