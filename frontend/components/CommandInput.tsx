"use client"

import type React from "react"

import { useState, useRef, useEffect } from "react"
import { useCanvas } from "@/hooks/useCanvas"
import { generateWidget } from "@/services/api"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { X } from "lucide-react"

interface CommandInputProps {
  onToggle: () => void
}

export default function CommandInput({ onToggle }: CommandInputProps) {
  const [command, setCommand] = useState("")
  const [isProcessing, setIsProcessing] = useState(false)
  const { addWidget, position } = useCanvas()
  const inputRef = useRef<HTMLTextAreaElement>(null)

  // Auto-focus input when modal opens
  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  // Auto-resize textarea
  useEffect(() => {
    const textarea = inputRef.current
    if (textarea) {
      textarea.style.height = 'auto'
      textarea.style.height = `${textarea.scrollHeight}px`
    }
  }, [command])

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
    <div 
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-white/80 backdrop-blur-sm"
      onClick={(e) => {
        // Only focus if clicking on the modal background, not on interactive elements
        if (e.target === e.currentTarget) {
          inputRef.current?.focus()
        }
      }}
    >
      <div className="flex w-full max-w-2xl flex-col p-6">
        <div className="text-center">
          <h2 className="text-base font-normal text-slate-900 dark:text-slate-50">New widget</h2>
        </div>

        <div className="mt-8 flex flex-col items-center">
          <form onSubmit={handleSubmit} className="flex w-full flex-col items-center gap-6">
            <Textarea
              ref={inputRef}
              value={command}
              onChange={(e) => setCommand(e.target.value)}
              placeholder="What would you like to add? (e.g., 'Add a weather widget for Tokyo')"
              className="w-full resize-none border-0 bg-transparent p-0 text-lg shadow-none focus-visible:ring-0 focus-visible:ring-offset-0 focus-visible:outline-none placeholder:text-lg placeholder:text-slate-500 dark:placeholder:text-slate-400 [&>textarea]:text-lg"
              disabled={isProcessing}
              rows={1}
            />
            <Button 
              type="submit" 
              disabled={isProcessing}
              className="w-1/3 rounded-sm"
            >
              {isProcessing ? "Processing..." : "Create"}
            </Button>
          </form>

          <div className="mt-8 flex justify-center">
            <Button 
              variant="ghost" 
              onClick={onToggle}
              className="text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-50"
            >
              Cancel
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
