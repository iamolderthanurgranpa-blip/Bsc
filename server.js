const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data', 'saves.json');

// ── Ensure data directory and file exist ──────────────
if (!fs.existsSync(path.join(__dirname, 'data'))) {
  fs.mkdirSync(path.join(__dirname, 'data'));
}
if (!fs.existsSync(DATA_FILE)) {
  fs.writeFileSync(DATA_FILE, JSON.stringify({}), 'utf8');
}

// ── Helpers ───────────────────────────────────────────
function readSaves() {
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch {
    return {};
  }
}

function writeSaves(saves) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(saves, null, 2), 'utf8');
}

// ── Middleware ────────────────────────────────────────
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// ── API ───────────────────────────────────────────────

// Load a user's save
app.get('/api/save/:username', (req, res) => {
  const username = sanitize(req.params.username);
  if (!username) return res.status(400).json({ error: 'Invalid username' });

  const saves = readSaves();
  if (saves[username]) {
    return res.json({ found: true, state: saves[username] });
  }
  return res.json({ found: false });
});

// Save / overwrite a user's state
app.post('/api/save/:username', (req, res) => {
  const username = sanitize(req.params.username);
  if (!username) return res.status(400).json({ error: 'Invalid username' });

  const state = req.body;
  if (!state || typeof state !== 'object') {
    return res.status(400).json({ error: 'Invalid state' });
  }

  const saves = readSaves();
  saves[username] = { ...state, lastSaved: Date.now() };
  writeSaves(saves);

  return res.json({ ok: true });
});

// List all saved usernames
app.get('/api/users', (req, res) => {
  const saves = readSaves();
  return res.json({ users: Object.keys(saves) });
});

// Delete a save
app.delete('/api/save/:username', (req, res) => {
  const username = sanitize(req.params.username);
  const saves = readSaves();
  delete saves[username];
  writeSaves(saves);
  return res.json({ ok: true });
});

// ── Sanitize username ─────────────────────────────────
function sanitize(name) {
  if (!name) return null;
  const clean = name.replace(/[^a-zA-Z0-9_-]/g, '').substring(0, 20);
  return clean.length > 0 ? clean : null;
}

// ── Catch-all: serve index.html ───────────────────────
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`BS.CLICKER server running on port ${PORT}`);
});
