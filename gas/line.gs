/**
 * LINE Official Account Webhook Handler
 */

function handleLineEvent(event) {
  const replyToken = event.replyToken;
  const config = getConfig();

  if (event.type === 'message') {
    const msgType = event.message.type;

    if (msgType === 'image') {
      const messageId = event.message.id;
      const imageBlob = fetchLineContentBlob(messageId, config.LINE_CHANNEL_ACCESS_TOKEN);
      
      const folder = getOrCreateDriveFolder();
      const file = folder.createFile(imageBlob.setName('Receipt_' + new Date().getTime() + '.jpg'));
      const imageUrl = file.getUrl();

      const receiptData = extractReceiptWithGemini(imageBlob, config.GEMINI_API_KEY);
      
      if (receiptData && receiptData.total) {
        const isDup = isDuplicateReceipt(receiptData.merchant, receiptData.date, receiptData.time, receiptData.total);
        if (isDup) {
          replyLineMessage(replyToken, '⚠️ Duplicate receipt detected! Transaction already recorded for ' + receiptData.merchant + ' (' + receiptData.total + ' ' + config.CURRENCY + ')');
          return;
        }

        receiptData.attachmentUrl = imageUrl;
        saveTransactionToSheet(receiptData);
        
        var replyMsg = '✅ Receipt Recorded!\n' +
          '🏪 Merchant: ' + (receiptData.merchant || 'N/A') + '\n' +
          '📅 Date: ' + (receiptData.date || 'Today') + '\n' +
          '💰 Total: ' + (receiptData.total || 0) + ' ' + config.CURRENCY + '\n' +
          '🏷️ Category: ' + (receiptData.category || 'Food');
        
        if (receiptData.items && receiptData.items.length) {
          replyMsg += '\n📦 Items: ' + receiptData.items.length + ' item(s)';
        }

        replyLineMessage(replyToken, replyMsg);
      } else {
        replyLineMessage(replyToken, '❌ อ่านยอดเงินในสลิปภาพนี้ไม่ชัดเจน\n💡 แนะนำ: ถ่ายภาพให้เห็นตัวเลขยอดเงินชัดเจน หรือพิมพ์บันทึกง่ายๆ เช่น "FamilyMart 30" ครับ');
      }

    } else if (msgType === 'text') {
      const text = event.message.text.trim();
      const lower = text.toLowerCase();

      // Command 1: Open Live Dashboard & Sheet Link (supports 'link', 'dashboard', 'daseboard', 'แดชบอร์ด', etc.)
      const isDashboardCmd = [
        'link', 'links', 'dashboard', 'daseboard', 'dase', 'dash', 'board',
        'แดชบอร์ด', 'เดชบอร์ด', 'แดช', 'เดช', 'เว็บ', 'ดูเว็บ', 'สรุป', 'รายงาน'
      ].indexOf(lower) !== -1 ||
      lower.indexOf('dashboard') !== -1 ||
      lower.indexOf('daseboard') !== -1 ||
      lower.indexOf('แดชบอร์ด') !== -1 ||
      lower.indexOf('เดชบอร์ด') !== -1;

      if (isDashboardCmd) {
        const webAppUrl = 'https://script.google.com/macros/s/AKfycbyiTW6LVd3XSsYH6N6JXruDl1s7N7FH0kmxxqacV3sJtwWUWiTgGUOAj7iUqzV0JLyr/exec';
        const sheetUrl = 'https://docs.google.com/spreadsheets/d/' + config.SPREADSHEET_ID + '/edit';
        const linkMsg = '📊 AI Personal Finance OS\n\n' +
          '🌐 เปิดดู Live Dashboard:\n' + webAppUrl + '\n\n' +
          '📑 เปิดดู Google Sheet:\n' + sheetUrl + '\n\n' +
          '💡 เคล็ดลับ: แตะลิงก์เพื่อดูกราฟ รายจ่าย และงบประมาณแบบเรียลไทม์ได้เลยครับ!';
        replyLineMessage(replyToken, linkMsg);
        return;
      }

      // Command 2: Help & Greetings (Prevents recording 0 amount into sheet)
      if (['help', 'วิธีใช้', 'เมนู', 'menu', 'คำสั่ง', 'ทดสอบ', 'test', 'สวัสดี', 'hello', 'hi'].indexOf(lower) !== -1) {
        const helpMsg = '👋 สวัสดีครับ! ผมคือ AI บอทผู้ช่วยบันทึกการเงินของคุณ\n\n' +
          '📌 ตัวอย่างวิธีบันทึกง่ายๆ:\n' +
          '1. บันทึกรายจ่าย: "กาแฟ 65" หรือ "Taxi 150"\n' +
          '2. บันทึกหลายรายการ: "เติมเงิน 30, ข้าว 60"\n' +
          '3. บันทึกรายรับ: "+เงินเดือน 50000" หรือ "ขายของ 1200"\n' +
          '4. สแกนสลิป/ใบเสร็จ: ถ่ายรูปส่งมาได้เลย บอทจะดึงยอดรวมให้อัตโนมัติ\n' +
          '5. เปิดดู Dashboard: พิมพ์ "link" หรือ "dashboard" ครับ!';
        replyLineMessage(replyToken, helpMsg);
        return;
      }

      const parsed = parseQuickEntryHybrid(text, config.GEMINI_API_KEY);
      
      // Filter out invalid items (must have positive amount)
      var validItems = [];
      if (parsed && parsed.length) {
        for (var k = 0; k < parsed.length; k++) {
          if (parsed[k] && parsed[k].amount && parsed[k].amount > 0) {
            validItems.push(parsed[k]);
          }
        }
      }

      if (validItems.length > 0) {
        var replyText = '✅ Recorded ' + validItems.length + ' transaction(s):\n';
        var today = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyy-MM-dd');
        for (var i = 0; i < validItems.length; i++) {
          var item = validItems[i];
          if (!item.date || item.date === 'null') {
            item.date = today;
          }
          if (!item.merchant) {
            item.merchant = item.description || item.item || 'Expense';
          }
          if (!item.description) {
            item.description = item.merchant;
          }
          saveTransactionToSheet(item);
          replyText += '• ' + item.merchant + ' (' + (item.category || 'General') + '): ' + item.amount + ' ' + config.CURRENCY + '\n';
        }
        replyLineMessage(replyToken, replyText);
      } else {
        replyLineMessage(replyToken, '💡 พิมพ์บันทึกง่ายๆ เช่น: "กาแฟ 65, Taxi 150" หรือพิมพ์ "link" เพื่อเปิดแดชบอร์ดครับ');
      }
    }
  }
}

function fetchLineContentBlob(messageId, accessToken) {
  const url = 'https://api-data.line.me/v2/bot/message/' + messageId + '/content';
  const response = UrlFetchApp.fetch(url, {
    headers: { 'Authorization': 'Bearer ' + accessToken },
    muteHttpExceptions: true
  });
  const blob = response.getBlob();
  blob.setContentType('image/jpeg');
  return blob;
}

function replyLineMessage(replyToken, text) {
  const config = getConfig();
  if (!config.LINE_CHANNEL_ACCESS_TOKEN || !replyToken) return;

  const url = 'https://api.line.me/v2/bot/message/reply';
  const payload = {
    replyToken: replyToken,
    messages: [{ type: 'text', text: text }]
  };

  try {
    UrlFetchApp.fetch(url, {
      method: 'post',
      contentType: 'application/json',
      headers: { 'Authorization': 'Bearer ' + config.LINE_CHANNEL_ACCESS_TOKEN },
      payload: JSON.stringify(payload),
      muteHttpExceptions: true
    });
  } catch (err) {
    Logger.log('replyLineMessage error: ' + err.toString());
  }
}

function validateLineSignature(body, signature) {
  const config = getConfig();
  if (!config.LINE_CHANNEL_SECRET) return true;
  const hmac = Utilities.computeHmacSha256Signature(body, config.LINE_CHANNEL_SECRET);
  const calculated = Utilities.base64Encode(hmac);
  return calculated === signature;
}