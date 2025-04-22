"use client"

import { createContext, useContext, useState, type ReactNode, useEffect } from "react"
import type { WidgetType, ZoneType } from "@/lib/types"
import { generateWidget, fetchAllWidgets, updateWidget as updateWidgetApi, deleteWidget as deleteWidgetApi } from "@/services/api"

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

  const updateWidget = async (updatedWidget: WidgetType) => {
    // Store the original widgets state in case of error
    const originalWidgets = [...widgets];
    const currentWidget = originalWidgets.find(w => w.id === updatedWidget.id);

    if (!currentWidget) {
      console.error("Widget not found for update:", updatedWidget.id);
      return; // Or handle appropriately
    }

    try {
      // Prepare update data by comparing with the current state
      const updateData: Partial<Pick<WidgetType, 'position' | 'size' | 'data'>> & { command?: string } = {};

      // Check if position has changed
      if (currentWidget.position.x !== updatedWidget.position.x ||
        currentWidget.position.y !== updatedWidget.position.y) {
        updateData.position = updatedWidget.position;
      }

      // Check if size has changed
      if (currentWidget.size.width !== updatedWidget.size.width ||
        currentWidget.size.height !== updatedWidget.size.height) {
        updateData.size = updatedWidget.size;
      }

      // Check if there's a command for AI-based update
      if (updatedWidget.command) {
        updateData.command = updatedWidget.command;
      }

      // Only make API call if there are actual changes to send
      if (Object.keys(updateData).length > 0) {
        console.log("Sending update to backend:", updateData); // Debug log
        const responseWidget = await updateWidgetApi(updatedWidget.id, updateData);

        // Update state *only* after successful API response
        setWidgets(prevWidgets =>
          prevWidgets.map((widget) =>
            widget.id === updatedWidget.id ? { ...widget, ...responseWidget } : widget
          )
        );
      } else {
        console.log("No changes detected, skipping API call for widget:", updatedWidget.id); // Debug log
      }
    } catch (err) {
      console.error("Error updating widget on backend:", err);
      // Revert to original state on error
      setWidgets(originalWidgets);
      // setError(err instanceof Error ? err.message : "Failed to update widget");
    }
  }

  const removeWidget = async (id: string) => {
    try {
      await deleteWidgetApi(id);
      setWidgets(widgets.filter((widget) => widget.id !== id));
    } catch (error) {
      console.error("Error deleting widget:", error);
      // You might want to show an error message to the user here
    }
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
