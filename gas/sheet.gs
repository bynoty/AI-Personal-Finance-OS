/**
 * Google Sheets Database Controller
 */

function ensureSheetsStructure(ss) {
  let txSheet = ss.getSheetByName('Transactions');
  if (!txSheet) {
    txSheet = ss.insertSheet('Transactions');
    txSheet.appendRow([
      'ID', 'Date', 'Time', 'Type', 'Amount', 'Merchant', 'Branch', 
      'Category', 'Wallet', 'Payment Method', 'Description', 'Remark', 
      'Subtotal', 'Discount', 'VAT', 'Total', 'Attachment URL', 'Source', 'Created At', 'Currency',
      'Account', 'Claim Status', 'Card Name'
    ]);
  } else {
    // Ensure backwards-compatible Columns 20 (Currency), 21 (Account), 22 (Claim Status), 23 (Card Name)
    if (!String(txSheet.getRange(1, 20).getValue() || '').trim()) {
      txSheet.getRange(1, 20).setValue('Currency');
    }
    if (!String(txSheet.getRange(1, 21).getValue() || '').trim()) {
      txSheet.getRange(1, 21).setValue('Account');
    }
    if (!String(txSheet.getRange(1, 22).getValue() || '').trim()) {
      txSheet.getRange(1, 22).setValue('Claim Status');
    }
    if (!String(txSheet.getRange(1, 23).getValue() || '').trim()) {
      txSheet.getRange(1, 23).setValue('Card Name');
    }
  }

  let itemSheet = ss.getSheetByName('ReceiptItems');
  if (!itemSheet) {
    itemSheet = ss.insertSheet('ReceiptItems');
    itemSheet.appendRow([
      'Transaction ID', 'Merchant', 'Date', 'Item Name', 'Qty', 'Unit Price', 'Amount'
    ]);
  }

  let accSheet = ss.getSheetByName('Accounts');
  if (!accSheet) {
    accSheet = ss.insertSheet('Accounts');
    accSheet.appendRow(['Name', 'Label', 'Icon', 'Color', 'BudgetTHB', 'BudgetMYR']);
    accSheet.appendRow(['Personal', 'ส่วนตัว (Personal)', '👤', 'slate', 25000, 3500]);
    accSheet.appendRow(['Company', 'ส่วนกลาง (Company)', '🏢', 'indigo', 50000, 6000]);
  }

  let currSheet = ss.getSheetByName('Currencies');
  if (!currSheet) {
    const cfg = getConfig();
    currSheet = ss.insertSheet('Currencies');
    currSheet.appendRow(['Code', 'Symbol', 'Flag', 'RateToTHB']);
    currSheet.appendRow(['THB', '฿', '🇹🇭', 1]);
    currSheet.appendRow(['MYR', 'RM', '🇲🇾', cfg.MYR_TO_THB_RATE || 8.20]);
    currSheet.appendRow(['USD', '$', '🇺🇸', 34.50]);
    currSheet.appendRow(['SGD', 'S$', '🇸🇬', 26.00]);
    currSheet.appendRow(['JPY', '¥', '🇯🇵', 0.23]);
  }

  let cardSheet = ss.getSheetByName('CreditCards');
  if (!cardSheet) {
    cardSheet = ss.insertSheet('CreditCards');
    cardSheet.appendRow(['Name', 'Last4', 'Bank', 'BillingDay', 'DueDay', 'CreditLimit', 'RemindDaysBefore']);
    cardSheet.appendRow(['UOB', '', 'UOB', '', '', 0, 3]);
    cardSheet.appendRow(['KBank', '', 'Kasikornbank', '', '', 0, 3]);
    cardSheet.appendRow(['SCB', '', 'SCB', '', '', 0, 3]);
    cardSheet.appendRow(['KTC', '', 'KTC', '', '', 0, 3]);
  } else {
    if (!String(cardSheet.getRange(1, 5).getValue() || '').trim()) {
      cardSheet.getRange(1, 5).setValue('DueDay');
    }
    if (!String(cardSheet.getRange(1, 6).getValue() || '').trim()) {
      cardSheet.getRange(1, 6).setValue('CreditLimit');
    }
    if (!String(cardSheet.getRange(1, 7).getValue() || '').trim()) {
      cardSheet.getRange(1, 7).setValue('RemindDaysBefore');
    }
  }

  let cardPaySheet = ss.getSheetByName('CardPayments');
  if (!cardPaySheet) {
    cardPaySheet = ss.insertSheet('CardPayments');
    cardPaySheet.appendRow(['CardName', 'BillingMonth', 'PaidAmount', 'PaidDate', 'Status', 'Note']);
  }

  let paySheet = ss.getSheetByName('PaymentMethods');
  if (!paySheet) {
    paySheet = ss.insertSheet('PaymentMethods');
    paySheet.appendRow(['Name', 'Label', 'Icon']);
    paySheet.appendRow(['Cash', 'เงินสด (Cash)', '💵']);
    paySheet.appendRow(['Credit Card', 'บัตรเครดิต (Credit)', '💳']);
    paySheet.appendRow(['Transfer', 'โอน/QR', '📱']);
    paySheet.appendRow(['E-Wallet', 'E-Wallet', '📲']);
  }
}

function getCurrenciesWeb() {
  const cfg = getConfig();
  const fallback = [
    { code: 'THB', symbol: '฿', flag: '🇹🇭', rateToTHB: 1 },
    { code: 'MYR', symbol: 'RM', flag: '🇲🇾', rateToTHB: cfg.MYR_TO_THB_RATE || 8.20 },
    { code: 'USD', symbol: '$', flag: '🇺🇸', rateToTHB: 34.50 },
    { code: 'SGD', symbol: 'S$', flag: '🇸🇬', rateToTHB: 26.00 },
    { code: 'JPY', symbol: '¥', flag: '🇯🇵', rateToTHB: 0.23 }
  ];
  try {
    let ss = null;
    try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) {}
    if (!ss && cfg.SPREADSHEET_ID) ss = SpreadsheetApp.openById(cfg.SPREADSHEET_ID);
    if (!ss) return fallback;

    ensureSheetsStructure(ss);
    const currSheet = ss.getSheetByName('Currencies');
    if (!currSheet) return fallback;

    const rows = currSheet.getDataRange().getDisplayValues();
    if (rows.length <= 1) return fallback;

    const list = [];
    for (let i = 1; i < rows.length; i++) {
      const code = normalizeCurrency(rows[i][0], '');
      if (!code) continue;
      const built = BUILTIN_CURRENCIES[code] || { symbol: code, flag: '💱', rateToTHB: 1 };
      const rateVal = parseFloat(String(rows[i][3] || '').replace(/,/g, ''));
      list.push({
        code: code,
        symbol: String(rows[i][1] || built.symbol).trim(),
        flag: String(rows[i][2] || built.flag).trim(),
        rateToTHB: code === 'THB' ? 1 : ((!isNaN(rateVal) && rateVal > 0) ? rateVal : built.rateToTHB)
      });
    }
    return list.length > 0 ? list : fallback;
  } catch (err) {
    Logger.log('getCurrenciesWeb error: ' + err.toString());
    return fallback;
  }
}

function addCurrencyWeb(code, symbol, flag, rateToTHB) {
  try {
    const cleanCode = normalizeCurrency(code, '');
    if (!cleanCode || !/^[A-Z]{3}$/.test(cleanCode)) {
      return { success: false, error: 'กรุณาระบุรหัสสกุลเงิน 3 ตัวอักษร (เช่น EUR, CNY, VND, GBP)' };
    }
    const rateNum = parseFloat(rateToTHB);
    if (cleanCode !== 'THB' && (isNaN(rateNum) || rateNum <= 0)) {
      return { success: false, error: 'กรุณาระบุอัตราแลกเปลี่ยนเทียบเป็นบาทให้ถูกต้อง' };
    }

    const cfg = getConfig();
    let ss = null;
    try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) {}
    if (!ss && cfg.SPREADSHEET_ID) ss = SpreadsheetApp.openById(cfg.SPREADSHEET_ID);
    if (!ss) throw new Error('Spreadsheet not found');

    ensureSheetsStructure(ss);
    const existing = getCurrenciesWeb();
    for (let i = 0; i < existing.length; i++) {
      if (existing[i].code === cleanCode) {
        return { success: false, error: 'มีสกุลเงิน ' + cleanCode + ' อยู่แล้วครับ' };
      }
    }

    const built = BUILTIN_CURRENCIES[cleanCode] || { symbol: cleanCode, flag: '💱' };
    const cleanSym = String(symbol || built.symbol).trim() || cleanCode;
    const cleanFlag = String(flag || built.flag).trim() || '💱';
    const finalRate = cleanCode === 'THB' ? 1 : Math.round(rateNum * 10000) / 10000;

    const currSheet = ss.getSheetByName('Currencies');
    const nextRow = currSheet.getLastRow() + 1;
    currSheet.getRange(nextRow, 1, 1, 3).setNumberFormat('@');
    currSheet.getRange(nextRow, 1, 1, 4).setValues([[cleanCode, cleanSym, cleanFlag, finalRate]]);
    SpreadsheetApp.flush();
    clearMetadataCache();
    return { success: true, currency: cleanCode, currencies: getCurrenciesWeb() };
  } catch (err) {
    return { success: false, error: err.message || err.toString() };
  }
}

function updateCurrencyRateWeb(code, rateToTHB) {
  try {
    const cleanCode = normalizeCurrency(code, 'MYR');
    if (cleanCode === 'THB') return { success: true, code: 'THB', rate: 1, currencies: getCurrenciesWeb() };
    const rateNum = parseFloat(rateToTHB);
    if (isNaN(rateNum) || rateNum <= 0 || rateNum > 10000) {
      return { success: false, error: 'กรุณาระบุอัตราแลกเปลี่ยนที่ถูกต้อง' };
    }
    const rounded = Math.round(rateNum * 10000) / 10000;

    const cfg = getConfig();
    let ss = null;
    try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) {}
    if (!ss && cfg.SPREADSHEET_ID) ss = SpreadsheetApp.openById(cfg.SPREADSHEET_ID);
    if (!ss) throw new Error('Spreadsheet not found');

    ensureSheetsStructure(ss);
    const currSheet = ss.getSheetByName('Currencies');
    const rows = currSheet.getDataRange().getDisplayValues();
    let updated = false;
    for (let i = 1; i < rows.length; i++) {
      if (normalizeCurrency(rows[i][0], '') === cleanCode) {
        currSheet.getRange(i + 1, 4).setValue(rounded);
        updated = true;
        break;
      }
    }
    if (!updated) {
      const built = BUILTIN_CURRENCIES[cleanCode] || { symbol: cleanCode, flag: '💱' };
      const nextRow = currSheet.getLastRow() + 1;
      currSheet.getRange(nextRow, 1, 1, 3).setNumberFormat('@');
      currSheet.getRange(nextRow, 1, 1, 4).setValues([[cleanCode, built.symbol, built.flag, rounded]]);
    }
    if (cleanCode === 'MYR') {
      PropertiesService.getScriptProperties().setProperty('MYR_TO_THB_RATE', String(rounded));
    }
    SpreadsheetApp.flush();
    clearMetadataCache();
    return { success: true, code: cleanCode, rate: rounded, currencies: getCurrenciesWeb() };
  } catch (err) {
    return { success: false, error: err.message || err.toString() };
  }
}

function parseCardDayField(val) {
  const n = parseInt(String(val || '').replace(/\D/g, ''), 10);
  return (!isNaN(n) && n >= 1 && n <= 31) ? String(n) : '';
}

function getCreditCardsWeb() {
  const fallback = [
    { name: 'UOB', last4: '', bank: 'UOB', billingDay: '', dueDay: '', creditLimit: 0, remindDaysBefore: 3 },
    { name: 'KBank', last4: '', bank: 'Kasikornbank', billingDay: '', dueDay: '', creditLimit: 0, remindDaysBefore: 3 },
    { name: 'SCB', last4: '', bank: 'SCB', billingDay: '', dueDay: '', creditLimit: 0, remindDaysBefore: 3 },
    { name: 'KTC', last4: '', bank: 'KTC', billingDay: '', dueDay: '', creditLimit: 0, remindDaysBefore: 3 }
  ];
  try {
    const cfg = getConfig();
    let ss = null;
    try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) {}
    if (!ss && cfg.SPREADSHEET_ID) ss = SpreadsheetApp.openById(cfg.SPREADSHEET_ID);
    if (!ss) return fallback;

    ensureSheetsStructure(ss);
    const cardSheet = ss.getSheetByName('CreditCards');
    if (!cardSheet) return fallback;

    const rows = cardSheet.getDataRange().getDisplayValues();
    if (rows.length <= 1) return fallback;

    const list = [];
    for (let i = 1; i < rows.length; i++) {
      const name = String(rows[i][0] || '').trim();
      if (!name) continue;
      const limitVal = parseFloat(String(rows[i][5] || '0').replace(/,/g, ''));
      const remindVal = parseInt(String(rows[i][6] || '3').replace(/\D/g, ''), 10);
      list.push({
        name: name,
        last4: String(rows[i][1] || '').replace(/\D/g, '').slice(-4),
        bank: String(rows[i][2] || '').trim(),
        billingDay: parseCardDayField(rows[i][3]),
        dueDay: parseCardDayField(rows[i][4]),
        creditLimit: (!isNaN(limitVal) && limitVal > 0) ? limitVal : 0,
        remindDaysBefore: (!isNaN(remindVal) && remindVal >= 0 && remindVal <= 15) ? remindVal : 3
      });
    }
    return list.length > 0 ? list : fallback;
  } catch (err) {
    Logger.log('getCreditCardsWeb error: ' + err.toString());
    return fallback;
  }
}

function addCreditCardWeb(name, last4, bank, billingDay, dueDay, creditLimit, remindDaysBefore) {
  try {
    const cleanName = String(name || '').trim().substring(0, 30);
    if (!cleanName) return { success: false, error: 'กรุณาระบุชื่อบัตรเครดิต' };

    const cfg = getConfig();
    let ss = null;
    try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) {}
    if (!ss && cfg.SPREADSHEET_ID) ss = SpreadsheetApp.openById(cfg.SPREADSHEET_ID);
    if (!ss) throw new Error('Spreadsheet not found');

    ensureSheetsStructure(ss);
    const existing = getCreditCardsWeb();
    for (let i = 0; i < existing.length; i++) {
      if (existing[i].name.toLowerCase() === cleanName.toLowerCase()) {
        return { success: false, error: 'มีบัตร "' + existing[i].name + '" อยู่แล้วครับ' };
      }
    }

    const cleanLast4 = String(last4 || '').replace(/\D/g, '').slice(-4);
    const cleanBank = String(bank || cleanName).trim();
    const cleanBill = parseCardDayField(billingDay);
    const cleanDue = parseCardDayField(dueDay);
    const limitNum = parseFloat(String(creditLimit || '0').replace(/,/g, ''));
    const cleanLimit = (!isNaN(limitNum) && limitNum > 0) ? limitNum : 0;
    const remNum = parseInt(String(remindDaysBefore === undefined || remindDaysBefore === '' ? '3' : remindDaysBefore), 10);
    const cleanRemind = (!isNaN(remNum) && remNum >= 0 && remNum <= 15) ? remNum : 3;

    const cardSheet = ss.getSheetByName('CreditCards');
    const nextRow = cardSheet.getLastRow() + 1;
    cardSheet.getRange(nextRow, 1, 1, 5).setNumberFormat('@');
    cardSheet.getRange(nextRow, 1, 1, 7).setValues([[cleanName, cleanLast4, cleanBank, cleanBill, cleanDue, cleanLimit, cleanRemind]]);
    SpreadsheetApp.flush();
    clearMetadataCache();
    return { success: true, card: cleanName, creditCards: getCreditCardsWeb() };
  } catch (err) {
    return { success: false, error: err.message || err.toString() };
  }
}

function updateCreditCardWeb(name, updates) {
  try {
    const cleanName = String(name || '').trim();
    if (!cleanName) return { success: false, error: 'ไม่พบชื่อบัตรเครดิต' };
    const u = updates || {};

    const cfg = getConfig();
    let ss = null;
    try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) {}
    if (!ss && cfg.SPREADSHEET_ID) ss = SpreadsheetApp.openById(cfg.SPREADSHEET_ID);
    if (!ss) throw new Error('Spreadsheet not found');

    ensureSheetsStructure(ss);
    const cardSheet = ss.getSheetByName('CreditCards');
    const rows = cardSheet.getDataRange().getDisplayValues();
    let rowIndex = -1;
    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][0] || '').trim().toLowerCase() === cleanName.toLowerCase()) {
        rowIndex = i + 1;
        break;
      }
    }
    if (rowIndex === -1) return { success: false, error: 'ไม่พบบัตร "' + cleanName + '" ในระบบ' };

    const cur = rows[rowIndex - 1];
    const finalName = String(cur[0] || cleanName).trim();
    const finalLast4 = u.last4 !== undefined ? String(u.last4 || '').replace(/\D/g, '').slice(-4) : String(cur[1] || '').replace(/\D/g, '').slice(-4);
    const finalBank = u.bank !== undefined ? String(u.bank || '').trim() : String(cur[2] || '').trim();
    const finalBill = u.billingDay !== undefined ? parseCardDayField(u.billingDay) : parseCardDayField(cur[3]);
    const finalDue = u.dueDay !== undefined ? parseCardDayField(u.dueDay) : parseCardDayField(cur[4]);
    const limitNum = u.creditLimit !== undefined ? parseFloat(String(u.creditLimit || '0').replace(/,/g, '')) : parseFloat(String(cur[5] || '0').replace(/,/g, ''));
    const finalLimit = (!isNaN(limitNum) && limitNum > 0) ? limitNum : 0;
    const remNum = u.remindDaysBefore !== undefined ? parseInt(String(u.remindDaysBefore), 10) : parseInt(String(cur[6] || '3'), 10);
    const finalRemind = (!isNaN(remNum) && remNum >= 0 && remNum <= 15) ? remNum : 3;

    cardSheet.getRange(rowIndex, 1, 1, 5).setNumberFormat('@');
    cardSheet.getRange(rowIndex, 1, 1, 7).setValues([[finalName, finalLast4, finalBank, finalBill, finalDue, finalLimit, finalRemind]]);
    SpreadsheetApp.flush();
    clearMetadataCache();
    return { success: true, creditCards: getCreditCardsWeb() };
  } catch (err) {
    return { success: false, error: err.message || err.toString() };
  }
}

function getCardPaymentsWeb() {
  try {
    const cfg = getConfig();
    let ss = null;
    try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) {}
    if (!ss && cfg.SPREADSHEET_ID) ss = SpreadsheetApp.openById(cfg.SPREADSHEET_ID);
    if (!ss) return [];

    ensureSheetsStructure(ss);
    const sheet = ss.getSheetByName('CardPayments');
    if (!sheet) return [];

    const rows = sheet.getDataRange().getDisplayValues();
    const list = [];
    for (let i = 1; i < rows.length; i++) {
      const cardName = String(rows[i][0] || '').trim();
      const billingMonth = String(rows[i][1] || '').trim();
      if (!cardName || !billingMonth) continue;
      list.push({
        cardName: cardName,
        billingMonth: billingMonth,
        paidAmount: parseFloat(String(rows[i][2] || '0').replace(/,/g, '')) || 0,
        paidDate: String(rows[i][3] || '').trim(),
        status: String(rows[i][4] || 'Paid').trim(),
        note: String(rows[i][5] || '').trim()
      });
    }
    return list;
  } catch (err) {
    Logger.log('getCardPaymentsWeb error: ' + err.toString());
    return [];
  }
}

function markCardBillPaidWeb(cardName, billingMonth, paidAmount, note) {
  try {
    const cleanCard = String(cardName || '').trim();
    const cleanMonth = String(billingMonth || '').trim();
    if (!cleanCard || !/^\d{4}-\d{2}$/.test(cleanMonth)) {
      return { success: false, error: 'ข้อมูลชื่อบัตรหรือรอบเดือนไม่ถูกต้อง' };
    }
    const amt = parseFloat(String(paidAmount || '0').replace(/,/g, '')) || 0;
    const paidDate = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyy-MM-dd');
    const cleanNote = String(note || '').trim();

    const cfg = getConfig();
    let ss = null;
    try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) {}
    if (!ss && cfg.SPREADSHEET_ID) ss = SpreadsheetApp.openById(cfg.SPREADSHEET_ID);
    if (!ss) throw new Error('Spreadsheet not found');

    ensureSheetsStructure(ss);
    const sheet = ss.getSheetByName('CardPayments');
    const rows = sheet.getDataRange().getDisplayValues();
    let rowIndex = -1;
    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][0] || '').trim().toLowerCase() === cleanCard.toLowerCase() &&
          String(rows[i][1] || '').trim() === cleanMonth) {
        rowIndex = i + 1;
        break;
      }
    }

    if (rowIndex === -1) {
      rowIndex = sheet.getLastRow() + 1;
    }
    sheet.getRange(rowIndex, 1, 1, 2).setNumberFormat('@');
    sheet.getRange(rowIndex, 4, 1, 3).setNumberFormat('@');
    sheet.getRange(rowIndex, 1, 1, 6).setValues([[cleanCard, cleanMonth, amt, paidDate, 'Paid', cleanNote]]);
    SpreadsheetApp.flush();
    return { success: true, cardPayments: getCardPaymentsWeb() };
  } catch (err) {
    return { success: false, error: err.message || err.toString() };
  }
}

function unmarkCardBillPaidWeb(cardName, billingMonth) {
  try {
    const cleanCard = String(cardName || '').trim();
    const cleanMonth = String(billingMonth || '').trim();
    if (!cleanCard || !cleanMonth) return { success: false, error: 'ข้อมูลไม่ครบถ้วน' };

    const cfg = getConfig();
    let ss = null;
    try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) {}
    if (!ss && cfg.SPREADSHEET_ID) ss = SpreadsheetApp.openById(cfg.SPREADSHEET_ID);
    if (!ss) throw new Error('Spreadsheet not found');

    ensureSheetsStructure(ss);
    const sheet = ss.getSheetByName('CardPayments');
    const rows = sheet.getDataRange().getDisplayValues();
    for (let i = rows.length - 1; i >= 1; i--) {
      if (String(rows[i][0] || '').trim().toLowerCase() === cleanCard.toLowerCase() &&
          String(rows[i][1] || '').trim() === cleanMonth) {
        sheet.deleteRow(i + 1);
      }
    }
    SpreadsheetApp.flush();
    return { success: true, cardPayments: getCardPaymentsWeb() };
  } catch (err) {
    return { success: false, error: err.message || err.toString() };
  }
}

function matchCreditCardByLast4OrName(last4, rawName, cardsList) {
  const list = Array.isArray(cardsList) && cardsList.length ? cardsList : getCreditCardsWeb();
  const cleanLast4 = String(last4 || '').replace(/\D/g, '').slice(-4);
  if (cleanLast4 && cleanLast4.length === 4) {
    for (let i = 0; i < list.length; i++) {
      if (list[i].last4 && list[i].last4 === cleanLast4) {
        return list[i].name;
      }
    }
  }
  const cleanRaw = String(rawName || '').trim().toLowerCase();
  if (cleanRaw) {
    for (let i = 0; i < list.length; i++) {
      const cName = list[i].name.toLowerCase();
      const cBank = String(list[i].bank || '').toLowerCase();
      if (cleanRaw === cName || (cBank && cleanRaw === cBank) || cleanRaw.indexOf(cName) !== -1) {
        return list[i].name;
      }
    }
  }
  return '';
}

function deleteAccountWeb(name) {
  try {
    const clean = String(name || '').trim();
    if (!clean) return { success: false, error: 'กรุณาระบุชื่อบัญชี' };
    if (clean.toLowerCase() === 'personal') {
      return { success: false, error: 'ไม่สามารถลบบัญชีหลัก Personal ได้ครับ' };
    }
    const cfg = getConfig();
    let ss = null;
    try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) {}
    if (!ss && cfg.SPREADSHEET_ID) ss = SpreadsheetApp.openById(cfg.SPREADSHEET_ID);
    if (!ss) throw new Error('Spreadsheet not found');

    const sheet = ss.getSheetByName('Accounts');
    if (!sheet) throw new Error('Accounts sheet not found');
    const rows = sheet.getDataRange().getDisplayValues();
    let deleted = false;
    for (let i = rows.length - 1; i >= 1; i--) {
      if (String(rows[i][0] || '').trim().toLowerCase() === clean.toLowerCase()) {
        sheet.deleteRow(i + 1);
        deleted = true;
      }
    }
    if (!deleted) return { success: false, error: 'ไม่พบบัญชี "' + clean + '"' };
    if (String(cfg.DEFAULT_ACCOUNT || '').toLowerCase() === clean.toLowerCase()) {
      setDefaultAccountMode('Personal');
    }
    SpreadsheetApp.flush();
    clearMetadataCache();
    return { success: true, accounts: getAccountsWeb() };
  } catch (err) {
    return { success: false, error: err.message || err.toString() };
  }
}

function deleteCurrencyWeb(code) {
  try {
    const clean = normalizeCurrency(code, '');
    if (!clean) return { success: false, error: 'กรุณาระบุรหัสสกุลเงิน' };
    if (clean === 'THB') {
      return { success: false, error: 'ไม่สามารถลบสกุลเงินหลัก THB ได้ครับ' };
    }
    const cfg = getConfig();
    let ss = null;
    try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) {}
    if (!ss && cfg.SPREADSHEET_ID) ss = SpreadsheetApp.openById(cfg.SPREADSHEET_ID);
    if (!ss) throw new Error('Spreadsheet not found');

    const sheet = ss.getSheetByName('Currencies');
    if (!sheet) throw new Error('Currencies sheet not found');
    const rows = sheet.getDataRange().getDisplayValues();
    let deleted = false;
    for (let i = rows.length - 1; i >= 1; i--) {
      if (normalizeCurrency(rows[i][0], '') === clean) {
        sheet.deleteRow(i + 1);
        deleted = true;
      }
    }
    if (!deleted) return { success: false, error: 'ไม่พบสกุลเงิน ' + clean };
    if (String(cfg.DEFAULT_CURRENCY || '').toUpperCase() === clean) {
      setDefaultCurrencyMode('THB');
    }
    SpreadsheetApp.flush();
    clearMetadataCache();
    return { success: true, currencies: getCurrenciesWeb() };
  } catch (err) {
    return { success: false, error: err.message || err.toString() };
  }
}

function deleteCreditCardWeb(name) {
  try {
    const clean = String(name || '').trim();
    if (!clean) return { success: false, error: 'กรุณาระบุชื่อบัตร' };
    const cfg = getConfig();
    let ss = null;
    try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) {}
    if (!ss && cfg.SPREADSHEET_ID) ss = SpreadsheetApp.openById(cfg.SPREADSHEET_ID);
    if (!ss) throw new Error('Spreadsheet not found');

    const sheet = ss.getSheetByName('CreditCards');
    if (!sheet) throw new Error('CreditCards sheet not found');
    const rows = sheet.getDataRange().getDisplayValues();
    let deleted = false;
    for (let i = rows.length - 1; i >= 1; i--) {
      if (String(rows[i][0] || '').trim().toLowerCase() === clean.toLowerCase()) {
        sheet.deleteRow(i + 1);
        deleted = true;
      }
    }
    if (!deleted) return { success: false, error: 'ไม่พบบัตร "' + clean + '"' };
    SpreadsheetApp.flush();
    clearMetadataCache();
    return { success: true, creditCards: getCreditCardsWeb() };
  } catch (err) {
    return { success: false, error: err.message || err.toString() };
  }
}

function getPaymentMethodsWeb() {
  const fallback = [
    { name: 'Cash', label: 'เงินสด (Cash)', icon: '💵' },
    { name: 'Credit Card', label: 'บัตรเครดิต (Credit)', icon: '💳' },
    { name: 'Transfer', label: 'โอน/QR', icon: '📱' },
    { name: 'E-Wallet', label: 'E-Wallet', icon: '📲' }
  ];
  try {
    const cfg = getConfig();
    let ss = null;
    try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) {}
    if (!ss && cfg.SPREADSHEET_ID) ss = SpreadsheetApp.openById(cfg.SPREADSHEET_ID);
    if (!ss) return fallback;

    ensureSheetsStructure(ss);
    const sheet = ss.getSheetByName('PaymentMethods');
    if (!sheet) return fallback;

    const rows = sheet.getDataRange().getDisplayValues();
    if (rows.length <= 1) return fallback;

    const list = [];
    for (let i = 1; i < rows.length; i++) {
      const name = String(rows[i][0] || '').trim();
      if (!name) continue;
      list.push({
        name: name,
        label: String(rows[i][1] || name).trim(),
        icon: String(rows[i][2] || '💰').trim()
      });
    }
    return list.length > 0 ? list : fallback;
  } catch (err) {
    Logger.log('getPaymentMethodsWeb error: ' + err.toString());
    return fallback;
  }
}

function addPaymentMethodWeb(name, icon) {
  try {
    const cleanName = String(name || '').trim().substring(0, 30);
    if (!cleanName) return { success: false, error: 'กรุณาระบุชื่อช่องทางชำระเงิน' };
    const cfg = getConfig();
    let ss = null;
    try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) {}
    if (!ss && cfg.SPREADSHEET_ID) ss = SpreadsheetApp.openById(cfg.SPREADSHEET_ID);
    if (!ss) throw new Error('Spreadsheet not found');

    ensureSheetsStructure(ss);
    const existing = getPaymentMethodsWeb();
    for (let i = 0; i < existing.length; i++) {
      if (existing[i].name.toLowerCase() === cleanName.toLowerCase()) {
        return { success: false, error: 'มีช่องทาง "' + existing[i].name + '" อยู่แล้วครับ' };
      }
    }

    const cleanIcon = String(icon || '💰').trim() || '💰';
    const sheet = ss.getSheetByName('PaymentMethods');
    const nextRow = sheet.getLastRow() + 1;
    sheet.getRange(nextRow, 1, 1, 3).setNumberFormat('@');
    sheet.getRange(nextRow, 1, 1, 3).setValues([[cleanName, cleanName, cleanIcon]]);
    SpreadsheetApp.flush();
    clearMetadataCache();
    return { success: true, paymentMethod: cleanName, paymentMethods: getPaymentMethodsWeb() };
  } catch (err) {
    return { success: false, error: err.message || err.toString() };
  }
}

function deletePaymentMethodWeb(name) {
  try {
    const clean = String(name || '').trim();
    if (!clean) return { success: false, error: 'กรุณาระบุชื่อช่องทาง' };
    if (clean.toLowerCase() === 'cash' || clean.toLowerCase() === 'credit card') {
      return { success: false, error: 'ไม่สามารถลบช่องทางหลัก Cash / Credit Card ได้ครับ' };
    }
    const cfg = getConfig();
    let ss = null;
    try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) {}
    if (!ss && cfg.SPREADSHEET_ID) ss = SpreadsheetApp.openById(cfg.SPREADSHEET_ID);
    if (!ss) throw new Error('Spreadsheet not found');

    const sheet = ss.getSheetByName('PaymentMethods');
    if (!sheet) throw new Error('PaymentMethods sheet not found');
    const rows = sheet.getDataRange().getDisplayValues();
    let deleted = false;
    for (let i = rows.length - 1; i >= 1; i--) {
      if (String(rows[i][0] || '').trim().toLowerCase() === clean.toLowerCase()) {
        sheet.deleteRow(i + 1);
        deleted = true;
      }
    }
    if (!deleted) return { success: false, error: 'ไม่พบช่องทาง "' + clean + '"' };
    SpreadsheetApp.flush();
    clearMetadataCache();
    return { success: true, paymentMethods: getPaymentMethodsWeb() };
  } catch (err) {
    return { success: false, error: err.message || err.toString() };
  }
}

function clearMetadataCache() {
  try {
    CacheService.getScriptCache().remove('FIN_META_V1');
  } catch (e) {}
}

/**
 * Single-pass fast bootstrap loader for Live Dashboard.
 * Opens the Spreadsheet ONCE, caches metadata in CacheService (5 min), and returns everything in 1 RPC call.
 */
function getDashboardBootstrapData(forceRefresh) {
  const cfg = getConfig();
  let ss = null;
  try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) {}
  if (!ss && cfg.SPREADSHEET_ID) {
    try { ss = SpreadsheetApp.openById(cfg.SPREADSHEET_ID); } catch (e) {}
  }

  let meta = null;
  const cache = (typeof CacheService !== 'undefined') ? CacheService.getScriptCache() : null;

  if (forceRefresh && cache) {
    try { cache.remove('FIN_META_V1'); } catch (e) {}
  } else if (cache) {
    try {
      const cachedStr = cache.get('FIN_META_V1');
      if (cachedStr) meta = JSON.parse(cachedStr);
    } catch (e) {}
  }

  if (!meta) {
    const accounts = [];
    const currencies = [];
    const creditCards = [];
    const paymentMethods = [];

    if (ss) {
      const accSheet = ss.getSheetByName('Accounts');
      if (accSheet) {
        const rows = accSheet.getDataRange().getDisplayValues();
        for (let i = 1; i < rows.length; i++) {
          const name = String(rows[i][0] || '').trim();
          if (!name) continue;
          accounts.push({
            name: name,
            label: String(rows[i][1] || name).trim(),
            icon: String(rows[i][2] || '🗂️').trim(),
            color: String(rows[i][3] || 'emerald').trim(),
            budgetTHB: parseFloat(String(rows[i][4] || '25000').replace(/,/g, '')) || 25000,
            budgetMYR: parseFloat(String(rows[i][5] || '3500').replace(/,/g, '')) || 3500
          });
        }
      }

      const currSheet = ss.getSheetByName('Currencies');
      if (currSheet) {
        const rows = currSheet.getDataRange().getDisplayValues();
        for (let i = 1; i < rows.length; i++) {
          const code = normalizeCurrency(rows[i][0], '');
          if (!code) continue;
          const built = BUILTIN_CURRENCIES[code] || { symbol: code, flag: '💱', rateToTHB: 1 };
          const rateVal = parseFloat(String(rows[i][3] || '').replace(/,/g, ''));
          currencies.push({
            code: code,
            symbol: String(rows[i][1] || built.symbol).trim(),
            flag: String(rows[i][2] || built.flag).trim(),
            rateToTHB: code === 'THB' ? 1 : ((!isNaN(rateVal) && rateVal > 0) ? rateVal : built.rateToTHB)
          });
        }
      }

      const cardSheet = ss.getSheetByName('CreditCards');
      if (cardSheet) {
        const rows = cardSheet.getDataRange().getDisplayValues();
        for (let i = 1; i < rows.length; i++) {
          const name = String(rows[i][0] || '').trim();
          if (!name) continue;
          const limitVal = parseFloat(String(rows[i][5] || '0').replace(/,/g, ''));
          const remindVal = parseInt(String(rows[i][6] || '3').replace(/\D/g, ''), 10);
          creditCards.push({
            name: name,
            last4: String(rows[i][1] || '').replace(/\D/g, '').slice(-4),
            bank: String(rows[i][2] || '').trim(),
            billingDay: parseCardDayField(rows[i][3]),
            dueDay: parseCardDayField(rows[i][4]),
            creditLimit: (!isNaN(limitVal) && limitVal > 0) ? limitVal : 0,
            remindDaysBefore: (!isNaN(remindVal) && remindVal >= 0 && remindVal <= 15) ? remindVal : 3
          });
        }
      }

      const paySheet = ss.getSheetByName('PaymentMethods');
      if (paySheet) {
        const rows = paySheet.getDataRange().getDisplayValues();
        for (let i = 1; i < rows.length; i++) {
          const name = String(rows[i][0] || '').trim();
          if (!name) continue;
          paymentMethods.push({
            name: name,
            label: String(rows[i][1] || name).trim(),
            icon: String(rows[i][2] || '💰').trim()
          });
        }
      }
    }

    meta = {
      accounts: accounts.length ? accounts : [
        { name: 'Personal', label: 'ส่วนตัว (Personal)', icon: '👤', color: 'slate', budgetTHB: 25000, budgetMYR: 3500 },
        { name: 'Company', label: 'ส่วนกลาง (Company)', icon: '🏢', color: 'indigo', budgetTHB: 50000, budgetMYR: 6000 }
      ],
      currencies: currencies.length ? currencies : [
        { code: 'THB', symbol: '฿', flag: '🇹🇭', rateToTHB: 1 },
        { code: 'MYR', symbol: 'RM', flag: '🇲🇾', rateToTHB: cfg.MYR_TO_THB_RATE || 8.20 },
        { code: 'USD', symbol: '$', flag: '🇺🇸', rateToTHB: 34.50 },
        { code: 'SGD', symbol: 'S$', flag: '🇸🇬', rateToTHB: 26.00 },
        { code: 'JPY', symbol: '¥', flag: '🇯🇵', rateToTHB: 0.23 }
      ],
      creditCards: creditCards.length ? creditCards : [
        { name: 'UOB', last4: '', bank: 'UOB', billingDay: '', dueDay: '', creditLimit: 0, remindDaysBefore: 3 },
        { name: 'KBank', last4: '', bank: 'Kasikornbank', billingDay: '', dueDay: '', creditLimit: 0, remindDaysBefore: 3 },
        { name: 'SCB', last4: '', bank: 'SCB', billingDay: '', dueDay: '', creditLimit: 0, remindDaysBefore: 3 },
        { name: 'KTC', last4: '', bank: 'KTC', billingDay: '', dueDay: '', creditLimit: 0, remindDaysBefore: 3 }
      ],
      paymentMethods: paymentMethods.length ? paymentMethods : [
        { name: 'Cash', label: 'เงินสด (Cash)', icon: '💵' },
        { name: 'Credit Card', label: 'บัตรเครดิต (Credit)', icon: '💳' },
        { name: 'Transfer', label: 'โอน/QR', icon: '📱' },
        { name: 'E-Wallet', label: 'E-Wallet', icon: '📲' }
      ]
    };

    if (cache) {
      try { cache.put('FIN_META_V1', JSON.stringify(meta), 300); } catch (e) {}
    }
  }

  // Read Transactions ONCE from the already-opened Spreadsheet
  const transactions = [];
  if (ss) {
    const txSheet = ss.getSheetByName('Transactions');
    if (txSheet) {
      const rows = txSheet.getDataRange().getDisplayValues();
      for (let i = 1; i < rows.length; i++) {
        const row = rows[i];
        const rawCurrency = String(row[19] || '').trim();
        transactions.push({
          id: String(row[0] || '').trim(),
          date: String(row[1] || '').trim(),
          time: String(row[2] || '').trim(),
          type: String(row[3] || 'Expense').trim(),
          amount: parseFloat(String(row[4]).replace(/,/g, '')) || parseFloat(String(row[15]).replace(/,/g, '')) || 0,
          merchant: String(row[5] || row[10] || 'General').trim(),
          branch: String(row[6] || '').trim(),
          category: String(row[7] || 'Others').trim(),
          wallet: String(row[8] || 'Cash').trim(),
          paymentMethod: String(row[9] || 'Cash').trim(),
          description: String(row[10] || '').trim(),
          remark: String(row[11] || '').trim(),
          subtotal: parseFloat(String(row[12]).replace(/,/g, '')) || 0,
          discount: parseFloat(String(row[13]).replace(/,/g, '')) || 0,
          vat: parseFloat(String(row[14]).replace(/,/g, '')) || 0,
          total: parseFloat(String(row[15]).replace(/,/g, '')) || parseFloat(String(row[4]).replace(/,/g, '')) || 0,
          attachmentUrl: String(row[16] || '').trim(),
          source: String(row[17] || 'LINE').trim(),
          createdAt: String(row[18] || '').trim(),
          currency: rawCurrency ? normalizeCurrency(rawCurrency, 'THB') : 'THB',
          currencyTagged: Boolean(rawCurrency),
          account: String(row[20] || '').trim() || 'Personal',
          claimStatus: normalizeClaimStatus(row[21]),
          cardName: String(row[22] || '').trim()
        });
      }
    }
  }

  // Read CardPayments in the same pass
  const cardPayments = [];
  if (ss) {
    const cpSheet = ss.getSheetByName('CardPayments');
    if (cpSheet) {
      const cpRows = cpSheet.getDataRange().getDisplayValues();
      for (let i = 1; i < cpRows.length; i++) {
        const cardName = String(cpRows[i][0] || '').trim();
        const billingMonth = String(cpRows[i][1] || '').trim();
        if (!cardName || !billingMonth) continue;
        cardPayments.push({
          cardName: cardName,
          billingMonth: billingMonth,
          paidAmount: parseFloat(String(cpRows[i][2] || '0').replace(/,/g, '')) || 0,
          paidDate: String(cpRows[i][3] || '').trim(),
          status: String(cpRows[i][4] || 'Paid').trim(),
          note: String(cpRows[i][5] || '').trim()
        });
      }
    }
  }

  const reminderStatus = (typeof getCreditCardReminderStatusWeb === 'function')
    ? getCreditCardReminderStatusWeb()
    : { enabled: false, hasLineUserId: false };

  return {
    transactions: transactions.reverse(),
    accounts: meta.accounts,
    currencies: meta.currencies,
    creditCards: meta.creditCards,
    paymentMethods: meta.paymentMethods,
    cardPayments: cardPayments,
    reminderStatus: reminderStatus,
    currencySettings: {
      defaultCurrency: cfg.DEFAULT_CURRENCY,
      defaultAccount: cfg.DEFAULT_ACCOUNT,
      myrToThbRate: cfg.MYR_TO_THB_RATE
    }
  };
}

function getAccountsWeb() {
  const fallback = [
    { name: 'Personal', label: 'ส่วนตัว (Personal)', icon: '👤', color: 'slate', budgetTHB: 25000, budgetMYR: 3500 },
    { name: 'Company', label: 'ส่วนกลาง (Company)', icon: '🏢', color: 'indigo', budgetTHB: 50000, budgetMYR: 6000 }
  ];
  try {
    const config = getConfig();
    let ss = null;
    try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) {}
    if (!ss && config.SPREADSHEET_ID) ss = SpreadsheetApp.openById(config.SPREADSHEET_ID);
    if (!ss) return fallback;

    ensureSheetsStructure(ss);
    const accSheet = ss.getSheetByName('Accounts');
    if (!accSheet) return fallback;

    const rows = accSheet.getDataRange().getDisplayValues();
    if (rows.length <= 1) return fallback;

    const list = [];
    for (let i = 1; i < rows.length; i++) {
      const name = String(rows[i][0] || '').trim();
      if (!name) continue;
      list.push({
        name: name,
        label: String(rows[i][1] || name).trim(),
        icon: String(rows[i][2] || '🗂️').trim(),
        color: String(rows[i][3] || 'emerald').trim(),
        budgetTHB: parseFloat(String(rows[i][4] || '25000').replace(/,/g, '')) || 25000,
        budgetMYR: parseFloat(String(rows[i][5] || '3500').replace(/,/g, '')) || 3500
      });
    }
    return list.length > 0 ? list : fallback;
  } catch (err) {
    Logger.log('getAccountsWeb error: ' + err.toString());
    return fallback;
  }
}

function addAccountWeb(name, label, icon) {
  try {
    const cleanName = String(name || '').trim().substring(0, 30);
    if (!cleanName) return { success: false, error: 'กรุณาระบุชื่อบัญชี' };

    const config = getConfig();
    let ss = null;
    try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) {}
    if (!ss && config.SPREADSHEET_ID) ss = SpreadsheetApp.openById(config.SPREADSHEET_ID);
    if (!ss) throw new Error('Spreadsheet not found');

    ensureSheetsStructure(ss);
    const existing = getAccountsWeb();
    for (let i = 0; i < existing.length; i++) {
      if (existing[i].name.toLowerCase() === cleanName.toLowerCase()) {
        return { success: false, error: 'มีบัญชี "' + existing[i].name + '" อยู่แล้วครับ' };
      }
    }

    const accSheet = ss.getSheetByName('Accounts');
    const cleanLabel = String(label || cleanName).trim();
    const cleanIcon = String(icon || '🗂️').trim() || '🗂️';
    const nextRow = accSheet.getLastRow() + 1;
    accSheet.getRange(nextRow, 1, 1, 4).setNumberFormat('@');
    accSheet.getRange(nextRow, 1, 1, 6).setValues([[cleanName, cleanLabel, cleanIcon, 'emerald', 25000, 3500]]);
    SpreadsheetApp.flush();
    clearMetadataCache();
    return { success: true, account: cleanName, accounts: getAccountsWeb() };
  } catch (err) {
    return { success: false, error: err.message || err.toString() };
  }
}

function resolveAccountName(rawInput, accountsList, fallback) {
  const fb = String(fallback || 'Personal').trim() || 'Personal';
  const raw = String(rawInput || '').trim();
  if (!raw) return fb;
  const lower = raw.toLowerCase();

  if (['personal', 'ส่วนตัว', 'ของตัวเอง', 'private', 'me'].indexOf(lower) !== -1) return 'Personal';
  if (['company', 'บริษัท', 'ส่วนกลาง', 'ออฟฟิศ', 'office', 'work', 'corp', 'งาน', 'เบิกบริษัท'].indexOf(lower) !== -1) return 'Company';

  const list = Array.isArray(accountsList) && accountsList.length ? accountsList : getAccountsWeb();
  for (let i = 0; i < list.length; i++) {
    if (list[i].name.toLowerCase() === lower || list[i].label.toLowerCase() === lower) {
      return list[i].name;
    }
  }
  return raw;
}

function normalizeTimeString(t) {
  const s = String(t || '').trim();
  if (!s) return '';
  const m = s.match(/^(\d{1,2}):(\d{2})/);
  if (!m) return s;
  return String(m[1]).padStart(2, '0') + ':' + m[2];
}

function setPlainTextCell(sheet, rowIndex, colIndex, value) {
  const cell = sheet.getRange(rowIndex, colIndex);
  cell.setNumberFormat('@');
  cell.setValue(String(value === undefined || value === null ? '' : value));
}

function applyTextColumnFormats(sheet, startRow, numRows, lastCol) {
  if (numRows <= 0) return;
  // Format Date, Time, ID, Type (cols 1-4), Merchant..Remark (cols 6-12), URL..Currency (cols 17-20) as Plain Text '@'
  // Keep numeric columns (5=Amount, 13=Subtotal, 14=Discount, 15=VAT, 16=Total) numeric
  sheet.getRange(startRow, 1, numRows, Math.min(4, lastCol)).setNumberFormat('@');
  if (lastCol >= 6) {
    sheet.getRange(startRow, 6, numRows, Math.min(7, lastCol - 5)).setNumberFormat('@');
  }
  if (lastCol >= 17) {
    sheet.getRange(startRow, 17, numRows, Math.min(7, lastCol - 16)).setNumberFormat('@');
  }
}

function saveTransactionToSheet(data) {
  const config = getConfig();
  let ss = null;
  try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) {}
  if (!ss && config.SPREADSHEET_ID) ss = SpreadsheetApp.openById(config.SPREADSHEET_ID);
  ensureSheetsStructure(ss);
  const txSheet = ss.getSheetByName('Transactions');

  const txId = 'tx-' + new Date().getTime();
  const dateStr = (data.date && data.date !== 'null') ? String(data.date).trim() : Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyy-MM-dd');
  const rawTime = (data.time && data.time !== 'null') ? String(data.time).trim() : Utilities.formatDate(new Date(), 'Asia/Bangkok', 'HH:mm');
  const timeStr = normalizeTimeString(rawTime);
  const now = new Date().toISOString();
  const currency = normalizeCurrency(data.currency, config.DEFAULT_CURRENCY);
  const account = resolveAccountName(data.account, null, config.DEFAULT_ACCOUNT || 'Personal');
  const txType = data.type || 'Expense';
  const cardName = String(data.cardName || '').trim();

  // Smart default: Company expenses default to 'Pending' (รอเบิก) unless claimStatus explicitly specified
  let claimStatus = '';
  if (data.claimStatus !== undefined && data.claimStatus !== null) {
    claimStatus = normalizeClaimStatus(data.claimStatus);
  } else if (account.toLowerCase() === 'company' && txType !== 'Income') {
    claimStatus = 'Pending';
  }

  const rowValues = [
    txId,
    dateStr,
    timeStr,
    txType,
    Number(data.amount || data.total || 0) || 0,
    String(data.merchant || data.description || 'General'),
    String(data.branch || ''),
    data.category || 'Others',
    data.wallet || 'Cash',
    data.paymentMethod || 'Cash',
    String(data.description || data.merchant || ''),
    String(data.remark || ''),
    Number(data.subtotal || 0) || 0,
    Number(data.discount || 0) || 0,
    Number(data.vat || 0) || 0,
    Number(data.total || data.amount || 0) || 0,
    data.attachmentUrl || '',
    data.source || 'OCR',
    now,
    currency,
    account,
    claimStatus,
    cardName
  ];

  // Format Date, Time, and Text columns as Plain Text ('@') BEFORE writing
  // Prevents timezone date shifts (e.g. 2026-12-05 -> 2026-12-02) and auto-date conversion of "7-11"
  const nextRow = txSheet.getLastRow() + 1;
  applyTextColumnFormats(txSheet, nextRow, 1, rowValues.length);
  txSheet.getRange(nextRow, 1, 1, rowValues.length).setValues([rowValues]);

  if (data.items && data.items.length) {
    const itemSheet = ss.getSheetByName('ReceiptItems');
    for (var i = 0; i < data.items.length; i++) {
      var item = data.items[i];
      var nextItemRow = itemSheet.getLastRow() + 1;
      itemSheet.getRange(nextItemRow, 2, 1, 3).setNumberFormat('@');
      itemSheet.getRange(nextItemRow, 1, 1, 7).setValues([[
        txId,
        String(data.merchant || ''),
        dateStr,
        String(item.item || ''),
        item.qty || 1,
        item.unitPrice || 0,
        item.amount || 0
      ]]);
    }
  }

  return txId;
}

function isDuplicateReceipt(merchant, date, time, total) {
  const config = getConfig();
  let ss = null;
  try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) {}
  if (!ss && config.SPREADSHEET_ID) ss = SpreadsheetApp.openById(config.SPREADSHEET_ID);
  if (!ss) return false;

  const txSheet = ss.getSheetByName('Transactions');
  if (!txSheet) return false;

  const rows = txSheet.getDataRange().getDisplayValues();
  if (rows.length <= 1) return false;

  const targetMerchant = String(merchant || '').trim().toLowerCase();
  const targetDate = String(date || '').trim();
  const targetTime = normalizeTimeString(time);
  const targetTotal = parseFloat(total);

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const rowMerchant = String(row[5]).trim().toLowerCase();
    const rowDate = String(row[1]).trim();
    const rowTime = normalizeTimeString(row[2]);
    const rowTotal = parseFloat(String(row[15]).replace(/,/g, '')) || parseFloat(String(row[4]).replace(/,/g, '')) || 0;

    if (
      rowMerchant === targetMerchant &&
      rowDate === targetDate &&
      Math.abs(rowTotal - targetTotal) < 0.01 &&
      rowTime === targetTime
    ) {
      return true;
    }
  }
  return false;
}

function addTransactionWeb(data) {
  try {
    data.source = 'Web';
    const txId = saveTransactionToSheet(data);
    return { success: true, txId: txId };
  } catch (err) {
    return { success: false, error: err.message || err.toString() };
  }
}

function updateTransactionWeb(id, data) {
  try {
    const config = getConfig();
    let ss = null;
    try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) {}
    if (!ss && config.SPREADSHEET_ID) ss = SpreadsheetApp.openById(config.SPREADSHEET_ID);
    if (!ss) throw new Error('Spreadsheet not found');

    const sheet = ss.getSheetByName('Transactions');
    if (!sheet) throw new Error('Transactions sheet not found');

    const rows = sheet.getDataRange().getValues();
    let rowIndex = -1;
    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][0]).trim() === String(id).trim()) {
        rowIndex = i + 1;
        break;
      }
    }

    if (rowIndex === -1) throw new Error('Transaction ID not found: ' + id);

    const amt = parseFloat(data.amount) || 0;
    if (data.date) setPlainTextCell(sheet, rowIndex, 2, String(data.date).trim());
    if (data.time) setPlainTextCell(sheet, rowIndex, 3, normalizeTimeString(data.time));
    if (data.type) sheet.getRange(rowIndex, 4).setValue(data.type);
    if (!isNaN(amt)) sheet.getRange(rowIndex, 5).setValue(amt);
    if (data.merchant) setPlainTextCell(sheet, rowIndex, 6, data.merchant);
    if (data.category) sheet.getRange(rowIndex, 8).setValue(data.category);
    if (data.wallet) sheet.getRange(rowIndex, 9).setValue(data.wallet);
    if (data.paymentMethod) sheet.getRange(rowIndex, 10).setValue(data.paymentMethod);
    if (data.description) setPlainTextCell(sheet, rowIndex, 11, data.description);
    if (data.remark !== undefined) setPlainTextCell(sheet, rowIndex, 12, data.remark);
    if (!isNaN(amt)) sheet.getRange(rowIndex, 16).setValue(amt);
    if (data.currency) {
      ensureSheetsStructure(ss);
      sheet.getRange(rowIndex, 20).setValue(normalizeCurrency(data.currency, 'THB'));
    }
    if (data.account) {
      ensureSheetsStructure(ss);
      setPlainTextCell(sheet, rowIndex, 21, resolveAccountName(data.account, null, 'Personal'));
    }
    if (data.claimStatus !== undefined) {
      ensureSheetsStructure(ss);
      setPlainTextCell(sheet, rowIndex, 22, normalizeClaimStatus(data.claimStatus));
    }
    if (data.cardName !== undefined) {
      ensureSheetsStructure(ss);
      setPlainTextCell(sheet, rowIndex, 23, String(data.cardName || '').trim());
    }

    return { success: true };
  } catch (err) {
    return { success: false, error: err.message || err.toString() };
  }
}

function deleteTransactionWeb(id) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName('Transactions');
    if (!sheet) throw new Error('Transactions sheet not found');

    const rows = sheet.getDataRange().getValues();
    let rowIndex = -1;
    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][0]).trim() === String(id).trim()) {
        rowIndex = i + 1;
        break;
      }
    }

    if (rowIndex === -1) throw new Error('Transaction ID not found: ' + id);

    sheet.deleteRow(rowIndex);

    // Also remove items from ReceiptItems if any
    const itemSheet = ss.getSheetByName('ReceiptItems');
    if (itemSheet) {
      const itemRows = itemSheet.getDataRange().getValues();
      for (let j = itemRows.length - 1; j >= 1; j--) {
        if (String(itemRows[j][0]).trim() === String(id).trim()) {
          itemSheet.deleteRow(j + 1);
        }
      }
    }

    return { success: true };
  } catch (err) {
    return { success: false, error: err.message || err.toString() };
  }
}

function getReceiptItemsByTxId(txId) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const itemSheet = ss.getSheetByName('ReceiptItems');
    if (!itemSheet) return [];

    const rows = itemSheet.getDataRange().getDisplayValues();
    if (rows.length <= 1) return [];

    const items = [];
    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][0]).trim() === String(txId).trim()) {
        items.push({
          txId: rows[i][0],
          merchant: rows[i][1],
          date: rows[i][2],
          item: rows[i][3],
          qty: parseFloat(rows[i][4]) || 1,
          unitPrice: parseFloat(String(rows[i][5]).replace(/,/g, '')) || 0,
          amount: parseFloat(String(rows[i][6]).replace(/,/g, '')) || 0
        });
      }
    }
    return items;
  } catch (err) {
    Logger.log('Error getReceiptItemsByTxId: ' + err.toString());
    return [];
  }
}

function processWebSlipUpload(base64Data, mimeType) {
  try {
    const config = getConfig();
    const cleanBase64 = base64Data.replace(/^data:image\/\w+;base64,/, '');
    const bytes = Utilities.base64Decode(cleanBase64);
    const blob = Utilities.newBlob(bytes, mimeType || 'image/jpeg', 'Receipt_' + new Date().getTime() + '.jpg');

    const folder = getOrCreateDriveFolder();
    const file = folder.createFile(blob);
    const imageUrl = file.getUrl();

    const receiptData = extractReceiptWithGemini(blob, config.GEMINI_API_KEY);
    if (!receiptData) {
      return { success: false, error: 'AI ไม่สามารถอ่านข้อมูลสลิปได้ กรุณาลองรูปใหม่อีกครั้ง' };
    }

    receiptData.attachmentUrl = imageUrl;
    return { success: true, data: receiptData };
  } catch (err) {
    return { success: false, error: err.message || err.toString() };
  }
}

/**
 * Reorder rows in the Transactions sheet to match dashboard order.
 * @param {string[]} orderedIds - Transaction IDs in dashboard display order (top-to-bottom)
 */
function reorderTransactionsWeb(orderedIds) {
  try {
    if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
      return { success: false, error: 'ไม่พบข้อมูลลำดับรายการ' };
    }

    const config = getConfig();
    let ss = null;
    try {
      ss = SpreadsheetApp.getActiveSpreadsheet();
    } catch (e) {}
    if (!ss && config.SPREADSHEET_ID) {
      ss = SpreadsheetApp.openById(config.SPREADSHEET_ID);
    }
    if (!ss) throw new Error('Spreadsheet not found');

    const sheet = ss.getSheetByName('Transactions');
    if (!sheet) throw new Error('Transactions sheet not found');

    const lastRow = sheet.getLastRow();
    const lastCol = sheet.getLastColumn();
    if (lastRow <= 2) return { success: true, count: Math.max(0, lastRow - 1) };

    const dataRange = sheet.getRange(2, 1, lastRow - 1, lastCol);
    // CRITICAL: Use getDisplayValues() for Date, Time, and Text columns to COMPLETELY prevent
    // Google Apps Script timezone date shifts (e.g. 2026-12-05 shifting to 2026-12-02 on reorder)!
    const rawRows = dataRange.getValues();
    const displayRows = dataRange.getDisplayValues();
    const numericColSet = { 4: true, 12: true, 13: true, 14: true, 15: true };

    const rows = [];
    for (let i = 0; i < displayRows.length; i++) {
      const cleanRow = [];
      for (let c = 0; c < lastCol; c++) {
        if (numericColSet[c]) {
          const rawVal = rawRows[i][c];
          const numVal = typeof rawVal === 'number' ? rawVal : parseFloat(String(displayRows[i][c] || '').replace(/,/g, ''));
          cleanRow.push(isNaN(numVal) ? 0 : numVal);
        } else if (c === 2) {
          cleanRow.push(normalizeTimeString(displayRows[i][c]));
        } else {
          cleanRow.push(String(displayRows[i][c] || ''));
        }
      }
      rows.push(cleanRow);
    }

    const rowBuckets = {};
    const rowsWithoutId = [];
    for (let i = 0; i < rows.length; i++) {
      const id = String(rows[i][0] || '').trim();
      if (id) {
        if (!rowBuckets[id]) rowBuckets[id] = [];
        rowBuckets[id].push(rows[i]);
      } else {
        rowsWithoutId.push(rows[i]);
      }
    }

    // Dashboard displays rows in reverse order of Sheet (bottom row = top of dashboard)
    const sheetOrderedIds = orderedIds.slice().reverse();
    const reorderedRows = [];

    for (let i = 0; i < sheetOrderedIds.length; i++) {
      const id = String(sheetOrderedIds[i] || '').trim();
      if (id && rowBuckets[id] && rowBuckets[id].length > 0) {
        reorderedRows.push(rowBuckets[id].shift());
      }
    }

    // Keep any remaining rows (e.g. concurrently added via LINE) safely at the end
    for (let i = 0; i < rows.length; i++) {
      const id = String(rows[i][0] || '').trim();
      if (id && rowBuckets[id] && rowBuckets[id].length > 0) {
        while (rowBuckets[id].length > 0) {
          reorderedRows.push(rowBuckets[id].shift());
        }
      }
    }
    for (let i = 0; i < rowsWithoutId.length; i++) {
      reorderedRows.push(rowsWithoutId[i]);
    }

    if (reorderedRows.length !== rows.length) {
      throw new Error('Row count mismatch during reorder (' + reorderedRows.length + ' vs ' + rows.length + ')');
    }

    // Lock Date, Time, and Text columns as Plain Text ('@') BEFORE writing back
    applyTextColumnFormats(sheet, 2, reorderedRows.length, lastCol);
    dataRange.setValues(reorderedRows);
    SpreadsheetApp.flush();
    return { success: true, count: reorderedRows.length };
  } catch (err) {
    Logger.log('reorderTransactionsWeb error: ' + err.toString());
    return { success: false, error: err.message || err.toString() };
  }
}

/**
 * Quick 1-click currency toggle for a single transaction from Dashboard
 */
function updateTransactionCurrencyWeb(id, currency) {
  try {
    const config = getConfig();
    let ss = null;
    try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) {}
    if (!ss && config.SPREADSHEET_ID) ss = SpreadsheetApp.openById(config.SPREADSHEET_ID);
    if (!ss) throw new Error('Spreadsheet not found');

    ensureSheetsStructure(ss);
    const sheet = ss.getSheetByName('Transactions');
    if (!sheet) throw new Error('Transactions sheet not found');

    const rows = sheet.getDataRange().getValues();
    let rowIndex = -1;
    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][0]).trim() === String(id).trim()) {
        rowIndex = i + 1;
        break;
      }
    }
    if (rowIndex === -1) throw new Error('Transaction ID not found: ' + id);

    const normalized = normalizeCurrency(currency, 'THB');
    sheet.getRange(rowIndex, 20).setValue(normalized);
    SpreadsheetApp.flush();
    return { success: true, currency: normalized };
  } catch (err) {
    return { success: false, error: err.message || err.toString() };
  }
}

/**
 * Quick 1-click payment method update for a single transaction from Dashboard
 */
function updateTransactionPaymentWeb(id, paymentMethod) {
  try {
    const config = getConfig();
    let ss = null;
    try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) {}
    if (!ss && config.SPREADSHEET_ID) ss = SpreadsheetApp.openById(config.SPREADSHEET_ID);
    if (!ss) throw new Error('Spreadsheet not found');

    const sheet = ss.getSheetByName('Transactions');
    if (!sheet) throw new Error('Transactions sheet not found');

    const rows = sheet.getDataRange().getValues();
    let rowIndex = -1;
    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][0]).trim() === String(id).trim()) {
        rowIndex = i + 1;
        break;
      }
    }
    if (rowIndex === -1) throw new Error('Transaction ID not found: ' + id);

    const rawPay = String(paymentMethod || '').trim();
    const customMethods = getPaymentMethodsWeb();
    const matchedCustom = customMethods.find(function(m) { return m.name.toLowerCase() === rawPay.toLowerCase(); });
    const finalPay = matchedCustom ? matchedCustom.name : normalizePaymentMethod(rawPay, '', 'Cash');
    setPlainTextCell(sheet, rowIndex, 9, finalPay);
    setPlainTextCell(sheet, rowIndex, 10, finalPay);
    SpreadsheetApp.flush();
    return { success: true, paymentMethod: finalPay };
  } catch (err) {
    return { success: false, error: err.message || err.toString() };
  }
}

/**
 * Quick 1-click account switch for a single transaction from Dashboard
 */
function updateTransactionAccountWeb(id, account, claimStatus) {
  try {
    const config = getConfig();
    let ss = null;
    try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) {}
    if (!ss && config.SPREADSHEET_ID) ss = SpreadsheetApp.openById(config.SPREADSHEET_ID);
    if (!ss) throw new Error('Spreadsheet not found');

    ensureSheetsStructure(ss);
    const sheet = ss.getSheetByName('Transactions');
    if (!sheet) throw new Error('Transactions sheet not found');

    const rows = sheet.getDataRange().getValues();
    let rowIndex = -1;
    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][0]).trim() === String(id).trim()) {
        rowIndex = i + 1;
        break;
      }
    }
    if (rowIndex === -1) throw new Error('Transaction ID not found: ' + id);

    const resolvedAcc = resolveAccountName(account, null, 'Personal');
    setPlainTextCell(sheet, rowIndex, 21, resolvedAcc);
    if (claimStatus !== undefined) {
      setPlainTextCell(sheet, rowIndex, 22, normalizeClaimStatus(claimStatus));
    }
    SpreadsheetApp.flush();
    return { success: true, account: resolvedAcc };
  } catch (err) {
    return { success: false, error: err.message || err.toString() };
  }
}

/**
 * Quick 1-click reimbursement claim status toggle from Dashboard
 */
function updateTransactionClaimWeb(id, claimStatus) {
  try {
    const config = getConfig();
    let ss = null;
    try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) {}
    if (!ss && config.SPREADSHEET_ID) ss = SpreadsheetApp.openById(config.SPREADSHEET_ID);
    if (!ss) throw new Error('Spreadsheet not found');

    ensureSheetsStructure(ss);
    const sheet = ss.getSheetByName('Transactions');
    if (!sheet) throw new Error('Transactions sheet not found');

    const rows = sheet.getDataRange().getValues();
    let rowIndex = -1;
    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][0]).trim() === String(id).trim()) {
        rowIndex = i + 1;
        break;
      }
    }
    if (rowIndex === -1) throw new Error('Transaction ID not found: ' + id);

    const normClaim = normalizeClaimStatus(claimStatus);
    setPlainTextCell(sheet, rowIndex, 22, normClaim);
    SpreadsheetApp.flush();
    return { success: true, claimStatus: normClaim };
  } catch (err) {
    return { success: false, error: err.message || err.toString() };
  }
}

/**
 * Quick 1-click Credit Card Name assignment from Dashboard
 */
function updateTransactionCardWeb(id, cardName) {
  try {
    const config = getConfig();
    let ss = null;
    try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) {}
    if (!ss && config.SPREADSHEET_ID) ss = SpreadsheetApp.openById(config.SPREADSHEET_ID);
    if (!ss) throw new Error('Spreadsheet not found');

    ensureSheetsStructure(ss);
    const sheet = ss.getSheetByName('Transactions');
    if (!sheet) throw new Error('Transactions sheet not found');

    const rows = sheet.getDataRange().getValues();
    let rowIndex = -1;
    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][0]).trim() === String(id).trim()) {
        rowIndex = i + 1;
        break;
      }
    }
    if (rowIndex === -1) throw new Error('Transaction ID not found: ' + id);

    const cleanCard = String(cardName || '').trim();
    setPlainTextCell(sheet, rowIndex, 23, cleanCard);
    if (cleanCard) {
      setPlainTextCell(sheet, rowIndex, 9, 'Credit Card');
      setPlainTextCell(sheet, rowIndex, 10, 'Credit Card');
    }
    SpreadsheetApp.flush();
    return { success: true, cardName: cleanCard };
  } catch (err) {
    return { success: false, error: err.message || err.toString() };
  }
}

/**
 * Auto-tag blank Currency cells (Column 20) for historical rows based on merchant/text cues
 */
function autoTagCurrenciesWeb() {
  try {
    const config = getConfig();
    let ss = null;
    try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) {}
    if (!ss && config.SPREADSHEET_ID) ss = SpreadsheetApp.openById(config.SPREADSHEET_ID);
    if (!ss) throw new Error('Spreadsheet not found');

    ensureSheetsStructure(ss);
    const sheet = ss.getSheetByName('Transactions');
    if (!sheet) throw new Error('Transactions sheet not found');

    const lastRow = sheet.getLastRow();
    if (lastRow <= 1) return { success: true, updatedCount: 0, myrCount: 0, thbCount: 0 };

    const numRows = lastRow - 1;
    const rows = sheet.getRange(2, 1, numRows, 20).getValues();
    const currCol = [];
    let updatedCount = 0;
    let myrCount = 0;
    let thbCount = 0;

    for (let i = 0; i < rows.length; i++) {
      const existing = String(rows[i][19] || '').trim();
      if (existing) {
        const norm = normalizeCurrency(existing, 'THB');
        currCol.push([norm]);
        if (norm === 'MYR') myrCount++; else thbCount++;
      } else {
        const combined = [rows[i][5], rows[i][6], rows[i][8], rows[i][9], rows[i][10], rows[i][11]].join(' ');
        const detected = detectCurrencyFromContext(combined, 'THB');
        currCol.push([detected]);
        updatedCount++;
        if (detected === 'MYR') myrCount++; else thbCount++;
      }
    }

    sheet.getRange(2, 20, numRows, 1).setValues(currCol);
    SpreadsheetApp.flush();
    return { success: true, updatedCount: updatedCount, myrCount: myrCount, thbCount: thbCount };
  } catch (err) {
    Logger.log('autoTagCurrenciesWeb error: ' + err.toString());
    return { success: false, error: err.message || err.toString() };
  }
}

/**
 * Heuristic currency detector for Malaysia (MYR) vs Thailand (THB)
 */
function detectCurrencyFromContext(text, fallback) {
  const raw = String(text || '');
  const lower = raw.toLowerCase();

  // Strong Thai indicators
  const hasThaiScript = /[\u0E00-\u0E7F]/.test(raw);
  const thaiKeywords = ['บาท', '฿', 'thb', 'promptpay', 'make by kbank', 'kbank', 'scb', 'bbl', 'ktb', 'cafe amazon', 'อเมซอน', 'ปตท', 'ptt', 'บางจาก', 'เซเว่น', 'โลตัส', 'บิ๊กซี', 'แม็คโคร'];
  // Strong Malaysia indicators
  const myrKeywords = [
    'rm', 'myr', 'ringgit', 'sdn bhd', 'sdn. bhd', 'malaysia', 'selangor', 'kuala lumpur', 'shah alam', 'johor', 'penang', 'petaling',
    'zus coffee', 'zus', 'econsave', 'bhpetrol', 'bhp petrol', 'secret recipe', '99 speedmart', 'speedmart',
    'petronas', 'celcom', 'xpax', 'maxis', 'digi', 'umobile', 'mydin', 'kk super', 'touch \'n go', 'touch n go', 'tng',
    'costa coffee', 'familymart', 'shell', 'aeon', 'jaya grocer', 'lotus\'s', 'mynews', 'oldtown', 'oriental kopi', 'tealive'
  ];

  // Check explicit currency words first
  if (/(?:^|\s|\()(?:rm|myr)(?:\s|\d|\)|$)/i.test(raw) || lower.indexOf('ringgit') !== -1 || lower.indexOf('ริงกิต') !== -1) {
    return 'MYR';
  }
  if (raw.indexOf('฿') !== -1 || /(?:^|\s|\()thb(?:\s|\d|\)|$)/i.test(raw) || lower.indexOf('บาท') !== -1) {
    return 'THB';
  }

  for (let i = 0; i < myrKeywords.length; i++) {
    const kw = myrKeywords[i];
    if (kw === 'rm') continue; // already checked with word boundary above
    if (lower.indexOf(kw) !== -1) {
      // If Thai script is present alongside generic word like 'shell', prefer THB unless clearly Malaysian brand
      if (hasThaiScript && (kw === 'shell' || kw === 'familymart')) {
        return 'THB';
      }
      return 'MYR';
    }
  }

  if (hasThaiScript) return 'THB';
  for (let i = 0; i < thaiKeywords.length; i++) {
    if (lower.indexOf(thaiKeywords[i]) !== -1) return 'THB';
  }

  return normalizeCurrency(fallback, 'THB');
}
