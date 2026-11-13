# Changelog - AI Personal Finance OS

รายการบันทึกการเปลี่ยนแปลงและอัปเดตรูปแบบระบบการทำงานของ **AI Personal Finance OS**

---

## [2.0.0] - 2026-11-13
### 🚀 Added
- **Serverless Google Apps Script Cloud Deployment**:
  - สร้างและเชื่อมต่อโปรเจกต์ Google Sheets และ Google Apps Script ใหม่อัตโนมัติด้วย `clasp`
  - นำชุดโค้ด 11 ไฟล์ลงโฟลเดอร์ `gas/` พร้อมระบบจัดการ Build และ Sync กับ `src/data/gasTemplates.ts`
  - บันทึกการ Deploy Web App เป็นเวอร์ชันเสถียรล่าสุด (@8)
- **Zero-AI Hybrid Text Parser Engine**:
  - พัฒนาระบบ Hybrid Parser ตรวจจับข้อความสั้น (คั่นด้วยจุลภาค เช่น `กาแฟ 65, Taxi 150` หรือขึ้นบรรทัดใหม่)
  - ประมวลผลด้วย Regex และจับคู่หมวดหมู่ภาษาไทย-อังกฤษบน GAS โดยตรง (0 AI Quota, ตอบกลับทันที, ประหยัดเครดิต 100%)
  - สลับไปเรียก Gemini 3.1 Flash-Lite AI เฉพาะกรณีส่งรูปสลิปใบเสร็จ หรือข้อความภาษาพูดธรรมชาติยาวๆ
- **Full-Featured Live Web App Dashboard v2.0 (`gas/dashboard.html`)**:
  - **Quick Entry Modals**: ปุ่ม `+ เพิ่มรายจ่าย` (Expense) และ `+ เพิ่มรายรับ` (Income) บันทึกลงชีตทันที
  - **Transaction Management**: ปุ่ม `✏️ แก้ไข` และ `🗑️ ลบ` รายการ พร้อม Modal ยืนยัน ซิงก์ตรงกับ Google Sheets
  - **Web Slip OCR Uploader**: ระบบเลือกรูปภาพสลิปบนเว็บเพื่อสแกนด้วย Gemini OCR และพรีวิวข้อมูลก่อนบันทึก
  - **Receipt Line Items Viewer**: ปุ่ม `📦 สินค้า` เปิดดูรายการสินค้าแต่ละชิ้นจากแท็บ `ReceiptItems`
  - **Expense Analytics Chart**: กราฟโดนัท (Donut Chart) ด้วย Chart.js แสดงสัดส่วนรายจ่ายตามหมวดหมู่
  - **Monthly Budget & Wallets**: แถบวัดเป้าหมายงบประมาณประจำเดือน และสรุปยอดเงินแยกตามกระเป๋า
  - **Time Presets & Custom Range**: ตัวกรอง วันนี้, สัปดาห์นี้, เดือนนี้ และช่วงวันที่ระบุเอง
  - **CSV Export**: ปุ่มส่งออกข้อมูลตารางเป็นไฟล์ CSV (UTF-8 with BOM รองรับภาษาไทยใน Microsoft Excel)

### 🐛 Fixed
- **AI Date Hallucination**: ส่งวันที่ปัจจุบัน (`Current Date`) เข้าไปใน Prompt ของ Gemini แก้ปัญหา AI สุ่มปี 2023
- **Google Sheet 1899 Epoch Timezone Skew**: เปลี่ยนคำสั่งดึงข้อมูลจาก `getValues()` เป็น `getDisplayValues()` แก้ปัญหาเวลาบนหน้าเว็บเพี้ยน 6 ชั่วโมง 42 นาที
- **Duplicate ReplyToken Bug**: ปรับปรุง `line.gs` ให้เรียก `replyLineMessage` ครั้งเดียว ป้องกัน Error `Invalid reply token`

---

## [1.2.0] - 2026-08-05
### 🚀 Added
- **Real-Time Multi-Field Filter in TransactionsView**:
  - เพิ่มการกรองรายการการเงินแบบเรียลไทม์ทันทีขณะพิมพ์ข้อความ (Instant Search)
  - ขยายขอบเขตการค้นหาให้รองรับ: ชื่อร้านค้า (Merchant), สาขา (Branch), รายละเอียด (Description), หมายเหตุ (Remark), หมวดหมู่ (Category), บัญชี (Wallet), ช่องทางชำระเงิน (Payment Method), ยอดเงิน (Amount), วันที่ (Date), และ **รายการสินค้าย่อยในใบเสร็จ (Receipt Line Items)**
  - เพิ่มประสิทธิภาพด้วย React `useMemo` เพื่อป้องกันการ Re-render โดยไม่จำเป็น
  - เพิ่ม `useEffect` ซิงค์คีย์เวิร์ดการค้นหาจากภายนอก (`initialQuery`)
- **System Documentation Suite**:
  - จัดทำไฟล์เอกสารโครงการครบถ้วนตามข้อกำหนด:
    - `01_Requirements.md` : ข้อกำหนดทางฟังก์ชันและเทคนิค
    - `02_Architecture.md` : สถาปัตยกรรมระบบ โครงสร้างไฟล์ API Schema และแม่แบบข้อมูล
    - `03_Implementation_Plan.md` : แผนการพัฒนา และคู่มือการปรับใช้บน Container / Vercel / Google Apps Script
    - `Changelog.md` : บันทึกประวัติการพัฒนาและการเปลี่ยนแปลงระบบ

### 🔄 Changed
- **Gemini AI Model Upgrade**:
  - ปรับเปลี่ยนโมเดล Gemini AI จาก `gemini-3.6-flash` มาเป็น `gemini-3.1-flash-lite` สำหรับฟังก์ชัน Backend OCR (`/api/ocr`) และ Quick Text Parse (`/api/quick-parse`) เพื่อเพิ่มความรวดเร็ว ประสิทธิภาพการประมวลผลสลิปใบเสร็จ และลดอัตราความหน่วง (Latency)
  - อัปเดตแม่แบบสคริปต์ Google Apps Script (`src/data/gasTemplates.ts`) ให้ใช้โมเดล `gemini-3.1-flash-lite` ในการประมวลผลภาพและข้อความจาก LINE Official Account

---

## [1.1.0] - 2026-08-02
### 🚀 Added
- **Google Apps Script & LINE Messaging API Suite**:
  - เพิ่มหน้า `GasDeploymentView` สำหรับสร้างโค้ด GAS อัตโนมัติพร้อมแนะนำวิธีเชื่อมต่อกับ Google Sheets และ LINE Official Account
  - รองรับการส่งข้อความสั้นหรือรูปสลิปใบเสร็จเข้า LINE Bot แล้วบันทึกลง Google Sheets พร้อมส่ง LINE Flex Message ตอบกลับ
- **Receipt Line Item Breakdown**:
  - รองรับการสกัดสินค้ารายการย่อย (Line Items) จากใบเสร็จ และแสดงผลในรูปแบบ Modal ตารางรายละเอียด

### 🔄 Changed
- **AI Model Update**: อัปเดตโมเดลจาก `gemini-2.5-flash` เป็น `gemini-3.6-flash` แก้ไขปัญหาโมเดลเดิมเลิกให้บริการ (404 Not Found)

---

## [1.0.0] - 2026-08-01
### 🚀 Added
- **Initial Release of AI Personal Finance OS**:
  - พัฒนาโครงสร้างแอปพลิเคชัน Full-Stack Node.js Express + React 19 + TypeScript + Vite + Tailwind CSS
  - หน้าแดชบอร์ด (Dashboard) สรุปภาพรวมรายรับ-รายจ่าย ยอดคงเหลือตามบัญชี และกราฟ Recharts
  - ระบบสแกนสลิปใบเสร็จด้วย AI (Receipt OCR View) ผ่าน Gemini Vision API
  - ระบบบันทึกรายจ่ายด้วยข้อความภาษาธรรมชาติ (Quick Entry View)
  - ระบบบันทึกรายการด้วยตนเอง (Manual Entry View)
  - ระบบจัดการหมวดหมู่และกระเป๋าเงิน (Master Data View)
  - ระบบตั้งค่าและ Export / Import ข้อมูลการเงิน (Settings View)
