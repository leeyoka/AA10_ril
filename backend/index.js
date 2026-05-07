import "dotenv/config";
import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import cors from "cors";
import pg from "pg";
import { existsSync } from "fs";
const { Pool } = pg;

// PostgreSQL Connection Pool
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false // Required for many hosted PG providers like Neon/Supabase
  },
  connectionTimeoutMillis: 5000,
});

let isDbConnected = false;

async function initDb() {
  if (!process.env.DATABASE_URL) {
    console.warn("⚠️ DATABASE_URL not found in environment.");
    return;
  }

  try {
    const client = await pool.connect();
    isDbConnected = true;
    console.log("✅ Connected to PostgreSQL");
    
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

    // Ensure columns exist for existing tables
    await client.query(`
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS priority TEXT DEFAULT 'medium';
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS deadline TIMESTAMP WITH TIME ZONE;
    `);
    client.release();
  } catch (err) {
    isDbConnected = false;
    console.error("❌ PostgreSQL connection error:", err.message);
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware
  app.use(cors());
  app.use(express.json());

  // Background initialization to avoid blocking server start
  initDb().catch(err => console.error("Database initialization failed:", err));

  // Simple logging middleware
  app.use((req, res, next) => {
    console.log(`${req.method} ${req.url}`);
    next();
  });

  // API routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", message: "TaskFlow Backend is running", dbConnected: isDbConnected });
  });

  // REST API for Tasks
  app.get("/api/tasks", async (req, res) => {
    if (!isDbConnected) {
      return res.status(503).json({ 
        error: "Database not connected", 
        message: "PostgreSQL is not connected. Please check your DATABASE_URL secret." 
      });
    }
    try {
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
      console.error("Fetch tasks error:", error);
      res.status(500).json({ error: "Failed to fetch tasks" });
    }
  });

  app.post("/api/tasks", async (req, res) => {
    const { title, description, status, priority, deadline } = req.body;
    try {
      const result = await pool.query(
        'INSERT INTO tasks (title, description, status, priority, deadline) VALUES ($1, $2, $3, $4, $5) RETURNING *',
        [title, description, status || 'pending', priority || 'medium', deadline]
      );
      res.status(201).json(result.rows[0]);
    } catch (error) {
      res.status(400).json({ error: "Failed to create task" });
    }
  });

  app.patch("/api/tasks/:id", async (req, res) => {
    const { status, title, description, priority, deadline } = req.body;
    try {
      const result = await pool.query(
        'UPDATE tasks SET status = COALESCE($1, status), title = COALESCE($2, title), description = COALESCE($3, description), priority = COALESCE($4, priority), deadline = $5, updated_at = CURRENT_TIMESTAMP WHERE id = $6 RETURNING *',
        [status, title, description, priority, deadline, req.params.id]
      );
      res.json(result.rows[0]);
    } catch (error) {
      res.status(400).json({ error: "Failed to update task" });
    }
  });

  app.delete("/api/tasks/:id", async (req, res) => {
    try {
      await pool.query('DELETE FROM tasks WHERE id = $1', [req.params.id]);
      res.status(204).end();
    } catch (error) {
      res.status(400).json({ error: "Failed to delete task" });
    }
  });

  // Vite integration
  const frontendPath = path.resolve(process.cwd(), "frontend");
  
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
      root: frontendPath,
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(frontendPath, "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Error starting server:", err);
});
