import json
import os
import traceback
import uuid
import math
from typing import Any, Dict, List, Optional, Tuple

from ai.openai import OpenAI
from db.main import (
    add_widget_to_db,
    delete_widget_from_db,
    read_widgets_from_db,
    update_widget_in_db,
)
from dotenv import load_dotenv
from fastapi import APIRouter, HTTPException
from fastapi.responses import HTMLResponse
from langchain.output_parsers import PydanticOutputParser
from langchain_core.prompts import PromptTemplate
from logger import logger
from pydantic import BaseModel, Field

# Load environment variables
load_dotenv()

# Grid system constants
GRID_CELL_SIZE = 200  # Size of each grid cell in pixels
WIDGET_SPACING = 24  # Spacing between widgets in pixels
MIN_CONTENT_WIDTH = 200  # Minimum width for widget content
MIN_CONTENT_HEIGHT = 150  # Minimum height for widget content
ALLOWED_SIZES = {
    "1x1": {"width": GRID_CELL_SIZE, "height": GRID_CELL_SIZE},
    "1x2": {"width": GRID_CELL_SIZE, "height": GRID_CELL_SIZE * 2},
    "2x1": {"width": GRID_CELL_SIZE * 2, "height": GRID_CELL_SIZE},
    "2x2": {"width": GRID_CELL_SIZE * 2, "height": GRID_CELL_SIZE * 2},
}

def snap_to_grid(position: Dict[str, float]) -> Dict[str, float]:
    """Snap a position to the nearest grid point with spacing."""
    # Calculate the grid position
    grid_x = round(position["x"] / (GRID_CELL_SIZE + WIDGET_SPACING)) * (GRID_CELL_SIZE + WIDGET_SPACING)
    grid_y = round(position["y"] / (GRID_CELL_SIZE + WIDGET_SPACING)) * (GRID_CELL_SIZE + WIDGET_SPACING)
    
    return {
        "x": grid_x,
        "y": grid_y,
    }

def calculate_minimum_size(content_width: int, content_height: int) -> Dict[str, float]:
    """Calculate the minimum grid size needed to fit the content."""
    # Calculate minimum grid units needed
    min_width_units = max(1, math.ceil(content_width / GRID_CELL_SIZE))
    min_height_units = max(1, math.ceil(content_height / GRID_CELL_SIZE))
    
    # Clamp to allowed sizes
    width_units = min(2, min_width_units)
    height_units = min(2, min_height_units)
    
    size_key = f"{width_units}x{height_units}"
    return ALLOWED_SIZES[size_key]

# Define the output parser for widget generation
class WidgetGenerationOutput(BaseModel):
    """Output schema for widget generation."""

    code: str = Field(description="The complete JavaScript code for the widget")
    title: str = Field(
        description="A concise title that summarizes the widget's purpose"
    )


# Get the system message from environment variables
SYSTEM_MESSAGE = os.getenv("WIDGET_SYSTEM_MESSAGE")
if not SYSTEM_MESSAGE:
    logger.error("WIDGET_SYSTEM_MESSAGE environment variable is missing")
    raise ValueError("WIDGET_SYSTEM_MESSAGE environment variable is missing")

# Create the output parser
output_parser = PydanticOutputParser(pydantic_object=WidgetGenerationOutput)

# Format instructions for the model
format_instructions = output_parser.get_format_instructions()

# Path to the assets directory
ASSETS_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "assets")

TEMPLATE_PATH = os.path.join(ASSETS_DIR, "widget_preview_template.html")

TEMPLATE_CONTENTS = ""

with open(TEMPLATE_PATH, "r") as f:
    TEMPLATE_CONTENTS = f.read()

CREATE_WIDGET_PROMPT_TEMPLATE = os.getenv("INIT_PROMPT_TEMPLATE")
UPDATE_WIDGET_PROMPT_TEMPLATE = os.getenv("UPDATE_PROMPT_TEMPLATE")
DESIGN_GUIDELINES = os.getenv("DESIGN_GUIDELINES")

logger.info(f"CREATE_WIDGET_PROMPT_TEMPLATE: {CREATE_WIDGET_PROMPT_TEMPLATE}")
logger.info(f"UPDATE_WIDGET_PROMPT_TEMPLATE: {UPDATE_WIDGET_PROMPT_TEMPLATE}")
logger.info(f"DESIGN_GUIDELINES: {DESIGN_GUIDELINES}")

class Position(BaseModel):
    x: int
    y: int


# Pydantic models for request and response
class WidgetRequest(BaseModel):
    command: str
    canvas_position: Position
    window_size: Optional[Dict[str, int]] = None
    preferred_size: Optional[str] = Field(
        None,
        description="Preferred widget size in the format 'WxH' where W and H are 1 or 2",
        pattern="^[12]x[12]$"
    )


class Size(BaseModel):
    width: float
    height: float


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


# Create router
router = APIRouter()
model = OpenAI(model_name=os.getenv("OPENAI_MODEL", "gpt-4.1-nano"), temperature=0.2)


@router.get("", response_model=List[WidgetResponse])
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
        html_content = TEMPLATE_CONTENTS.format(
            title=widget.get("title", "Widget Preview"),
            id=widget.get("id", "unknown"),
            widget_code=widget_code,
            width=widget.get("size", {}).get("width", 250),
            height=widget.get("size", {}).get("height", 200),
        )
        return HTMLResponse(content=html_content, status_code=200)

    except Exception as e:
        print(traceback.format_exc())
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

        # Calculate initial position and snap to grid
        initial_position = {
            "x": request.canvas_position.x + window_width / 2 - 100,
            "y": request.canvas_position.y + window_height / 2 - 75,
        }
        position = snap_to_grid(initial_position)

        # Determine widget size based on preferred size or content requirements
        if request.preferred_size and request.preferred_size in ALLOWED_SIZES:
            size = ALLOWED_SIZES[request.preferred_size]
        else:
            # Use minimum content size as default
            size = calculate_minimum_size(MIN_CONTENT_WIDTH, MIN_CONTENT_HEIGHT)

        # Determine widget type and data based on command
        widget_type = "custom"

        # For unknown commands, use OpenAI to generate a custom widget
        formatted_prompt = PromptTemplate.from_template(CREATE_WIDGET_PROMPT_TEMPLATE)

        # Format the prompt with the command and widget details
        formatted_prompt = formatted_prompt.format(
            systemMessage=SYSTEM_MESSAGE,
            designGuidelines=DESIGN_GUIDELINES,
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
            "data": {
                "code": widget_code,
                "prompts": [
                    request.command
                ],  # Store the original command as the first prompt
            },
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

            # Get previous prompts or initialize an empty array
            previous_prompts = widget.get("data", {}).get("prompts", [])

            # Create a prompt for updating the widget
            update_prompt = PromptTemplate.from_template(UPDATE_WIDGET_PROMPT_TEMPLATE)

            # Format the prompt with the current widget details and previous prompts
            formatted_prompt = update_prompt.format(
                title=widget.get("title", "Unknown Widget"),
                current_code=widget.get("data", {}).get("code", ""),
                command=request.command,
                previous_prompts=(
                    "\n".join([f"- {prompt}" for prompt in previous_prompts])
                    if previous_prompts
                    else "None"
                ),
                designGuidelines=DESIGN_GUIDELINES,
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

            # Update the widget data with the new code and add the new prompt
            request.data = {
                "code": updated_code,
                "prompts": previous_prompts
                + [request.command],  # Add the new prompt to the list
            }

        # Prepare the update data
        update_data = {}

        if request.position:
            # Snap position to grid with spacing
            update_data["position"] = snap_to_grid(request.position.dict())

        if request.size:
            # Ensure size meets minimum content requirements
            min_size = calculate_minimum_size(
                max(MIN_CONTENT_WIDTH, request.size.width),
                max(MIN_CONTENT_HEIGHT, request.size.height)
            )
            update_data["size"] = min_size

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


@router.delete("/{widget_id}")
async def delete_widget(widget_id: str):
    try:
        logger.info(f"Deleting widget {widget_id}")
        delete_widget_from_db(widget_id)
        return {"message": "Widget deleted successfully"}
    except Exception as e:
        logger.error(f"Error deleting widget: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))
