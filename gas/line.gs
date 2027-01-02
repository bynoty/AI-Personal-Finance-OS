/**
 * LINE Official Account Webhook Handler
 */

function handleLineEvent(event) {
  const replyToken = event.replyToken;
  const config = getConfig();

  // Remember latest LINE userId automatically for scheduled Credit Card Due-Date reminders
  try {
    if (event && event.source && event.source.userId) {
      const props = PropertiesService.getScriptProperties();
      if (props.getProperty('LINE_USER_ID') !== event.source.userId) {
        props.setProperty('LINE_USER_ID', event.source.userId);
      }
    }
  } catch (uidErr) {}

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
          const dupMeta = [receiptData.date, receiptData.time].filter(Boolean).join(' ');
          replyLineMessage(
            replyToken,
            '⚠️ ตรวจพบใบเสร็จซ้ำ! รายการนี้ถูกบันทึกไปแล้ว: ' +
              receiptData.merchant +
              ' (' + formatMoneyAmount(receiptData.total, receiptData.currency) +
              (dupMeta ? ' • ' + dupMeta : '') +
              ')'
          );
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

      // Command 0: Dynamic Currency Mode Switch & Exchange Rate ('mode rm', 'mode sgd', 'mode usd', 'rate 8.20', 'rate sgd 26.2')
      const isModeMYR = ['mode rm', 'mode myr', 'โหมด rm', 'โหมด myr', 'โหมดมาเลย์', 'rm mode', 'myr mode', 'ใช้ rm', 'เปลี่ยนเป็น rm'].indexOf(lower) !== -1;
      const isModeTHB = ['mode thb', 'mode baht', 'โหมด thb', 'โหมดไทย', 'โหมดบาท', 'thb mode', 'ใช้ thb', 'เปลี่ยนเป็น thb', 'เปลี่ยนเป็นบาท'].indexOf(lower) !== -1;
      const dynamicModeMatch = lower.match(/^(?:mode|โหมด|ใช้|เปลี่ยนเป็น)\s+([a-z]{2,4})$/);

      if (isModeMYR || isModeTHB || dynamicModeMatch) {
        const currencies = getCurrenciesWeb();
        const rawTarget = isModeMYR ? 'MYR' : (isModeTHB ? 'THB' : dynamicModeMatch[1]);
        const targetCurr = normalizeCurrency(rawTarget, '');
        const foundCurr = currencies.find(function(c) { return c.code === targetCurr; });

        if (!foundCurr) {
          const listStr = currencies.map(function(c) { return '• ' + c.flag + ' ' + c.code + ' (' + c.symbol + ')'; }).join('\n');
          replyLineMessage(replyToken, '❌ ยังไม่มีสกุลเงิน "' + rawTarget.toUpperCase() + '" ในระบบ\n\nสกุลเงินที่มีตอนนี้:\n' + listStr + '\n\n💡 กดปุ่ม "+ เพิ่มสกุลเงิน" ใน Live Dashboard ได้เลยครับ');
          return;
        }

        setDefaultCurrencyMode(foundCurr.code);
        const rateInfo = foundCurr.code === 'THB' ? '' : ('\n📈 เรทปัจจุบัน: 1 ' + foundCurr.code + ' = ' + foundCurr.rateToTHB + ' ฿ (แก้ได้โดยพิมพ์ "rate ' + foundCurr.code.toLowerCase() + ' ' + foundCurr.rateToTHB + '")');
        replyLineMessage(
          replyToken,
          '💱 เปลี่ยนโหมดสกุลเงินหลักเรียบร้อยแล้ว!\n\n' +
          '📍 โหมดปัจจุบัน: ' + foundCurr.flag + ' ' + foundCurr.code + ' (' + foundCurr.symbol + ')\n' +
          '💡 พิมพ์ "กาแฟ 12" จะบันทึกเป็น ' + formatMoneyAmount(12, foundCurr.code, currencies) + rateInfo
        );
        return;
      }

      const rateWithCurrMatch = lower.match(/^(?:rate|เรท|อัตราแลกเปลี่ยน)\s+([a-z]{2,4})\s*[:=]?\s*([\d.]+)$/);
      const rateDefaultMatch = lower.match(/^(?:rate|เรท|อัตราแลกเปลี่ยน)\s*[:=]?\s*([\d.]+)$/);
      if (rateWithCurrMatch || rateDefaultMatch) {
        const targetCode = rateWithCurrMatch ? normalizeCurrency(rateWithCurrMatch[1], 'MYR') : 'MYR';
        const newRate = parseFloat(rateWithCurrMatch ? rateWithCurrMatch[2] : rateDefaultMatch[1]);
        const rRes = updateCurrencyRateWeb(targetCode, newRate);
        if (rRes.success) {
          replyLineMessage(replyToken, '💱 อัปเดตอัตราแลกเปลี่ยนเรียบร้อยแล้ว!\n✅ 1 ' + rRes.code + ' = ' + rRes.rate + ' ฿\n(ซิงก์ทั้ง LINE และ Live Dashboard)');
        } else {
          replyLineMessage(replyToken, '❌ ' + rRes.error);
        }
        return;
      }

      if (['mode', 'โหมด', 'สกุลเงิน', 'currency', 'rate', 'เรท'].indexOf(lower) !== -1) {
        const currencies = getCurrenciesWeb();
        const currMeta = getCurrencyMeta(config.DEFAULT_CURRENCY, currencies, config);
        const accLabel = getAccountDisplayLabel(config.DEFAULT_ACCOUNT);
        const ratesText = currencies.filter(function(c) { return c.code !== 'THB'; }).map(function(c) {
          return '• ' + c.flag + ' 1 ' + c.code + ' = ' + c.rateToTHB + ' ฿';
        }).join('\n');
        replyLineMessage(
          replyToken,
          '⚙️ ตั้งค่าปัจจุบัน\n\n' +
          '• บัญชีหลัก: ' + accLabel + '\n' +
          '• สกุลเงินหลัก: ' + currMeta.flag + ' ' + currMeta.code + ' (' + currMeta.symbol + ')\n\n' +
          '💱 อัตราแลกเปลี่ยน:\n' + ratesText + '\n\n' +
          '📌 ตัวอย่างคำสั่งเปลี่ยนค่า:\n' +
          '• "mode rm" / "mode sgd" / "mode usd" / "mode thb"\n' +
          '• "rate sgd 26.20" / "rate 8.20"'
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

      // List registered Credit Cards ('บัตร', 'cards')
      if (['บัตร', 'cards', 'credit cards', 'บัตรทั้งหมด'].indexOf(lower) !== -1) {
        const cards = getCreditCardsWeb();
        const cardLines = cards.map(function(c) {
          return '• 💳 ' + c.name + (c.last4 ? ' (****' + c.last4 + ')' : '');
        }).join('\n');
        replyLineMessage(replyToken, '💳 รายชื่อบัตรเครดิตในระบบ:\n' + cardLines + '\n\n📌 ตัวอย่างการใช้งาน:\n• บันทึก: "Lotus 1250 uob"\n• ดูสรุป: "สรุปบัตร uob"\n• เพิ่มบัตรใหม่: กด "+ เพิ่มบัตร" ใน Live Dashboard');
        return;
      }

      // Dynamic Credit Card Summary ('สรุปบัตร uob', 'สรุปบัตร kbank', 'credit uob')
      const cardSummaryMatch = text.match(/^(?:สรุปบัตรเครดิต|สรุปบัตร|ยอดบัตร|credit)\s+(.+)$/i);
      if (cardSummaryMatch) {
        const cards = getCreditCardsWeb();
        const matchedCard = matchCreditCardByLast4OrName('', cardSummaryMatch[1].trim(), cards);
        if (matchedCard) {
          const cardSummary = getFinancialSummary('month', 'Credit Card', '', matchedCard);
          try {
            replyLineMessage(replyToken, buildSummaryFlex(cardSummary, config));
          } catch (cErr) {
            replyLineMessage(replyToken, '💳 สรุปบัตร ' + matchedCard + ': ' + formatMoneyAmount(cardSummary.expense, 'THB') + ' (' + cardSummary.count + ' รายการ)');
          }
          return;
        }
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

/**
 * Push proactive LINE message (used for Credit Card Due-Date Reminders)
 */
function pushLineMessage(userId, content) {
  const config = getConfig();
  if (!config.LINE_CHANNEL_ACCESS_TOKEN || !userId) {
    return { success: false, error: 'Missing LINE_CHANNEL_ACCESS_TOKEN or LINE_USER_ID' };
  }

  const url = 'https://api.line.me/v2/bot/message/push';
  let messages = [];
  if (typeof content === 'string') {
    messages = [{ type: 'text', text: content }];
  } else if (Array.isArray(content)) {
    messages = content;
  } else if (typeof content === 'object') {
    messages = [content];
  }

  if (messages.length > 0 && typeof buildQuickReplyBar === 'function') {
    try {
      const lastMsg = messages[messages.length - 1];
      if (lastMsg && !lastMsg.quickReply) {
        lastMsg.quickReply = buildQuickReplyBar(config);
      }
    } catch (e) {}
  }

  try {
    const resp = UrlFetchApp.fetch(url, {
      method: 'post',
      contentType: 'application/json',
      headers: { 'Authorization': 'Bearer ' + config.LINE_CHANNEL_ACCESS_TOKEN },
      payload: JSON.stringify({ to: userId, messages: messages }),
      muteHttpExceptions: true
    });
    const code = resp.getResponseCode();
    if (code >= 400) {
      Logger.log('pushLineMessage error ' + code + ': ' + resp.getContentText());
      return { success: false, error: 'LINE API HTTP ' + code };
    }
    return { success: true };
  } catch (err) {
    Logger.log('pushLineMessage exception: ' + err.toString());
    return { success: false, error: err.message || err.toString() };
  }
}

/**
 * Compute billing cycle window [startDate, endDate] and dueDate for a card and YYYY-MM month
 */
function computeCardCycleDates(year, month1To12, billingDay, dueDay) {
  function clampDay(y, m, d) {
    const maxD = new Date(y, m, 0).getDate();
    return Math.min(Math.max(1, d), maxD);
  }
  function fmt(y, m, d) {
    return y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0');
  }

  const bDay = parseInt(billingDay, 10);
  const dDay = parseInt(dueDay, 10);
  let startStr = '';
  let endStr = '';

  if (!isNaN(bDay) && bDay >= 1 && bDay <= 31) {
    let prevY = year;
    let prevM = month1To12 - 1;
    if (prevM < 1) { prevM = 12; prevY--; }
    const prevCut = clampDay(prevY, prevM, bDay);
    const startDateObj = new Date(prevY, prevM - 1, prevCut + 1);
    startStr = fmt(startDateObj.getFullYear(), startDateObj.getMonth() + 1, startDateObj.getDate());
    endStr = fmt(year, month1To12, clampDay(year, month1To12, bDay));
  } else {
    startStr = fmt(year, month1To12, 1);
    endStr = fmt(year, month1To12, new Date(year, month1To12, 0).getDate());
  }

  let dueDateStr = '';
  if (!isNaN(dDay) && dDay >= 1 && dDay <= 31) {
    let dueY = year;
    let dueM = month1To12;
    if (!isNaN(bDay) && bDay >= 1 && dDay <= bDay) {
      dueM += 1;
      if (dueM > 12) { dueM = 1; dueY += 1; }
    }
    dueDateStr = fmt(dueY, dueM, clampDay(dueY, dueM, dDay));
  }

  return { startStr: startStr, endStr: endStr, dueDateStr: dueDateStr };
}

function getCreditCardReminderStatusWeb() {
  let enabled = false;
  let hasLineUserId = false;
  try {
    const props = PropertiesService.getScriptProperties();
    hasLineUserId = Boolean(String(props.getProperty('LINE_USER_ID') || '').trim());
  } catch (e) {}
  try {
    const triggers = ScriptApp.getProjectTriggers();
    for (let i = 0; i < triggers.length; i++) {
      if (triggers[i].getHandlerFunction() === 'checkAndSendCreditCardReminders') {
        enabled = true;
        break;
      }
    }
  } catch (e) {}
  return { enabled: enabled, hasLineUserId: hasLineUserId };
}

function toggleCreditCardReminderTriggerWeb(enable) {
  try {
    const triggers = ScriptApp.getProjectTriggers();
    for (let i = 0; i < triggers.length; i++) {
      if (triggers[i].getHandlerFunction() === 'checkAndSendCreditCardReminders') {
        ScriptApp.deleteTrigger(triggers[i]);
      }
    }
    if (enable) {
      ScriptApp.newTrigger('checkAndSendCreditCardReminders')
        .timeBased()
        .everyDays(1)
        .atHour(9)
        .create();
    }
    return { success: true, reminderStatus: getCreditCardReminderStatusWeb() };
  } catch (err) {
    return { success: false, error: err.message || err.toString(), reminderStatus: getCreditCardReminderStatusWeb() };
  }
}

/**
 * Daily scheduled check (09:00 AM) or manual test to send Credit Card due-date reminders via LINE
 */
function checkAndSendCreditCardReminders(forceSendSummary) {
  // GAS Time-driven triggers pass an event object (truthy!) as the first argument.
  // Only treat as manual test summary when explicitly passed boolean `true`.
  const isManualForce = (forceSendSummary === true);

  const props = PropertiesService.getScriptProperties();
  const userId = String(props.getProperty('LINE_USER_ID') || '').trim();
  if (!userId) {
    return { success: false, error: 'ยังไม่พบ LINE User ID — กรุณาส่งข้อความอะไรก็ได้เข้า LINE Bot 1 ครั้งก่อนเพื่อให้ระบบจำบัญชีของคุณครับ' };
  }

  const bootstrap = getDashboardBootstrapData(true);
  const cards = bootstrap.creditCards || [];
  const txs = bootstrap.transactions || [];
  const currencies = bootstrap.currencies || [];
  const payments = bootstrap.cardPayments || [];

  const rateMap = { THB: 1 };
  currencies.forEach(function(c) { rateMap[c.code] = c.rateToTHB || 1; });

  const todayStr = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyy-MM-dd');
  const todayParts = todayStr.split('-');
  const curY = parseInt(todayParts[0], 10);
  const curM = parseInt(todayParts[1], 10);
  const todayMs = new Date(curY, curM - 1, parseInt(todayParts[2], 10)).getTime();

  // Check both current month and previous month cycles (in case previous statement's due date falls in current month)
  let prevY = curY;
  let prevM = curM - 1;
  if (prevM < 1) { prevM = 12; prevY--; }
  const candidateMonths = [
    { y: prevY, m: prevM, ym: prevY + '-' + String(prevM).padStart(2, '0') },
    { y: curY, m: curM, ym: curY + '-' + String(curM).padStart(2, '0') }
  ];

  const alerts = [];
  const summaryLines = [];

  cards.forEach(function(card) {
    if (!card.dueDay) return;
    const remindDays = (card.remindDaysBefore !== undefined && card.remindDaysBefore !== '') ? parseInt(card.remindDaysBefore, 10) : 3;

    candidateMonths.forEach(function(cm) {
      const cycle = computeCardCycleDates(cm.y, cm.m, card.billingDay, card.dueDay);
      if (!cycle.dueDateStr) return;

      const isPaid = payments.some(function(p) {
        return p.cardName.toLowerCase() === card.name.toLowerCase() && p.billingMonth === cm.ym && p.status === 'Paid';
      });
      if (isPaid) return;

      const dp = cycle.dueDateStr.split('-');
      const dueMs = new Date(parseInt(dp[0], 10), parseInt(dp[1], 10) - 1, parseInt(dp[2], 10)).getTime();
      const diffDays = Math.round((dueMs - todayMs) / 86400000);

      // Sum spend in THB for this card in this cycle
      let totalTHB = 0;
      let txCount = 0;
      txs.forEach(function(t) {
        if (t.type === 'Income') return;
        if (String(t.cardName || '').trim().toLowerCase() !== card.name.toLowerCase()) return;
        const d = String(t.date || '').substring(0, 10);
        if (d >= cycle.startStr && d <= cycle.endStr) {
          const rate = rateMap[t.currency] || 1;
          totalTHB += (Number(t.amount) || 0) * rate;
          txCount++;
        }
      });

      const statusText = diffDays < 0
        ? ('⚠️ เลยกำหนด ' + Math.abs(diffDays) + ' วัน')
        : (diffDays === 0 ? '🚨 ครบกำหนดวันนี้!' : ('⏳ อีก ' + diffDays + ' วัน'));

      if (diffDays <= remindDays && diffDays >= -7 && (totalTHB > 0 || isManualForce)) {
        alerts.push(
          '• 💳 ' + card.name + (card.last4 ? ' (••' + card.last4 + ')' : '') + '\n' +
          '  รอบ ' + cm.ym + ' | ครบกำหนด ' + cycle.dueDateStr + ' (' + statusText + ')\n' +
          '  ยอดรูด: ฿' + totalTHB.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' (' + txCount + ' รายการ)'
        );
      } else if (isManualForce && cm.ym === (curY + '-' + String(curM).padStart(2, '0'))) {
        summaryLines.push(
          '• 💳 ' + card.name + (card.last4 ? ' (••' + card.last4 + ')' : '') + ' — ครบกำหนด ' + cycle.dueDateStr + ' (' + statusText + ') | ยอด: ฿' + totalTHB.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
        );
      }
    });
  });

  if (alerts.length === 0 && !isManualForce) {
    return { success: true, sent: false, message: 'ไม่มีบัตรใกล้ครบกำหนดชำระในวันนี้' };
  }

  let msg = '';
  if (alerts.length > 0) {
    msg = '🔔 แจ้งเตือนครบกำหนดชำระบัตรเครดิต\n\n' + alerts.join('\n\n') + '\n\n💡 เข้า Live Dashboard แท็บ "💳 บัตรเครดิต" เพื่อดูรายละเอียดและกดบันทึกว่าจ่ายแล้วครับ';
  } else {
    msg = '💳 สรุปสถานะบัตรเครดิต (ทดสอบแจ้งเตือน)\n\n' +
      (summaryLines.length ? summaryLines.join('\n') : 'ยังไม่มีบัตรที่ตั้งวันครบกำหนดชำระ (Due Day) หรือจ่ายครบหมดแล้วครับ ✅') +
      '\n\n💡 ตั้งวันตัดรอบ/วันครบกำหนดได้ที่แท็บ "💳 บัตรเครดิต" ใน Live Dashboard ครับ';
  }

  const pushRes = pushLineMessage(userId, msg);
  return { success: pushRes.success, sent: pushRes.success, error: pushRes.error };
}

function testCreditCardReminderWeb() {
  return checkAndSendCreditCardReminders(true);
}