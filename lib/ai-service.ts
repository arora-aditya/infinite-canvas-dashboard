import type { WidgetType } from "@/lib/types"

// This is a simulated AI service that processes commands and generates widgets
export async function processCommand(
  command: string,
  canvasPosition: { x: number; y: number },
): Promise<WidgetType | null> {
  // Simulate processing delay
  await new Promise((resolve) => setTimeout(resolve, 1000))

  // Convert command to lowercase for easier matching
  const lowerCommand = command.toLowerCase()

  // Generate a unique ID for the widget
  const widgetId = `widget-${Date.now()}`

  // Default position relative to the canvas center
  const position = {
    x: -canvasPosition.x + window.innerWidth / 2 - 100,
    y: -canvasPosition.y + window.innerHeight / 2 - 75,
  }

  // Process different types of commands
  if (lowerCommand.includes("clock")) {
    // Extract timezone if specified
    let timezone = "UTC"
    if (lowerCommand.includes("pst")) timezone = "America/Los_Angeles"
    if (lowerCommand.includes("est")) timezone = "America/New_York"
    if (lowerCommand.includes("tokyo")) timezone = "Asia/Tokyo"
    if (lowerCommand.includes("london")) timezone = "Europe/London"

    return {
      id: widgetId,
      type: "clock",
      title: `Clock (${timezone})`,
      position,
      size: { width: 200, height: 150 },
      data: { timezone },
    }
  }

  if (lowerCommand.includes("weather")) {
    // Extract location if specified
    let location = "New York"
    if (lowerCommand.includes("tokyo")) location = "Tokyo"
    if (lowerCommand.includes("london")) location = "London"
    if (lowerCommand.includes("paris")) location = "Paris"
    if (lowerCommand.includes("sydney")) location = "Sydney"

    return {
      id: widgetId,
      type: "weather",
      title: `Weather (${location})`,
      position,
      size: { width: 200, height: 150 },
      data: { location },
    }
  }

  if (lowerCommand.includes("todo") || lowerCommand.includes("task")) {
    return {
      id: widgetId,
      type: "todo",
      title: "Todo List",
      position,
      size: { width: 250, height: 200 },
      data: { items: [] },
    }
  }

  if (lowerCommand.includes("note") || lowerCommand.includes("text")) {
    return {
      id: widgetId,
      type: "note",
      title: "Note",
      position,
      size: { width: 250, height: 200 },
      data: { content: "" },
    }
  }

  // If no matching widget type is found
  console.log("No matching widget found for command:", command)
  return null
}
