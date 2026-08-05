import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Middleware for parsing JSON with increased limit for base64 receipt uploads
app.use(express.json({ limit: "10mb" }));

// Helper to initialize Gemini client safely
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({ apiKey });
}

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    hasGeminiKey: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== "MY_GEMINI_API_KEY")
  });
});

// API endpoint for Receipt OCR
app.post("/api/gemini/ocr", async (req, res) => {
  try {
    const { imageBase64, mimeType = "image/jpeg" } = req.body;
    if (!imageBase64) {
      return res.status(400).json({ error: "No image base64 data provided" });
    }

    const ai = getGeminiClient();
    if (!ai) {
      // Fallback response with simulated receipt analysis if API key is missing
      return res.json({
        success: true,
        isSimulated: true,
        data: {
          merchant: "Gourmet Market",
          branch: "Central World",
          date: new Date().toISOString().split("T")[0],
          time: "12:30",
          items: [
            { item: "Organic Whole Milk 1L", qty: 1, unitPrice: 95, amount: 95 },
            { item: "Fresh Croissant", qty: 2, unitPrice: 45, amount: 90 },
            { item: "Arabica Coffee Beans 250g", qty: 1, unitPrice: 280, amount: 280 }
          ],
          subtotal: 465,
          discount: 0,
          vat: 30.42,
          total: 465,
          category: "Food",
          paymentMethod: "PromptPay",
          wallet: "PromptPay",
          remark: "Simulated extraction (Configure GEMINI_API_KEY for live AI OCR)"
        }
      });
    }

    let base64Clean = imageBase64;
    let actualMimeType = mimeType;

    if (typeof imageBase64 === "string" && (imageBase64.startsWith("http://") || imageBase64.startsWith("https://"))) {
      const imgResp = await fetch(imageBase64);
      if (!imgResp.ok) {
        throw new Error(`Failed to fetch image from URL: ${imgResp.statusText}`);
      }
      const contentType = imgResp.headers.get("content-type");
      if (contentType && contentType.startsWith("image/")) {
        actualMimeType = contentType.split(";")[0];
      }
      const buffer = await imgResp.arrayBuffer();
      base64Clean = Buffer.from(buffer).toString("base64");
    } else if (typeof imageBase64 === "string") {
      base64Clean = imageBase64.replace(/^data:image\/\w+;base64,/, "");
    }

    const prompt = `You are a professional receipt parser. Analyze this receipt image and return ONLY a valid JSON object without any markdown code blocks or explanations.
Extract the following fields accurately:
{
  "merchant": "Merchant or Store Name",
  "branch": "Branch location if available, or null",
  "date": "YYYY-MM-DD format (use current date if year missing)",
  "time": "HH:MM format if available, or null",
  "items": [
    { "item": "Item name", "qty": 1, "unitPrice": 100, "amount": 100 }
  ],
  "subtotal": 100,
  "discount": 0,
  "vat": 7,
  "total": 100,
  "category": "One of: Food, Transportation, Shopping, Utilities, Health, Education, Travel, Insurance, Investment, Tax, Donation, Others",
  "paymentMethod": "One of: Cash, Transfer, Credit Card, Debit Card, QR Payment, PromptPay, Other",
  "wallet": "One of: Cash, Bank, Credit Card, PromptPay, E-Wallet, Custom",
  "remark": "Short note or null"
}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-lite",
      contents: [
        {
          role: "user",
          parts: [
            { text: prompt },
            {
              inlineData: {
                data: base64Clean,
                mimeType: actualMimeType
              }
            }
          ]
        }
      ],
      config: {
        responseMimeType: "application/json"
      }
    });

    const text = response.text || "{}";
    let parsedData = {};
    try {
      parsedData = JSON.parse(text);
    } catch {
      // Clean up markdown quotes if any
      const cleaned = text.replace(/```json/g, "").replace(/```/g, "").trim();
      parsedData = JSON.parse(cleaned);
    }

    return res.json({
      success: true,
      isSimulated: false,
      data: parsedData
    });
  } catch (error: any) {
    console.error("Gemini OCR Error:", error);
    return res.status(500).json({ error: error.message || "Failed to process receipt image" });
  }
});

// API endpoint for Quick Text Entry parsing
app.post("/api/gemini/quick-entry", async (req, res) => {
  try {
    const { text, availableCategories, availableWallets, availablePaymentMethods } = req.body;
    if (!text || typeof text !== "string") {
      return res.status(400).json({ error: "Text string is required" });
    }

    const ai = getGeminiClient();
    const now = new Date().toISOString().split("T")[0];

    if (!ai) {
      // Smart offline fallback rule parser
      const lines = text.split("\n").filter(l => l.trim().length > 0);
      const results = lines.map(line => {
        const match = line.trim().match(/^(.+?)\s+([\d,]+(?:\.\d+)?)$/);
        if (match) {
          const rawMerchant = match[1].trim();
          const amount = parseFloat(match[2].replace(/,/g, ""));
          
          let type = "Expense";
          let category = "Food";
          
          const lower = rawMerchant.toLowerCase();
          if (lower.includes("salary") || lower.includes("bonus") || lower.includes("dividend") || lower.includes("income") || lower.includes("interest")) {
            type = "Income";
            category = lower.includes("salary") ? "Salary" : lower.includes("dividend") ? "Dividend" : "Other Income";
          } else if (lower.includes("taxi") || lower.includes("grab") || lower.includes("fuel") || lower.includes("bus") || lower.includes("train")) {
            category = "Transportation";
          } else if (lower.includes("coffee") || lower.includes("lunch") || lower.includes("dinner") || lower.includes("food") || lower.includes("7-11")) {
            category = "Food";
          } else if (lower.includes("electric") || lower.includes("water") || lower.includes("internet") || lower.includes("bill")) {
            category = "Utilities";
          } else {
            category = "Shopping";
          }

          return {
            type,
            amount,
            merchant: rawMerchant,
            category,
            wallet: "PromptPay",
            paymentMethod: "PromptPay",
            description: line.trim(),
            date: now
          };
        }
        return {
          type: "Expense",
          amount: 0,
          merchant: line.trim(),
          category: "Others",
          wallet: "Cash",
          paymentMethod: "Cash",
          description: line.trim(),
          date: now
        };
      });

      return res.json({
        success: true,
        isSimulated: true,
        transactions: results
      });
    }

    const prompt = `Parse the following user text input into structured personal finance transactions.
Current Date: ${now}
User Text:
"""
${text}
"""

Instructions:
1. Extract line by line or phrase by phrase into transactions.
2. Determine if each item is an "Income" or "Expense".
3. Extract amount as number.
4. Categories available for Expense: ${availableCategories?.Expense?.join(", ") || "Food, Transportation, Shopping, Utilities, Health, Education, Travel, Insurance, Investment, Tax, Donation, Others"}.
5. Categories available for Income: ${availableCategories?.Income?.join(", ") || "Salary, Bonus, Interest, Dividend, Refund, Gift, Other"}.
6. Assign appropriate Category, Merchant, Wallet, Payment Method, Description, and Date.

Return strictly a JSON array without markdown code blocks:
[
  {
    "type": "Income" | "Expense",
    "amount": number,
    "merchant": string,
    "category": string,
    "wallet": string,
    "paymentMethod": string,
    "description": string,
    "date": "YYYY-MM-DD"
  }
]`;

    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-lite",
      contents: prompt,
      config: {
        responseMimeType: "application/json"
      }
    });

    const respText = response.text || "[]";
    let transactions = [];
    try {
      transactions = JSON.parse(respText);
    } catch {
      const cleaned = respText.replace(/```json/g, "").replace(/```/g, "").trim();
      transactions = JSON.parse(cleaned);
    }

    return res.json({
      success: true,
      isSimulated: false,
      transactions
    });
  } catch (error: any) {
    console.error("Gemini Quick Entry Error:", error);
    return res.status(500).json({ error: error.message || "Failed to parse quick entry text" });
  }
});

async function startServer() {
  // Vite middleware setup for development vs production static serve
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
