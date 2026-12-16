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
          replyLineMessage(replyToken, '⚠️ ตรวจพบใบเสร็จซ้ำ! รายการนี้ถูกบันทึกไปแล้ว: ' + receiptData.merchant + ' (' + formatMoneyAmount(receiptData.total, receiptData.currency) + ')');
          return;
        }

        receiptData.attachmentUrl = imageUrl;
        receiptData.account = config.DEFAULT_ACCOUNT || 'Personal';
        if (receiptData.account.toLowerCase() === 'company' && receiptData.type !== 'Income') {
          receiptData.claimStatus = 'Pending';
        }
        saveTransactionToSheet(receiptData);
        
        try {
          const flexMsg = buildReceiptFlex(receiptData, config);
          replyLineMessage(replyToken, flexMsg);
        } catch (fErr) {
          var replyMsg = '✅ Receipt Recorded!\n' +
            '🏪 Merchant: ' + (receiptData.merchant || 'N/A') + '\n' +
            '📅 Date: ' + (receiptData.date || 'Today') + '\n' +
            '💰 Total: ' + formatMoneyAmount(receiptData.total || 0, receiptData.currency) + '\n' +
            '🏷️ Category: ' + (receiptData.category || 'Food');
          
          if (receiptData.items && receiptData.items.length) {
            replyMsg += '\n📦 Items: ' + receiptData.items.length + ' item(s)';
          }

          replyLineMessage(replyToken, replyMsg);
        }
      } else {
        replyLineMessage(replyToken, '❌ อ่านยอดเงินในสลิปภาพนี้ไม่ชัดเจน\n💡 แนะนำ: ถ่ายภาพให้เห็นตัวเลขยอดเงินชัดเจน หรือพิมพ์บันทึกง่ายๆ เช่น "FamilyMart 30 RM" ครับ');
      }

    } else if (msgType === 'text') {
      const text = event.message.text.trim();
      const lower = text.toLowerCase();

      // Command 0: Currency Mode Switch & Exchange Rate ('mode rm', 'mode thb', 'rate 7.70')
      const isModeMYR = [
        'mode rm', 'mode myr', 'โหมด rm', 'โหมด myr', 'โหมดมาเลย์', 'rm mode', 'myr mode', 'ใช้ rm', 'เปลี่ยนเป็น rm'
      ].indexOf(lower) !== -1;

      const isModeTHB = [
        'mode thb', 'mode baht', 'โหมด thb', 'โหมดไทย', 'โหมดบาท', 'thb mode', 'ใช้ thb', 'เปลี่ยนเป็น thb', 'เปลี่ยนเป็นบาท'
      ].indexOf(lower) !== -1;

      if (isModeMYR || isModeTHB) {
        const targetCurr = isModeMYR ? 'MYR' : 'THB';
        setDefaultCurrencyMode(targetCurr);
        const flagLabel = targetCurr === 'MYR' ? '🇲🇾 มาเลเซีย (RM / MYR)' : '🇹🇭 ไทย (฿ / THB)';
        const sampleText = targetCurr === 'MYR' ? 'เช่น "กาแฟ 12" จะบันทึกเป็น RM 12.00' : 'เช่น "กาแฟ 65" จะบันทึกเป็น ฿65.00';
        replyLineMessage(
          replyToken,
          '💱 เปลี่ยนโหมดสกุลเงินหลักเรียบร้อยแล้ว!\n\n' +
          '📍 โหมดปัจจุบัน: ' + flagLabel + '\n' +
          '💡 ' + sampleText + '\n' +
          '✨ หากต้องการระบุสกุลอื่นเป็นครั้งคราว พิมพ์ต่อท้ายได้เลย เช่น "ZUS 13.8 RM" หรือ "ข้าว 60 บาท"\n' +
          '📈 เรทปัจจุบัน: 1 RM = ' + config.MYR_TO_THB_RATE + ' ฿ (แก้ได้โดยพิมพ์ "rate 7.75")'
        );
        return;
      }

      const rateMatch = lower.match(/^(?:rate|เรท|อัตราแลกเปลี่ยน)\s*[:=]?\s*([\d.]+)$/);
      if (rateMatch) {
        const newRate = parseFloat(rateMatch[1]);
        const rRes = setExchangeRateWeb(newRate);
        if (rRes.success) {
          replyLineMessage(replyToken, '💱 อัปเดตอัตราแลกเปลี่ยนเรียบร้อยแล้ว!\n✅ 1 RM = ' + rRes.rate + ' ฿\n(ใช้คำนวณยอดรวมทั้งบน LINE และ Live Dashboard)');
        } else {
          replyLineMessage(replyToken, '❌ ' + rRes.error);
        }
        return;
      }

      if (['mode', 'โหมด', 'สกุลเงิน', 'currency', 'rate', 'เรท'].indexOf(lower) !== -1) {
        const currFlag = config.DEFAULT_CURRENCY === 'MYR' ? '🇲🇾 RM (MYR)' : '🇹🇭 บาท (THB)';
        const accLabel = getAccountDisplayLabel(config.DEFAULT_ACCOUNT);
        replyLineMessage(
          replyToken,
          '⚙️ ตั้งค่าปัจจุบัน\n\n' +
          '• บัญชีหลัก: ' + accLabel + '\n' +
          '• สกุลเงินหลัก: ' + currFlag + '\n' +
          '• อัตราแลกเปลี่ยน: 1 RM = ' + config.MYR_TO_THB_RATE + ' ฿\n\n' +
          '📌 คำสั่งเปลี่ยนค่า:\n' +
          '• "acc company" / "acc personal" สลับบัญชี\n' +
          '• "mode rm" / "mode thb" สลับประเทศ\n' +
          '• "rate 8.20" ปรับอัตราแลกเปลี่ยน'
        );
        return;
      }

      // Command 0.5: Account Mode Switching ('acc company', 'acc personal', 'acc <name>', 'บัญชี')
      const isAccCompany = ['acc company', 'บัญชีบริษัท', 'บัญชีส่วนกลาง', 'โหมดบริษัท', 'โหมดส่วนกลาง', 'company mode'].indexOf(lower) !== -1;
      const isAccPersonal = ['acc personal', 'บัญชีส่วนตัว', 'โหมดส่วนตัว', 'personal mode'].indexOf(lower) !== -1;
      const customAccMatch = text.match(/^(?:acc|account|บัญชี)\s+(.+)$/i);

      if (isAccCompany || isAccPersonal || customAccMatch) {
        const accounts = getAccountsWeb();
        let targetRaw = isAccCompany ? 'Company' : (isAccPersonal ? 'Personal' : customAccMatch[1].trim());
        const resolved = resolveAccountName(targetRaw, accounts, '');
        const found = accounts.find(function(a) { return a.name.toLowerCase() === resolved.toLowerCase(); });

        if (!found) {
          const namesList = accounts.map(function(a) { return '• ' + a.icon + ' ' + a.name; }).join('\n');
          replyLineMessage(replyToken, '❌ ไม่พบบัญชี "' + targetRaw + '"\n\nบัญชีที่มีตอนนี้:\n' + namesList + '\n\n💡 สามารถกดปุ่ม "+ เพิ่มบัญชี" ใน Live Dashboard ได้เลยครับ');
          return;
        }

        setDefaultAccountMode(found.name);
        const claimNote = found.name.toLowerCase() === 'company'
          ? '\n🧾 รายจ่ายที่ส่งเข้ามาจะติดสถานะ "⏳ รอเบิก" ให้อัตโนมัติครับ'
          : '';
        replyLineMessage(
          replyToken,
          '🗂️ สลับบัญชีหลักเรียบร้อยแล้ว!\n\n' +
          '📍 บัญชีปัจจุบัน: ' + found.icon + ' ' + found.name + ' (' + found.label + ')' + claimNote + '\n' +
          '✨ สลิปและข้อความหลังจากนี้จะบันทึกเข้าบัญชีนี้ทันที\n' +
          '💡 พิมพ์ "acc personal" หรือ "acc company" เพื่อสลับกลับได้ตลอดเวลา'
        );
        return;
      }

      if (['acc', 'account', 'accounts', 'บัญชี'].indexOf(lower) !== -1) {
        const accounts = getAccountsWeb();
        const listText = accounts.map(function(a) {
          const active = a.name.toLowerCase() === (config.DEFAULT_ACCOUNT || 'Personal').toLowerCase() ? ' ✅ (ใช้อยู่)' : '';
          return '• ' + a.icon + ' ' + a.name + active;
        }).join('\n');
        replyLineMessage(
          replyToken,
          '🗂️ รายชื่อบัญชีทั้งหมด:\n' + listText + '\n\n📌 พิมพ์ "acc company" หรือ "acc personal" เพื่อสลับบัญชีหลักครับ'
        );
        return;
      }

      // Command 1: Financial Summary ('สรุปวันนี้', 'สรุปเดือนนี้', 'สรุปบัตรเครดิต', 'สรุปเงินสด', 'สรุปบริษัท', 'สรุปส่วนตัว', 'สรุปรอเบิก')
      const isPendingClaimsCmd = [
        'สรุปรอเบิก', 'รอเบิก', 'เบิกเงิน', 'ยอดรอเบิก', 'เบิกคืน', 'pending', 'claims', 'reimburse'
      ].indexOf(lower) !== -1;

      if (isPendingClaimsCmd) {
        const pendingData = getPendingClaimsSummary();
        try {
          const flexMsg = buildPendingClaimsFlex(pendingData, config);
          replyLineMessage(replyToken, flexMsg);
        } catch (pErr) {
          replyLineMessage(replyToken, '⏳ สรุปรายการรอเบิกคืน: ' + pendingData.count + ' รายการ (รวม ≈ ' + formatMoneyAmount(pendingData.totalTHB, 'THB') + ')');
        }
        return;
      }

      const isSummaryCompany = [
        'สรุปบริษัท', 'สรุปส่วนกลาง', 'ยอดบริษัท', 'ยอดส่วนกลาง', 'summary company', 'company'
      ].indexOf(lower) !== -1;
      const isSummaryPersonal = [
        'สรุปส่วนตัว', 'ยอดส่วนตัว', 'summary personal', 'personal'
      ].indexOf(lower) !== -1;
      const isSummaryCredit = [
        'สรุปบัตร', 'สรุปบัตรเครดิต', 'บัตรเครดิต', 'ยอดบัตร', 'ยอดบัตรเครดิต', 'credit', 'summary credit'
      ].indexOf(lower) !== -1;
      const isSummaryCash = [
        'สรุปเงินสด', 'เงินสด', 'ยอดเงินสด', 'cash', 'summary cash'
      ].indexOf(lower) !== -1;
      const isSummaryToday = [
        'สรุปวันนี้', 'วันนี้', 'today', 'summary today', 'ยอดวันนี้', 'สรุปวัน'
      ].indexOf(lower) !== -1;
      const isSummaryMonth = [
        'สรุปเดือนนี้', 'เดือนนี้', 'month', 'this month', 'สรุปเดือน', 'summary month', 'สรุป', 'summary', 'สรุปยอด', 'สรุปค่าใช้จ่าย'
      ].indexOf(lower) !== -1;

      if (isSummaryToday || isSummaryMonth || isSummaryCredit || isSummaryCash || isSummaryCompany || isSummaryPersonal) {
        const period = isSummaryToday ? 'today' : 'month';
        const payFilter = isSummaryCredit ? 'Credit Card' : (isSummaryCash ? 'Cash' : '');
        const accFilter = isSummaryCompany ? 'Company' : (isSummaryPersonal ? 'Personal' : '');
        const summary = getFinancialSummary(period, payFilter, accFilter);
        try {
          const flexMsg = buildSummaryFlex(summary, config);
          replyLineMessage(replyToken, flexMsg);
        } catch (sErr) {
          const pLabel = period === 'today' ? 'วันนี้' : 'เดือนนี้';
          const payTitle = payFilter ? (' (' + getPaymentMethodLabel(payFilter) + ')') : '';
          var textReply = '📊 สรุปยอดเงิน ' + pLabel + payTitle + ' (' + summary.dateStr + '):\n\n' +
            '💸 รายจ่าย: ' + summary.expense.toLocaleString('en-US') + ' ' + summary.currency + '\n' +
            '💰 รายรับ: ' + summary.income.toLocaleString('en-US') + ' ' + summary.currency + '\n' +
            '📈 คงเหลือ: ' + summary.balance.toLocaleString('en-US') + ' ' + summary.currency + '\n' +
            '📝 จำนวน: ' + summary.count + ' รายการ\n\n' +
            '🌐 เปิดดู Live Dashboard:\n' +
            'https://script.google.com/macros/s/AKfycbyiTW6LVd3XSsYH6N6JXruDl1s7N7FH0kmxxqacV3sJtwWUWiTgGUOAj7iUqzV0JLyr/exec';
          replyLineMessage(replyToken, textReply);
        }
        return;
      }

      // Command 2: Open Live Dashboard & Sheet Link (supports 'link', 'dashboard', 'daseboard', 'แดชบอร์ด', etc.)
      const isDashboardCmd = [
        'link', 'links', 'dashboard', 'daseboard', 'dase', 'dash', 'board',
        'แดชบอร์ด', 'เดชบอร์ด', 'แดช', 'เดช', 'เว็บ', 'ดูเว็บ', 'รายงาน'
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

      // Command 3: Help & Greetings (Prevents recording 0 amount into sheet)
      if (['help', 'วิธีใช้', 'เมนู', 'menu', 'คำสั่ง', 'ทดสอบ', 'test', 'สวัสดี', 'hello', 'hi'].indexOf(lower) !== -1) {
        const currFlag = config.DEFAULT_CURRENCY === 'MYR' ? '🇲🇾 RM' : '🇹🇭 THB';
        const accLabel = getAccountDisplayLabel(config.DEFAULT_ACCOUNT);
        const helpMsg = '👋 สวัสดีครับ! ผมคือ AI บอทผู้ช่วยบันทึกการเงิน 2 ประเทศ + แยกบัญชี\n' +
          'บัญชี: ' + accLabel + ' | โหมด: ' + currFlag + ' | เรท: ' + config.MYR_TO_THB_RATE + ' ฿\n\n' +
          '📌 คำสั่งที่ใช้งานได้:\n' +
          '1. บันทึกรายจ่าย: "กาแฟ 65" หรือระบุบัญชี/ช่องทาง "Grab 180 บริษัท", "Lotus 1250 บัตร"\n' +
          '2. สลับบัญชีหลัก: "acc company" / "acc personal" / "บัญชี"\n' +
          '3. สลับประเทศ & เรท: "mode rm" / "mode thb" / "rate 8.20"\n' +
          '4. สแกนสลิป/ใบเสร็จ: ถ่ายรูปส่งมาได้เลย AI แยกสกุลเงินและ Cash/Credit ให้อัตโนมัติ\n' +
          '5. ดูสรุปยอดเงิน: "สรุปวันนี้", "สรุปเดือนนี้", "สรุปบริษัท", "สรุปส่วนตัว", "สรุปบัตรเครดิต", "สรุปเงินสด", "รอเบิก"\n' +
          '6. เปิดดู Dashboard: พิมพ์ "link" หรือ "dashboard" ครับ!';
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
          item.currency = normalizeCurrency(item.currency, config.DEFAULT_CURRENCY);
          saveTransactionToSheet(item);
        }

        try {
          const flexMsg = buildQuickEntryFlex(validItems, config);
          replyLineMessage(replyToken, flexMsg);
        } catch (fErr) {
          var replyText = '✅ Recorded ' + validItems.length + ' transaction(s):\n';
          for (var j = 0; j < validItems.length; j++) {
            var it = validItems[j];
            replyText += '• ' + it.merchant + ' (' + (it.category || 'General') + '): ' + formatMoneyAmount(it.amount, it.currency) + '\n';
          }
          replyLineMessage(replyToken, replyText);
        }
      } else {
        replyLineMessage(replyToken, '💡 พิมพ์บันทึกง่ายๆ เช่น: "กาแฟ 65, Taxi 150"\nหรือพิมพ์ "สรุป" เพื่อดูยอดเงิน / "link" เพื่อเปิดแดชบอร์ดครับ');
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

function replyLineMessage(replyToken, content) {
  const config = getConfig();
  if (!config.LINE_CHANNEL_ACCESS_TOKEN || !replyToken) return;

  const url = 'https://api.line.me/v2/bot/message/reply';
  let messages = [];

  if (typeof content === 'string') {
    messages = [{ type: 'text', text: content }];
  } else if (Array.isArray(content)) {
    messages = content;
  } else if (typeof content === 'object') {
    messages = [content];
  }

  // Attach smart Quick Reply pop-up bar to the last message in the reply
  if (messages.length > 0 && typeof buildQuickReplyBar === 'function') {
    try {
      const lastMsg = messages[messages.length - 1];
      if (lastMsg && !lastMsg.quickReply) {
        lastMsg.quickReply = buildQuickReplyBar(config);
      }
    } catch (qrErr) {
      Logger.log('buildQuickReplyBar error: ' + qrErr.toString());
    }
  }

  const payload = {
    replyToken: replyToken,
    messages: messages
  };

  try {
    const resp = UrlFetchApp.fetch(url, {
      method: 'post',
      contentType: 'application/json',
      headers: { 'Authorization': 'Bearer ' + config.LINE_CHANNEL_ACCESS_TOKEN },
      payload: JSON.stringify(payload),
      muteHttpExceptions: true
    });

    const code = resp.getResponseCode();
    if (code >= 400) {
      Logger.log('replyLineMessage LINE API response code: ' + code + ' | ' + resp.getContentText());
      const fallbackText = (typeof content === 'string') ? content : (content && content.altText ? content.altText : '');
      if (fallbackText) {
        UrlFetchApp.fetch(url, {
          method: 'post',
          contentType: 'application/json',
          headers: { 'Authorization': 'Bearer ' + config.LINE_CHANNEL_ACCESS_TOKEN },
          payload: JSON.stringify({
            replyToken: replyToken,
            messages: [{ type: 'text', text: fallbackText }]
          }),
          muteHttpExceptions: true
        });
      }
    }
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