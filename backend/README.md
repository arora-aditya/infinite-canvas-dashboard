# Infinite Canvas Widget API

This is a FastAPI backend for the Infinite Canvas Dashboard application. It provides an API for generating widgets using AI.

## Setup

1. Create a virtual environment:
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

2. Install dependencies:
```bash
pip install -r requirements.txt
```

3. Set up environment variables:
   - Copy `.env.example` to `.env`
   - Add your OpenAI API key to the `.env` file

## Running the Server

```bash
uvicorn app:app --reload
```

The server will be available at http://localhost:8000.

## API Endpoints

### GET /

Returns a simple message to confirm the API is running.

### POST /generate-widget

Generates a widget based on the user's command.

Request body:
```json
{
  "command": "Show me a clock in PST",
  "canvas_position": {
    "x": 0,
    "y": 0
  },
  "window_size": {
    "width": 1200,
    "height": 800
  }
}
```

Response:
```json
{
  "id": "widget-123456",
  "type": "custom",
  "title": "Show me a clock in PST",
  "position": {
    "x": 500,
    "y": 325
  },
  "size": {
    "width": 250,
    "height": 200
  },
  "data": {
    "code": "<div>...</div>"
  }
}
```

## API Documentation

FastAPI automatically generates API documentation. Visit http://localhost:8000/docs to explore the API. 