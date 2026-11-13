# 03_Implementation_Plan.md - Implementation & Deployment Roadmap

## 1. ลำดับขั้นตอนการพัฒนา (Implementation Roadmap)

### Phase 1: การวางโครงสร้างพื้นฐานและสถาปัตยกรรม (Core Foundation & Setup)
- [x] จัดทำสถาปัตยกรรม Full-Stack Node.js Express + React 19 + TypeScript + Vite
- [x] กำหนดค่า Tailwind CSS 4 สำหรับจัดสไตล์อินเทอร์เฟซแบบ Responsive
- [x] ออกแบบ Data Types & Models (`src/types.ts`) สำหรับ Transactions, Categories, Wallets, Payment Methods
- [x] สร้างชุดข้อมูลจำลองเริ่มต้น (`src/data/initialData.ts`) สำหรับการทดสอบ UI

### Phase 2: การเชื่อมต่อระบบปัญญาประดิษฐ์ (AI Capabilities Integration)
- [x] ติดตั้งและกำหนดค่า Google GenAI SDK (`@google/genai` v2.4.0)
- [x] พัฒนา Backend API Endpoint `/api/ocr` ใน `server.ts` ด้วยโมเดล `gemini-3.1-flash-lite`
- [x] พัฒนา Backend API Endpoint `/api/quick-parse` ใน `server.ts` สำหรับแปลงข้อความสั้นเป็นรายการบัญชี
- [x] เพิ่มการจัดการข้อผิดพลาด (Error Handling) และซ่อน API Key ไว้ฝั่ง Server-side

### Phase 3: การพัฒนาส่วนติดต่อผู้ใช้ (Frontend Component Modules)
- [x] **DashboardView**: สรุปสถิติการเงิน, การ์ดแสดงยอดคงเหลือแต่ละกระเป๋า และกราฟ Recharts
- [x] **ReceiptOcrView**: ระบบอัปโหลดรูปภาพสลิปใบเสร็จ สแกนด้วย AI และกล่องตรวจสอบข้อมูลย่อย (Line Items)
- [x] **QuickEntryView**: ระบบป้อนข้อความอิสระ แปลงเป็นรายการการเงินหลายรายการพร้อมกัน
- [x] **ManualEntryView**: ฟอร์มกรอกรายการด้วยตนเองแบบครบถ้วน
- [x] **MasterDataView**: หน้าจัดการข้อมูลหลัก (Categories & Wallets) พร้อมสลับไอคอนและสีประจำหมวดหมู่
- [x] **SettingsView**: ระบบจัดการข้อมูล Export / Import และตั้งค่า

### Phase 4: การปรับปรุงประสิทธิภาพการค้นหาแบบ Real-Time (Optimization Phase)
- [x] ปรับปรุง `TransactionsView` ให้รองรับ Real-Time Multi-Field Filter ด้วย `useMemo`
- [x] เพิ่มขอบเขตการค้นหาให้ครอบคลุม: ชื่อร้านค้า, สาขา, รายละเอียด, หมายเหตุ, หมวดหมู่, บัญชี, ช่องทางชำระเงิน, ยอดเงิน, วันที่ และ **รายการสินค้าในใบเสร็จ (Receipt Line Items)**
- [x] เพิ่มระบบตอบสนองต่อ `initialQuery` จากภายนอกด้วย `useEffect`

### Phase 5: ชุดเครื่องมือเชื่อมต่อ Google Apps Script & LINE Official Account
- [x] สร้างตัวสร้างโค้ด GAS อัตโนมัติ (`src/data/gasTemplates.ts`) รองรับ Gemini REST API (`gemini-3.1-flash-lite`)
- [x] ออกแบบระบบ Webhook รับข้อความและสลิปใบเสร็จจาก LINE Bot บันทึกลง Google Sheets
- [x] สร้างรูปแบบการตอบกลับผ่าน LINE Flex Message
- [x] พัฒนาหน้า `GasDeploymentView` พร้อมปุ่ม คัดลอกโค้ด (Copy Code) และคำแนะนำขั้นตอนการติดตั้งบน Google Sheets แบบ step-by-step

### Phase 6: การตรวจสอบคุณภาพและเตรียมความพร้อมในการปรับใช้ (Build & Deployment Readiness)
- [x] ตั้งค่าสคริปต์ `package.json` ให้รองรับการบันเดิลด้วย `esbuild` ออกมาเป็น `dist/server.cjs`
- [x] ทดสอบกระบวนการทำความสะอาด ลินต์ และการคอมไพล์ (`npm run lint` & `compile_applet`)
- [x] ตรวจสอบความพร้อมสำหรับการ Deploy บน Cloud Run Container และ Vercel Platform

### Phase 7: การปรับใช้จริงบน Google Apps Script แบบ Serverless & Hybrid Engine (GAS Cloud Deployment & Web App v2.0)
- [x] **สร้างโปรเจกต์และเชื่อมต่ออัตโนมัติด้วย `clasp`**:
  - สร้าง Google Sheet และ Apps Script ผูกกันอัตโนมัติ (`clasp create --type sheets`)
  - แยกและอัปโหลดโค้ด 11 ไฟล์ลงโฟลเดอร์ `gas/` และ Deploy เป็น Web App
- [x] **แก้ไขปัญหา Timezone และ Date Formatting**:
  - แก้บั๊กวันที่ AI สุ่มปี 2023 โดยแนบ `Current Date` เข้าไปใน Prompt ของ Gemini
  - แก้บั๊กเวลาบนเว็บเพี้ยน 6 ชม. 42 น. จาก Google Sheet 1899 Epoch โดยเปลี่ยนมาใช้ `getDisplayValues()`
- [x] **พัฒนาระบบ Hybrid Parser (Zero-AI Fast Rules + AI Fallback)**:
  - รองรับข้อความสั้นคั่นด้วยจุลภาค เช่น `กาแฟ 65, Taxi 150` หรือขึ้นบรรทัดใหม่
  - ให้ GAS ประมวลผลด้วย Regex และจัดหมวดหมู่อัตโนมัติ (100% ฟรี, ไม่เสียเครดิต AI, ตอบกลับทันที)
  - สลับไปเรียก Gemini 3.1 Flash-Lite อัตโนมัติเมื่อส่งรูปสลิปหรือข้อความธรรมชาติยาวๆ
- [x] **พัฒนาหน้า Live Web App v2.0 ครบวงจร (`gas/dashboard.html`)**:
  - ฟอร์มบันทึกด่วน: ปุ่ม `+ เพิ่มรายจ่าย` และ `+ เพิ่มรายรับ` พร้อม Modal Form
  - ระบบจัดการรายการ: ปุ่ม `✏️ แก้ไข` และ `🗑️ ลบ` ซิงก์ตรงกับ Google Sheets
  - ระบบสแกนสลิปบนเว็บ: อัปโหลดรูปภาพผ่านหน้าเว็บและสแกนด้วย Gemini OCR
  - ระบบเปิดดูสินค้าในใบเสร็จ: ปุ่ม `📦 สินค้า` ดึงข้อมูลจากแท็บ `ReceiptItems`
  - กราฟสรุปค่าใช้จ่าย: กราฟโดนัท (Donut Chart) ด้วย Chart.js พร้อมแถบ % สัดส่วน
  - แถบงบประมาณ (Monthly Budget): ตั้งเป้าหมายงบและแสดง % การใช้เงิน
  - กรองตามช่วงเวลา: ปุ่มลัด วันนี้, สัปดาห์นี้, เดือนนี้ และระบุช่วงวันที่เอง
  - ส่งออกข้อมูล: ปุ่มดาวน์โหลดไฟล์ `transactions.csv` (UTF-8 BOM รองรับภาษาไทยใน Excel)

---

## 2. ข้อมูลโปรเจกต์ที่ Deploy ใช้งานจริง (Active Live Deployments)
- **Google Sheet URL:** https://drive.google.com/open?id=1UeERInrj-1DBmeZmm6V2sRuEEo6kFe-xQR1L9dzNxiY
- **Google Apps Script Editor:** https://script.google.com/d/1XyAAGJDyWCm3YVTFw0sq9UsYZwWTTVi6LgYVKR92Vy7Ze-FPbjEuBESz/edit
- **Live Web App URL (Active @8):** https://script.google.com/macros/s/AKfycbyiTW6LVd3XSsYH6N6JXruDl1s7N7FH0kmxxqacV3sJtwWUWiTgGUOAj7iUqzV0JLyr/exec
- **โฟลเดอร์ซอร์สโค้ด GAS บนเครื่อง:** `gas/` (สามารถสั่ง `clasp push -f` และ `clasp deploy` ได้โดยตรง)

---

## 3. ขั้นตอนการนำไปติดตั้งใช้งาน (Deployment Instructions)

### 2.1 การรันบนสภาพแวดล้อม Development (Local / Cloud Container)
1. **กำหนดค่า Environment Variable**:
   สร้างไฟล์ `.env` ที่ root directory:
   ```env
   GEMINI_API_KEY=your_actual_gemini_api_key
   PORT=3000
   ```
2. **ติดตั้ง Dependencies**:
   ```bash
   npm install
   ```
3. **เริ่ม Dev Server**:
   ```bash
   npm run dev
   ```
   เปิดเบราว์เซอร์เข้าใช้งานได้ที่ `http://localhost:3000`

### 2.2 การสร้าง Production Build และรันบน Container (Cloud Run / Docker)
1. **สั่ง Build โครงสร้างทั้งหมด**:
   ```bash
   npm run build
   ```
   *สคริปต์จะสร้างไฟล์ Web Client ใน `dist/` และบันเดิล CJS Server ใน `dist/server.cjs`*

2. **ทดสอบรัน Production Server**:
   ```bash
   npm run start
   ```

### 2.3 การปรับใช้บน Vercel (Vercel Deployment Guide)
หากต้องการนำแอปพลิเคชันไปตั้งค่าบน Vercel:
1. Push โค้ดขึ้น GitHub / GitLab Repository
2. นำเข้า Repository ในหน้าแดชบอร์ด Vercel
3. เลือก Framework Preset: **Vite**
4. กำหนดค่า Build Command: `npm run build`
5. เพิ่ม Environment Variable ใน Vercel Dashboard:
   - `GEMINI_API_KEY`: API Key สำหรับ Gemini AI
6. กด **Deploy** เพื่อเปิดใช้งานแอปพลิเคชัน

---

## 4. ขั้นตอนการตั้งค่า LINE Bot + Google Apps Script (LINE Integration Step-by-Step)
1. ไปที่ **Google Sheets** -> เมนู **Extensions** -> **Apps Script**
2. คัดลอกโค้ดสคริปต์จากหน้า **GAS Suite** ในแอปพลิเคชันไปวางในช่องบรรณาธิการ Apps Script
3. ระบุค่า `GEMINI_API_KEY` และ `LINE_CHANNEL_ACCESS_TOKEN` ในส่วนหัวของสคริปต์
4. กด **Deploy** -> **New deployment** -> เลือกประเภท **Web app**
   - Execute as: **Me**
   - Who has access: **Anyone**
5. คัดลอก URL Web App ที่ได้ ไปแปะในหน้า **LINE Developers Console** -> **Webhook URL** แล้วกดเปิดการใช้งาน Webhook
