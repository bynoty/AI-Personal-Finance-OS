# 02_Architecture.md - System Architecture Document

## 1. ภาพรวมสถาปัตยกรรมระบบ (System Architecture Overview)

ระบบ **AI Personal Finance OS** ถูกออกแบบตามสถาปัตยกรรม **Full-Stack Single Page Application (SPA) + Server-Side API Proxy Layer** ร่วมกับ **External Integration Pipeline (Google Apps Script & LINE Messaging API)**

```
+-----------------------------------------------------------------------------------+
|                                 CLIENT LAYER                                      |
|  +-----------------------------------------------------------------------------+  |
|  |                    React 19 + TypeScript + Vite SPA                         |  |
|  |  [Dashboard] [Receipt OCR] [Quick Entry] [Transactions] [Master Data] [GAS] |  |
|  +-----------------------------------------------------------------------------+  |
+----------------------------------------+------------------------------------------+
                                         |
                                         | HTTP / REST API (Port 3000)
                                         v
+-----------------------------------------------------------------------------------+
|                                 SERVER LAYER                                      |
|  +-----------------------------------------------------------------------------+  |
|  |                 Node.js + Express.js Server (server.ts)                     |  |
|  |  - Express Router & Static Asset Server (Vite Middleware in Dev / dist in Prod)|  |
|  |  - Server-Side Gemini API Proxy endpoints (/api/ocr, /api/quick-parse)      |  |
|  +--------------------------------------+--------------------------------------+  |
+-----------------------------------------|-----------------------------------------+
                                          |
                                          | @google/genai SDK (GEMINI_API_KEY)
                                          v
+-----------------------------------------------------------------------------------+
|                               AI ENGINE LAYER                                     |
|  +-----------------------------------------------------------------------------+  |
|  |                    Google Gemini AI (gemini-3.1-flash-lite)                 |  |
|  |  - Vision Multimodal OCR Processing & Text Parsing                          |  |
|  +-----------------------------------------------------------------------------+  |
+-----------------------------------------------------------------------------------+

+-----------------------------------------------------------------------------------+
|                         EXTERNAL INTEGRATION LAYER                                |
|  +---------------------------+                +---------------------------------+  |
|  |  LINE Official Account    | ---> Webhook ->|  Google Apps Script (GAS)       |  |
|  |  (User sends Text/Image)  |                |  - Gemini 3.1-flash-lite API    |  |
|  +---------------------------+                |  - Google Sheets Storage        |  |
|                                               +---------------------------------+  |
+-----------------------------------------------------------------------------------+
```

---

## 2. โครงสร้างเทคโนโลยี (Technology Stack)

| ส่วนประกอบ (Component) | เทคโนโลยีที่ใช้ (Technology Used) | คำอธิบาย (Description) |
|---|---|---|
| **Frontend Framework** | React 19 + TypeScript | UI Component Architecture |
| **Build Tool & Bundler** | Vite 6 + esbuild | Dev server & Production ESM/CJS compilation |
| **Styling Framework** | Tailwind CSS 4 | Utility-first responsive styling |
| **Icons & Animation** | Lucide React + Motion | Vector icons and fluid UI layout transitions |
| **Backend Runtime** | Node.js + Express 4 (`tsx`) | Full-stack API proxy and static asset serving |
| **AI SDK** | `@google/genai` (v2.4.0) | Official Google GenAI SDK |
| **AI Model** | `gemini-3.1-flash-lite` | Ultra-fast multimodal model for OCR & parsing |
| **External Backend** | Google Apps Script (GAS) | Serverless webhook handler for LINE Bot |
| **External Database** | Google Sheets | Persistent Cloud Spreadsheet database via GAS |

---

## 3. โครงสร้างไดเรกทอรีโครงการ (Project Directory Structure)

```
.
├── 01_Requirements.md           # เอกสารข้อกำหนดระบบ (System Requirements)
├── 02_Architecture.md           # เอกสารสถาปัตยกรรมระบบ (Architecture Specifications)
├── 03_Implementation_Plan.md    # เอกสารแผนการพัฒนาและการติดตั้ง (Implementation Plan)
├── Changelog.md                 # บันทึกประวัติการปรับปรุงระบบ (Project Changelog)
├── metadata.json                # ข้อมูล Metadata ของแอปพลิเคชัน AI Studio
├── package.json                 # สคริปต์และการจัดการ Dependencies
├── server.ts                    # Entry point ของ Express.js Backend Server & API Routes
├── vite.config.ts               # การตั้งค่า Vite Build
├── index.html                   # Entry point ของ HTML Document
└── src/
    ├── App.tsx                  # Component หลักและการจัดการแท็บเมนู
    ├── main.tsx                 # Client-side React Root Mount
    ├── index.css                # Global CSS (Tailwind Import)
    ├── types.ts                 # TypeScript Interfaces & Data Models
    ├── data/
    │   ├── gasTemplates.ts      # แม่แบบโค้ด Google Apps Script สำหรับ LINE Bot
    │   └── initialData.ts       # ข้อมูลจำลองเริ่มต้น (Categories, Wallets, Transactions)
    └── components/
        ├── DashboardView.tsx        # หน้าแสดงสรุปการเงินและกราฟสถิติ
        ├── ReceiptOcrView.tsx       # หน้าสแกนใบเสร็จด้วย Gemini AI
        ├── QuickEntryView.tsx       # หน้าวิเคราะห์ข้อความอัตโนมัติด้วย AI
        ├── TransactionsView.tsx     # หน้าแสดงและกรองรายการแบบ Real-time
        ├── ManualEntryView.tsx      # หน้าบันทึกรายการด้วยตนเอง
        ├── MasterDataView.tsx       # หน้าจัดการหมวดหมู่และกระเป๋าเงิน
        ├── GasDeploymentView.tsx    # หน้าแนะนำและออกโค้ด GAS Deployment
        ├── SettingsView.tsx         # หน้าตั้งค่าและ Export/Import ข้อมูล
        ├── EditTransactionModal.tsx # Modal แก้ไขรายการการเงิน
        ├── ReceiptModal.tsx         # Modal แสดงรูปใบเสร็จและรายการสินค้า
        ├── Navbar.tsx               # แถบนำทางด้านบน
        └── Sidebar.tsx              # แถบเมนูด้านข้าง
```

---

## 4. โครงสร้างข้อมูล (Data Schema & Models - `src/types.ts`)

```typescript
export interface ReceiptItem {
  item: string;
  qty?: number;
  price?: number;
  amount?: number;
}

export interface Transaction {
  id: string;
  type: 'Income' | 'Expense';
  amount: number;
  merchant: string;
  branch?: string;
  category: string;
  wallet: string;
  paymentMethod: string;
  date: string; // YYYY-MM-DD
  description?: string;
  remark?: string;
  items?: ReceiptItem[];
  receiptUrl?: string;
}

export interface Category {
  id: string;
  name: string;
  type: 'Income' | 'Expense' | 'Both';
  iconName: string;
  color: string;
}

export interface Wallet {
  id: string;
  name: string;
  type: 'Bank' | 'Cash' | 'E-Wallet' | 'CreditCard';
  balance: number;
  accountNumber?: string;
}

export interface PaymentMethod {
  id: string;
  name: string;
}
```

---

## 5. รายละเอียด API Endpoints (`server.ts`)

### 5.1 `POST /api/ocr`
- **คำอธิบาย**: รับรูปภาพใบเสร็จ/สลิปในรูปแบบ Base64 และส่งไปยัง Gemini AI โมเดล `gemini-3.1-flash-lite` เพื่อทำ Multimodal Vision Extraction
- **Request Body**:
  ```json
  {
    "imageBase64": "data:image/jpeg;base64,...",
    "mimeType": "image/jpeg"
  }
  ```
- **Response**:
  ```json
  {
    "merchant": "7-Eleven",
    "branch": "สาขา สุขุมวิท 21",
    "date": "2026-08-05",
    "amount": 185.00,
    "category": "Food & Beverage",
    "wallet": "K-Bank",
    "paymentMethod": "PromptPay",
    "items": [
      { "item": "ขนมปังโฮลวีต", "qty": 1, "price": 35.00 },
      { "item": "นมสด 450ml", "qty": 2, "price": 75.00 }
    ]
  }
  ```

### 5.2 `POST /api/quick-parse`
- **คำอธิบาย**: รับข้อความสั้นภาษาไทย/อังกฤษ แล้วแปลงเป็นโครงสร้างข้อมูล Transaction ด้วย Gemini AI โมเดล `gemini-3.1-flash-lite`
- **Request Body**:
  ```json
  {
    "text": "เติมน้ำมัน ปตท 1000 บาท บัตร KTC"
  }
  ```
- **Response**: JSON Array ของวัตถุ Transaction

---

## 6. สถาปัตยกรรม Google Apps Script & LINE Webhook

ระบบให้บริการแม่แบบสคริปต์อัตโนมัติใน `src/data/gasTemplates.ts` สำหรับนำไปเปิดใช้งานบน Google Apps Script เพื่อทำหน้าที่เป็น Webhook Server:
1. **`doPost(e)`**: รับ HTTP Webhook จาก LINE Messaging API เมื่อมีผู้ใช้ส่งข้อความหรือรูปภาพสลิปเข้ามาใน LINE Bot
2. **`processImageWithGemini(imageBlob, apiKey)`**: ส่งภาพสลิปใบเสร็จจาก LINE ไปประมวลผลผ่าน Gemini REST API (`gemini-3.1-flash-lite`)
3. **`processTextWithGemini(text, apiKey)`**: ส่งข้อความรายจ่ายไปวิเคราะห์โครงสร้างข้อมูลผ่าน Gemini REST API
4. **`replyLineFlex(replyToken, transactionData)`**: สร้างและส่งโครงสร้าง LINE Flex Message ตอบกลับไปยังแชตของผู้ใช้ พร้อมเพิ่มบรรทัดข้อมูลลงใน Google Sheets

---

## 7. คู่มือการปรับใช้ (Deployment Specifications)

### 7.1 การปรับใช้บน Cloud Run / Docker Container
- แอปพลิเคชันมีคำสั่ง `npm run build` ซึ่งจะทำการบันเดิล Client-side SPA ด้วย Vite ไปยังโฟลเดอร์ `dist/` และใช้ `esbuild` บันเดิล `server.ts` ออกมาเป็น `dist/server.cjs`
- คำสั่ง `npm run start` รันด้วย `node dist/server.cjs` โดยเซิร์ฟเวอร์จะเปิดพอร์ต `3000` บนโฮสต์ `0.0.0.0` พร้อมเสิร์ฟ API Routes และ Static Assets

### 7.2 แนวทางการปรับใช้บน Vercel (Vercel Deployment)
หากต้องการนำโปรเจกต์นี้ไปปรับใช้บน **Vercel Platform**:
1. **การปรับใช้แบบ Client-Side SPA + GAS Backend**:
   - สามารถ Deploy โฟลเดอร์ Web App ขึ้น Vercel ในรูปแบบ Vite SPA Static Site ได้ทันที
   - กำหนดค่า Environment Variable `VITE_GEMINI_API_KEY` หรือใช้ระบบส่งคำขอผ่าน Google Apps Script Webhook
2. **การปรับใช้แบบ Vercel Serverless Functions**:
   - แยกโค้ด API Routes ใน `server.ts` ไปไว้ในโฟลเดอร์ `/api/ocr.ts` และ `/api/quick-parse.ts`
   - Vercel จะแปลงไฟล์ในโฟลเดอร์ `/api` เป็น Serverless Functions โดยอัตโนมัติ
