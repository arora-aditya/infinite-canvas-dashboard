import { WidgetType } from "@/lib/types";

// Get the API URL from environment variables
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

/**
 * Fetches widget code from the backend API
 * @param widgetType The type of widget to fetch code for
 * @param data Additional data for the widget
 * @returns The widget code as a string
 */
export async function fetchWidgetCode(widgetType: string, data?: any): Promise<string> {
    try {
        const response = await fetch(`${API_URL}/widget-code`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                widget_type: widgetType,
                data: data,
            }),
        });

        if (!response.ok) {
            throw new Error(`Failed to fetch widget code: ${response.statusText}`);
        }

        const result = await response.json();
        return result.code;
    } catch (error) {
        console.error("Error fetching widget code:", error);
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
        const response = await fetch(`${API_URL}/generate-widget`, {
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