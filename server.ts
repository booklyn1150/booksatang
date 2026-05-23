import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Increase body limit for uploading base64 receipt images
app.use(express.json({ limit: "15mb" }));
app.use(express.urlencoded({ limit: "15mb", extended: true }));

// Helper to initialize GoogleGenAI safely with key check
const getGeminiClient = (): GoogleGenAI => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    throw new Error("Missing GEMINI_API_KEY. Please supply GEMINI_API_KEY in the Settings > Secrets or environment variables.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
};

// --- API ROUTES ---

// Health Check
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    hasApiKey: !!process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== "MY_GEMINI_API_KEY",
    time: new Date().toISOString()
  });
});

// AI Receipt Scan Endpoint
app.post("/api/scan-receipt", async (req, res) => {
  try {
    const { imageBase64, mimeType = "image/jpeg" } = req.body;

    if (!imageBase64) {
      return res.status(400).json({ error: "Missing imageBase64 data in request body." });
    }

    // Clean up base64 prefix if present
    const cleanBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, "");

    let ai;
    try {
      ai = getGeminiClient();
    } catch (err: any) {
      console.warn("Gemini client initialization failed: Use dummy AI response for demonstration.");
      // If no API key is specified, let's return a simulated parser output based on heuristics or structured mock
      // This is helpful if key is not yet configured, avoiding full application crash
      return res.json({
        success: true,
        isSimulated: true,
        data: {
          merchant: "ร้านค้าสาธิต (เปิดใช้งานคีย์ Gemini API ในส่วนการตั้งค่า เพื่อสแกนใบเสร็จของจริง!)",
          date: new Date().toISOString().split("T")[0],
          items: [
            { name: "รายการสแกนจำลอง 1", quantity: 1, price: 120 },
            { name: "รายการสแกนจำลอง 2", quantity: 2, price: 45 }
          ],
          tax: 11.55,
          totalAmount: 210.00,
          inferredCategory: "อาหารและเครื่องดื่ม",
          isReceipt: true,
          confidence: 0.85,
          message: "⚠️ นี่คือข้อมูลจำลองเนื่องจากระบบตรวจพบว่ายังไม่มีการระบุ GEMINI_API_KEY ในระบบหลังบ้าน"
        }
      });
    }

    const imagePart = {
      inlineData: {
        mimeType,
        data: cleanBase64,
      },
    };

    const textPart = {
      text: "Analyze this image containing a receipt, invoice, bills, or bank transfer slip and extract details into JSON. Identify individual items purchased, price, merchant name, transaction date, tax, and the inferred expense category in Thai language. If it is a Thai bank transfer slip (สลิปโอนเงิน), parse the sender, receiver, amount, transaction reference, date correctly into the fields. Set isReceipt to true if it is a financial receipt or transaction slip, otherwise false."
    };

    const payload = {
      model: "gemini-3.5-flash",
      contents: [
        {
          role: "user",
          parts: [imagePart, textPart]
        }
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            merchant: { type: Type.STRING, description: "Name of store, merchant, sender/receiver bank or service" },
            date: { type: Type.STRING, description: "Date of transaction YYYY-MM-DD format" },
            items: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING, description: "Item description in Thai or English" },
                  quantity: { type: Type.NUMBER, description: "Quantity of item" },
                  price: { type: Type.NUMBER, description: "UnitPrice or total price for this item" }
                },
                required: ["name", "price"]
              },
              description: "Extracted items, or send empty array if unclear"
            },
            tax: { type: Type.NUMBER, description: "VAT/tax amount, 0 if not found" },
            totalAmount: { type: Type.NUMBER, description: "The final absolute total sum or transferred decimal amount" },
            inferredCategory: {
              type: Type.STRING,
              description: "Expense Category normalized to Thai. Must be one of: 'อาหารและเครื่องดื่ม', 'ช้อปปิ้ง', 'เดินทาง', 'บันเทิง', 'บิลและสาธารณูปโภค', 'สุขภาพ', 'อื่นๆ'"
            },
            isReceipt: { type: Type.BOOLEAN, description: "True if image contains receipt, slip or invoice details" },
            confidence: { type: Type.NUMBER, description: "Your prediction confidence score between 0.0 and 1.0" },
            message: { type: Type.STRING, description: "Any warning or extraction note" }
          },
          required: ["merchant", "totalAmount", "inferredCategory", "isReceipt"]
        }
      }
    };

    const response = await ai.models.generateContent(payload);
    const parsedText = response.text;

    if (!parsedText) {
      throw new Error("Empty response received from Gemini model.");
    }

    const receiptData = JSON.parse(parsedText.trim());

    res.json({
      success: true,
      isSimulated: false,
      data: receiptData
    });

  } catch (error: any) {
    console.error("Error processing receipt scan:", error);
    res.status(500).json({
      success: false,
      error: error.message || "Failed to analyze receipt using Gemini AI."
    });
  }
});

// Simulated Bank Integration Endpoint
app.get("/api/bank/accounts", (req, res) => {
  // Returns highly detailed Thai bank accounts configuration
  res.json({
    accounts: [
      {
        id: "kbank-099",
        bankName: "Kasikorn Bank (KBank)",
        bankCode: "KBANK",
        accountNo: "xxx-x-x2485-x",
        accountName: "นาย สมเจตน์ มั่งมีบุญ",
        balance: 45280.50,
        currency: "THB",
        autoSyncEnabled: true,
        lastSynced: new Date().toISOString()
      },
      {
        id: "scb-123",
        bankName: "Siam Commercial Bank (SCB)",
        bankCode: "SCB",
        accountNo: "xxx-x-x8912-x",
        accountName: "นาย สมเจตน์ มั่งมีบุญ",
        balance: 12500.00,
        currency: "THB",
        autoSyncEnabled: false,
        lastSynced: new Date(Date.now() - 3600000 * 24).toISOString() // 1 day ago
      }
    ]
  });
});

app.post("/api/bank/sync/:id", (req, res) => {
  const accountId = req.params.id;
  
  // Return some newly streamed/synced transactions to match bank accounts
  const mockTransactions = [
    {
      id: "tx-bank-901",
      date: new Date().toISOString().split("T")[0],
      amount: 450.00,
      type: "expense",
      category: "อาหารและเครื่องดื่ม",
      description: "โอนออก SCB EASY - ร้านก๋วยเตี๋ยว แซ่บเว่อร์",
      rawDetails: "FTX-SCB-2026-9921",
      walletName: accountId === "kbank-099" ? "บัญชี KBank" : "บัญชี SCB"
    },
    {
      id: "tx-bank-902",
      date: new Date(Date.now() - 3600000 * 2).toISOString().split("T")[0],
      amount: 15000.00,
      type: "income",
      category: "อื่นๆ",
      description: "โอนเข้า - MONTHLY SALARY",
      rawDetails: "PAYROLL DEPOSIT",
      walletName: accountId === "kbank-099" ? "บัญชี KBank" : "บัญชี SCB"
    }
  ];

  res.json({
    success: true,
    accountId,
    syncedTransactions: mockTransactions,
    updatedBalance: accountId === "kbank-099" ? 60280.50 : 27500.00,
    syncTimestamp: new Date().toISOString()
  });
});

// Vite Middleware integration for production/dev serving
async function startServer() {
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
    console.log(`Server is running at http://0.0.0.0:${PORT} (Bound to internal network)`);
  });
}

startServer();
