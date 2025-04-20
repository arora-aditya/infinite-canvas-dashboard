import json
import os
import uuid
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, HTTPException
from fastapi.responses import HTMLResponse
from langchain.output_parsers import PydanticOutputParser
from langchain_core.prompts import PromptTemplate
from langchain_openai import ChatOpenAI
from logger import logger
from pydantic import BaseModel, Field

# Database file path
DATABASE_FILE = "database.json"


# Define the output parser for widget generation
class WidgetGenerationOutput(BaseModel):
    """Output schema for widget generation."""

    code: str = Field(description="The complete JavaScript code for the widget")
    title: str = Field(
        description="A concise title that summarizes the widget's purpose"
    )


# System message for the AI to generate widget code
SYSTEM_MESSAGE = """You are a widget generator for an infinite canvas dashboard. 
Your task is to generate complete HTML/JavaScript code for a widget based on the user's request.
The code should be self-contained and only interact with its own DOM elements.
Do not include any external dependencies or scripts.

IMPORTANT WIDGET REQUIREMENTS:
1. The widget MUST be contained entirely within its parent container
2. NEVER use absolute positioning or fixed dimensions
3. Always use relative sizing (100% width/height) and let the container control dimensions
4. Use flexbox or grid for layout to ensure proper containment
5. All elements must be properly contained within their parent elements
6. Remove any positioning that could cause elements to render outside their containers
7. DO NOT add borders, box-shadows, or background colors to the main widget container - the UI already provides these styles
8. DO NOT create a wrapper div with borders - use the container parameter directly for your widget content

The code MUST follow this exact pattern:
window.widgetApi = {
    init: function(container) {
        // Your widget code here
        // Use the container parameter to append your widget elements
        // IMPORTANT: Use container's dimensions, never hardcode sizes
        
        // Return a cleanup function
        return function cleanup() {
            // Cleanup code here (remove event listeners, clear intervals, etc.)
        };
    }
};

Return ONLY the complete JavaScript code without any explanations or markdown formatting."""

# Create the output parser
output_parser = PydanticOutputParser(pydantic_object=WidgetGenerationOutput)

# Format instructions for the model
format_instructions = output_parser.get_format_instructions()


class Position(BaseModel):
    x: int
    y: int


# Pydantic models for request and response
class WidgetRequest(BaseModel):
    command: str
    canvas_position: Position
    window_size: Optional[Dict[str, int]] = None


class Size(BaseModel):
    width: int
    height: int


class WidgetResponse(BaseModel):
    id: str
    type: str
    title: str
    position: Position
    size: Size
    data: Dict[str, Any]
    zone_id: Optional[str] = None


class WidgetCodeRequest(BaseModel):
    widget_type: str
    data: Optional[Dict[str, Any]] = None


class WidgetUpdateRequest(BaseModel):
    position: Optional[Position] = None
    size: Optional[Size] = None
    title: Optional[str] = None
    data: Optional[Dict[str, Any]] = None
    command: Optional[str] = None  # For AI-based updates


# Function to read widgets from database
def read_widgets_from_db() -> List[Dict[str, Any]]:
    try:
        if not os.path.exists(DATABASE_FILE):
            logger.info(
                f"Database file {DATABASE_FILE} does not exist, creating empty database"
            )
            with open(DATABASE_FILE, "w") as f:
                json.dump({"widgets": []}, f)
            return []

        with open(DATABASE_FILE, "r") as f:
            data = json.load(f)
            return data.get("widgets", [])
    except Exception as e:
        logger.error(f"Error reading widgets from database: {str(e)}", exc_info=True)
        return []


# Function to write widgets to database
def write_widgets_to_db(widgets: List[Dict[str, Any]]) -> None:
    try:
        with open(DATABASE_FILE, "w") as f:
            json.dump({"widgets": widgets}, f, indent=2)
        logger.info(f"Successfully wrote {len(widgets)} widgets to database")
    except Exception as e:
        logger.error(f"Error writing widgets to database: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=500, detail=f"Error saving widget to database: {str(e)}"
        )


# Function to add a widget to the database
def add_widget_to_db(widget: Dict[str, Any]) -> None:
    widgets = read_widgets_from_db()
    widgets.append(widget)
    write_widgets_to_db(widgets)


# Function to update a widget in the database
def update_widget_in_db(
    widget_id: str, updated_widget: Dict[str, Any]
) -> Dict[str, Any]:
    widgets = read_widgets_from_db()
    for i, widget in enumerate(widgets):
        if widget["id"] == widget_id:
            # Update only the fields that are provided
            for key, value in updated_widget.items():
                if value is not None:
                    widgets[i][key] = value
            write_widgets_to_db(widgets)
            return widgets[i]

    raise HTTPException(status_code=404, detail="Widget not found")


# Create router
router = APIRouter()


@router.get("/", response_model=List[WidgetResponse])
async def get_widgets():
    try:
        logger.info("Retrieving all widgets from database")
        widgets = read_widgets_from_db()
        return widgets
    except Exception as e:
        logger.error(f"Error retrieving widgets: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{widget_id}", response_class=HTMLResponse)
async def get_widget(widget_id: str):
    try:
        widgets = read_widgets_from_db()
        widget = next((w for w in widgets if w["id"] == widget_id), None)
        if not widget:
            raise HTTPException(status_code=404, detail="Widget not found")

        # Get the widget code
        widget_code = widget.get("data", {}).get("code", "")
        if not widget_code:
            raise HTTPException(status_code=400, detail="Widget code not found")

        # Create HTML content for the widget preview
        html_content = f"""
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1">
            <title>{widget.get("title", "Widget Preview")}</title>
            <style>
              body, html {{
                margin: 0;
                padding: 0;
                width: 100%;
                height: 100%;
                overflow: hidden;
                font-family: system-ui, -apple-system, sans-serif;
                background-color: #f8fafc;
              }}
              #widget-container {{
                width: {widget.get("size", {}).get("width", 250)}px;
                height: {widget.get("size", {}).get("height", 200)}px;
                padding: 8px;
                box-sizing: border-box;
                background-color: white;
                border-radius: 8px;
                box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
                margin: 20px auto;
              }}
              .error-container {{
                color: #ef4444;
                padding: 10px;
                border: 1px solid #fca5a5;
                border-radius: 4px;
                background-color: #fef2f2;
                margin: 8px;
                font-size: 14px;
                line-height: 1.5;
              }}
              .error-title {{
                font-weight: bold;
                margin-bottom: 4px;
              }}
              .error-message {{
                white-space: pre-wrap;
                word-break: break-word;
              }}
              .preview-header {{
                text-align: center;
                margin-bottom: 20px;
                color: #334155;
              }}
              .preview-title {{
                font-size: 24px;
                font-weight: bold;
                margin-bottom: 8px;
              }}
              .preview-subtitle {{
                font-size: 16px;
                color: #64748b;
              }}
            </style>
          </head>
          <body>
            <div class="preview-header">
              <div class="preview-title">{widget.get("title", "Widget Preview")}</div>
              <div class="preview-subtitle">Widget ID: {widget.get("id", "unknown")}</div>
            </div>
            <div id="widget-container"></div>
            <script>
              try {{
                {widget_code}
                
                // Initialize the widget
                if (window.widgetApi && typeof window.widgetApi.init === 'function') {{
                  window.widgetCleanup = window.widgetApi.init(document.getElementById('widget-container'));
                }}
              }} catch (error) {{
                console.error('Error in custom widget:', error);
                
                // Create a more detailed error display
                const errorContainer = document.getElementById('widget-container');
                errorContainer.innerHTML = `
                  <div class="error-container">
                    <div class="error-title">Error loading widget</div>
                    <div class="error-message">${{error.message || 'Unknown error'}}</div>
                    ${{error.stack ? `<div class="error-stack" style="margin-top: 8px; font-size: 12px; color: #9ca3af;">${{error.stack}}</div>` : ''}}
                  </div>
                `;
              }}
            </script>
          </body>
        </html>
        """
        return HTMLResponse(content=html_content, status_code=200)

    except Exception as e:
        logger.error(f"Error generating widget preview: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/generate", response_model=WidgetResponse)
async def generate_widget(request: WidgetRequest):
    try:
        logger.info(f"Generating widget for command: {request.command}")

        # Get the API key from environment variables
        api_key = os.getenv("OPENAI_API_KEY")

        if not api_key:
            logger.error("OPENAI_API_KEY environment variable is missing")
            raise HTTPException(
                status_code=500, detail="OPENAI_API_KEY environment variable is missing"
            )

        # Initialize the OpenAI model
        logger.debug("Initializing OpenAI model")
        model = ChatOpenAI(
            model_name="gpt-4.1-nano",
            temperature=0.2,
            openai_api_key=api_key,
        )

        # Generate a unique ID for the widget
        widget_id = f"widget-{uuid.uuid4()}"
        logger.debug(f"Generated widget ID: {widget_id}")

        # Default position relative to the canvas center
        window_width = (
            request.window_size.get("width", 1200) if request.window_size else 1200
        )
        window_height = (
            request.window_size.get("height", 800) if request.window_size else 800
        )

        position = {
            "x": request.canvas_position.x + window_width / 2 - 100,
            "y": request.canvas_position.y + window_height / 2 - 75,
        }

        # Default size
        size = {"width": 250, "height": 200}

        # Determine widget type and data based on command
        widget_type = "custom"

        # For unknown commands, use OpenAI to generate a custom widget
        formatted_prompt = PromptTemplate.from_template(
            """
            {systemMessage}
            
            User request: {command}
            
            Generate a widget that:
            - Has a width of {width}px and height of {height}px
            - Is positioned at x: {x}px, y: {y}px
            - Is self-contained and only interacts with its own DOM elements
            - Uses a namespace to avoid conflicts with other widgets
            - MUST follow the exact pattern shown in the system message
            
            {format_instructions}
        """
        )

        # Format the prompt with the command and widget details
        formatted_prompt = formatted_prompt.format(
            systemMessage=SYSTEM_MESSAGE,
            command=request.command,
            width=size["width"],
            height=size["height"],
            x=position["x"],
            y=position["y"],
            format_instructions=format_instructions,
        )

        # Call the OpenAI API
        logger.info("Calling OpenAI API for widget generation")
        response = model.invoke(formatted_prompt)

        # Parse the response to extract code and title
        try:
            parsed_output = output_parser.parse(response.content)
            widget_code = parsed_output.code
            title = parsed_output.title
            logger.debug(f"Successfully parsed widget code and title: {title}")
        except Exception as e:
            logger.warning(f"Failed to parse model output: {str(e)}")
            # Fallback to using the entire response as code and a truncated command as title
            widget_code = response.content
            title = (
                request.command[:20] + "..."
                if len(request.command) > 20
                else request.command
            )

        # Ensure the widget code follows the required pattern
        if (
            "window.widgetApi" not in widget_code
            or "init: function(container)" not in widget_code
        ):
            logger.warning(
                "Generated widget code does not follow the required pattern, attempting to fix"
            )
            # Try to wrap the code in the required pattern if it's not already
            if "window.widgetApi" not in widget_code:
                widget_code = f"""
                window.widgetApi = {{
                    init: function(container) {{
                        {widget_code}
                        
                        // Return cleanup function
                        return function cleanup() {{}};
                    }}
                }};
                """

        # Clean up any markdown formatting that might be present
        widget_code = (
            widget_code.replace("```javascript", "")
            .replace("```js", "")
            .replace("```", "")
            .strip()
        )

        # Create the widget response
        widget_response = {
            "id": widget_id,
            "type": widget_type,
            "title": title,
            "position": position,
            "size": size,
            "data": {"code": widget_code},
            "zone_id": None,
        }

        # Save the widget to the database
        add_widget_to_db(widget_response)

        # Return the widget with the generated code
        return widget_response

    except Exception as e:
        logger.error(f"Error generating widget: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/{widget_id}", response_model=WidgetResponse)
async def update_widget(widget_id: str, request: WidgetUpdateRequest):
    try:
        logger.info(f"Updating widget {widget_id}")

        # If command is provided, use AI to update the widget
        if request.command:
            # Get the API key from environment variables
            api_key = os.getenv("OPENAI_API_KEY")

            if not api_key:
                logger.error("OPENAI_API_KEY environment variable is missing")
                raise HTTPException(
                    status_code=500,
                    detail="OPENAI_API_KEY environment variable is missing",
                )

            # Get the current widget
            widgets = read_widgets_from_db()
            widget = next((w for w in widgets if w["id"] == widget_id), None)

            if not widget:
                raise HTTPException(status_code=404, detail="Widget not found")

            # Initialize the OpenAI model
            logger.debug("Initializing OpenAI model for widget update")
            model = ChatOpenAI(
                model_name="gpt-4.1-nano",
                temperature=0.2,
                openai_api_key=api_key,
            )

            # Create a prompt for updating the widget
            update_prompt = PromptTemplate.from_template(
                """
                You are updating an existing widget for an infinite canvas dashboard.
                
                Current widget title: {title}
                Current widget code:
                ```
                {current_code}
                ```
                
                User request for update: {command}
                
                Generate an updated version of the widget code that addresses the user's request.
                The code MUST follow this exact pattern:
                window.widgetApi = {
                    init: function(container) {
                        // Your widget code here
                        // Use the container parameter to append your widget elements
                        // IMPORTANT: Use container's dimensions, never hardcode sizes
                        
                        // Return a cleanup function
                        return function cleanup() {
                            // Cleanup code here (remove event listeners, clear intervals, etc.)
                        };
                    }
                };
                
                Return ONLY the complete JavaScript code without any explanations or markdown formatting.
            """
            )

            # Format the prompt with the current widget details
            formatted_prompt = update_prompt.format(
                title=widget.get("title", "Unknown Widget"),
                current_code=widget.get("data", {}).get("code", ""),
                command=request.command,
            )

            # Call the OpenAI API
            logger.info("Calling OpenAI API for widget update")
            response = model.invoke(formatted_prompt)

            # Clean up any markdown formatting that might be present
            updated_code = (
                response.content.replace("```javascript", "")
                .replace("```js", "")
                .replace("```", "")
                .strip()
            )

            # Ensure the widget code follows the required pattern
            if (
                "window.widgetApi" not in updated_code
                or "init: function(container)" not in updated_code
            ):
                logger.warning(
                    "Generated widget code does not follow the required pattern, attempting to fix"
                )
                # Try to wrap the code in the required pattern if it's not already
                if "window.widgetApi" not in updated_code:
                    updated_code = f"""
                    window.widgetApi = {{
                        init: function(container) {{
                            {updated_code}
                            
                            // Return cleanup function
                            return function cleanup() {{}};
                        }}
                    }};
                    """

            # Update the widget data with the new code
            request.data = {"code": updated_code}

        # Prepare the update data
        update_data = {}

        if request.position:
            update_data["position"] = request.position.dict()

        if request.size:
            update_data["size"] = request.size.dict()

        if request.title:
            update_data["title"] = request.title

        if request.data:
            update_data["data"] = request.data

        # Update the widget in the database
        updated_widget = update_widget_in_db(widget_id, update_data)

        return updated_widget

    except Exception as e:
        logger.error(f"Error updating widget: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))
