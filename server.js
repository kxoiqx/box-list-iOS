const express = require('express');
const path = require('path');
const fs = require('fs');
const initSqlJs = require('sql.js');

const DB_FILE = path.join(__dirname, 'pudelka.sqlite');
const PORT = process.env.PORT || 3000;

let db;

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

function persist() {
  const data = db.export();
  fs.writeFileSync(DB_FILE, Buffer.from(data));
}

function rows(stmt) {
  const out = [];
  while (stmt.step()) out.push(stmt.getAsObject());
  stmt.free();
  return out;
}

async function initDb() {
  const SQL = await initSqlJs();
  if (fs.existsSync(DB_FILE)) {
    db = new SQL.Database(fs.readFileSync(DB_FILE));
  } else {
    db = new SQL.Database();
    db.run(`
      CREATE TABLE boxes (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        room TEXT DEFAULT '',
        category TEXT DEFAULT '',
        created_at INTEGER
      );
      CREATE TABLE items (
        id TEXT PRIMARY KEY,
        box_id TEXT NOT NULL,
        name TEXT NOT NULL,
        qty INTEGER DEFAULT 1,
        note TEXT DEFAULT '',
        created_at INTEGER
      );
    `);
    persist();
    console.log('Utworzono nową bazę danych: ' + DB_FILE);
  }
}

const app = express();
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PATCH, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.sendStatus(200);
  next();
});
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ---- boxes ----

app.get('/api/boxes', (req, res) => {
  const stmt = db.prepare('SELECT * FROM boxes ORDER BY name COLLATE NOCASE');
  res.json(rows(stmt));
});

app.post('/api/boxes', (req, res) => {
  const { name, room, category } = req.body || {};
  if (!name || !String(name).trim()) return res.status(400).json({ error: 'name required' });
  const id = uid();
  db.run('INSERT INTO boxes (id, name, room, category, created_at) VALUES (?,?,?,?,?)', [
    id, String(name).trim(), room || '', category || '', Date.now(),
  ]);
  persist();
  res.json({ id });
});

app.patch('/api/boxes/:id', (req, res) => {
  const { name, room, category } = req.body || {};
  if (!name || !String(name).trim()) return res.status(400).json({ error: 'name required' });
  db.run('UPDATE boxes SET name=?, room=?, category=? WHERE id=?', [
    String(name).trim(), room || '', category || '', req.params.id,
  ]);
  persist();
  res.json({ ok: true });
});

app.delete('/api/boxes/:id', (req, res) => {
  db.run('DELETE FROM items WHERE box_id=?', [req.params.id]);
  db.run('DELETE FROM boxes WHERE id=?', [req.params.id]);
  persist();
  res.json({ ok: true });
});

// ---- items ----

app.get('/api/items', (req, res) => {
  const stmt = db.prepare('SELECT * FROM items');
  res.json(rows(stmt));
});

app.post('/api/items', (req, res) => {
  const { boxId, name, qty, note } = req.body || {};
  if (!boxId || !name || !String(name).trim()) return res.status(400).json({ error: 'invalid' });
  const id = uid();
  db.run('INSERT INTO items (id, box_id, name, qty, note, created_at) VALUES (?,?,?,?,?,?)', [
    id, boxId, String(name).trim(), parseInt(qty, 10) || 1, note || '', Date.now(),
  ]);
  persist();
  res.json({ id });
});

app.delete('/api/items/:id', (req, res) => {
  db.run('DELETE FROM items WHERE id=?', [req.params.id]);
  persist();
  res.json({ ok: true });
});

initDb().then(() => {
  app.listen(PORT, '0.0.0.0', () => {
    console.log('');
    console.log('Spis pudełek działa!');
    console.log('   Na tym komputerze:  http://localhost:' + PORT);
    console.log('   Baza danych:        ' + DB_FILE);
    console.log('   (Adres dla telefonu w tej samej sieci Wi-Fi znajdziesz w README.md)');
    console.log('');
  });
});