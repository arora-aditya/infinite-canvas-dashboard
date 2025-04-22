"use client"

import type React from "react"

import { useRef, useState, useEffect } from "react"
import { useCanvas } from "@/hooks/useCanvas"
import Widget from "@/components/Widget"
import Zone from "@/components/Zone"

// Grid system constants
const GRID_CELL_SIZE = 200; // Size of each grid cell in pixels
const WIDGET_SPACING = 24; // Spacing between widgets in pixels
const ALLOWED_SIZES = {
  "1x1": { width: GRID_CELL_SIZE, height: GRID_CELL_SIZE },
  "1x2": { width: GRID_CELL_SIZE, height: GRID_CELL_SIZE * 2 },
  "2x1": { width: GRID_CELL_SIZE * 2, height: GRID_CELL_SIZE },
  "2x2": { width: GRID_CELL_SIZE * 2, height: GRID_CELL_SIZE * 2 },
};

export default function InfiniteCanvas() {
  const canvasRef = useRef<HTMLDivElement>(null)
  const { widgets, zones, position, scale, setPosition, setScale } = useCanvas()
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

    const handleWidgetDragEnd = () => {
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
  }, [])

  // Calculate grid cells that would be occupied by the dragged widget
  const getOccupiedCells = () => {
    if (!dragPosition || !draggedWidget) return []

    const cells = []
    const widthUnits = Math.ceil(draggedWidget.width / GRID_CELL_SIZE)
    const heightUnits = Math.ceil(draggedWidget.height / GRID_CELL_SIZE)

    // Snap to grid with spacing
    const gridX = Math.round(dragPosition.x / (GRID_CELL_SIZE + WIDGET_SPACING)) * (GRID_CELL_SIZE + WIDGET_SPACING)
    const gridY = Math.round(dragPosition.y / (GRID_CELL_SIZE + WIDGET_SPACING)) * (GRID_CELL_SIZE + WIDGET_SPACING)

    for (let x = 0; x < widthUnits; x++) {
      for (let y = 0; y < heightUnits; y++) {
        cells.push({
          x: gridX + x * (GRID_CELL_SIZE + WIDGET_SPACING),
          y: gridY + y * (GRID_CELL_SIZE + WIDGET_SPACING),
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
            {/* Widget placement preview */}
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
