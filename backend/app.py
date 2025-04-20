import os
import uuid
from typing import Any, Dict, Optional

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from langchain_core.prompts import PromptTemplate
from langchain_openai import ChatOpenAI
from logger import logger
from pydantic import BaseModel
from widget import (
    generate_clock_widget,
    generate_tic_tac_toe_widget,
    generate_todo_widget,
    generate_weather_widget,
)

# Load environment variables
load_dotenv()
logger.info("Environment variables loaded")

# Initialize FastAPI app
app = FastAPI(title="Infinite Canvas Widget API")
logger.info("FastAPI app initialized")

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, replace with specific origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# System message for the AI to generate widget code
SYSTEM_MESSAGE = """You are a widget generator for an infinite canvas dashboard. 
Your task is to generate complete HTML/JavaScript code for a widget based on the user's request.
The code should be self-contained and only interact with its own DOM elements.
Do not include any external dependencies or scripts.
The widget should be responsive and fit within the provided dimensions.
Return ONLY the complete HTML/JavaScript code without any explanations or markdown formatting."""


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


@app.get("/")
async def root():
    logger.debug("Root endpoint accessed")
    return {"message": "Infinite Canvas Widget API"}


@app.post("/generate-widget", response_model=WidgetResponse)
async def generate_widget(request: WidgetRequest):
    return {
        "id": "widget-52cecad1-a765-4077-8ceb-2b6790ff7976",
        "type": "custom",
        "title": "Create a tic-tac-toe...",
        "position": {"x": 500, "y": 325},
        "size": {"width": 250, "height": 200},
        "data": {
            "code": "<div id=\"widget-12345\" style=\"position:absolute; left:500px; top:325px; width:250px; height:200px; border:1px solid #ccc; box-shadow:2px 2px 5px rgba(0,0,0,0.1); font-family:sans-serif; display:flex; flex-direction:column; background:#fff;\">\n  <div style=\"background:#f0f0f0; padding:8px; font-weight:bold; text-align:center;\">Create a tic-tac-toe...</div>\n  <canvas id=\"tic-tac-toe-canvas-12345\" width=\"250\" height=\"150\" style=\"flex:1; cursor:pointer; display:block;\"></canvas>\n</div>\n<script>\n(function() {\n  const namespace = 'widget-12345';\n  const container = document.getElementById('widget-12345');\n  const canvas = document.getElementById('tic-tac-toe-canvas-12345');\n  const ctx = canvas.getContext('2d');\n\n  const gridSize = 3;\n  const cellSize = Math.min(canvas.width, canvas.height) / gridSize;\n  let board = [\n    ['', '', ''],\n    ['', '', ''],\n    ['', '', '']\n  ];\n  let currentPlayer = 'X';\n  let gameOver = false;\n\n  function drawGrid() {\n    ctx.clearRect(0, 0, canvas.width, canvas.height);\n    ctx.strokeStyle = '#000';\n    ctx.lineWidth = 2;\n    for (let i = 1; i < gridSize; i++) {\n      ctx.beginPath();\n      ctx.moveTo(i * cellSize, 0);\n      ctx.lineTo(i * cellSize, gridSize * cellSize);\n      ctx.stroke();\n\n      ctx.beginPath();\n      ctx.moveTo(0, i * cellSize);\n      ctx.lineTo(gridSize * cellSize, i * cellSize);\n      ctx.stroke();\n    }\n    // Draw X and O\n    for (let row = 0; row < gridSize; row++) {\n      for (let col = 0; col < gridSize; col++) {\n        const mark = board[row][col];\n        if (mark) {\n          drawMark(mark, row, col);\n        }\n      }\n    }\n  }\n\n  function drawMark(mark, row, col) {\n    const x = col * cellSize + cellSize / 2;\n    const y = row * cellSize + cellSize / 2;\n    ctx.strokeStyle = '#000';\n    ctx.lineWidth = 2;\n    ctx.font = `${cellSize * 0.8}px sans-serif`;\n    ctx.textAlign = 'center';\n    ctx.textBaseline = 'middle';\n    ctx.fillStyle = '#000';\n    ctx.fillText(mark, x, y);\n  }\n\n  function checkWin(player) {\n    // Check rows\n    for (let r = 0; r < gridSize; r++) {\n      if (board[r].every(cell => cell === player)) return true;\n    }\n    // Check columns\n    for (let c = 0; c < gridSize; c++) {\n      let win = true;\n      for (let r = 0; r < gridSize; r++) {\n        if (board[r][c] !== player) {\n          win = false;\n          break;\n        }\n      }\n      if (win) return true;\n    }\n    // Check diagonals\n    if (board[0][0] === player && board[1][1] === player && board[2][2] === player) return true;\n    if (board[0][2] === player && board[1][1] === player && board[2][0] === player) return true;\n    return false;\n  }\n\n  function checkDraw() {\n    for (let r = 0; r < gridSize; r++) {\n      for (let c = 0; c < gridSize; c++) {\n        if (board[r][c] === '') return false;\n      }\n    }\n    return true;\n  }\n\n  function handleClick(event) {\n    if (gameOver) return;\n    const rect = canvas.getBoundingClientRect();\n    const x = event.clientX - rect.left;\n    const y = event.clientY - rect.top;\n    const col = Math.floor(x / cellSize);\n    const row = Math.floor(y / cellSize);\n    if (row >= 0 && row < gridSize && col >= 0 && col < gridSize) {\n      if (board[row][col] === '') {\n        board[row][col] = currentPlayer;\n        drawGrid();\n        if (checkWin(currentPlayer)) {\n          alert(currentPlayer + ' wins!');\n          gameOver = true;\n        } else if (checkDraw()) {\n          alert('Draw!');\n          gameOver = true;\n        } else {\n          currentPlayer = currentPlayer === 'X' ? 'O' : 'X';\n        }\n      }\n    }\n  }\n\n  drawGrid();\n  canvas.addEventListener('click', handleClick);\n})();\n</script>"
        },
        "zone_id": "zone-12345",
    }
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

        # Create a prompt template
        prompt = PromptTemplate.from_template(
            """
            {systemMessage}
            
            User request: {command}
            
            Generate a widget that:
            - Has a width of {width}px and height of {height}px
            - Is positioned at x: {x}px, y: {y}px
            - Has a title of "{title}"
            - Is self-contained and only interacts with its own DOM elements
            - Uses a namespace to avoid conflicts with other widgets
            
            Return ONLY the complete HTML/JavaScript code, without any explanations or markdown formatting, or without any other backticks, the code should directly be usable in the browser.
        """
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
            "x": -request.canvas_position.x + window_width / 2 - 100,
            "y": -request.canvas_position.y + window_height / 2 - 75,
        }

        # Default size
        size = {"width": 250, "height": 200}

        # Extract a title from the command
        title = (
            request.command[:20] + "..."
            if len(request.command) > 20
            else request.command
        )

        # Format the prompt with the command and widget details
        formatted_prompt = prompt.format(
            systemMessage=SYSTEM_MESSAGE,
            command=request.command,
            width=size["width"],
            height=size["height"],
            x=position["x"],
            y=position["y"],
            title=title,
        )

        # Call the OpenAI API
        logger.info("Calling OpenAI API for widget generation")
        response = model.invoke(formatted_prompt)
        widget_code = response.content
        logger.debug("Successfully generated widget code")

        # Return the widget with the generated code
        return {
            "id": widget_id,
            "type": "custom",
            "title": title,
            "position": position,
            "size": size,
            "data": {"code": widget_code},
        }
    except Exception as e:
        logger.error(f"Error generating widget: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/widget-code")
async def get_widget_code(request: WidgetCodeRequest):
    try:
        logger.info(f"Generating widget code for type: {request.widget_type}")

        widget_code = ""
        if request.widget_type == "clock":
            timezone = request.data.get("timezone", "UTC") if request.data else "UTC"
            widget_code = generate_clock_widget(timezone)
        elif request.widget_type == "weather":
            location = (
                request.data.get("location", "Tokyo") if request.data else "Tokyo"
            )
            widget_code = generate_weather_widget(location)
        elif request.widget_type == "todo":
            items = request.data.get("items", []) if request.data else []
            widget_code = generate_todo_widget(items)
        elif request.widget_type == "tic-tac-toe":
            widget_code = generate_tic_tac_toe_widget()
        else:
            raise HTTPException(
                status_code=400, detail=f"Unknown widget type: {request.widget_type}"
            )

        return {"code": widget_code}
    except Exception as e:
        logger.error(f"Error generating widget code: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))


# This is important for uvicorn to find the app
if __name__ == "__main__":
    import uvicorn

    logger.info("Starting uvicorn server")
    uvicorn.run("app:app", host="0.0.0.0", port=8000, reload=True)
