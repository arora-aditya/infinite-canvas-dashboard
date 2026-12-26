# Infinite Canvas Dashboard

An AI-powered infinite canvas dashboard that generates and iterates on interactive widgets from natural language prompts.

## Features

- **Infinite Canvas:** Pan, zoom, and freely arrange draggable widgets on an open workspace.
- **Natural-Language Widget Generation:** Describe any widget (clock, Pomodoro timer, todo list, calculator, tic-tac-toe, etc.) in the central command bar and generate self-contained HTML/JS widgets via OpenAI + LangChain.
- **Iterative AI Updates:** Click **edit** on any widget to refine its behavior or appearance with follow-up prompts while preserving prompt history.
- **Sandboxed Widget Execution:** Generated widget code runs inside `sandbox="allow-scripts"` iframes isolated from the parent page origin.
- **Local YAML Persistence:** Widgets and their layout are stored locally in `backend/database.yaml`.

## Architecture

- **`frontend/`** — Next.js 15, React 19, TypeScript, Tailwind CSS, and shadcn/ui. Communicates with the backend REST API (`NEXT_PUBLIC_API_URL`, default `http://localhost:8000`) and renders generated widgets in sandboxed iframes.
- **`backend/`** — FastAPI, LangChain, and OpenAI (`ChatOpenAI`). Handles widget generation, iterative updates, HTML preview rendering, and local YAML storage (`database.yaml`).

```text
infinite-canvas-dashboard/
├── backend/
│   ├── app.py                # FastAPI entrypoint & CORS config
│   ├── routes/widget.py      # /widgets CRUD, AI generation & preview endpoints
│   ├── ai/                   # OpenAI / LangChain model wrapper
│   ├── db/main.py            # Local YAML database (database.yaml)
│   ├── assets/               # Standalone widget preview HTML template
│   └── .env.example          # Required env vars, prompt templates & design guidelines
└── frontend/
    ├── app/                  # Next.js App Router entrypoints
    ├── components/           # InfiniteCanvas, Widget, CommandInput, Zone, ui/
    ├── hooks/                # Canvas state management
    └── services/api.ts       # Backend API client
```

## Quick Start

### Prerequisites

- Python 3.10+
- Node.js 18+ and `pnpm` (or `npm`)
- An [OpenAI API key](https://platform.openai.com/api-keys)

### 1. Backend Setup

```bash
cd backend
cp .env.example .env
```

Edit `backend/.env` and set `OPENAI_API_KEY` to your OpenAI API key. (`backend/.env.example` already includes the required `WIDGET_SYSTEM_MESSAGE`, `INIT_PROMPT_TEMPLATE`, `UPDATE_PROMPT_TEMPLATE`, and `DESIGN_GUIDELINES`.)

Then install dependencies and start the FastAPI server:

```bash
./setup.sh
./run.sh
```

Or manually:

```bash
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
uvicorn app:app --reload --host 0.0.0.0 --port 8000
```

The API runs at `http://localhost:8000` (interactive docs at `http://localhost:8000/docs`).

### 2. Frontend Setup

```bash
cd frontend
pnpm install
pnpm dev
```

Open `http://localhost:3000` in your browser.

To point the frontend at a non-default backend URL, set `NEXT_PUBLIC_API_URL` in `frontend/.env.local` (defaults to `http://localhost:8000`).

## API Endpoints

| Method | Path | Description |
| ------ | ---- | ----------- |
| `GET` | `/` | Health check |
| `GET` | `/widgets` | List all saved widgets |
| `GET` | `/widgets/{widget_id}` | Render a sandboxed HTML preview of a single widget |
| `POST` | `/widgets/generate` | Generate a new widget from a natural-language `command` |
| `PUT` | `/widgets/{widget_id}` | Update widget position/size/title or iterate via AI `command` |
| `DELETE` | `/widgets/{widget_id}` | Delete a widget |

## Security Notes (Local Development)

This project is designed as a **local/personal development workspace** and does not include user authentication:

- LLM-generated widget code executes inside `<iframe sandbox="allow-scripts">` without `allow-same-origin`, preventing widgets from reading `window.parent` or same-origin storage.
- `GET /widgets/{widget_id}` escapes metadata and sets `Content-Security-Policy: sandbox allow-scripts`.
- Backend CORS defaults to `http://localhost:3000` (configurable via comma-separated `ALLOWED_ORIGINS` in `backend/.env`) with `allow_credentials=False`.
- Never place API keys in `NEXT_PUBLIC_*` frontend variables—keep `OPENAI_API_KEY` strictly in `backend/.env`.

## License

MIT — see [LICENSE](LICENSE).
