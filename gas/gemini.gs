/**
 * Gemini AI Integration Module
 */

function extractReceiptWithGemini(imageBlob, apiKey) {
  if (!apiKey) {
    Logger.log('Missing Gemini API Key in config');
    return null;
  }

  const url = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent?key=' + apiKey;
  const base64Data = Utilities.base64Encode(imageBlob.getBytes());
  const mimeType = imageBlob.getContentType() || 'image/jpeg';
  const today = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyy-MM-dd');

  const prompt = 'Current Date: ' + today + '. You are a professional receipt parser. Analyze this receipt image and return ONLY a valid JSON object without markdown formatting. Extract: merchant, branch, date (YYYY-MM-DD format, use ' + today + ' if year or date missing), time (HH:MM), items (array of {item, qty, unitPrice, amount}), subtotal, discount, vat, total, category (Food/Transportation/Shopping/Utilities/Health/Education/Travel/Insurance/Investment/Tax/Donation/Others), paymentMethod (Cash/Transfer/Credit Card/Debit Card/QR Payment/PromptPay/Other), wallet (Cash/Bank/Credit Card/PromptPay/E-Wallet).';

  const payload = {
    contents: [
      {
        parts: [
          { text: prompt },
          {
            inline_data: {
              mime_type: mimeType,
              data: base64Data
            }
          }
        ]
      }
    ],
    generationConfig: {
      response_mime_type: 'application/json'
    }
  };

  const options = {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  };

  const response = UrlFetchApp.fetch(url, options);
  const json = JSON.parse(response.getContentText());

  if (json.candidates && json.candidates[0].content.parts[0].text) {
    const text = json.candidates[0].content.parts[0].text;
    return JSON.parse(text.replace(/```json/g, '').replace(/```/g, '').trim());
  }

  return null;
}

/**
 * Hybrid Text Parser:
 * 1. Fast Local GAS Parser (Regex + Thai/Eng Dictionary) - 100% Free & Fast (<100ms), 0 Quota used
 * 2. Smart Fallback to Gemini 3.1 Flash-Lite AI for complex/natural language sentences
 */
function parseQuickEntryHybrid(text, apiKey) {
  if (!text || typeof text !== 'string') return [];
  const cleanText = text.trim();
  if (!cleanText) return [];

  // 1. Try Local GAS Rules first (Handles "กาแฟ 65, Taxi 150", newlines, etc.)
  const localResults = parseTextLocalRules(cleanText);
  if (localResults && localResults.length > 0) {
    Logger.log('Quick Entry resolved via GAS Local Rules (' + localResults.length + ' item(s))');
    return localResults;
  }

  // 2. Fallback to Gemini AI for natural conversational text
  if (apiKey) {
    Logger.log('Falling back to Gemini AI for complex input: ' + cleanText);
    return parseQuickEntryWithGemini(cleanText, apiKey);
  }

  return [];
}

/**
 * Local Rule-Based Parser (Zero AI cost, splits by comma/newline/semicolon)
 */
function parseTextLocalRules(text) {
  const rawParts = text.split(/[,;\n]+/).map(function(s) { return s.trim(); }).filter(function(s) { return s.length > 0; });
  if (!rawParts.length) return null;

  const today = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyy-MM-dd');
  const results = [];

  for (var i = 0; i < rawParts.length; i++) {
    const part = rawParts[i];
    let merchant = '';
    let amount = 0;
    let explicitType = null;

    // Pattern 1: "[Name] [Amount]" e.g. "กาแฟ 65", "Taxi 150", "ข้าวผัด 50.5", "+เงินเดือน 50000"
    var match1 = part.match(/^([^\d]+?)\s*[:=-]?\s*([+-]?[\d,]+(?:\.\d+)?)\s*(?:บาท|บ\.|b|฿)?$/i);

    // Pattern 2: "[Amount] [Name]" e.g. "65 กาแฟ", "150 taxi", "+50000 เงินเดือน"
    var match2 = part.match(/^([+-]?[\d,]+(?:\.\d+)?)\s*(?:บาท|บ\.|b|฿)?\s*[:=-]?\s*([^\d]+?)$/i);

    if (match1) {
      merchant = match1[1].trim();
      var rawAmt = match1[2].replace(/,/g, '');
      if (rawAmt.startsWith('+')) explicitType = 'Income';
      if (rawAmt.startsWith('-')) explicitType = 'Expense';
      amount = Math.abs(parseFloat(rawAmt));
    } else if (match2) {
      merchant = match2[2].trim();
      var rawAmt = match2[1].replace(/,/g, '');
      if (rawAmt.startsWith('+')) explicitType = 'Income';
      if (rawAmt.startsWith('-')) explicitType = 'Expense';
      amount = Math.abs(parseFloat(rawAmt));
    } else {
      // If any token doesn't match standard quick-entry, hand over to Gemini AI
      return null;
    }

    if (!merchant || isNaN(amount) || amount <= 0) {
      return null;
    }

    const catInfo = categorizeByKeywords(merchant, explicitType);

    results.push({
      type: catInfo.type,
      amount: amount,
      merchant: merchant,
      category: catInfo.category,
      wallet: catInfo.wallet || 'PromptPay',
      paymentMethod: catInfo.paymentMethod || 'PromptPay',
      date: today,
      description: part,
      source: 'GAS-Rule'
    });
  }

  return results;
}

/**
 * Categorize by Thai & English keywords
 */
function categorizeByKeywords(name, explicitType) {
  const lower = name.toLowerCase();

  // Income
  const incomeKeywords = [
    'เงินเดือน', 'โอที', 'โบนัส', 'ปันผล', 'ดอกเบี้ย', 'เงินคืน', 'ขายของ', 'รายได้', 'จ้าง',
    'salary', 'bonus', 'dividend', 'interest', 'refund', 'income', 'earning', 'revenue'
  ];
  for (var i = 0; i < incomeKeywords.length; i++) {
    if (lower.indexOf(incomeKeywords[i]) !== -1) {
      return {
        type: 'Income',
        category: lower.indexOf('salary') !== -1 || lower.indexOf('เงินเดือน') !== -1 ? 'Salary' : 'Other Income',
        wallet: 'Bank',
        paymentMethod: 'Transfer'
      };
    }
  }

  if (explicitType === 'Income') {
    return { type: 'Income', category: 'Other Income', wallet: 'Bank', paymentMethod: 'Transfer' };
  }

  // Food & Drink
  const foodKeywords = [
    'กาแฟ', 'ชา', 'ข้าว', 'อาหาร', 'ขนม', 'น้ำ', 'นม', 'ก๋วยเตี๋ยว', 'ส้มตำ', 'ชาบู', 'หมูกระทะ',
    'บุฟเฟต์', 'พิซซ่า', 'เบอร์เกอร์', 'เค้ก', 'เบียร์', 'ไวน์', 'เหล้า', 'กิน', 'มื้อ',
    'coffee', 'cafe', 'tea', 'food', 'lunch', 'dinner', 'breakfast', 'meal', 'drink',
    'starbucks', 'kfc', 'mcdonald', 'burger', 'pizza', 'snack', 'water'
  ];
  for (var i = 0; i < foodKeywords.length; i++) {
    if (lower.indexOf(foodKeywords[i]) !== -1) {
      return { type: 'Expense', category: 'Food & Drink', wallet: 'PromptPay', paymentMethod: 'PromptPay' };
    }
  }

  // Transportation
  const transKeywords = [
    'taxi', 'แท็กซี่', 'grab', 'แกร็บ', 'bts', 'mrt', 'รถเมล์', 'ค่ารถ', 'น้ำมัน', 'เติมน้ำมัน',
    'ปั๊ม', 'ทางด่วน', 'วิน', 'มอเตอร์ไซค์', 'ค่าเรือ', 'ที่จอดรถ', 'fuel', 'gas', 'train', 'bus', 'transport', 'parking'
  ];
  for (var i = 0; i < transKeywords.length; i++) {
    if (lower.indexOf(transKeywords[i]) !== -1) {
      return { type: 'Expense', category: 'Transportation', wallet: 'PromptPay', paymentMethod: 'PromptPay' };
    }
  }

  // Shopping
  const shopKeywords = [
    'เซเว่น', '7-11', '711', 'shopee', 'lazada', 'บิ๊กซี', 'big c', 'โลตัส', 'lotus', 'cj', 'ซีเจ',
    'ซื้อของ', 'เสื้อ', 'กางเกง', 'รองเท้า', 'ห้าง', 'shop', 'shopping', 'mall', 'supermarket'
  ];
  for (var i = 0; i < shopKeywords.length; i++) {
    if (lower.indexOf(shopKeywords[i]) !== -1) {
      return { type: 'Expense', category: 'Shopping', wallet: 'PromptPay', paymentMethod: 'PromptPay' };
    }
  }

  // Utilities & Bills
  const utilKeywords = [
    'ค่าไฟ', 'ไฟฟ้า', 'ค่าน้ำ', 'ค่าเน็ต', 'เน็ต', 'ค่าโทร', 'ค่าห้อง', 'ค่าคอนโด', 'ค่าเช่า',
    'บิล', 'bill', 'electric', 'water', 'internet', 'rent', 'wifi', 'ais', 'true', 'dtac'
  ];
  for (var i = 0; i < utilKeywords.length; i++) {
    if (lower.indexOf(utilKeywords[i]) !== -1) {
      return { type: 'Expense', category: 'Utilities', wallet: 'Bank', paymentMethod: 'Transfer' };
    }
  }

  // Health
  const healthKeywords = [
    'ยา', 'หมอ', 'คลินิก', 'โรงพยาบาล', 'ทันตกรรม', 'ฟัน', 'ฟิตเนส', 'วิตามิน', 'แว่น',
    'hospital', 'clinic', 'medicine', 'health', 'fitness', 'doctor'
  ];
  for (var i = 0; i < healthKeywords.length; i++) {
    if (lower.indexOf(healthKeywords[i]) !== -1) {
      return { type: 'Expense', category: 'Health', wallet: 'PromptPay', paymentMethod: 'PromptPay' };
    }
  }

  // Travel
  const travelKeywords = [
    'โรงแรม', 'รีสอร์ท', 'ที่พัก', 'เครื่องบิน', 'ตั๋ว', 'เที่ยว', 'hotel', 'flight', 'resort', 'travel', 'trip'
  ];
  for (var i = 0; i < travelKeywords.length; i++) {
    if (lower.indexOf(travelKeywords[i]) !== -1) {
      return { type: 'Expense', category: 'Travel', wallet: 'Credit Card', paymentMethod: 'Credit Card' };
    }
  }

  // Default
  return {
    type: explicitType || 'Expense',
    category: 'Others',
    wallet: 'PromptPay',
    paymentMethod: 'PromptPay'
  };
}

function parseQuickEntryWithGemini(text, apiKey) {
  const url = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent?key=' + apiKey;
  const today = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyy-MM-dd');
  const prompt = 'Current Date: ' + today + '. Parse this text input into an array of transaction JSON objects. Input text: ' + text + '. Extract fields: type (Income|Expense), amount (number), merchant, category, wallet, paymentMethod, date (YYYY-MM-DD), description. Use ' + today + ' as the default date if the user text does not explicitly specify a different date. If merchant is not a specific shop name, use the item or expense name (such as Coffee, Taxi, Lunch) as merchant. Never return null or empty for merchant. Return JSON array ONLY.';

  const payload = {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: { response_mime_type: 'application/json' }
  };

  const options = {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  };

  const response = UrlFetchApp.fetch(url, options);
  const json = JSON.parse(response.getContentText());

  if (json.candidates && json.candidates[0].content.parts[0].text) {
    const respText = json.candidates[0].content.parts[0].text;
    return JSON.parse(respText.replace(/```json/g, '').replace(/```/g, '').trim());
  }
  return [];
}