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
    e.stopPropagation()
    
    // Calculate zoom factor based on wheel delta
    const zoomFactor = e.deltaY > 0 ? 0.9 : 1.1
    const newScale = Math.min(Math.max(scale * zoomFactor, 0.5), 2)
    
    // Calculate mouse position relative to canvas
    const rect = canvasRef.current?.getBoundingClientRect()
    if (!rect) return
    
    // Get mouse position relative to the canvas
    const mouseX = e.clientX - rect.left
    const mouseY = e.clientY - rect.top
    
    // Calculate the position in canvas coordinates (accounting for current scale and position)
    const canvasX = (mouseX - position.x) / scale
    const canvasY = (mouseY - position.y) / scale
    
    // Calculate new position to keep the cursor point fixed
    const newPosition = {
      x: mouseX - canvasX * newScale,
      y: mouseY - canvasY * newScale
    }
    
    setScale(newScale)
    setPosition(newPosition)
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
        className="canvas-background absolute inset-0"
        style={{
          backgroundImage: `radial-gradient(circle, #e5e7eb 1px, transparent 1px)`,
          backgroundSize: `${Math.max(8, Math.min(16, 12 / scale))}px ${Math.max(8, Math.min(16, 12 / scale))}px`,
          transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
          transformOrigin: "0 0",
          willChange: "transform",
        }}
      >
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
