# Infinite Canvas Widget API — Backend

FastAPI backend for the Infinite Canvas Dashboard. Generates and updates interactive widgets using OpenAI via LangChain and persists them locally in `database.yaml`. See the root [README.md](../README.md) for full setup and security notes.

## Setup

1. Copy `.env.example` to `.env` and set your `OPENAI_API_KEY`:

```bash
cp .env.example .env
```

2. Create a virtual environment, install dependencies, and start the server:

```bash
./setup.sh
./run.sh
```

Or manually:

```bash
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn app:app --reload --host 0.0.0.0 --port 8000
```

The API will be available at `http://localhost:8000` (Swagger docs at `http://localhost:8000/docs`).

## Environment Variables

See `.env.example` for the full list, including required prompt templates (`WIDGET_SYSTEM_MESSAGE`, `INIT_PROMPT_TEMPLATE`, `UPDATE_PROMPT_TEMPLATE`, `DESIGN_GUIDELINES`) and optional `ALLOWED_ORIGINS` (defaults to `http://localhost:3000`).

## API Endpoints

- `GET /` — Health check
- `GET /widgets` — List all widgets
- `GET /widgets/{widget_id}` — Render sandboxed HTML preview (`Content-Security-Policy: sandbox allow-scripts`)
- `POST /widgets/generate` — Generate a new widget from a natural-language command
- `PUT /widgets/{widget_id}` — Update widget layout/metadata or iterate via AI `command`
- `DELETE /widgets/{widget_id}` — Delete a widget
