import "dotenv/config";
import cors from "cors";
import express from "express";
import { GoogleGenAI } from "@google/genai";
import pg from "pg";

const app = express();
const port = Number(process.env.PORT || 5000);
const categories = ["Food", "Travel", "Shopping", "Bills", "Other"];
const allowedOrigins = new Set([
  "https://ajith050898.github.io",
  "http://localhost:5173",
  "http://localhost:5000"
]);
const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL must be set before starting the backend.");
}

if (!process.env.GEMINI_API_KEY) {
  throw new Error("GEMINI_API_KEY must be set before starting the backend.");
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: Number(process.env.PG_POOL_MAX || 10),
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000
});

pool.on("error", (error) => {
  console.error("Unexpected PostgreSQL pool error:", error.message);
});

app.use(cors({
  origin(origin, callback) {
    callback(null, !origin || allowedOrigins.has(origin));
  }
}));
app.use(express.json());

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

async function initializeDatabase() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS expenses (
      id TEXT PRIMARY KEY,
      amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
}

function normalizeCategory(category) {
  const match = categories.find(
    (item) => item.toLowerCase() === String(category).trim().toLowerCase()
  );

  return match || "Other";
}

async function addExpense({ amount, category, description }) {
  const numericAmount = Number(amount);

  if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
    return { success: false, error: "Amount must be a positive number." };
  }

  const expense = {
    id: `exp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    amount: Math.round(numericAmount * 100) / 100,
    category: normalizeCategory(category),
    description: String(description || "Expense").trim(),
    date: new Date().toISOString()
  };

  const result = await pool.query(
    `INSERT INTO expenses (id, amount, category, description, created_at)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, amount, category, description, created_at AS date`,
    [expense.id, expense.amount, expense.category, expense.description, expense.date]
  );

  return { success: true, expense: toExpense(result.rows[0]) };
}

async function getExpenses({ category }) {
  const result = category
    ? await pool.query(
      `SELECT id, amount, category, description, created_at AS date
       FROM expenses WHERE category = $1 ORDER BY created_at DESC, id DESC`,
      [normalizeCategory(category)]
    )
    : await pool.query(
      `SELECT id, amount, category, description, created_at AS date
       FROM expenses ORDER BY created_at DESC, id DESC`
    );
  return { expenses: result.rows.map(toExpense) };
}

async function getBudgetSummary() {
  const breakdown = Object.fromEntries(categories.map((category) => [category, 0]));
  const result = await pool.query(`
    SELECT category, COALESCE(SUM(amount), 0)::NUMERIC(12, 2) AS total,
           COUNT(*)::INTEGER AS count
    FROM expenses
    GROUP BY category
  `);
  let totalSpent = 0;
  let expenseCount = 0;

  for (const row of result.rows) {
    const amount = Number(row.total);
    breakdown[row.category] = Math.round(amount * 100) / 100;
    totalSpent += amount;
    expenseCount += Number(row.count);
  }

  return {
    totalSpent: Math.round(totalSpent * 100) / 100,
    expenseCount,
    breakdown
  };
}

async function deleteExpense({ id }) {
  const result = await pool.query("DELETE FROM expenses WHERE id = $1 RETURNING id", [id]);
  if (result.rowCount === 0) {
    return { success: false, error: `No expense was found with ID ${id}.` };
  }

  return { success: true, deletedId: id };
}

function toExpense(row) {
  return {
    id: row.id,
    amount: Number(row.amount),
    category: row.category,
    description: row.description,
    date: new Date(row.date).toISOString()
  };
}

const toolHandlers = {
  addExpense,
  getExpenses,
  getBudgetSummary,
  deleteExpense
};

const functionDeclarations = [
  {
    name: "addExpense",
    description: "Add a new personal expense to the local expense tracker.",
    parameters: {
      type: "OBJECT",
      properties: {
        amount: { type: "NUMBER", description: "Expense amount in Indian rupees" },
        category: { type: "STRING", format: "enum", enum: categories },
        description: { type: "STRING", description: "Short description of the expense" }
      },
      required: ["amount", "category", "description"]
    }
  },
  {
    name: "getExpenses",
    description: "Retrieve saved expenses, optionally filtered by category.",
    parameters: {
      type: "OBJECT",
      properties: {
        category: { type: "STRING", format: "enum", enum: categories }
      }
    }
  },
  {
    name: "getBudgetSummary",
    description: "Calculate total spending and the category-by-category breakdown.",
    parameters: { type: "OBJECT", properties: {} }
  },
  {
    name: "deleteExpense",
    description: "Delete one saved expense using its exact expense ID.",
    parameters: {
      type: "OBJECT",
      properties: {
        id: { type: "STRING", description: "The exact ID of the expense to delete" }
      },
      required: ["id"]
    }
  }
];

app.get("/healthz", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok" });
  } catch (error) {
    console.error("Health check database error:", error.message);
    res.status(503).json({ status: "unavailable" });
  }
});

app.post("/api/chat", async (req, res) => {
  try {
    const { messages } = req.body;

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({
        reply: "Please provide a non-empty messages array.",
        toolsUsed: []
      });
    }

    const contents = messages
      .filter((message) => ["user", "assistant"].includes(message.role))
      .map((message) => ({
        role: message.role === "assistant" ? "model" : "user",
        parts: [{ text: String(message.content || "") }]
      }));

    const toolsUsed = [];
    const systemInstruction = `You are Smart, a helpful personal expense and budget assistant. Current currency is Indian rupees (₹). Use tools for every operation involving saved expenses. You may call multiple tools in sequence when needed. Categories are ${categories.join(", ")}. Be concise, friendly, and explain completed actions clearly. Never invent expense IDs or data.`;

    // Agentic loop: execute tool calls and continue until final assistant text.
    while (true) {
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash-lite",
        contents,
        config: {
          systemInstruction,
          tools: [{ functionDeclarations }]
        }
      });

      const functionCalls = response.functionCalls || [];
      if (functionCalls.length === 0) {
        return res.json({
          reply: response.text || "I could not create a response.",
          toolsUsed
        });
      }

      const modelContent = response.candidates?.[0]?.content || {
        role: "model",
        parts: functionCalls.map((functionCall) => ({ functionCall }))
      };
      contents.push(modelContent);

      const functionResponses = [];
      for (const functionCall of functionCalls) {
        const toolName = functionCall.name || "";
        toolsUsed.push(toolName);

        let result;
        try {
          const handler = Object.prototype.hasOwnProperty.call(toolHandlers, toolName)
            ? toolHandlers[toolName]
            : null;
          result = handler
            ? await handler(functionCall.args || {})
            : { success: false, error: `Unknown tool: ${toolName}` };
        } catch (toolError) {
          result = { success: false, error: toolError.message };
        }

        functionResponses.push({
          functionResponse: {
            name: toolName,
            response: result
          }
        });
      }
      contents.push({ role: "user", parts: functionResponses });
    }
  } catch (error) {
    console.error("Chat error:", error);
    res.status(500).json({
      reply: "The expense agent is temporarily unavailable. Check the backend and API key.",
      toolsUsed: []
    });
  }
});

app.get("/api/expenses", async (_req, res) => {
  try {
    const [{ expenses }, summary] = await Promise.all([
      getExpenses({}),
      getBudgetSummary()
    ]);

    res.json({ expenses, summary });
  } catch (error) {
    console.error("Expense dashboard error:", error);
    res.status(500).json({ error: "Could not load expenses." });
  }
});

app.use((error, _req, res, _next) => {
  console.error("Request error:", error.message);
  if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
    return res.status(400).json({ error: "Request body must contain valid JSON." });
  }
  return res.status(500).json({ error: "The backend could not complete the request." });
});

async function startServer() {
  await initializeDatabase();
  const server = app.listen(port, "0.0.0.0", () => {
    console.log(`Expense agent backend listening on port ${port}`);
  });

  async function shutdown(signal) {
    console.log(`${signal} received; closing server and database pool.`);
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
  }

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

startServer().catch(async (error) => {
  console.error("Could not start backend:", error.message);
  await pool.end();
  process.exit(1);
});
