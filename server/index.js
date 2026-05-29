const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Database = require('better-sqlite3');
const QRCode = require('qrcode');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] }
});

app.use(cors());
app.use(express.json());

const JWT_SECRET = 'queueflow_secret_2025';

// ─── Database Setup ───────────────────────────────────────────────────────────
const db = new Database(path.join(__dirname, 'queueflow.db'));

db.exec(`
  CREATE TABLE IF NOT EXISTS admins (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    createdAt INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS queues (
    id TEXT PRIMARY KEY,
    adminId INTEGER NOT NULL,
    name TEXT NOT NULL,
    greeting TEXT,
    instructions TEXT,
    avgServiceTime INTEGER DEFAULT 5,
    maxInQueue INTEGER DEFAULT 0,
    isPaused INTEGER DEFAULT 0,
    totalServed INTEGER DEFAULT 0,
    currentlyServing TEXT,
    createdAt INTEGER NOT NULL,
    FOREIGN KEY (adminId) REFERENCES admins(id)
  );

  CREATE TABLE IF NOT EXISTS visitors (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    token TEXT NOT NULL,
    queueId TEXT NOT NULL,
    name TEXT,
    phone TEXT,
    status TEXT DEFAULT 'waiting',
    joinedAt INTEGER NOT NULL,
    calledAt INTEGER,
    FOREIGN KEY (queueId) REFERENCES queues(id)
  );
`);

// ─── Helpers ─────────────────────────────────────────────────────────────────
function generateQueueId() {
  return Math.floor(1000000 + Math.random() * 9000000).toString();
}

function generateToken(queueId) {
  const waiting = db.prepare(`SELECT COUNT(*) as cnt FROM visitors WHERE queueId = ? AND status IN ('waiting','called')`).get(queueId);
  const total = db.prepare(`SELECT COUNT(*) as cnt FROM visitors WHERE queueId = ?`).get(queueId);
  return (total.cnt + 1).toString();
}

function verifyToken(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return res.status(401).json({ error: 'Unauthorized' });
  try {
    req.admin = jwt.verify(auth.slice(7), JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
}

function getWaiting(queueId) {
  return db.prepare(`SELECT * FROM visitors WHERE queueId = ? AND status = 'waiting' ORDER BY joinedAt ASC`).all(queueId);
}

function getQueuePosition(queueId, token) {
  const waiting = getWaiting(queueId);
  const idx = waiting.findIndex(v => v.token === token);
  return idx === -1 ? null : idx + 1;
}

function publicQueueState(queue) {
  const waiting = getWaiting(queue.id);
  return {
    id: queue.id,
    name: queue.name,
    greeting: queue.greeting,
    instructions: queue.instructions,
    isPaused: queue.isPaused === 1,
    waitingCount: waiting.length,
    currentlyServing: queue.currentlyServing,
    avgServiceTime: queue.avgServiceTime,
    maxInQueue: queue.maxInQueue,
    totalServed: queue.totalServed,
  };
}

function adminQueueState(queue) {
  const visitors = db.prepare(`SELECT * FROM visitors WHERE queueId = ? ORDER BY joinedAt ASC`).all(queue.id);
  return { ...publicQueueState(queue), visitors };
}

function broadcastQueue(queueId) {
  const queue = db.prepare(`SELECT * FROM queues WHERE id = ?`).get(queueId);
  if (!queue) return;
  io.to(`queue:${queueId}`).emit('queue_update', publicQueueState(queue));
  io.to(`admin:${queueId}`).emit('admin_update', adminQueueState(queue));
}

// ─── Auth Routes ──────────────────────────────────────────────────────────────

// Register
app.post('/api/auth/register', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email and password required' });
  if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' });

  const existing = db.prepare('SELECT id FROM admins WHERE email = ?').get(email);
  if (existing) return res.status(400).json({ error: 'Email already registered' });

  const hashed = bcrypt.hashSync(password, 10);
  const result = db.prepare('INSERT INTO admins (email, password, createdAt) VALUES (?, ?, ?)').run(email, hashed, Date.now());

  const token = jwt.sign({ id: result.lastInsertRowid, email }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, email });
});

// Login
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email and password required' });

  const admin = db.prepare('SELECT * FROM admins WHERE email = ?').get(email);
  if (!admin || !bcrypt.compareSync(password, admin.password)) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  const token = jwt.sign({ id: admin.id, email: admin.email }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, email: admin.email });
});

// ─── Queue Routes ─────────────────────────────────────────────────────────────

// Get all queues for admin
app.get('/api/queues', verifyToken, (req, res) => {
  const queues = db.prepare('SELECT * FROM queues WHERE adminId = ? ORDER BY createdAt DESC').all(req.admin.id);
  res.json(queues.map(q => publicQueueState(q)));
});

// Create queue
app.post('/api/queues', verifyToken, (req, res) => {
  const { name, greeting, instructions, avgServiceTime, maxInQueue } = req.body;
  if (!name) return res.status(400).json({ error: 'Queue name is required' });

  const queueId = generateQueueId();
  db.prepare(`
    INSERT INTO queues (id, adminId, name, greeting, instructions, avgServiceTime, maxInQueue, isPaused, totalServed, createdAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, 0, 0, ?)
  `).run(queueId, req.admin.id, name.trim(), greeting?.trim() || 'Welcome!', instructions?.trim() || '', parseInt(avgServiceTime) || 5, parseInt(maxInQueue) || 0, Date.now());

  const queue = db.prepare('SELECT * FROM queues WHERE id = ?').get(queueId);
  res.json(publicQueueState(queue));
});

// Get public queue info
app.get('/api/queues/:queueId', (req, res) => {
  const queue = db.prepare('SELECT * FROM queues WHERE id = ?').get(req.params.queueId);
  if (!queue) return res.status(404).json({ error: 'Queue not found' });
  res.json(publicQueueState(queue));
});

// Get admin queue info
app.get('/api/queues/:queueId/admin', verifyToken, (req, res) => {
  const queue = db.prepare('SELECT * FROM queues WHERE id = ? AND adminId = ?').get(req.params.queueId, req.admin.id);
  if (!queue) return res.status(404).json({ error: 'Queue not found' });
  res.json(adminQueueState(queue));
});

// Update queue settings
app.put('/api/queues/:queueId', verifyToken, (req, res) => {
  const queue = db.prepare('SELECT * FROM queues WHERE id = ? AND adminId = ?').get(req.params.queueId, req.admin.id);
  if (!queue) return res.status(404).json({ error: 'Queue not found' });

  const { name, greeting, instructions, avgServiceTime, maxInQueue, isPaused } = req.body;
  db.prepare(`
    UPDATE queues SET
      name = COALESCE(?, name),
      greeting = COALESCE(?, greeting),
      instructions = COALESCE(?, instructions),
      avgServiceTime = COALESCE(?, avgServiceTime),
      maxInQueue = COALESCE(?, maxInQueue),
      isPaused = COALESCE(?, isPaused)
    WHERE id = ?
  `).run(name, greeting, instructions, avgServiceTime, maxInQueue, isPaused !== undefined ? (isPaused ? 1 : 0) : null, req.params.queueId);

  const updated = db.prepare('SELECT * FROM queues WHERE id = ?').get(req.params.queueId);
  broadcastQueue(req.params.queueId);
  res.json(adminQueueState(updated));
});

// Delete queue
app.delete('/api/queues/:queueId', verifyToken, (req, res) => {
  const queue = db.prepare('SELECT * FROM queues WHERE id = ? AND adminId = ?').get(req.params.queueId, req.admin.id);
  if (!queue) return res.status(404).json({ error: 'Queue not found' });
  db.prepare('DELETE FROM visitors WHERE queueId = ?').run(req.params.queueId);
  db.prepare('DELETE FROM queues WHERE id = ?').run(req.params.queueId);
  res.json({ success: true });
});

// Join queue (visitor)
app.post('/api/queues/:queueId/join', (req, res) => {
  const queue = db.prepare('SELECT * FROM queues WHERE id = ?').get(req.params.queueId);
  if (!queue) return res.status(404).json({ error: 'Queue not found' });
  if (queue.isPaused) return res.status(400).json({ error: 'Queue is paused' });

  const waiting = getWaiting(req.params.queueId);
  if (queue.maxInQueue > 0 && waiting.length >= queue.maxInQueue)
    return res.status(400).json({ error: 'Queue is full' });

  const { name, phone } = req.body;
  const token = generateToken(req.params.queueId);

  db.prepare(`INSERT INTO visitors (token, queueId, name, phone, status, joinedAt) VALUES (?, ?, ?, ?, 'waiting', ?)`)
    .run(token, req.params.queueId, name?.trim() || '', phone?.trim() || '', Date.now());

  broadcastQueue(req.params.queueId);

  const position = getQueuePosition(req.params.queueId, token);
  const waitTime = Math.max(0, (position - 1) * (queue.avgServiceTime || 5));
  res.json({ token, position, waitTime, queueName: queue.name });
});

// Get visitor status
app.get('/api/queues/:queueId/visitor/:token', (req, res) => {
  const queue = db.prepare('SELECT * FROM queues WHERE id = ?').get(req.params.queueId);
  if (!queue) return res.status(404).json({ error: 'Queue not found' });
  const visitor = db.prepare('SELECT * FROM visitors WHERE queueId = ? AND token = ?').get(req.params.queueId, req.params.token);
  if (!visitor) return res.status(404).json({ error: 'Token not found' });

  const position = visitor.status === 'waiting' ? getQueuePosition(req.params.queueId, visitor.token) : null;
  const waitTime = position ? Math.max(0, (position - 1) * (queue.avgServiceTime || 5)) : 0;

  res.json({
    token: visitor.token, name: visitor.name, status: visitor.status,
    position, waitTime, currentlyServing: queue.currentlyServing,
    queueName: queue.name, waitingCount: getWaiting(req.params.queueId).length,
  });
});

// Call next
app.post('/api/queues/:queueId/next', verifyToken, (req, res) => {
  const queue = db.prepare('SELECT * FROM queues WHERE id = ? AND adminId = ?').get(req.params.queueId, req.admin.id);
  if (!queue) return res.status(404).json({ error: 'Queue not found' });

  const waiting = getWaiting(req.params.queueId);
  if (waiting.length === 0) return res.status(400).json({ error: 'No one waiting' });

  if (queue.currentlyServing) {
    db.prepare(`UPDATE visitors SET status = 'done' WHERE queueId = ? AND token = ? AND status = 'called'`).run(req.params.queueId, queue.currentlyServing);
    db.prepare(`UPDATE queues SET totalServed = totalServed + 1 WHERE id = ?`).run(req.params.queueId);
  }

  const next = waiting[0];
  db.prepare(`UPDATE visitors SET status = 'called', calledAt = ? WHERE id = ?`).run(Date.now(), next.id);
  db.prepare(`UPDATE queues SET currentlyServing = ? WHERE id = ?`).run(next.token, req.params.queueId);

  broadcastQueue(req.params.queueId);
  io.to(`visitor:${req.params.queueId}:${next.token}`).emit('your_turn', { token: next.token });

  res.json({ called: next });
});

// Recall
app.post('/api/queues/:queueId/recall', verifyToken, (req, res) => {
  const queue = db.prepare('SELECT * FROM queues WHERE id = ? AND adminId = ?').get(req.params.queueId, req.admin.id);
  if (!queue) return res.status(404).json({ error: 'Queue not found' });
  if (!queue.currentlyServing) return res.status(400).json({ error: 'No one currently called' });

  io.to(`visitor:${req.params.queueId}:${queue.currentlyServing}`).emit('your_turn', { token: queue.currentlyServing });
  broadcastQueue(req.params.queueId);
  res.json({ success: true });
});

// Done / Skip
app.post('/api/queues/:queueId/done', verifyToken, (req, res) => {
  const queue = db.prepare('SELECT * FROM queues WHERE id = ? AND adminId = ?').get(req.params.queueId, req.admin.id);
  if (!queue) return res.status(404).json({ error: 'Queue not found' });

  const { skip } = req.body;
  if (queue.currentlyServing) {
    const newStatus = skip ? 'skipped' : 'done';
    db.prepare(`UPDATE visitors SET status = ? WHERE queueId = ? AND token = ?`).run(newStatus, req.params.queueId, queue.currentlyServing);
    if (!skip) db.prepare(`UPDATE queues SET totalServed = totalServed + 1 WHERE id = ?`).run(req.params.queueId);
    db.prepare(`UPDATE queues SET currentlyServing = NULL WHERE id = ?`).run(req.params.queueId);
  }

  broadcastQueue(req.params.queueId);
  res.json({ success: true });
});

// Remove visitor
app.delete('/api/queues/:queueId/visitor/:token', verifyToken, (req, res) => {
  const queue = db.prepare('SELECT * FROM queues WHERE id = ? AND adminId = ?').get(req.params.queueId, req.admin.id);
  if (!queue) return res.status(404).json({ error: 'Queue not found' });

  const visitor = db.prepare('SELECT * FROM visitors WHERE queueId = ? AND token = ?').get(req.params.queueId, req.params.token);
  if (visitor?.status === 'called') {
    db.prepare(`UPDATE queues SET currentlyServing = NULL WHERE id = ?`).run(req.params.queueId);
  }
  db.prepare('DELETE FROM visitors WHERE queueId = ? AND token = ?').run(req.params.queueId, req.params.token);

  broadcastQueue(req.params.queueId);
  res.json({ success: true });
});

// Clear done/skipped
app.post('/api/queues/:queueId/clear', verifyToken, (req, res) => {
  const queue = db.prepare('SELECT * FROM queues WHERE id = ? AND adminId = ?').get(req.params.queueId, req.admin.id);
  if (!queue) return res.status(404).json({ error: 'Queue not found' });

  db.prepare(`DELETE FROM visitors WHERE queueId = ? AND status IN ('done', 'skipped')`).run(req.params.queueId);
  broadcastQueue(req.params.queueId);
  res.json({ success: true });
});

// QR Code
app.get('/api/queues/:queueId/qr', async (req, res) => {
  const queue = db.prepare('SELECT * FROM queues WHERE id = ?').get(req.params.queueId);
  if (!queue) return res.status(404).json({ error: 'Queue not found' });
  const baseUrl = req.query.baseUrl || process.env.PUBLIC_URL || 'http://localhost:3000';
  const url = `${baseUrl}/q/${queue.id}`;
  const qr = await QRCode.toDataURL(url, { width: 300, margin: 2 });
  res.json({ qr, url });
});

// Serve React build
app.use(express.static(path.join(__dirname, '../client/build')));
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../client/build/index.html'));
});

// Socket.IO
io.on('connection', (socket) => {
  socket.on('join_queue_room', ({ queueId }) => socket.join(`queue:${queueId}`));
  socket.on('join_admin_room', ({ queueId }) => socket.join(`admin:${queueId}`));
  socket.on('join_visitor_room', ({ queueId, token }) => socket.join(`visitor:${queueId}:${token}`));
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`✅ Server running on http://localhost:${PORT}`));