# 2Talk — Backend Server

Stateless Node.js (CommonJS) + Express backend for the 2Talk chatbot.
It exposes a health check and a chat endpoint that forwards user messages
to an LLM via the OpenAI Node.js SDK (Responses API).

## Project structure

```
2Talk/
├── src/
│   └── server.js      # Express app, routes, validation, error handling
├── .env               # local secrets (git-ignored)
├── .env.example       # template for .env
├── .gitignore
├── package.json
└── README.md
```

## Requirements

- Node.js LTS (>= 20)

## Install

```bash
npm install
cp .env.example .env   # then edit .env with your real API key
```

## Configuration

| Variable        | Default          | Description                                   |
|-----------------|------------------|-----------------------------------------------|
| `PORT`          | `3000`           | HTTP listen port                              |
| `LLM_API_KEY`   | — (required)     | OpenAI API key, kept server-side only         |
| `LLM_MODEL`     | `gpt-4o-mini`    | Model passed to the Responses API             |
| `LLM_BASE_URL`  | OpenAI default   | Optional OpenAI-compatible endpoint override  |

The server exits at startup if `LLM_API_KEY` is missing. Keys are never
sent to clients; only generic error messages are returned.

## Run

```bash
npm start        # node src/server.js
npm run dev      # node --watch src/server.js
```

## API

### `GET /health`

```bash
curl http://localhost:3000/health
# {"status":"healthy","timestamp":"2026-12-03T..."}
```

### `POST /api/chat`

```bash
curl -X POST http://localhost:3000/api/chat \
  -H 'Content-Type: application/json' \
  -d '{"message":"Hello!"}'
# {"reply":"..."}
```

Validation: `message` must be a non-empty string, max 4000 characters.
Request body limit: 100 KB. Malformed JSON returns 400; oversized bodies 413.

## Error responses

| Code | Meaning                                        |
|------|------------------------------------------------|
| 400  | Missing/invalid `message`, malformed JSON      |
| 404  | Unknown route                                  |
| 413  | Request body too large                         |
| 502  | LLM provider error (bad key, quota, outage)    |
| 500  | Unexpected internal error                      |

LLM failures are caught and returned as 502 — the server never crashes
and internal error details are never exposed to clients.

## Testing locally without a paid API key

You can point the SDK at a local OpenAI-compatible server such as Ollama:

```bash
ollama serve
# .env:
#   LLM_API_KEY=ollama
#   LLM_BASE_URL=http://localhost:11434/v1
#   LLM_MODEL=qwen3.5:4b
```

## Verified test results (Node v24.23.0, Express 5.3.0, openai SDK 7.69.0)

Tested against local Ollama (`qwen3.5:2b`) via `LLM_BASE_URL=http://localhost:11434/v1`:

| Test                                        | Result |
|---------------------------------------------|--------|
| Server starts                               | `2Talk server listening on http://localhost:3000` |
| `GET /health`                               | `200 {"status":"healthy","timestamp":"..."}` |
| `POST /api/chat` valid message              | `200 {"reply":"hello from 2talk"}` |
| Empty `message`                             | `400 {"error":"Invalid request",...}` |
| Missing `message`                           | `400` |
| Malformed JSON body                         | `400 {"error":"Invalid JSON body"}` |
| Unknown route                               | `404 {"error":"Not found"}` |
| Body > 100 KB                               | `413 {"error":"Request body too large"}` |
| `message` > 4000 chars                      | `400` |
| 3 concurrent chat requests                  | all `200` with correct replies (`1`, `2`, `3`) |
| LLM unreachable (dead base URL)             | `502`, server stays up, `/health` still `200` |
| Invalid credentials (bogus key/model)       | `502`, no crash, no internals leaked |

The main server is currently running on port 3000 with the Ollama backend.
