import express from 'express';
import QRCode from 'qrcode';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { PassStore } from './src/store.js';
import { buildPass, qrPayload, isExpired, PASS_TYPES } from './src/passes.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

const PORT = process.env.PORT || 3000;
const DATA_FILE = process.env.DATA_FILE || join(__dirname, 'data', 'passes.json');

const store = new PassStore(DATA_FILE);
const app = express();

app.use(express.json());
app.use(express.static(join(__dirname, 'public')));

/** Attach computed, non-persisted fields for API responses. */
function present(pass) {
  return { ...pass, expired: isExpired(pass) };
}

// Metadata: the pass types the UI can offer.
app.get('/api/pass-types', (_req, res) => {
  res.json(PASS_TYPES);
});

// List all passes (newest first).
app.get('/api/passes', async (_req, res, next) => {
  try {
    const passes = await store.list();
    res.json(passes.map(present));
  } catch (err) {
    next(err);
  }
});

// Create a pass.
app.post('/api/passes', async (req, res, next) => {
  try {
    const pass = buildPass(req.body ?? {});
    await store.add(pass);
    res.status(201).json(present(pass));
  } catch (err) {
    next(err);
  }
});

// Fetch a single pass.
app.get('/api/passes/:id', async (req, res, next) => {
  try {
    const pass = await store.get(req.params.id);
    if (!pass) return res.status(404).json({ error: 'pass not found' });
    res.json(present(pass));
  } catch (err) {
    next(err);
  }
});

// QR code for a pass, as a PNG image.
app.get('/api/passes/:id/qrcode', async (req, res, next) => {
  try {
    const pass = await store.get(req.params.id);
    if (!pass) return res.status(404).json({ error: 'pass not found' });
    const png = await QRCode.toBuffer(qrPayload(pass), {
      type: 'png',
      margin: 1,
      width: 320,
    });
    res.type('png').send(png);
  } catch (err) {
    next(err);
  }
});

// Delete a pass.
app.delete('/api/passes/:id', async (req, res, next) => {
  try {
    const removed = await store.remove(req.params.id);
    if (!removed) return res.status(404).json({ error: 'pass not found' });
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

// Centralised error handler: validation errors -> 400, everything else -> 500.
app.use((err, _req, res, _next) => {
  const status = err.statusCode || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: err.message || 'internal error' });
});

// Only listen when run directly, so tests can import the app.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  app.listen(PORT, () => {
    console.log(`Passes app running at http://localhost:${PORT}`);
  });
}

export { app, store };
