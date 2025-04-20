"use client"

import { createContext, useContext, useState, type ReactNode, useEffect } from "react"
import type { WidgetType, ZoneType } from "@/lib/types"
import { fetchWidgetCode, generateWidget } from "@/services/api"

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
  // Initial demo widgets and zones
  const [widgets, setWidgets] = useState<WidgetType[]>([
    {
      id: "widget-1",
      type: "clock",
      title: "Clock",
      position: { x: 100, y: 100 },
      size: { width: 200, height: 150 },
      data: { timezone: "UTC" },
    },
    {
      id: "widget-2",
      type: "weather",
      title: "Weather",
      position: { x: 350, y: 100 },
      size: { width: 200, height: 150 },
      data: { location: "Tokyo" },
      zoneId: "personal",
    },
    {
      id: "widget-3",
      type: "todo",
      title: "Todo List",
      position: { x: 100, y: 300 },
      size: { width: 250, height: 200 },
      data: { items: ["Learn React", "Build a dashboard"] },
      zoneId: "work",
    },
  ])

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

  // Fetch widget code for each widget
  useEffect(() => {
    const fetchAllWidgetCodes = async () => {
      for (const widget of widgets) {
        try {
          const code = await fetchWidgetCode(widget.type, widget.data);
          updateWidget({
            ...widget,
            data: {
              ...widget.data,
              code,
            },
          });
        } catch (err) {
          console.error(`Error fetching code for widget ${widget.id}:`, err);
        }
      }
    };

    fetchAllWidgetCodes();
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

      // Fetch the widget code
      const code = await fetchWidgetCode(newWidget.type, newWidget.data);

      // Add the widget with the code
      addWidget({
        ...newWidget,
        data: {
          ...newWidget.data,
          code,
        },
      });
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
