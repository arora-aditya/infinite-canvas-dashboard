# Infinite Canvas Dashboard — Frontend

Next.js 15 + React 19 + Tailwind CSS frontend for the Infinite Canvas Dashboard. See the root [README.md](../README.md) for full architecture and setup instructions.

## Running Locally

1. Ensure the FastAPI backend is running on `http://localhost:8000` (see [`backend/README.md`](../backend/README.md)).
2. Install dependencies and start the dev server:

```bash
pnpm install
pnpm dev
```

3. Open [http://localhost:3000](http://localhost:3000).

## Environment Variables

- `NEXT_PUBLIC_API_URL` (optional): Backend API base URL. Defaults to `http://localhost:8000`.

> Do not store OpenAI or LangSmith API keys in frontend `.env` files. All LLM calls are handled by the backend.
