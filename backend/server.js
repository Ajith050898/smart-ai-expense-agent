import "dotenv/config";
import cors from "cors";
import express from "express";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataDirectory = path.join(__dirname, "data");
const expensesFile = path.join(dataDirectory, "expenses.json");

const app = express();
const port = process.env.PORT || 5000;
const categories = ["Food", "Travel", "Shopping", "Bills", "Other"];

app.use(cors());
app.use(express.json());

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// Creates the local data file the first time the server starts.
async function ensureExpensesFile() {
  await fs.mkdir(dataDirectory, { recursive: true });

  try {
    await fs.access(expensesFile);
  } catch {
    await fs.writeFile(expensesFile, "[]", "utf8");
  }
}

async function readExpenses() {
  await ensureExpensesFile();
  const contents = await fs.readFile(expensesFile, "utf8");
  return JSON.parse(contents || "[]");
}

async function writeExpenses(expenses) {
  await ensureExpensesFile();
  await fs.writeFile(expensesFile, JSON.stringify(expenses, null, 2), "utf8");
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

  const expenses = await readExpenses();
  const expense = {
    id: `exp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    amount: Math.round(numericAmount * 100) / 100,
    category: normalizeCategory(category),
    description: String(description || "Expense").trim(),
    date: new Date().toISOString()
  };

  expenses.unshift(expense);
  await writeExpenses(expenses);

  return { success: true, expense };
}

async function getExpenses({ category }) {
  const expenses = await readExpenses();

  if (!category) {
    return { expenses };
  }

  const normalizedCategory = normalizeCategory(category);
  return {
    expenses: expenses.filter((expense) => expense.category === normalizedCategory)
  };
}

async function getBudgetSummary() {
  const expenses = await readExpenses();
  const breakdown = Object.fromEntries(categories.map((category) => [category, 0]));

  for (const expense of expenses) {
    breakdown[expense.category] =
      (breakdown[expense.category] || 0) + Number(expense.amount);
  }

  for (const category of categories) {
    breakdown[category] = Math.round(breakdown[category] * 100) / 100;
  }

  return {
    totalSpent: Math.round(
      expenses.reduce((total, expense) => total + Number(expense.amount), 0) * 100
    ) / 100,
    expenseCount: expenses.length,
    breakdown
  };
}

async function deleteExpense({ id }) {
  const expenses = await readExpenses();
  const remainingExpenses = expenses.filter((expense) => expense.id !== id);

  if (remainingExpenses.length === expenses.length) {
    return { success: false, error: `No expense was found with ID ${id}.` };
  }

  await writeExpenses(remainingExpenses);
  return { success: true, deletedId: id };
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
    const [expenses, summary] = await Promise.all([
      readExpenses(),
      getBudgetSummary()
    ]);

    res.json({ expenses, summary });
  } catch (error) {
    console.error("Expense dashboard error:", error);
    res.status(500).json({ error: "Could not load expenses." });
  }
});

ensureExpensesFile()
  .then(() => {
    app.listen(port, () => {
      console.log(`Expense agent backend running at http://localhost:${port}`);
    });
  })
  .catch((error) => {
    console.error("Could not initialize expense storage:", error);
    process.exit(1);
  });
