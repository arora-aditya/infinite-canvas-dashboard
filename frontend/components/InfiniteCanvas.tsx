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
  const [startPos, setStartPos] = useState({ x: 0, y: 0 })
  const [currentPos, setCurrentPos] = useState({ x: 0, y: 0 })

  // Handle canvas dragging
  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.target === canvasRef.current || (e.target as HTMLElement).classList.contains("canvas-background")) {
      setIsDragging(true)
      setStartPos({ x: e.clientX, y: e.clientY })
      setCurrentPos({ x: position.x, y: position.y })
    }
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return

    const dx = e.clientX - startPos.x
    const dy = e.clientY - startPos.y

    setPosition({
      x: currentPos.x + dx,
      y: currentPos.y + dy,
    })
  }

  const handleMouseUp = () => {
    setIsDragging(false)
  }

  // Handle zoom with mouse wheel
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault()
    const delta = e.deltaY > 0 ? -0.1 : 0.1
    const newScale = Math.min(Math.max(scale + delta, 0.5), 2)
    setScale(newScale)
  }

  useEffect(() => {
    const handleMouseLeave = () => {
      setIsDragging(false)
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
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onWheel={handleWheel}
      style={{ cursor: isDragging ? "grabbing" : "grab" }}
    >
      {/* Canvas background with grid */}
      <div
        className="canvas-background absolute inset-0 bg-grid-pattern"
        style={{
          backgroundSize: `${40 * scale}px ${40 * scale}px`,
          transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
          transformOrigin: "0 0",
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
