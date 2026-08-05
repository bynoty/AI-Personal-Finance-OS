# 01_Requirements.md - System Requirements Document

## 1. ภาพรวมระบบ (System Overview)
**AI Personal Finance OS** คือระบบบริหารจัดการการเงินส่วนบุคคลอัจฉริยะแบบครบวงจร ที่ผสานพลังของ **Google Gemini AI** ร่วมกับ **Google Apps Script (GAS)** และ **LINE Messaging API** เพื่ออำนวยความสะดวกในการบันทึกรายรับ-รายจ่ายผ่านการสแกนสลิปใบเสร็จ (Receipt OCR) และการพิมพ์ข้อความแบบเป็นธรรมชาติ (Quick Text Entry)

---

## 2. ข้อกำหนดทางฟังก์ชัน (Functional Requirements)

### 2.1 หน้าภาพรวมการเงิน (Dashboard & Analytics)
- **สรุปยอดการเงินรวม**: แสดงยอดรายรับรวม, รายจ่ายรวม, และยอดเงินคงเหลือสุทธิ (Net Balance)
- **จำแนกตามกระเป๋าเงิน (Wallets)**: แสดงยอดเงินคงเหลือแยกตามบัญชีธนาคาร/กระเป๋าเงินสด
- **แผนภูมิวิเคราะห์ข้อมูล (Visual Charts)**:
  - แผนภูมิวงกลม (Pie Chart) แสดงสัดส่วนค่าใช้จ่ายตามหมวดหมู่ (Categories)
  - แผนภูมิเส้น/แท่ง (Trend Charts) แสดงแนวโน้มรายรับ-รายจ่ายตามช่วงเวลา
- **รายการล่าสุด (Recent Transactions)**: แสดงรายการบันทึกล่าสุดพร้อมสถานะการแนบใบเสร็จ

### 2.2 ระบบสแกนใบเสร็จด้วย AI (Receipt OCR View)
- **อัปโหลดรูปภาพ**: รองรับการอัปโหลดไฟล์รูปภาพใบเสร็จ/สลิปโอนเงิน (JPEG, PNG, WebP)
- **AI Vision Extraction**: ใช้ Gemini AI สกัดข้อมูลจากภาพอัตโนมัติ ได้แก่:
  - ชื่อร้านค้า (Merchant Name) และสาขา (Branch)
  - วันที่และเวลาที่ทำรายการ (Date & Time)
  - ยอดเงินรวม (Total Amount) และหมวดหมู่ (Category)
  - กระเป๋าเงิน/บัญชีที่ใช้ (Wallet) และช่องทางชำระเงิน (Payment Method)
  - รายการสินค้าย่อยในสลิป (Line Items: ชื่อสินค้า, จำนวน, ราคาต่อหน่วย)
- **ระบบตรวจสอบก่อนบันทึก (Review & Confirm)**: แสดงพรีวิวข้อมูลที่ AI สกัดได้ พร้อมปุ่มปรับแก้ไขก่อนบันทึกลงระบบ

### 2.3 ระบบวิเคราะห์ข้อความอัจฉริยะ (Quick Entry View)
- **Natural Language Parsing**: ป้อนข้อความแบบอิสระ ภาษาไทย หรือ ภาษาอังกฤษ เช่น:
  > `"ซื้อของเซเว่น 150 บาท จ่ายด้วย K-Bank และได้เงินคืนจากเพื่อน 200 บาท เข้า Cash"`
- **Multi-Transaction Extraction**: AI สามารถแยกข้อความออกเป็นหลายรายการรายรับ-รายจ่ายพร้อมกันได้ในครั้งเดียว
- **Auto Classification**: จัดหมวดหมู่ เลือกกระเป๋าเงิน และใส่วันที่ให้อัตโนมัติ

### 2.4 ระบบบันทึกและแก้ไขข้อมูลด้วยตนเอง (Manual Entry & Transaction Management)
- **Manual Form**: ฟอร์มกรอกข้อมูลรายรับ-รายจ่ายแบบละเอียด (ประเภท, ยอดเงิน, ร้านค้า, หมวดหมู่, บัญชี, วิธีชำระเงิน, หมายเหตุ)
- **Edit & Delete Modal**: รองรับการแก้ไขรายการเดิมและการลบรายการพร้อมข้อความยืนยัน
- **Receipt Detail Modal**: สามารถคลิกดูรูปสลิปใบเสร็จเดิมและตารางรายการสินค้าแต่ละชิ้นที่เคยสแกนไว้

### 2.5 ระบบค้นหาและกรองข้อมูลแบบ Real-time (Transactions View)
- **Real-time Instant Search**: กรองข้อมูลทันทีที่พิมพ์ข้อความในช่องค้นหา โดยไม่ต้องกดปุ่มค้นหา
- **Multi-field Search Spectrum**: ค้นหาครอบคลุมทุกมิติ ได้แก่:
  - ชื่อร้านค้า (Merchant), สาขา (Branch), รายละเอียด (Description), หมายเหตุ (Remark)
  - หมวดหมู่ (Category), บัญชี (Wallet), ช่องทางชำระเงิน (Payment Method)
  - ยอดเงิน (Amount), วันที่ (Date YYYY-MM-DD)
  - รายการสินค้าย่อยในใบเสร็จ (Receipt Line Items)
- **Advanced Filters**: กรองตามประเภท (Income/Expense), ช่วงวันที่ (Date Range), และช่วงจำนวนเงิน (Min/Max Amount)

### 2.6 ระบบจัดการข้อมูลหลัก (Master Data Management)
- **Categories**: เพิ่ม/ลบ/แก้ไข หมวดหมู่รายรับ-รายจ่าย พร้อมเลือกไอคอนและสีประจำหมวดหมู่
- **Wallets**: เพิ่ม/ลบ/แก้ไข บัญชีธนาคาร และกระเป๋าเงิน
- **Payment Methods**: จัดการช่องทางการชำระเงิน (เงินสด, บัตรเครดิต, สแกน QR, โอนเงิน)

### 2.7 ระบบเชื่อมต่อ Google Apps Script & LINE Official Account
- **GAS Code Generator**: หน้าจำลองและสร้างโค้ด Google Apps Script อัตโนมัติสำหรับการนำไปแปะใน Google Sheets
- **LINE Webhook Integration**:
  - ส่งข้อความบอกเล่ารายจ่ายเข้า LINE Bot เพื่อบันทึกลง Google Sheets
  - ส่งรูปภาพสลิปใบเสร็จเข้า LINE Bot เพื่อให้ Gemini AI ทำ OCR สแกนและบันทึกลง Sheet
  - ตอบกลับด้วย LINE Flex Message สรุปรายการบันทึกอย่างสวยงาม

### 2.8 ระบบตั้งค่าและจัดการข้อมูล (Settings & Export)
- **API Key Management**: กำหนด Gemini API Key ผ่านระบบ Server-side process.env
- **Data Export & Import**: ส่งออกข้อมูลเป็นไฟล์ JSON หรือ CSV และนำเข้าข้อมูลสำรอง
- **Reset to Initial State**: คืนค่าข้อมูลตัวอย่างเริ่มต้นสำหรับทดสอบระบบ

---

## 3. ข้อกำหนดทางเทคนิคและประสิทธิภาพ (Non-Functional Requirements)

### 3.1 ด้านความปลอดภัย (Security & Privacy)
- **Server-side API Proxy**: ป้องกันการรั่วไหลของ Gemini API Key โดยการส่งคำขอผ่าน Backend `/api/ocr` และ `/api/quick-parse`
- **No Sensitive Data Logging**: ไม่มีการบันทึก API Key หรือรูปภาพใบเสร็จไว้ใน public repository

### 3.2 ด้านประสิทธิภาพและการตอบสนอง (Performance & UX)
- **Real-time Filter Efficiency**: ใช้ `useMemo` ในการประมวลผลการค้นหาข้อมูลรายการการเงิน เพื่อให้การค้นหาลื่นไหลแม้มียอดรายการจำนวนมาก
- **Fast Build & Bundling**: ใช้ Vite ร่วมกับ `esbuild` ในการบันเดิลเซิร์ฟเวอร์ Express ทำให้ Cold Start และการรันคอนเทนเนอร์มีประสิทธิภาพสูงสุด

### 3.3 ด้านการรองรับอุปกรณ์ (Responsive Design)
- **Mobile-First Accessibility**: ออกแบบด้วย Tailwind CSS รองรับการใช้งานทั้งบน สมาร์ทโฟน (Touch-friendly 44px+ targets), แท็บเล็ต และหน้าจอเดสก์ท็อปขนาดใหญ่ (Fluid max-w-7xl)
