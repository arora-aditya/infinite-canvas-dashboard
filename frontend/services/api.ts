import { WidgetType } from "@/lib/types";

// Get the API URL from environment variables
const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").replace(/\/$/, '');

/**
 * Fetches all widgets from the backend API
 * @returns An array of widgets
 */
export async function fetchAllWidgets(): Promise<WidgetType[]> {
    try {
        const response = await fetch(`${API_URL}/widgets`, {
            method: "GET",
            headers: {
                "Content-Type": "application/json",
            },
        });

        if (!response.ok) {
            throw new Error(`Failed to fetch widgets: ${response.statusText}`);
        }

        return await response.json();
    } catch (error) {
        console.error("Error fetching widgets:", error);
        throw error;
    }
}

/**
 * Generates a new widget based on user command
 * @param command The user's command to generate a widget
 * @param canvasPosition The current position of the canvas
 * @param windowSize The current window size
 * @returns The generated widget
 */
export async function generateWidget(
    command: string,
    canvasPosition: { x: number; y: number },
    windowSize?: { width: number; height: number }
): Promise<WidgetType> {
    try {
        const response = await fetch(`${API_URL}/widgets/generate`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                command,
                canvas_position: canvasPosition,
                window_size: windowSize,
            }),
        });

        if (!response.ok) {
            throw new Error(`Failed to generate widget: ${response.statusText}`);
        }

        return await response.json();
    } catch (error) {
        console.error("Error generating widget:", error);
        throw error;
    }
}

/**
 * Updates an existing widget
 * @param widgetId The ID of the widget to update
 * @param updateData The data to update (position, size, title, data, or command for AI-based updates)
 * @returns The updated widget
 */
export async function updateWidget(
    widgetId: string,
    updateData: {
        position?: { x: number; y: number };
        size?: { width: number; height: number };
        title?: string;
        data?: Record<string, any>;
        command?: string; // For AI-based updates
    }
): Promise<WidgetType> {
    try {
        const response = await fetch(`${API_URL}/widgets/${widgetId}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(updateData),
        });

        if (!response.ok) {
            throw new Error(`Failed to update widget: ${response.statusText}`);
        }

        return await response.json();
    } catch (error) {
        console.error("Error updating widget:", error);
        throw error;
    }
}

/**
 * Deletes a widget from the backend
 * @param widgetId The ID of the widget to delete
 */
export async function deleteWidget(widgetId: string): Promise<void> {
    try {
        const response = await fetch(`${API_URL}/widgets/${widgetId}`, {
            method: "DELETE",
            headers: {
                "Content-Type": "application/json",
            },
        });

        if (!response.ok) {
            throw new Error(`Failed to delete widget: ${response.statusText}`);
        }
    } catch (error) {
        console.error("Error deleting widget:", error);
        throw error;
    }
} 