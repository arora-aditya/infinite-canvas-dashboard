// Widget types
export interface WidgetType {
  id: string
  type: string
  title: string
  position: {
    x: number
    y: number
  }
  size: {
    width: number
    height: number
  }
  originalSize?: {
    width: number
    height: number
  }
  data?: any
  zoneId?: string
  command?: string  // For AI-based updates
}

// Zone types
export interface ZoneType {
  id: string
  name: string
  position: {
    x: number
    y: number
  }
  size: {
    width: number
    height: number
  }
}
