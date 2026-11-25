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
        replyLineMessage(replyToken, '❌ Could not parse receipt details. Please enter manually.');
      }

    } else if (msgType === 'text') {
      const text = event.message.text.trim();
      const parsed = parseQuickEntryHybrid(text, config.GEMINI_API_KEY);
      
      if (parsed && parsed.length) {
        var replyText = '✅ Recorded ' + parsed.length + ' transaction(s):\n';
        var today = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyy-MM-dd');
        for (var i = 0; i < parsed.length; i++) {
          var item = parsed[i];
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
        replyLineMessage(replyToken, '💡 พิมพ์บันทึกง่ายๆ เช่น: "กาแฟ 65, Taxi 150" หรือส่งภาพสลิปใบเสร็จครับ');
      }
    }
  }
}

function fetchLineContentBlob(messageId, accessToken) {
  const url = 'https://api-data.line.me/v2/bot/message/' + messageId + '/content';
  const response = UrlFetchApp.fetch(url, {
    headers: { 'Authorization': 'Bearer ' + accessToken }
  });
  return response.getBlob();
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