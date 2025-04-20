# Infinite Canvas Dashboard

A web-based infinite canvas interface that functions as a personalized dashboard. Users can freely arrange widgets on this canvas, organizing them into distinct, optionally pinned zones (e.g., *Work*, *Personal*, *Ideas*, etc.).

## Core Features

1. **Infinite Canvas Layout:**
   - Allows freeform placement and rearrangement of widgets.
   - Optional "pinned" side sections to represent categorized zones.
   - Widgets are draggable and context-aware.

2. **Central Command Input:**
   - A dismissible/re-showable input box placed centrally on the screen.
   - Users describe what they want in natural language (e.g., "show me a clock in PST", "add a tic-tac-toe game").
   - On submission, the request is passed to an **AI agent**.

3. **AI Widget Generation:**
   - The AI interprets the user's intent and generates a custom widget using HTML/JavaScript.
   - The widget is directly added to the canvas in a logical position.

4. **Widget Onboarding Flow (When Needed):**
   - If the widget needs to connect to external services, it initiates an onboarding flow.

## AI Widget Generation

The dashboard uses OpenAI's API via LangChain to generate custom widgets based on user commands. The AI generates complete HTML/JavaScript code for the widget, which is then rendered in a sandboxed environment.

### How It Works

1. The user enters a command in the central command input.
2. The command is sent to the AI service, which uses OpenAI's API to generate widget code.
3. The generated code is wrapped in a namespace to avoid conflicts with other widgets.
4. The widget is rendered in a sandboxed environment, with its own DOM namespace.

### Security Considerations

- Each widget runs in its own namespace to prevent conflicts with other widgets.
- Widgets can only interact with their own DOM elements.
- External scripts and dependencies are not allowed.

## Getting Started

1. Clone the repository
2. Install dependencies: `pnpm install`
3. Set up your OpenAI API key in the `.env` file:
   ```
   GPT_API_KEY=your-api-key
   ```
4. Run the development server: `pnpm dev`
5. Open [http://localhost:3000](http://localhost:3000) in your browser

## Example Commands

- "Show me a clock in PST"
- "Add a weather widget for Tokyo"
- "Create a todo list"
- "Add a note widget"
- "Create a tic-tac-toe game"
- "Show a Pomodoro timer" 