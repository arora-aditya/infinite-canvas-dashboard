"use client"

import { useState } from "react"
import { useCanvas } from "@/hooks/useCanvas"
import type { ZoneType } from "@/lib/types"
import { ChevronLeft, ChevronRight, Settings } from "lucide-react"

interface ZoneProps {
  zone: ZoneType
}

export default function Zone({ zone }: ZoneProps) {
  const { updateZone, removeZone } = useCanvas()
  const [isCollapsed, setIsCollapsed] = useState(false)

  const toggleCollapse = () => {
    setIsCollapsed(!isCollapsed)
  }

  return (
    <div
      className="absolute rounded-lg bg-white/90 shadow-md backdrop-blur-sm dark:bg-slate-800/90"
      style={{
        left: `${zone.position.x}px`,
        top: `${zone.position.y}px`,
        width: isCollapsed ? "40px" : `${zone.size.width}px`,
        height: `${zone.size.height}px`,
        borderLeft: `4px solid ${getZoneColor(zone.id)}`,
        transition: "width 0.3s ease",
      }}
    >
      <div className="flex h-full">
        {/* Zone header (vertical) */}
        <div className="flex w-10 flex-col items-center justify-between bg-slate-100 py-3 dark:bg-slate-700">
          <div className="flex flex-col items-center">
            <button
              onClick={toggleCollapse}
              className="rounded p-1 text-slate-500 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-600 dark:hover:text-slate-300"
            >
              {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </button>
            {!isCollapsed && (
              <button className="mt-2 rounded p-1 text-slate-500 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-600 dark:hover:text-slate-300">
                <Settings className="h-4 w-4" />
              </button>
            )}
          </div>

          <div
            className="vertical-text font-medium text-slate-700 dark:text-slate-300"
            style={{ writingMode: "vertical-rl", textOrientation: "mixed", transform: "rotate(180deg)" }}
          >
            {zone.name}
          </div>
        </div>

        {/* Zone content */}
        {!isCollapsed && (
          <div className="flex-1 p-3">
            <h3 className="mb-2 text-lg font-medium">{zone.name}</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Drag widgets here to organize them in this zone.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

// Helper function to get zone color
function getZoneColor(zoneId: string): string {
  const colors: Record<string, string> = {
    work: "#3b82f6", // blue
    personal: "#10b981", // green
    ideas: "#8b5cf6", // purple
    projects: "#f59e0b", // amber
    default: "#64748b", // slate
  }

  return colors[zoneId] || colors.default
}
