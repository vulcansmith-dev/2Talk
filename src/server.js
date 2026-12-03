require('dotenv').config();
const express = require('express');
const OpenAI = require('openai');

const PORT = Number(process.env.PORT || 3000);
const LLM_API_KEY = process.env.LLM_API_KEY;
const LLM_MODEL = process.env.LLM_MODEL || 'gpt-4o-mini';
const LLM_BASE_URL = process.env.LLM_BASE_URL; // optional, e.g. Ollama
const MAX_MESSAGE_LENGTH = 4000;

if (!LLM_API_KEY) {
  console.error('Missing required environment variable: LLM_API_KEY');
  process.exit(1);
}

const openai = new OpenAI({
  apiKey: LLM_API_KEY,
  ...(LLM_BASE_URL ? { baseURL: LLM_BASE_URL } : {}),
});

const app = express();
app.use(express.json({ limit: '100kb' }));

app.get('/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

app.post('/api/chat', async (req, res) => {
  try {
    const { message } = req.body || {};

    if (typeof message !== 'string' || message.trim().length === 0) {
      return res.status(400).json({
        error: 'Invalid request',
        message: '"message" must be a non-empty string.',
      });
    }

    if (message.length > MAX_MESSAGE_LENGTH) {
      return res.status(400).json({
        error: 'Invalid request',
        message: `"message" must be at most ${MAX_MESSAGE_LENGTH} characters.`,
      });
    }

    const response = await openai.responses.create({
      model: LLM_MODEL,
      input: message.trim(),
    });

    const reply = response.output_text;
    if (typeof reply !== 'string' || reply.trim().length === 0) {
      return res.status(502).json({ error: 'LLM returned an empty response' });
    }

    res.json({ reply: reply.trim() });
  } catch (err) {
    // Log detail server-side, return a safe generic error to the client.
    console.error('[chat] LLM request failed:', err.message);
    res.status(502).json({
      error: 'LLM provider error',
      message: 'The model service could not produce a response.',
    });
  }
});

// JSON parse errors (e.g. malformed body)
app.use((err, req, res, next) => {
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON body' });
  }
  if (err && err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request body too large' });
  }
  console.error('[server] unexpected error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.listen(PORT, () => {
  console.log(`2Talk server listening on http://localhost:${PORT}`);
  console.log(`LLM model: ${LLM_MODEL}`);
});
