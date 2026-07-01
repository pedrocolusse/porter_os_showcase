"use client"

import { cn } from "@/lib/utils"
import { LucideIcon } from "lucide-react"

export type IconColor = "rose" | "blue" | "purple" | "green" | "orange" | "indigo" | "teal"

interface ThemedIconProps {
  icon: LucideIcon
  color: IconColor
  size?: "sm" | "md" | "lg"
  className?: string
}

// Color mapping - soft backgrounds with colored icons (like sidebar selected state)
const colorMap: Record<IconColor, { bg: string; text: string }> = {
  rose: {
    bg: "bg-rose-500/10 dark:bg-rose-500/20",
    text: "text-rose-600 dark:text-rose-400",
  },
  blue: {
    bg: "bg-blue-500/10 dark:bg-blue-500/20",
    text: "text-blue-600 dark:text-blue-400",
  },
  purple: {
    bg: "bg-purple-500/10 dark:bg-purple-500/20",
    text: "text-purple-600 dark:text-purple-400",
  },
  green: {
    bg: "bg-green-500/10 dark:bg-green-500/20",
    text: "text-green-600 dark:text-green-400",
  },
  orange: {
    bg: "bg-orange-500/10 dark:bg-orange-500/20",
    text: "text-orange-600 dark:text-orange-400",
  },
  indigo: {
    bg: "bg-indigo-500/10 dark:bg-indigo-500/20",
    text: "text-indigo-600 dark:text-indigo-400",
  },
  teal: {
    bg: "bg-teal-500/10 dark:bg-teal-500/20",
    text: "text-teal-600 dark:text-teal-400",
  },
}

const sizeMap = {
  sm: { container: "w-10 h-10", icon: "w-5 h-5" },
  md: { container: "w-12 h-12", icon: "w-6 h-6" },
  lg: { container: "w-14 h-14", icon: "w-7 h-7" },
}

export function ThemedIcon({ icon: Icon, color, size = "md", className }: ThemedIconProps) {
  const colors = colorMap[color]
  const sizes = sizeMap[size]

  return (
    <div
      className={cn("rounded-lg flex items-center justify-center", colors.bg, sizes.container, className)}
    >
      <Icon className={cn(colors.text, sizes.icon)} />
    </div>
  )
}

// Helper component for badge colors - soft background with colored text (like sidebar)
export function getThemedBadgeClasses(color: IconColor): string {
  const badgeColorMap: Record<IconColor, string> = {
    rose: "bg-rose-500/10 text-rose-600 border-rose-500/20 dark:bg-rose-500/20 dark:text-rose-400 dark:border-rose-500/30",
    blue: "bg-blue-500/10 text-blue-600 border-blue-500/20 dark:bg-blue-500/20 dark:text-blue-400 dark:border-blue-500/30",
    purple: "bg-purple-500/10 text-purple-600 border-purple-500/20 dark:bg-purple-500/20 dark:text-purple-400 dark:border-purple-500/30",
    green: "bg-green-500/10 text-green-600 border-green-500/20 dark:bg-green-500/20 dark:text-green-400 dark:border-green-500/30",
    orange: "bg-orange-500/10 text-orange-600 border-orange-500/20 dark:bg-orange-500/20 dark:text-orange-400 dark:border-orange-500/30",
    indigo: "bg-indigo-500/10 text-indigo-600 border-indigo-500/20 dark:bg-indigo-500/20 dark:text-indigo-400 dark:border-indigo-500/30",
    teal: "bg-teal-500/10 text-teal-600 border-teal-500/20 dark:bg-teal-500/20 dark:text-teal-400 dark:border-teal-500/30",
  }
  return badgeColorMap[color]
}

// Helper to get just the text color class for icons without background
export function getThemedTextClass(color: IconColor): string {
  return colorMap[color].text
}

// Helper to get just the dot/bullet color class
export function getThemedDotClass(color: IconColor): string {
  const dotColorMap: Record<IconColor, string> = {
    rose: "bg-rose-600 dark:bg-rose-400",
    blue: "bg-blue-600 dark:bg-blue-400",
    purple: "bg-purple-600 dark:bg-purple-400",
    green: "bg-green-600 dark:bg-green-400",
    orange: "bg-orange-600 dark:bg-orange-400",
    indigo: "bg-indigo-600 dark:bg-indigo-400",
    teal: "bg-teal-600 dark:bg-teal-400",
  }
  return dotColorMap[color]
}
