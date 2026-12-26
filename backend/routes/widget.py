import html
import json
import os
import re
import uuid
from typing import Any, Dict, List, Optional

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


# Create router
router = APIRouter()
model = OpenAI(model_name=os.getenv("OPENAI_MODEL", "gpt-4.1-nano"), temperature=0.2)


@router.get("", response_model=List[WidgetResponse])
async def get_widgets():
    try:
        logger.info("Retrieving all widgets from database")
        widgets = read_widgets_from_db()
        return widgets
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error retrieving widgets: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail="Failed to retrieve widgets")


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

        safe_title = html.escape(str(widget.get("title", "Widget Preview")), quote=True)
        safe_id = html.escape(str(widget.get("id", "unknown")), quote=True)
        safe_code = re.sub(r"</script", r"<\\/script", widget_code, flags=re.IGNORECASE)
        width = int(widget.get("size", {}).get("width", 250))
        height = int(widget.get("size", {}).get("height", 200))

        # Create HTML content for the widget preview
        html_content = TEMPLATE_CONTENTS.format(
            title=safe_title,
            id=safe_id,
            widget_code=safe_code,
            width=width,
            height=height,
        )
        return HTMLResponse(
            content=html_content,
            status_code=200,
            headers={"Content-Security-Policy": "sandbox allow-scripts"},
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error generating widget preview: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=500, detail="Failed to generate widget preview"
        )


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

        position = {
            "x": request.canvas_position.x + window_width / 2 - 100,
            "y": request.canvas_position.y + window_height / 2 - 75,
        }

        # Default size
        size = {"width": 250, "height": 200}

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

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error generating widget: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail="Failed to generate widget")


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

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating widget: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail="Failed to update widget")


@router.delete("/{widget_id}")
async def delete_widget(widget_id: str):
    try:
        logger.info(f"Deleting widget {widget_id}")
        delete_widget_from_db(widget_id)
        return {"message": "Widget deleted successfully"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting widget: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail="Failed to delete widget")
