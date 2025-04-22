"use client"

import type React from "react"
import { useRef, useState, useEffect } from "react"
import { useCanvas } from "@/hooks/useCanvas"
import Widget from "@/components/Widget"
import Zone from "@/components/Zone"
import type { WidgetType } from "@/lib/types"

// Grid system constants
const GRID_CELL_SIZE = 200; // Size of each grid cell in pixels
const WIDGET_SPACING = 24; // Spacing between widgets in pixels
const ALLOWED_SIZES = {
  "1x1": { width: GRID_CELL_SIZE, height: GRID_CELL_SIZE },
  "1x2": { width: GRID_CELL_SIZE, height: GRID_CELL_SIZE * 2 },
  "2x1": { width: GRID_CELL_SIZE * 2, height: GRID_CELL_SIZE },
  "2x2": { width: GRID_CELL_SIZE * 2, height: GRID_CELL_SIZE * 2 },
};

// Helper function to check if two rectangles overlap
function doRectanglesOverlap(rect1: { x: number; y: number; width: number; height: number }, 
                           rect2: { x: number; y: number; width: number; height: number }): boolean {
  return !(rect1.x + rect1.width <= rect2.x || 
           rect2.x + rect2.width <= rect1.x || 
           rect1.y + rect1.height <= rect2.y || 
           rect2.y + rect2.height <= rect1.y);
}

// Helper function to find the nearest free position
function findNearestFreePosition(
  widgets: WidgetType[],
  draggedWidget: { position: { x: number; y: number }; size: { width: number; height: number } },
  currentWidgetId: string
): { x: number; y: number } {
  const { position, size } = draggedWidget;
  const gridSize = GRID_CELL_SIZE + WIDGET_SPACING;
  
  // Create a bounding box for the dragged widget
  const draggedRect = {
    x: position.x,
    y: position.y,
    width: size.width,
    height: size.height
  };

  // Check if the current position is free
  const isCurrentPositionFree = !widgets.some(widget => {
    if (widget.id === currentWidgetId) return false;
    const widgetRect = {
      x: widget.position.x,
      y: widget.position.y,
      width: widget.size.width,
      height: widget.size.height
    };
    return doRectanglesOverlap(draggedRect, widgetRect);
  });

  if (isCurrentPositionFree) {
    return position;
  }

  // If current position is not free, search for nearest free position
  const maxSearchDistance = 5; // Maximum grid cells to search in each direction
  let bestPosition = position;
  let minDistance = Infinity;

  // Search in a spiral pattern around the current position
  for (let distance = 1; distance <= maxSearchDistance; distance++) {
    for (let dx = -distance; dx <= distance; dx++) {
      for (let dy = -distance; dy <= distance; dy++) {
        // Skip positions we've already checked
        if (Math.abs(dx) < distance && Math.abs(dy) < distance) continue;

        const newX = Math.round(position.x / gridSize) * gridSize + dx * gridSize;
        const newY = Math.round(position.y / gridSize) * gridSize + dy * gridSize;

        // Create a new rectangle at the test position
        const testRect = {
          x: newX,
          y: newY,
          width: size.width,
          height: size.height
        };

        // Check if this position is free
        const isFree = !widgets.some(widget => {
          if (widget.id === currentWidgetId) return false;
          const widgetRect = {
            x: widget.position.x,
            y: widget.position.y,
            width: widget.size.width,
            height: widget.size.height
          };
          return doRectanglesOverlap(testRect, widgetRect);
        });

        if (isFree) {
          // Calculate distance from original position
          const distance = Math.sqrt(
            Math.pow(newX - position.x, 2) + 
            Math.pow(newY - position.y, 2)
          );

          if (distance < minDistance) {
            minDistance = distance;
            bestPosition = { x: newX, y: newY };
          }
        }
      }
    }

    // If we found a free position, return it
    if (minDistance < Infinity) {
      return bestPosition;
    }
  }

  // If no free position found, return the original position
  return position;
}

export default function InfiniteCanvas() {
  const canvasRef = useRef<HTMLDivElement>(null)
  const { widgets, zones, position, scale, setPosition, setScale, updateWidget } = useCanvas()
  const [isDragging, setIsDragging] = useState(false)
  const dragStartPosRef = useRef({ x: 0, y: 0 })
  const canvasStartPosRef = useRef({ x: 0, y: 0 })
  const isDraggingRef = useRef(false)
  const backgroundRef = useRef<HTMLDivElement>(null)
  const [dragPosition, setDragPosition] = useState<{ x: number; y: number } | null>(null)
  const [draggedWidget, setDraggedWidget] = useState<{ width: number; height: number } | null>(null)

  // Handle canvas dragging
  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.target === canvasRef.current || (e.target as HTMLElement).classList.contains("canvas-background")) {
      if (!backgroundRef.current) return

      isDraggingRef.current = true
      setIsDragging(true)

      // Store initial positions
      dragStartPosRef.current = { x: e.clientX, y: e.clientY }
      canvasStartPosRef.current = { x: position.x, y: position.y }

      // Add event listeners to document for mouse move and up
      document.addEventListener('mousemove', handleDocumentMouseMove)
      document.addEventListener('mouseup', handleDocumentMouseUp)
    }
  }

  const handleDocumentMouseMove = (e: MouseEvent) => {
    if (!isDraggingRef.current || !backgroundRef.current) return

    // Calculate the distance moved
    const dx = e.clientX - dragStartPosRef.current.x
    const dy = e.clientY - dragStartPosRef.current.y

    // Apply transform directly to the DOM element
    backgroundRef.current.style.transform = `translate(${canvasStartPosRef.current.x + dx}px, ${canvasStartPosRef.current.y + dy}px) scale(${scale})`
  }

  const handleDocumentMouseUp = (e: MouseEvent) => {
    if (!isDraggingRef.current || !backgroundRef.current) return

    // Calculate final position
    const dx = e.clientX - dragStartPosRef.current.x
    const dy = e.clientY - dragStartPosRef.current.y

    const finalPosition = {
      x: canvasStartPosRef.current.x + dx,
      y: canvasStartPosRef.current.y + dy,
    }

    // Update canvas position
    setPosition(finalPosition)

    // Reset dragging state
    isDraggingRef.current = false
    setIsDragging(false)

    // Remove event listeners
    document.removeEventListener('mousemove', handleDocumentMouseMove)
    document.removeEventListener('mouseup', handleDocumentMouseUp)
  }

  // Handle mouse wheel for zooming
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault()

    // Calculate new scale
    const delta = e.deltaY * -0.001
    const newScale = Math.max(0.1, Math.min(2, scale + delta))

    // Update scale
    setScale(newScale)
  }

  // Handle mouse leave
  useEffect(() => {
    const handleMouseLeave = () => {
      if (isDraggingRef.current) {
        handleDocumentMouseUp(new MouseEvent('mouseup'))
      }
    }

    document.addEventListener("mouseleave", handleMouseLeave)
    return () => {
      document.removeEventListener("mouseleave", handleMouseLeave)
    }
  }, [])

  // Listen for widget drag events
  useEffect(() => {
    const handleWidgetDragStart = (e: CustomEvent) => {
      setDraggedWidget(e.detail.size)
    }

    const handleWidgetDragMove = (e: CustomEvent) => {
      setDragPosition(e.detail.position)
    }

    const handleWidgetDragEnd = (e: CustomEvent) => {
      const { widgetId, position } = e.detail;
      
      // Find the nearest free position
      const nearestFreePosition = findNearestFreePosition(
        widgets,
        { position, size: draggedWidget! },
        widgetId
      );

      // Update the widget position
      const widget = widgets.find(w => w.id === widgetId);
      if (widget) {
        updateWidget({
          ...widget,
          position: nearestFreePosition
        });
      }

      setDragPosition(null)
      setDraggedWidget(null)
    }

    window.addEventListener('widget-drag-start', handleWidgetDragStart as EventListener)
    window.addEventListener('widget-drag-move', handleWidgetDragMove as EventListener)
    window.addEventListener('widget-drag-end', handleWidgetDragEnd as EventListener)

    return () => {
      window.removeEventListener('widget-drag-start', handleWidgetDragStart as EventListener)
      window.removeEventListener('widget-drag-move', handleWidgetDragMove as EventListener)
      window.removeEventListener('widget-drag-end', handleWidgetDragEnd as EventListener)
    }
  }, [widgets, updateWidget])

  // Calculate grid cells that would be occupied by the dragged widget
  const getOccupiedCells = () => {
    if (!dragPosition || !draggedWidget) return []

    const cells = []
    const widthUnits = Math.ceil(draggedWidget.width / GRID_CELL_SIZE)
    const heightUnits = Math.ceil(draggedWidget.height / GRID_CELL_SIZE)

    // Calculate snapped position
    const snappedX = Math.round(dragPosition.x / (GRID_CELL_SIZE + WIDGET_SPACING)) * (GRID_CELL_SIZE + WIDGET_SPACING)
    const snappedY = Math.round(dragPosition.y / (GRID_CELL_SIZE + WIDGET_SPACING)) * (GRID_CELL_SIZE + WIDGET_SPACING)

    for (let x = 0; x < widthUnits; x++) {
      for (let y = 0; y < heightUnits; y++) {
        cells.push({
          x: snappedX + x * (GRID_CELL_SIZE + WIDGET_SPACING),
          y: snappedY + y * (GRID_CELL_SIZE + WIDGET_SPACING),
        })
      }
    }

    return cells
  }

  return (
    <div
      ref={canvasRef}
      className="absolute inset-0 overflow-hidden cursor-grab"
      onMouseDown={handleMouseDown}
      onWheel={handleWheel}
      style={{ cursor: isDragging ? "grabbing" : "grab" }}
    >
      {/* Canvas background with dotted grid */}
      <div
        ref={backgroundRef}
        className="canvas-background absolute inset-0"
        style={{
          backgroundImage: `
            radial-gradient(circle, #e5e7eb 1px, transparent 1px),
            radial-gradient(circle, #e5e7eb 1px, transparent 1px)
          `,
          backgroundSize: `${GRID_CELL_SIZE + WIDGET_SPACING}px ${GRID_CELL_SIZE + WIDGET_SPACING}px`,
          backgroundPosition: `0 0`,
          transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
          transformOrigin: "0 0",
          willChange: "transform",
        }}
      >
        {/* Grid overlay for widget placement */}
        {dragPosition && draggedWidget && (
          <div className="absolute inset-0 pointer-events-none">
            {/* Solid grid lines for drag preview */}
            <div
              className="absolute inset-0"
              style={{
                backgroundImage: `
                  linear-gradient(to right, #e5e7eb 1px, transparent 1px),
                  linear-gradient(to bottom, #e5e7eb 1px, transparent 1px)
                `,
                backgroundSize: `${GRID_CELL_SIZE + WIDGET_SPACING}px ${GRID_CELL_SIZE + WIDGET_SPACING}px`,
                opacity: 0.5,
              }}
            />
   
            {/* Preview of where the widget will snap to */}
            {getOccupiedCells().map((cell, index) => (
              <div
                key={index}
                className="absolute bg-blue-100/30 dark:bg-blue-900/30 border-2 border-blue-200 dark:border-blue-800 rounded-lg"
                style={{
                  left: `${cell.x}px`,
                  top: `${cell.y}px`,
                  width: `${GRID_CELL_SIZE}px`,
                  height: `${GRID_CELL_SIZE}px`,
                }}
              />
            ))}
          </div>
        )}

        {/* Render zones */}
        {zones.map((zone) => (
          <Zone key={zone.id} zone={zone} />
        ))}

        {/* Render widgets */}
        {widgets.map((widget) => (
          <Widget key={widget.id} widget={widget} />
        ))}
      </div>
    </div>
  )
}
