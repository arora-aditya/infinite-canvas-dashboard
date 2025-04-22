"use client"

import type React from "react"

import { useState } from "react"
import { useCanvas } from "@/hooks/useCanvas"
import { generateWidget } from "@/services/api"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { X } from "lucide-react"

interface CommandInputProps {
  onToggle: () => void
}

export default function CommandInput({ onToggle }: CommandInputProps) {
  const [command, setCommand] = useState("")
  const [isProcessing, setIsProcessing] = useState(false)
  const { addWidget, position } = useCanvas()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!command.trim()) return

    setIsProcessing(true)

    try {
      // Process the command and generate a widget
      const widget = await generateWidget(command, position)
      if (widget) {
        addWidget(widget)
        setCommand("")
      }
    } catch (error) {
      console.error("Error processing command:", error)
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <div className="fixed left-1/2 top-6 z-50 w-full max-w-xl -translate-x-1/2 rounded-lg border border-slate-200 bg-white p-6 shadow-lg dark:border-slate-800 dark:bg-slate-800">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-50">Command Center</h2>
        <Button variant="ghost" size="icon" onClick={onToggle} aria-label="Close command input">
          <X className="h-5 w-5 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-50" />
        </Button>
      </div>

      <form onSubmit={handleSubmit} className="mt-4">
        <div className="flex gap-2">
          <Input
            value={command}
            onChange={(e) => setCommand(e.target.value)}
            placeholder="What would you like to add? (e.g., 'Add a weather widget for Tokyo')"
            className="flex-1"
            disabled={isProcessing}
          />
          <Button type="submit" disabled={isProcessing}>
            {isProcessing ? "Processing..." : "Create"}
          </Button>
        </div>
      </form>

      <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
        Try: "Add a clock widget", "Show me a weather widget for Tokyo", or "Create a todo list"
      </p>
    </div>
  )
}
