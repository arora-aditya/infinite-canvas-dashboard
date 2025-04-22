"use client"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useEffect, useState, useRef } from "react"
import type React from "react"
import { useCanvas } from "@/hooks/useCanvas"
import type { WidgetType } from "@/lib/types"
import { MoreVertical } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"

interface WidgetProps {
  widget: WidgetType
}

export default function Widget({ widget }: WidgetProps) {
  const { updateWidget, removeWidget } = useCanvas()
  const [isDragging, setIsDragging] = useState(false)
  const [isUpdateDialogOpen, setIsUpdateDialogOpen] = useState(false)
  const [updateCommand, setUpdateCommand] = useState("")
  const [isUpdating, setIsUpdating] = useState(false)
  const [loadingMessage, setLoadingMessage] = useState("working on it...")
  const widgetRef = useRef<HTMLDivElement>(null)
  const dragStartPosRef = useRef({ x: 0, y: 0 })
  const widgetStartPosRef = useRef({ x: 0, y: 0 })
  const isDraggingRef = useRef(false)

  // Handle widget dragging
  const handleDragStart = (e: React.MouseEvent) => {
    e.stopPropagation()
    e.preventDefault()

    if (!widgetRef.current) return

    isDraggingRef.current = true
    setIsDragging(true)

    // Store initial positions
    dragStartPosRef.current = { x: e.clientX, y: e.clientY }
    widgetStartPosRef.current = { x: widget.position.x, y: widget.position.y }

    // Add a class for dragging state
    widgetRef.current.classList.add('dragging')

    // Add event listeners to document for mouse move and up
    document.addEventListener('mousemove', handleDocumentMouseMove)
    document.addEventListener('mouseup', handleDocumentMouseUp)
  }

  const handleDocumentMouseMove = (e: MouseEvent) => {
    if (!isDraggingRef.current || !widgetRef.current) return

    // Calculate the distance moved
    const dx = e.clientX - dragStartPosRef.current.x
    const dy = e.clientY - dragStartPosRef.current.y

    // Apply transform directly to the DOM element
    widgetRef.current.style.transform = `translate(${dx}px, ${dy}px)`
  }

  const handleDocumentMouseUp = (e: MouseEvent) => {
    if (!isDraggingRef.current || !widgetRef.current) return

    // Calculate final position
    const dx = e.clientX - dragStartPosRef.current.x
    const dy = e.clientY - dragStartPosRef.current.y

    const finalPosition = {
      x: widgetStartPosRef.current.x + dx,
      y: widgetStartPosRef.current.y + dy,
    }

    // Reset transform
    widgetRef.current.style.transform = 'translate(0, 0)'
    widgetRef.current.classList.remove('dragging')

    // Update React state with final position
    updateWidget({
      ...widget,
      position: finalPosition,
    })

    // Reset dragging state
    isDraggingRef.current = false
    setIsDragging(false)

    // Remove event listeners
    document.removeEventListener('mousemove', handleDocumentMouseMove)
    document.removeEventListener('mouseup', handleDocumentMouseUp)
  }

  // Handle widget update
  const handleUpdate = async () => {
    if (!updateCommand.trim()) return;

    try {
      setIsUpdating(true);
      setIsUpdateDialogOpen(false);
      await updateWidget({
        ...widget,
        command: updateCommand
      });
      setUpdateCommand("");
    } catch (err) {
      console.error("Error updating widget:", err);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDelete = async () => {
    try {
      await removeWidget(widget.id);
      setIsUpdateDialogOpen(false);
    } catch (error) {
      console.error("Error deleting widget:", error);
      // You might want to show an error message to the user here
    }
  };

  // Handle loading message rotation
  useEffect(() => {
    if (!isUpdating) return;

    const messages = [
      "working on it...",
      "scratching heads...",
      "screwing bulbs...",
      "thinking hard...",
      "making magic...",
      "almost there..."
    ];

    let currentIndex = 0;
    const interval = setInterval(() => {
      currentIndex = (currentIndex + 1) % messages.length;
      setLoadingMessage(messages[currentIndex]);
    }, 3000);

    return () => clearInterval(interval);
  }, [isUpdating]);

  // Cleanup event listeners on unmount
  useEffect(() => {
    return () => {
      document.removeEventListener('mousemove', handleDocumentMouseMove)
      document.removeEventListener('mouseup', handleDocumentMouseUp)
    }
  }, [])

  return (
    <div
      ref={widgetRef}
      className={`absolute rounded-[14px] bg-white dark:bg-slate-800 shadow-sm hover:shadow-md transition-shadow duration-200 ${isDragging ? "cursor-grabbing opacity-80 select-none" : ""} ${widget.zoneId ? "border-l-2" : ""} group overflow-hidden`}
      style={{
        left: `${widget.position.x}px`,
        top: `${widget.position.y}px`,
        width: widget.size.width ? `${widget.size.width}px` : 'auto',
        height: widget.size.height ? `${widget.size.height}px` : 'auto',
        minWidth: '200px',
        minHeight: '150px',
        borderLeftColor: widget.zoneId ? getZoneColor(widget.zoneId) : "transparent",
        zIndex: isDragging ? 100 : 10,
        userSelect: isDragging ? "none" : "auto",
        willChange: "transform",
        transform: "translate(0, 0)",
      }}
      onMouseDown={handleDragStart}
    >
      {/* Widget header */}
      <div
        className="flex h-8 cursor-grab items-center justify-between rounded-t-sm bg-slate-50 px-3 dark:bg-slate-700 select-none opacity-0 group-hover:opacity-100 transition-opacity duration-200"
        onMouseDown={handleDragStart}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[1rem] font-medium truncate">{widget.title}</span>
        </div>
        <div className="flex items-center gap-1 flex-shrink-0">
          <Dialog open={isUpdateDialogOpen} onOpenChange={setIsUpdateDialogOpen}>
            <DialogTrigger asChild>
              <button
                className="rounded-sm px-2 py-1 text-xs text-slate-500 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-600 dark:hover:text-slate-300"
                onClick={(e) => e.stopPropagation()}
              >
                edit
              </button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Update Widget</DialogTitle>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Input
                    placeholder="Describe the changes you want to make..."
                    value={updateCommand}
                    onChange={(e) => setUpdateCommand(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        handleUpdate();
                      }
                    }}
                  />
                </div>
                <Button onClick={handleUpdate} disabled={isUpdating}>
                  {isUpdating ? "Updating..." : "Update"}
                </Button>
                <Button 
                  variant="destructive" 
                  onClick={handleDelete}
                  className="mt-2"
                >
                  Delete Widget
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Widget content */}
      <div className="h-[calc(100%-2rem)] overflow-hidden p-3">
        {isUpdating ? (
          <div className="h-full w-full relative overflow-hidden">
            <style jsx>{`
              @keyframes shimmer {
                0% {
                  background-position: -1000px 0;
                }
                100% {
                  background-position: 1000px 0;
                }
              }
              @keyframes fadeInOut {
                0% { opacity: 0; }
                20% { opacity: 1; }
                80% { opacity: 1; }
                100% { opacity: 0; }
              }
              .skeleton {
                background: linear-gradient(
                  90deg,
                  rgba(226, 232, 240, 0.2) 25%,
                  rgba(226, 232, 240, 0.4) 37%,
                  rgba(226, 232, 240, 0.2) 63%
                );
                background-size: 1000px 100%;
                animation: shimmer 2s infinite linear;
              }
              .dark .skeleton {
                background: linear-gradient(
                  90deg,
                  rgba(51, 65, 85, 0.2) 25%,
                  rgba(51, 65, 85, 0.4) 37%,
                  rgba(51, 65, 85, 0.2) 63%
                );
                background-size: 1000px 100%;
                animation: shimmer 2s infinite linear;
              }
              .loading-text {
                animation: fadeInOut 3s ease-in-out infinite;
              }
            `}</style>
            <div className="skeleton h-full w-full rounded-md" />
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="loading-text text-slate-500 dark:text-slate-400 text-sm font-medium">
                {loadingMessage}
              </span>
            </div>
          </div>
        ) : (
          <CustomWidget code={widget.data?.code || ""} widgetId={widget.id} />
        )}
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

// Custom widget component that renders HTML/JS code
function CustomWidget({ code, widgetId }: { code: string; widgetId: string }) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!iframeRef.current || !code) return;

    const iframe = iframeRef.current;
    setError(null); // Reset error state when code changes

    // Set up message listener for communication between iframe and parent
    const handleMessage = (event: MessageEvent) => {
      if (event.source !== iframe.contentWindow) return;

      if (event.data.type === 'widget-ready') {
        setIsLoaded(true);
      } else if (event.data.type === 'widget-error') {
        setError(event.data.error);
        setIsLoaded(true); // Still mark as loaded so we can show the error
      }
    };

    window.addEventListener('message', handleMessage);

    // Create the iframe content
    const iframeContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <style>
            body, html {
              margin: 0;
              padding: 0;
              width: 100%;
              height: 100%;
              overflow: hidden;
              font-family: system-ui, -apple-system, sans-serif;
            }
            #widget-container {
              width: 100%;
              height: 100%;
              padding: 8px;
              box-sizing: border-box;
            }
            .error-container {
              color: #ef4444;
              padding: 10px;
              border: 1px solid #fca5a5;
              border-radius: 4px;
              background-color: #fef2f2;
              margin: 8px;
              font-size: 14px;
              line-height: 1.5;
            }
            .error-title {
              font-weight: bold;
              margin-bottom: 4px;
            }
            .error-message {
              white-space: pre-wrap;
              word-break: break-word;
            }
          </style>
        </head>
        <body>
          <div id="widget-container"></div>
          <script>
            try {
              ${code}
              
              // Initialize the widget
              if (window.widgetApi && typeof window.widgetApi.init === 'function') {
                window.widgetCleanup = window.widgetApi.init(document.getElementById('widget-container'));
              }
              
              // Notify parent that widget is ready
              window.parent.postMessage({ type: 'widget-ready' }, '*');
            } catch (error) {
              console.error('Error in custom widget:', error);
              
              // Create a more detailed error display
              const errorContainer = document.getElementById('widget-container');
              errorContainer.innerHTML = \`
                <div class="error-container">
                  <div class="error-title">Error loading widget</div>
                  <div class="error-message">\${error.message || 'Unknown error'}</div>
                  \${error.stack ? \`<div class="error-stack" style="margin-top: 8px; font-size: 12px; color: #9ca3af;">\${error.stack}</div>\` : ''}
                </div>
              \`;
              
              // Send error to parent
              window.parent.postMessage({ 
                type: 'widget-error', 
                error: error.message || 'Unknown error',
                stack: error.stack
              }, '*');
            }
          </script>
        </body>
      </html>
    `;

    // Set the iframe content using srcdoc
    iframe.srcdoc = iframeContent;

    // Clean up when the component unmounts
    return () => {
      window.removeEventListener('message', handleMessage);

      // Call cleanup function if it exists
      if (iframe.contentWindow) {
        try {
          const win = iframe.contentWindow as any;
          if (typeof win.widgetCleanup === 'function') {
            win.widgetCleanup();
          }
        } catch (e) {
          console.error('Error cleaning up widget:', e);
        }
      }
    };
  }, [code, widgetId]);

  // If there's an error, display it directly in the parent component
  if (error) {
    return (
      <div className="p-3 text-red-500 bg-red-50 border border-red-200 rounded-md">
        <div className="font-bold mb-1">Error loading widget</div>
        <div className="text-sm">{error}</div>
      </div>
    );
  }

  return (
    <iframe
      ref={iframeRef}
      className="w-full h-full border-0"
      title={`Custom Widget ${widgetId}`}
      sandbox="allow-scripts allow-same-origin"
    />
  );
}