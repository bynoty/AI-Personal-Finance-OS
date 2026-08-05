# Changelog - AI Personal Finance OS

รายการบันทึกการเปลี่ยนแปลงและอัปเดตรูปแบบระบบการทำงานของ **AI Personal Finance OS**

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
