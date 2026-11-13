/**
 * Transaction Data Query & CRUD Utilities
 */

function getAllTransactions() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('Transactions');
  if (!sheet) return [];

  // Use getDisplayValues to retrieve the exact formatted strings shown in the Sheet
  // This completely eliminates Google Apps Script's 1899 epoch Date / Timezone shifts!
  const rows = sheet.getDataRange().getDisplayValues();
  if (rows.length <= 1) return [];

  const transactions = [];

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const dateStr = String(row[1] || '').trim();
    const timeStr = String(row[2] || '').trim();

    transactions.push({
      id: String(row[0] || '').trim(),
      date: dateStr,
      time: timeStr,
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
      createdAt: String(row[18] || '').trim()
    });
  }

  return transactions.reverse();
}