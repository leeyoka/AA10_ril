import "dotenv/config";
import express from "express";
import path from "path";
import cors from "cors";
import pg from "pg";
const { Pool } = pg;

// PostgreSQL Connection Pool
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false
  },
  connectionTimeoutMillis: 5000,
});

let isDbInitialized = false;

async function ensureDb() {
  if (isDbInitialized) return;
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL environment variable is missing. Please add it to your Vercel Environment Variables.");
  }
  
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS tasks (
        id SERIAL PRIMARY KEY,
        title TEXT NOT NULL,
        description TEXT DEFAULT '',
        status TEXT DEFAULT 'pending',
        priority TEXT DEFAULT 'medium',
        deadline TIMESTAMP WITH TIME ZONE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);
    await client.query(`
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS priority TEXT DEFAULT 'medium';
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS deadline TIMESTAMP WITH TIME ZONE;
    `);
    isDbInitialized = true;
  } catch (err) {
    console.error("PostgreSQL initialization error:", err.message);
    throw err;
  } finally {
    client.release();
  }
}

const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/health", async (req, res) => {
  try {
    await ensureDb();
    res.json({ status: "ok", message: "TaskFlow API is running", dbConnected: true });
  } catch (err) {
    res.status(500).json({ status: "error", message: err.message });
  }
});

app.get("/api/tasks", async (req, res) => {
  try {
    await ensureDb();
    const result = await pool.query('SELECT * FROM tasks ORDER BY created_at DESC');
    res.json(result.rows.map(t => ({ 
      id: t.id, 
      title: t.title, 
      description: t.description, 
      status: t.status, 
      priority: t.priority,
      deadline: t.deadline,
      createdAt: { seconds: Math.floor(new Date(t.created_at).getTime() / 1000) } 
    })));
  } catch (error) {
    res.status(500).json({ error: error.message || "Failed to fetch tasks" });
  }
});

app.post("/api/tasks", async (req, res) => {
  try {
    await ensureDb();
    const { title, description, status, priority, deadline } = req.body;
    const result = await pool.query(
      'INSERT INTO tasks (title, description, status, priority, deadline) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [title, description, status || 'pending', priority || 'medium', deadline]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(400).json({ error: error.message || "Failed to create task" });
  }
});

app.patch("/api/tasks/:id", async (req, res) => {
  try {
    await ensureDb();
    const { status, title, description, priority, deadline } = req.body;
    const result = await pool.query(
      'UPDATE tasks SET status = COALESCE($1, status), title = COALESCE($2, title), description = COALESCE($3, description), priority = COALESCE($4, priority), deadline = $5, updated_at = CURRENT_TIMESTAMP WHERE id = $6 RETURNING *',
      [status, title, description, priority, deadline, req.params.id]
    );
    res.json(result.rows[0]);
  } catch (error) {
    res.status(400).json({ error: error.message || "Failed to update task" });
  }
});

app.delete("/api/tasks/:id", async (req, res) => {
  try {
    await ensureDb();
    await pool.query('DELETE FROM tasks WHERE id = $1', [req.params.id]);
    res.status(204).end();
  } catch (error) {
    res.status(400).json({ error: error.message || "Failed to delete task" });
  }
});

export default app;
