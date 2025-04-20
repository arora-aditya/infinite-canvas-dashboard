"use client"

import type React from "react"

import { useRef, useState, useEffect } from "react"
import { useCanvas } from "@/hooks/useCanvas"
import Widget from "@/components/Widget"
import Zone from "@/components/Zone"

export default function InfiniteCanvas() {
  const canvasRef = useRef<HTMLDivElement>(null)
  const { widgets, zones, position, scale, setPosition, setScale } = useCanvas()
  const [isDragging, setIsDragging] = useState(false)
  const dragStartPosRef = useRef({ x: 0, y: 0 })
  const canvasStartPosRef = useRef({ x: 0, y: 0 })
  const isDraggingRef = useRef(false)
  const backgroundRef = useRef<HTMLDivElement>(null)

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

    // Update React state with final position
    setPosition(finalPosition)

    // Reset dragging state
    isDraggingRef.current = false
    setIsDragging(false)

    // Remove event listeners
    document.removeEventListener('mousemove', handleDocumentMouseMove)
    document.removeEventListener('mouseup', handleDocumentMouseUp)
  }

  // Handle zoom with mouse wheel
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault()
    const delta = e.deltaY > 0 ? -0.1 : 0.1
    const newScale = Math.min(Math.max(scale + delta, 0.5), 2)
    setScale(newScale)
  }

  // Cleanup event listeners on unmount
  useEffect(() => {
    return () => {
      document.removeEventListener('mousemove', handleDocumentMouseMove)
      document.removeEventListener('mouseup', handleDocumentMouseUp)
    }
  }, [])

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

  return (
    <div
      ref={canvasRef}
      className="absolute inset-0 overflow-hidden cursor-grab"
      onMouseDown={handleMouseDown}
      onWheel={handleWheel}
      style={{ cursor: isDragging ? "grabbing" : "grab" }}
    >
      {/* Canvas background with grid */}
      <div
        ref={backgroundRef}
        className="canvas-background absolute inset-0 bg-grid-pattern"
        style={{
          backgroundSize: `${40 * scale}px ${40 * scale}px`,
          transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
          transformOrigin: "0 0",
          willChange: "transform",
        }}
      >
        {/* Origin marker */}
        <div className="absolute left-0 top-0 h-4 w-4 rounded-full bg-primary opacity-50" />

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
