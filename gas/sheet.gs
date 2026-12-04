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
      'Subtotal', 'Discount', 'VAT', 'Total', 'Attachment URL', 'Source', 'Created At'
    ]);
  }

  let itemSheet = ss.getSheetByName('ReceiptItems');
  if (!itemSheet) {
    itemSheet = ss.insertSheet('ReceiptItems');
    itemSheet.appendRow([
      'Transaction ID', 'Merchant', 'Date', 'Item Name', 'Qty', 'Unit Price', 'Amount'
    ]);
  }
}

function saveTransactionToSheet(data) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  ensureSheetsStructure(ss);
  const txSheet = ss.getSheetByName('Transactions');

  const txId = 'tx-' + new Date().getTime();
  const dateStr = (data.date && data.date !== 'null') ? data.date : Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyy-MM-dd');
  const timeStr = (data.time && data.time !== 'null') ? data.time : Utilities.formatDate(new Date(), 'Asia/Bangkok', 'HH:mm');
  const now = new Date().toISOString();

  txSheet.appendRow([
    txId,
    dateStr,
    timeStr,
    data.type || 'Expense',
    data.amount || data.total || 0,
    data.merchant || data.description || 'General',
    data.branch || '',
    data.category || 'Others',
    data.wallet || 'Cash',
    data.paymentMethod || 'Cash',
    data.description || data.merchant || '',
    data.remark || '',
    data.subtotal || 0,
    data.discount || 0,
    data.vat || 0,
    data.total || data.amount || 0,
    data.attachmentUrl || '',
    data.source || 'OCR',
    now
  ]);

  if (data.items && data.items.length) {
    const itemSheet = ss.getSheetByName('ReceiptItems');
    for (var i = 0; i < data.items.length; i++) {
      var item = data.items[i];
      itemSheet.appendRow([
        txId,
        data.merchant || '',
        dateStr,
        item.item || '',
        item.qty || 1,
        item.unitPrice || 0,
        item.amount || 0
      ]);
    }
  }

  return txId;
}

function isDuplicateReceipt(merchant, date, time, total) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const txSheet = ss.getSheetByName('Transactions');
  if (!txSheet) return false;

  const rows = txSheet.getDataRange().getValues();
  if (rows.length <= 1) return false;

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const rowMerchant = String(row[5]).trim().toLowerCase();
    const rowDate = String(row[1]).trim();
    const rowTotal = parseFloat(row[15]) || parseFloat(row[4]) || 0;

    if (
      rowMerchant === String(merchant).trim().toLowerCase() &&
      rowDate === String(date).trim() &&
      Math.abs(rowTotal - parseFloat(total)) < 0.01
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

    const amt = parseFloat(data.amount) || 0;
    if (data.date) sheet.getRange(rowIndex, 2).setValue(data.date);
    if (data.time) sheet.getRange(rowIndex, 3).setValue(data.time);
    if (data.type) sheet.getRange(rowIndex, 4).setValue(data.type);
    if (!isNaN(amt)) sheet.getRange(rowIndex, 5).setValue(amt);
    if (data.merchant) sheet.getRange(rowIndex, 6).setValue(data.merchant);
    if (data.category) sheet.getRange(rowIndex, 8).setValue(data.category);
    if (data.wallet) sheet.getRange(rowIndex, 9).setValue(data.wallet);
    if (data.paymentMethod) sheet.getRange(rowIndex, 10).setValue(data.paymentMethod);
    if (data.description) sheet.getRange(rowIndex, 11).setValue(data.description);
    if (data.remark !== undefined) sheet.getRange(rowIndex, 12).setValue(data.remark);
    if (!isNaN(amt)) sheet.getRange(rowIndex, 16).setValue(amt);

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
    const rows = dataRange.getValues();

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

    dataRange.setValues(reorderedRows);
    SpreadsheetApp.flush();
    return { success: true, count: reorderedRows.length };
  } catch (err) {
    Logger.log('reorderTransactionsWeb error: ' + err.toString());
    return { success: false, error: err.message || err.toString() };
  }
}
