"use client"

import { useState } from "react"
import InfiniteCanvas from "@/components/InfiniteCanvas"
import CommandInput from "@/components/CommandInput"
import { CanvasProvider } from "@/hooks/useCanvas"

export default function Home() {
  const [showCommandInput, setShowCommandInput] = useState(false)

  return (
    <CanvasProvider>
      <div className="h-screen w-screen overflow-hidden bg-slate-50 dark:bg-slate-900">
        <InfiniteCanvas />
        {showCommandInput && <CommandInput onToggle={() => setShowCommandInput(!showCommandInput)} />}
        {!showCommandInput && (
          <button
            onClick={() => setShowCommandInput(true)}
            className="fixed bottom-6 right-6 z-50 rounded-full bg-primary p-4 text-white shadow-lg hover:bg-primary/90"
          >
            <span className="sr-only">Show Command Input</span>
            <PlusIcon className="h-6 w-6" />
          </button>
        )}
      </div>
    </CanvasProvider>
  )
}

function PlusIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M12 5v14M5 12h14" />
    </svg>
  )
}
