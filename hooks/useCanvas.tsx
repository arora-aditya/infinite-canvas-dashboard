"use client"

import { createContext, useContext, useState, type ReactNode, useEffect } from "react"
import type { WidgetType, ZoneType } from "@/lib/types"
import { generateWidget, fetchAllWidgets } from "@/services/api"

interface CanvasContextType {
  widgets: WidgetType[]
  zones: ZoneType[]
  position: { x: number; y: number }
  scale: number
  addWidget: (widget: WidgetType) => void
  updateWidget: (widget: WidgetType) => void
  removeWidget: (id: string) => void
  addZone: (zone: ZoneType) => void
  updateZone: (zone: ZoneType) => void
  removeZone: (id: string) => void
  setPosition: (position: { x: number; y: number }) => void
  setScale: (scale: number) => void
  generateWidgetFromCommand: (command: string) => Promise<void>
  isLoading: boolean
  error: string | null
}

const CanvasContext = createContext<CanvasContextType | undefined>(undefined)

export function CanvasProvider({ children }: { children: ReactNode }) {
  // Initialize with empty arrays instead of demo widgets
  const [widgets, setWidgets] = useState<WidgetType[]>([])
  const [zones, setZones] = useState<ZoneType[]>([
    {
      id: "work",
      name: "Work",
      position: { x: 600, y: 100 },
      size: { width: 250, height: 400 },
    },
    {
      id: "personal",
      name: "Personal",
      position: { x: 600, y: 550 },
      size: { width: 250, height: 300 },
    },
  ])

  const [position, setPosition] = useState({ x: 0, y: 0 })
  const [scale, setScale] = useState(1)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Fetch all widgets from the backend on initialization
  useEffect(() => {
    const loadWidgets = async () => {
      setIsLoading(true);
      try {
        const fetchedWidgets = await fetchAllWidgets();
        setWidgets(fetchedWidgets);
      } catch (err) {
        console.error("Error loading widgets:", err);
        setError(err instanceof Error ? err.message : "Failed to load widgets");
      } finally {
        setIsLoading(false);
      }
    };

    loadWidgets();
  }, []);

  // Widget operations
  const addWidget = (widget: WidgetType) => {
    setWidgets([...widgets, widget])
  }

  const updateWidget = (updatedWidget: WidgetType) => {
    setWidgets(widgets.map((widget) => (widget.id === updatedWidget.id ? updatedWidget : widget)))
  }

  const removeWidget = (id: string) => {
    setWidgets(widgets.filter((widget) => widget.id !== id))
  }

  // Zone operations
  const addZone = (zone: ZoneType) => {
    setZones([...zones, zone])
  }

  const updateZone = (updatedZone: ZoneType) => {
    setZones(zones.map((zone) => (zone.id === updatedZone.id ? updatedZone : zone)))
  }

  const removeZone = (id: string) => {
    setZones(zones.filter((zone) => zone.id !== id))

    // Update widgets that were in this zone
    setWidgets(widgets.map((widget) => (widget.zoneId === id ? { ...widget, zoneId: undefined } : widget)))
  }

  // Generate a new widget from a command
  const generateWidgetFromCommand = async (command: string) => {
    setIsLoading(true);
    setError(null);

    try {
      const windowSize = {
        width: window.innerWidth,
        height: window.innerHeight,
      };

      const newWidget = await generateWidget(command, position, windowSize);

      // Add the widget directly since it already contains the code
      addWidget(newWidget);
    } catch (err) {
      console.error("Error generating widget:", err);
      setError(err instanceof Error ? err.message : "Failed to generate widget");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <CanvasContext.Provider
      value={{
        widgets,
        zones,
        position,
        scale,
        addWidget,
        updateWidget,
        removeWidget,
        addZone,
        updateZone,
        removeZone,
        setPosition,
        setScale,
        generateWidgetFromCommand,
        isLoading,
        error,
      }}
    >
      {children}
    </CanvasContext.Provider>
  )
}

export function useCanvas() {
  const context = useContext(CanvasContext)
  if (context === undefined) {
    throw new Error("useCanvas must be used within a CanvasProvider")
  }
  return context
}
