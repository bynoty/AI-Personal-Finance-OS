/**
 * Gemini AI Integration Module
 */

function extractReceiptWithGemini(imageBlob, apiKey) {
  if (!apiKey) {
    Logger.log('Missing Gemini API Key in config');
    return null;
  }

  const base64Data = Utilities.base64Encode(imageBlob.getBytes());
  let mimeType = imageBlob.getContentType() || 'image/jpeg';
  if (!mimeType.startsWith('image/')) {
    mimeType = 'image/jpeg';
  }
  const today = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyy-MM-dd');

  const prompt = 'Current Date: ' + today + '. You are an expert financial receipt and payment voucher parser. ' +
    'CRITICAL INSTRUCTION: Extract the merchant/store name and the transaction amount. ' +
    'Supports ALL types of documents: supermarket receipts, restaurant bills, e-pay vouchers, mobile reload / top-up slips (e.g. Celcom, Digi, Maxis, AIS, True, PromptPay, 99 Speedmart, FamilyMart), parking tickets, ATM slips, and bank transfer slips. ' +
    'On reload/top-up vouchers, look for labels like "Amount(RM)", "Amount", "Value", "Reload", or product price (e.g. "Celcom Xpax RM30" -> 30). ' +
    'Always extract the final monetary number as "total" (return numbers only, e.g. 30, 180.10, 65). ' +
    'CRITICAL CURRENCY DETECTION: Determine "currency" as a 3-letter ISO code (e.g. "THB", "MYR", "USD", "SGD", "JPY", "EUR", "GBP", "CNY", "KRW", "HKD", "TWD", "AUD", "VND"). Return "MYR" for RM/Ringgit/Malaysia/SST/Sdn Bhd, "THB" for ฿/Baht/บาท/PromptPay/Thai text, "SGD" for S$/Singapore, "JPY" for ¥/Yen/Japan, "USD" for $/US$/USD, "EUR" for €/Euro, "GBP" for £/Pound. ' +
    'CRITICAL PAYMENT METHOD DETECTION: Inspect the payment/tender section of the receipt carefully and return "paymentMethod" strictly as one of: "Credit Card", "Cash", "Transfer", or "E-Wallet". ' +
    'Return "Credit Card" if receipt mentions VISA, MASTERCARD, JCB, AMEX, CREDIT, DEBIT, CARD, PAYWAVE, CONTACTLESS, APPROVAL CODE, AID, TRACE NO, or masked card digits (e.g. ****1234). Also extract "cardLast4" (the last 4 digits e.g. "1234" if visible, else "") and "cardName" (card issuer/bank name if printed e.g. "UOB", "KBank", "SCB", "KTC", "Maybank", else ""). ' +
    'Return "Cash" if receipt mentions CASH, TUNAI, เงินสด, CHANGE, CHANGE DUE, เงินทอน, or CASH TENDERED. ' +
    'Return "E-Wallet" if receipt mentions Touch \'n Go, TnG, GrabPay, TrueMoney, ShopeePay, Blue Wallet, Boost, or E-Wallet. ' +
    'Return "Transfer" if receipt mentions PromptPay, DuitNow, QR Pay, Bank Transfer, KBank, MAKE by KBank, SCB, Maybank, or CIMB. ' +
    'If payment method is not printed on the receipt, default to "Cash". ' +
    'Extract: merchant (store or vendor name, e.g. 99 SPEEDMART, FamilyMart), branch, date (YYYY-MM-DD exact date printed on receipt; note Malaysian & Thai receipts use DD/MM/YYYY format e.g. 05/12/2026 -> 2026-12-05; use ' + today + ' if missing or year unclear), time (24-hour HH:MM format, e.g. 5:14 PM -> 17:14, 8:49 AM -> 08:49), currency (3-letter ISO code), items (array of {item, qty, unitPrice, amount}), subtotal, discount, vat, total (number), category (Food & Drink/Transportation/Shopping/Utilities/Health/Education/Travel/Others), paymentMethod ("Credit Card"|"Cash"|"Transfer"|"E-Wallet"), cardLast4, cardName, wallet. Return valid JSON only without markdown formatting.';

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

  // Multi-model resilience: try stable production models with automatic fallback
  const modelsToTry = ['gemini-flash-lite-latest', 'gemini-3.5-flash-lite', 'gemini-3.8-flash'];

  for (var m = 0; m < modelsToTry.length; m++) {
    const modelName = modelsToTry[m];
    const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + modelName + ':generateContent?key=' + apiKey;

    try {
      const response = UrlFetchApp.fetch(url, options);
      const json = JSON.parse(response.getContentText());

      if (json.candidates && json.candidates[0].content && json.candidates[0].content.parts && json.candidates[0].content.parts[0].text) {
        const text = json.candidates[0].content.parts[0].text;
        const cleanJson = text.replace(/```json/gi, '').replace(/```/gi, '').trim();
        const parsed = JSON.parse(cleanJson);
        
        // Exhaustive Amount Extraction (Handles receipts, reload vouchers, e-pay, etc.)
        var extractedTotal = 0;
        if (parsed.total !== undefined && parsed.total !== null) {
          extractedTotal = typeof parsed.total === 'string' ? parseFloat(parsed.total.replace(/[^0-9.]/g, '')) : Number(parsed.total);
        }
        if (!extractedTotal && parsed.amount) {
          extractedTotal = typeof parsed.amount === 'string' ? parseFloat(parsed.amount.replace(/[^0-9.]/g, '')) : Number(parsed.amount);
        }
        if (!extractedTotal && parsed.subtotal) {
          extractedTotal = typeof parsed.subtotal === 'string' ? parseFloat(parsed.subtotal.replace(/[^0-9.]/g, '')) : Number(parsed.subtotal);
        }
        if (!extractedTotal && parsed.netTotal) {
          extractedTotal = typeof parsed.netTotal === 'string' ? parseFloat(parsed.netTotal.replace(/[^0-9.]/g, '')) : Number(parsed.netTotal);
        }
        if (!extractedTotal && parsed.net_total) {
          extractedTotal = typeof parsed.net_total === 'string' ? parseFloat(parsed.net_total.replace(/[^0-9.]/g, '')) : Number(parsed.net_total);
        }
        if (!extractedTotal && parsed.items && parsed.items.length > 0) {
          var item0 = parsed.items[0];
          extractedTotal = Number(item0.amount) || Number(item0.unitPrice) || Number(item0.price) || 0;
        }

        if (isNaN(extractedTotal) || extractedTotal <= 0) {
          continue; // Try next model or fallback
        }

        parsed.total = extractedTotal;
        parsed.amount = extractedTotal;

        // Fallback for merchant name
        if (!parsed.merchant || parsed.merchant === 'null') {
          parsed.merchant = parsed.store || parsed.shop || parsed.branch || (parsed.items && parsed.items[0] && parsed.items[0].item) || 'Expense';
        }

        // Automatic smart category enhancement
        if (!parsed.category || parsed.category === 'Others' || parsed.category === 'General') {
          const autoCat = categorizeByKeywords(parsed.merchant + ' ' + (parsed.items && parsed.items[0] ? parsed.items[0].item : ''), 'Expense');
          parsed.category = autoCat.category;
        }

        // Normalize currency with fallback to merchant/branch context & user default mode
        const cfg = getConfig();
        const contextStr = [parsed.merchant, parsed.branch, parsed.paymentMethod, parsed.wallet].join(' ');
        if (parsed.currency) {
          parsed.currency = normalizeCurrency(parsed.currency, detectCurrencyFromContext(contextStr, cfg.DEFAULT_CURRENCY));
        } else {
          parsed.currency = detectCurrencyFromContext(contextStr, cfg.DEFAULT_CURRENCY);
        }

        // Standardize paymentMethod & wallet into Credit Card / Cash / Transfer / E-Wallet
        const stdPay = normalizePaymentMethod(parsed.paymentMethod, parsed.wallet, 'Cash');
        parsed.paymentMethod = stdPay;
        parsed.wallet = stdPay;

        // Auto-match registered Credit Card by last 4 digits or issuer name
        if (stdPay === 'Credit Card' || parsed.cardLast4) {
          const matchedCard = matchCreditCardByLast4OrName(parsed.cardLast4, parsed.cardName, getCreditCardsWeb());
          parsed.cardName = matchedCard || String(parsed.cardName || '').trim();
          if (matchedCard) {
            parsed.paymentMethod = 'Credit Card';
            parsed.wallet = 'Credit Card';
          }
        } else {
          parsed.cardName = '';
        }

        Logger.log('Receipt parsed successfully with model: ' + modelName + ' Merchant: ' + parsed.merchant + ' Total: ' + parsed.total + ' ' + parsed.currency + ' [' + parsed.paymentMethod + (parsed.cardName ? ':' + parsed.cardName : '') + ']');
        return parsed;
      } else if (json.error) {
        Logger.log('Model ' + modelName + ' error: ' + json.error.message);
      }
    } catch (err) {
      Logger.log('extractReceiptWithGemini error with ' + modelName + ': ' + err.toString());
    }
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
 * Local Rule-Based Parser (Zero AI cost, splits by comma/newline/semicolon/slash/pipe)
 */
function parseTextLocalRules(text) {
  // Support standard comma, fullwidth comma (\uFF0C), semicolon, newline, slash, pipe
  const rawParts = text.split(/[,;\n\uFF0C/|]+/).map(function(s) { return s.trim(); }).filter(function(s) { return s.length > 0; });
  if (!rawParts.length) return null;

  const cfg = getConfig();
  const defaultCurrency = cfg.DEFAULT_CURRENCY || 'THB';
  const defaultAccount = cfg.DEFAULT_ACCOUNT || 'Personal';
  const cardsList = getCreditCardsWeb();
  const currenciesList = getCurrenciesWeb();
  const customCurrCodes = currenciesList.map(function(c) { return c.code; }).filter(Boolean);
  const today = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyy-MM-dd');
  const results = [];

  for (var i = 0; i < rawParts.length; i++) {
    const part = rawParts[i];
    let cleanPart = part;
    let explicitCurrency = null;
    let explicitPayment = null;
    let explicitCardName = '';
    let explicitAccount = null;
    let explicitClaim = undefined;

    // Detect & strip optional claim tags at end ("รอเบิก", "เบิกแล้ว")
    if (/(?:^|\s)(?:รอเบิก|เบิกคืน|pending)\s*$/i.test(cleanPart)) {
      explicitClaim = 'Pending';
      cleanPart = cleanPart.replace(/\s*(?:รอเบิก|เบิกคืน|pending)\s*$/i, '').trim();
    } else if (/(?:^|\s)(?:เบิกแล้ว|claimed)\s*$/i.test(cleanPart)) {
      explicitClaim = 'Claimed';
      cleanPart = cleanPart.replace(/\s*(?:เบิกแล้ว|claimed)\s*$/i, '').trim();
    }

    // Detect & strip optional account tags at end ("บริษัท", "ส่วนกลาง", "company", "ส่วนตัว", "personal")
    if (/(?:^|\s)(?:บริษัท|ส่วนกลาง|ออฟฟิศ|company|office|corp)\s*$/i.test(cleanPart)) {
      explicitAccount = 'Company';
      cleanPart = cleanPart.replace(/\s*(?:บริษัท|ส่วนกลาง|ออฟฟิศ|company|office|corp)\s*$/i, '').trim();
    } else if (/(?:^|\s)(?:ส่วนตัว|personal|private)\s*$/i.test(cleanPart)) {
      explicitAccount = 'Personal';
      cleanPart = cleanPart.replace(/\s*(?:ส่วนตัว|personal|private)\s*$/i, '').trim();
    }

    // Detect & strip registered Credit Card name at end (e.g. "Lotus 1250 uob", "Grab 15 SGD kbank")
    for (var ci = 0; ci < cardsList.length; ci++) {
      var cNameEsc = cardsList[ci].name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      var cardRegex = new RegExp('(?:^|\\s)(?:บัตร\\s*)?' + cNameEsc + '\\s*$', 'i');
      if (cardRegex.test(cleanPart)) {
        explicitPayment = 'Credit Card';
        explicitCardName = cardsList[ci].name;
        cleanPart = cleanPart.replace(cardRegex, '').trim();
        break;
      }
    }

    // Detect & strip optional payment tags at end
    if (!explicitPayment) {
      if (/(?:^|\s)(?:บัตรเครดิต|รูดบัตร|บัตร|credit\s*card|credit|visa|mastercard|card|\bcc\b)\s*$/i.test(cleanPart)) {
        explicitPayment = 'Credit Card';
        cleanPart = cleanPart.replace(/\s*(?:บัตรเครดิต|รูดบัตร|บัตร|credit\s*card|credit|visa|mastercard|card|\bcc\b)\s*$/i, '');
      } else if (/(?:^|\s)(?:เงินสด|สด|cash|tunai)\s*$/i.test(cleanPart)) {
        explicitPayment = 'Cash';
        cleanPart = cleanPart.replace(/\s*(?:เงินสด|สด|cash|tunai)\s*$/i, '');
      } else if (/(?:^|\s)(?:tng|touch\s*'?n\s*go|e-?wallet|truemoney|grabpay|shopeepay)\s*$/i.test(cleanPart)) {
        explicitPayment = 'E-Wallet';
        cleanPart = cleanPart.replace(/\s*(?:tng|touch\s*'?n\s*go|e-?wallet|truemoney|grabpay|shopeepay)\s*$/i, '');
      } else if (/(?:^|\s)(?:โอน|promptpay|พร้อมเพย์|duitnow|transfer|\bqr\b)\s*$/i.test(cleanPart)) {
        explicitPayment = 'Transfer';
        cleanPart = cleanPart.replace(/\s*(?:โอน|promptpay|พร้อมเพย์|duitnow|transfer|\bqr\b)\s*$/i, '');
      }
    }

    cleanPart = cleanPart.trim();

    // Detect & strip explicit currency markers (dynamic across THB, MYR/RM, USD/$, SGD/S$, JPY/¥, EUR/€, GBP/£, + custom codes)
    const currPatternTokens = ['rm', 'myr', 'ริงกิต', 'thb', 'บาท', 'บ\\.', '฿', 'usd', 'us\\$', '\\$', 'sgd', 's\\$', 'jpy', 'yen', 'เยน', '¥', 'eur', '€', 'gbp', '£', 'cny', 'rmb', 'หยวน', 'krw', '₩', 'hkd', 'twd', 'aud', 'vnd', 'idr'];
    for (var cc = 0; cc < customCurrCodes.length; cc++) {
      var lc = customCurrCodes[cc].toLowerCase();
      if (currPatternTokens.indexOf(lc) === -1) currPatternTokens.push(lc);
    }
    const currUnion = currPatternTokens.join('|');
    const prefixCurrRe = new RegExp('(^|\\s)(' + currUnion + ')\\s*(?=[+-]?\\d)', 'i');
    const suffixCurrRe = new RegExp('(\\d)\\s*(' + currUnion + ')\\s*$', 'i');

    const preM = cleanPart.match(prefixCurrRe);
    const sufM = !preM ? cleanPart.match(suffixCurrRe) : null;
    if (preM) {
      explicitCurrency = normalizeCurrency(preM[2], defaultCurrency);
      cleanPart = cleanPart.replace(prefixCurrRe, '$1');
    } else if (sufM) {
      explicitCurrency = normalizeCurrency(sufM[2], defaultCurrency);
      cleanPart = cleanPart.replace(new RegExp('\\s*(?:' + currUnion + ')\\s*$', 'i'), '');
    }

    cleanPart = cleanPart.trim();

    let merchant = '';
    let amount = 0;
    let explicitType = null;

    // Handle leading '+' or '-' before merchant/item name (e.g. "+ค่าคอม 2000", "+โบนัส 1500 RM", "+เงินเข้า 500")
    if (cleanPart.startsWith('+')) {
      explicitType = 'Income';
      cleanPart = cleanPart.substring(1).trim();
    } else if (cleanPart.startsWith('-') && !/^-\d/.test(cleanPart)) {
      explicitType = 'Expense';
      cleanPart = cleanPart.substring(1).trim();
    }

    // Pattern 1: "[Name] [Amount]" — supports shop names with digits/hyphens like "7-11 66", "99 Speedmart 30", "3BB 590"
    var match1 = cleanPart.match(/^(.+?)\s+[:=-]?\s*([+-]?[\d,]+(?:\.\d+)?)\s*(?:b)?$/i);
    if (!match1) {
      // Also support compact form without space e.g. "กาแฟ65", "ข้าว:60"
      match1 = cleanPart.match(/^([^\d]+?)\s*[:=-]?\s*([+-]?[\d,]+(?:\.\d+)?)\s*(?:b)?$/i);
    }

    // Pattern 2: "[Amount] [Name]" e.g. "65 กาแฟ", "150 taxi", "+50000 เงินเดือน"
    var match2 = cleanPart.match(/^([+-]?[\d,]+(?:\.\d+)?)\s*(?:b)?\s*[:=-]?\s*([^\d]+?)$/i);

    if (match1 && !/^[+-]?[\d,]+(?:\.\d+)?$/.test(match1[1].trim())) {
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
    const resolvedCurrency = explicitCurrency || defaultCurrency;
    const defaultPay = explicitPayment || normalizePaymentMethod(catInfo.paymentMethod, catInfo.wallet, resolvedCurrency === 'MYR' ? 'Cash' : 'Transfer');
    const resolvedAccount = explicitAccount || defaultAccount;
    const resolvedClaim = explicitClaim !== undefined
      ? explicitClaim
      : (resolvedAccount.toLowerCase() === 'company' && catInfo.type !== 'Income' ? 'Pending' : '');

    results.push({
      type: catInfo.type,
      amount: amount,
      merchant: merchant,
      category: catInfo.category,
      wallet: defaultPay,
      paymentMethod: defaultPay,
      date: today,
      description: part,
      source: 'GAS-Rule',
      currency: resolvedCurrency,
      account: resolvedAccount,
      claimStatus: resolvedClaim,
      cardName: explicitCardName
    });
  }

  return results;
}

/**
 * Categorize by Thai & English keywords (Extensive Dictionary)
 */
function categorizeByKeywords(name, explicitType) {
  const lower = name.toLowerCase();

  // Income (skipped only if user explicitly prefixed with '-')
  const incomeKeywords = [
    'เงินเดือน', 'โอที', 'โบนัส', 'ปันผล', 'ดอกเบี้ย', 'เงินคืน', 'คืนเงิน', 'โอนคืน', 'คืนค่า', 'ได้คืน',
    'รับโอน', 'รับเงิน', 'เงินเข้า', 'โอนเข้า', 'ขายของ', 'รายได้', 'จ้าง', 'คอมมิชชั่น',
    'salary', 'bonus', 'dividend', 'interest', 'refund', 'cashback', 'reimburse', 'income', 'earning', 'revenue', 'freelance', 'received'
  ];
  if (explicitType !== 'Expense') {
    for (var i = 0; i < incomeKeywords.length; i++) {
      if (lower.indexOf(incomeKeywords[i]) !== -1) {
        return {
          type: 'Income',
          category: lower.indexOf('salary') !== -1 || lower.indexOf('เงินเดือน') !== -1 ? 'Salary' : 'Other Income',
          wallet: 'Transfer',
          paymentMethod: 'Transfer'
        };
      }
    }
  }

  if (explicitType === 'Income') {
    return { type: 'Income', category: 'Other Income', wallet: 'Transfer', paymentMethod: 'Transfer' };
  }

  // Utilities & Bills (ค่าโทร, เติมเงิน, ค่าน้ำ, ค่าไฟ, เน็ต)
  const utilKeywords = [
    'เติมเงิน', 'เติมเงินมือถือ', 'topup', 'top-up', 'มือถือ', 'โทรศัพท์', 'ค่าโทร', 'ค่าเน็ต', 'เน็ต',
    'เน็ตบ้าน', 'ค่าไฟ', 'ไฟฟ้า', 'ค่าน้ำ', 'ค่าห้อง', 'ค่าคอนโด', 'ค่าเช่า', 'บิล', 'bill', 'electric',
    'water', 'internet', 'rent', 'wifi', 'ais', 'true', 'dtac', 'nt', '3bb', 'pea', 'mea', 'mwa', 'pwa'
  ];
  for (var i = 0; i < utilKeywords.length; i++) {
    if (lower.indexOf(utilKeywords[i]) !== -1) {
      return { type: 'Expense', category: 'Utilities', wallet: 'Bank', paymentMethod: 'Transfer' };
    }
  }

  // Shopping (ซุปเปอร์, ห้าง, เสื้อผ้า, ของใช้)
  const shopKeywords = [
    'econsave', 'อีคอนเซฟ', 'supermarket', 'ซุปเปอร์', 'ซูเปอร์', 'makro', 'แม็คโคร', 'แมคโคร',
    'เซเว่น', '7-11', '711', 'shopee', 'lazada', 'บิ๊กซี', 'big c', 'โลตัส', 'lotus', 'cj', 'ซีเจ',
    'tops', 'ท็อปส์', 'gourmet', 'foodland', 'ฟู้ดแลนด์', 'villamarket', 'วิลล่า', 'donki', 'ดองกิ',
    'ikea', 'อิเกีย', 'mr diy', 'mr.diy', 'watson', 'วัตสัน', 'boots', 'บู๊ทส์',
    'ซื้อของ', 'เสื้อ', 'กางเกง', 'รองเท้า', 'ห้าง', 'shop', 'shopping', 'mall'
  ];
  for (var i = 0; i < shopKeywords.length; i++) {
    if (lower.indexOf(shopKeywords[i]) !== -1) {
      return { type: 'Expense', category: 'Shopping', wallet: 'PromptPay', paymentMethod: 'PromptPay' };
    }
  }

  // Food & Drink
  const foodKeywords = [
    'กาแฟ', 'ชา', 'ข้าว', 'อาหาร', 'ขนม', 'น้ำ', 'นม', 'ก๋วยเตี๋ยว', 'ส้มตำ', 'ชาบู', 'หมูกระทะ',
    'บุฟเฟต์', 'พิซซ่า', 'เบอร์เกอร์', 'เค้ก', 'เบียร์', 'ไวน์', 'เหล้า', 'กิน', 'มื้อ',
    'coffee', 'cafe', 'tea', 'food', 'lunch', 'dinner', 'breakfast', 'meal', 'drink',
    'starbucks', 'kfc', 'mcdonald', 'burger', 'pizza', 'snack', 'water',
    'zus', 'zus coffee', 'speed mart', '99 speed mart', 'speedmart', 'mixue', 'เต่าบิน', 'ชาพะยอม', 'ชาตรามือ', 'อเมซอน', 'amazon'
  ];
  for (var i = 0; i < foodKeywords.length; i++) {
    if (lower.indexOf(foodKeywords[i]) !== -1) {
      return { type: 'Expense', category: 'Food & Drink', wallet: 'PromptPay', paymentMethod: 'PromptPay' };
    }
  }

  // Transportation
  const transKeywords = [
    'taxi', 'แท็กซี่', 'grab', 'แกร็บ', 'bts', 'mrt', 'รถเมล์', 'ค่ารถ', 'น้ำมัน', 'เติมน้ำมัน',
    'ปั๊ม', 'ทางด่วน', 'วิน', 'มอเตอร์ไซค์', 'ค่าเรือ', 'ที่จอดรถ', 'fuel', 'gas', 'train', 'bus', 'transport', 'parking',
    'shell', 'ptt', 'บางจาก', 'caltex', 'esso', 'bpt', 'easy pass', 'm-flow', 'srt', 'แอร์พอร์ตลิงก์'
  ];
  for (var i = 0; i < transKeywords.length; i++) {
    if (lower.indexOf(transKeywords[i]) !== -1) {
      return { type: 'Expense', category: 'Transportation', wallet: 'PromptPay', paymentMethod: 'PromptPay' };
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
    'โรงแรม', 'รีสอร์ท', 'ที่พัก', 'เครื่องบิน', 'ตั๋ว', 'เที่ยว', 'hotel', 'flight', 'resort', 'travel', 'trip', 'agoda', 'booking'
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
  const modelsToTry = ['gemini-flash-lite-latest', 'gemini-3.5-flash-lite', 'gemini-3.8-flash'];
  const cfg = getConfig();
  const defaultCurr = cfg.DEFAULT_CURRENCY || 'THB';
  const defaultAcc = cfg.DEFAULT_ACCOUNT || 'Personal';
  const today = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyy-MM-dd');
  const prompt = 'Current Date: ' + today + '. Default Currency: ' + defaultCurr + '. Default Account: ' + defaultAcc + '. Parse this text input into an array of transaction JSON objects. Input text: ' + text + '. Extract fields: type (Income|Expense), amount (number), currency ("MYR" if RM/MYR/Ringgit/ริงกิต is mentioned, "THB" if ฿/THB/Baht/บาท is mentioned, otherwise "' + defaultCurr + '"), account ("Company" if บริษัท/ส่วนกลาง/company/office is mentioned, "Personal" if ส่วนตัว/personal is mentioned, otherwise "' + defaultAcc + '"), claimStatus ("Pending" if รอเบิก/เบิกคืน or Company expense, "Claimed" if เบิกแล้ว, otherwise ""), merchant, category, paymentMethod ("Credit Card" if credit/visa/mastercard/card/บัตรเครดิต/รูดบัตร/บัตร is mentioned, "Cash" if cash/เงินสด/สด is mentioned, "E-Wallet" if TnG/TrueMoney/GrabPay/wallet is mentioned, "Transfer" if PromptPay/โอน/QR/bank is mentioned, otherwise "Cash"), wallet (same as paymentMethod), date (YYYY-MM-DD), description. Use ' + today + ' as the default date if the user text does not explicitly specify a different date. If merchant is not a specific shop name, use the item or expense name (such as Coffee, Taxi, Lunch) as merchant. Never return null or empty for merchant. Return JSON array ONLY.';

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

  for (var m = 0; m < modelsToTry.length; m++) {
    const modelName = modelsToTry[m];
    const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + modelName + ':generateContent?key=' + apiKey;

    try {
      const response = UrlFetchApp.fetch(url, options);
      const json = JSON.parse(response.getContentText());

      if (json.candidates && json.candidates[0].content && json.candidates[0].content.parts && json.candidates[0].content.parts[0].text) {
        const respText = json.candidates[0].content.parts[0].text;
        const cleanJson = respText.replace(/```json/gi, '').replace(/```/gi, '').trim();
        const arr = JSON.parse(cleanJson);
        if (Array.isArray(arr)) {
          for (var i = 0; i < arr.length; i++) {
            arr[i].currency = normalizeCurrency(arr[i].currency, defaultCurr);
            const stdP = normalizePaymentMethod(arr[i].paymentMethod, arr[i].wallet, 'Cash');
            arr[i].paymentMethod = stdP;
            arr[i].wallet = stdP;
            arr[i].account = resolveAccountName(arr[i].account, null, defaultAcc);
            if (arr[i].claimStatus !== undefined) {
              arr[i].claimStatus = normalizeClaimStatus(arr[i].claimStatus);
            } else if (arr[i].account.toLowerCase() === 'company' && arr[i].type !== 'Income') {
              arr[i].claimStatus = 'Pending';
            }
          }
        }
        return arr;
      }
    } catch (err) {
      Logger.log('parseQuickEntryWithGemini error with ' + modelName + ': ' + err.toString());
    }
  }
  return [];
}