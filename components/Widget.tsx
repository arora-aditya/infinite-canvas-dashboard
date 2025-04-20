"use client"

import { Button } from "@/components/ui/button"

import { Input } from "@/components/ui/input"

import { useEffect } from "react"

import type React from "react"

import { useState, useRef } from "react"
import { useCanvas } from "@/hooks/useCanvas"
import type { WidgetType } from "@/lib/types"
import { Grip, X, Maximize2, Minimize2 } from "lucide-react"

interface WidgetProps {
  widget: WidgetType
}

export default function Widget({ widget }: WidgetProps) {
  const { updateWidget, removeWidget } = useCanvas()
  const [isDragging, setIsDragging] = useState(false)
  const [startPos, setStartPos] = useState({ x: 0, y: 0 })
  const [isExpanded, setIsExpanded] = useState(false)
  const widgetRef = useRef<HTMLDivElement>(null)

  // Handle widget dragging
  const handleDragStart = (e: React.MouseEvent) => {
    e.stopPropagation()
    setIsDragging(true)
    setStartPos({ x: e.clientX, y: e.clientY })
  }

  const handleDragMove = (e: React.MouseEvent) => {
    if (!isDragging) return
    e.stopPropagation()

    const dx = e.clientX - startPos.x
    const dy = e.clientY - startPos.y

    updateWidget({
      ...widget,
      position: {
        x: widget.position.x + dx,
        y: widget.position.y + dy,
      },
    })

    setStartPos({ x: e.clientX, y: e.clientY })
  }

  const handleDragEnd = () => {
    setIsDragging(false)
  }

  // Handle widget removal
  const handleRemove = (e: React.MouseEvent) => {
    e.stopPropagation()
    removeWidget(widget.id)
  }

  // Toggle widget expansion
  const toggleExpand = (e: React.MouseEvent) => {
    e.stopPropagation()
    setIsExpanded(!isExpanded)

    // Update widget size based on expansion state
    updateWidget({
      ...widget,
      size: isExpanded
        ? widget.originalSize || widget.size
        : {
            width: widget.size.width * 1.5,
            height: widget.size.height * 1.5,
          },
      originalSize: isExpanded ? undefined : widget.size,
    })
  }

  // Determine which widget component to render based on type
  const WidgetContent = () => {
    switch (widget.type) {
      case "clock":
        return <ClockWidget timezone={widget.data?.timezone} />
      case "weather":
        return <WeatherWidget location={widget.data?.location} />
      case "todo":
        return <TodoWidget items={widget.data?.items || []} />
      case "note":
        return <NoteWidget content={widget.data?.content || ""} />
      default:
        return <div>Unknown widget type</div>
    }
  }

  return (
    <div
      ref={widgetRef}
      className={`absolute rounded-lg bg-white shadow-md dark:bg-slate-800 ${
        isDragging ? "cursor-grabbing opacity-80" : ""
      } ${widget.zoneId ? "border-l-4" : ""}`}
      style={{
        left: `${widget.position.x}px`,
        top: `${widget.position.y}px`,
        width: `${widget.size.width}px`,
        height: `${widget.size.height}px`,
        borderLeftColor: widget.zoneId ? getZoneColor(widget.zoneId) : "transparent",
        zIndex: isDragging ? 100 : 10,
      }}
      onMouseMove={handleDragMove}
      onMouseUp={handleDragEnd}
      onMouseLeave={handleDragEnd}
    >
      {/* Widget header */}
      <div
        className="flex h-8 cursor-grab items-center justify-between rounded-t-lg bg-slate-100 px-3 dark:bg-slate-700"
        onMouseDown={handleDragStart}
      >
        <div className="flex items-center gap-2">
          <Grip className="h-3 w-3 text-slate-500" />
          <span className="text-sm font-medium">{widget.title}</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={toggleExpand}
            className="rounded p-1 text-slate-500 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-600 dark:hover:text-slate-300"
          >
            {isExpanded ? <Minimize2 className="h-3 w-3" /> : <Maximize2 className="h-3 w-3" />}
          </button>
          <button
            onClick={handleRemove}
            className="rounded p-1 text-slate-500 hover:bg-red-100 hover:text-red-500 dark:hover:bg-red-900/30 dark:hover:text-red-400"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Widget content */}
      <div className="h-[calc(100%-2rem)] overflow-auto p-3">
        <WidgetContent />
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

// Widget components
function ClockWidget({ timezone = "UTC" }: { timezone?: string }) {
  const [time, setTime] = useState(new Date())

  useEffect(() => {
    const timer = setInterval(() => {
      setTime(new Date())
    }, 1000)

    return () => clearInterval(timer)
  }, [])

  const formattedTime = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
    timeZone: timezone,
    hour12: true,
  }).format(time)

  return (
    <div className="flex h-full flex-col items-center justify-center">
      <div className="text-2xl font-bold">{formattedTime}</div>
      <div className="mt-2 text-sm text-slate-500">{timezone}</div>
    </div>
  )
}

function WeatherWidget({ location = "Tokyo" }: { location?: string }) {
  // In a real app, this would fetch from a weather API
  return (
    <div className="flex h-full flex-col items-center justify-center">
      <div className="text-5xl font-bold">23°C</div>
      <div className="mt-2 text-lg">Partly Cloudy</div>
      <div className="mt-1 text-sm text-slate-500">{location}</div>
    </div>
  )
}

function TodoWidget({ items = [] }: { items?: string[] }) {
  const [todos, setTodos] = useState(items)
  const [newTodo, setNewTodo] = useState("")

  const addTodo = () => {
    if (newTodo.trim()) {
      setTodos([...todos, newTodo])
      setNewTodo("")
    }
  }

  return (
    <div className="flex h-full flex-col">
      <div className="mb-2 flex">
        <Input
          value={newTodo}
          onChange={(e) => setNewTodo(e.target.value)}
          placeholder="Add a task..."
          className="flex-1"
          onKeyDown={(e) => e.key === "Enter" && addTodo()}
        />
        <Button onClick={addTodo} className="ml-2">
          Add
        </Button>
      </div>
      <ul className="space-y-1 overflow-auto">
        {todos.map((todo, index) => (
          <li key={index} className="flex items-center rounded bg-slate-100 p-2 dark:bg-slate-700">
            <input type="checkbox" className="mr-2" />
            <span>{todo}</span>
          </li>
        ))}
        {todos.length === 0 && <li className="text-center text-sm text-slate-500">No tasks yet</li>}
      </ul>
    </div>
  )
}

function NoteWidget({ content = "" }: { content?: string }) {
  const [note, setNote] = useState(content)

  return (
    <div className="h-full">
      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Write your notes here..."
        className="h-full w-full resize-none rounded border-none bg-transparent p-0 focus:outline-none focus:ring-0"
      />
    </div>
  )
}
