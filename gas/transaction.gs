/**
 * Transaction Data Query & CRUD Utilities
 */

function getAllTransactions() {
  const config = getConfig();
  let ss = null;
  try {
    ss = SpreadsheetApp.getActiveSpreadsheet();
  } catch (e) {}
  if (!ss && config.SPREADSHEET_ID) {
    try {
      ss = SpreadsheetApp.openById(config.SPREADSHEET_ID);
    } catch (e) {}
  }
  if (!ss) return [];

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

/**
 * Calculate financial summary for 'today' or 'month'
 * @param {string} period - 'today' or 'month'
 * @returns {object} Summary data with income, expense, balance, and top categories
 */
function getFinancialSummary(period) {
  const config = getConfig();
  const allTx = getAllTransactions();
  const now = new Date();
  const todayStr = Utilities.formatDate(now, 'Asia/Bangkok', 'yyyy-MM-dd');
  const currentMonthStr = Utilities.formatDate(now, 'Asia/Bangkok', 'yyyy-MM');
  const currency = config.CURRENCY || '฿';

  let income = 0;
  let expense = 0;
  let count = 0;
  const catMap = {};

  for (let i = 0; i < allTx.length; i++) {
    const tx = allTx[i];
    const txDate = String(tx.date || '').trim();
    if (!txDate) continue;

    let match = false;
    if (period === 'today') {
      match = (txDate === todayStr || txDate.indexOf(todayStr) === 0);
    } else {
      // month
      match = (txDate.indexOf(currentMonthStr) === 0);
    }

    if (match) {
      count++;
      const amt = Number(tx.amount) || Number(tx.total) || 0;
      if (tx.type === 'Income') {
        income += amt;
      } else {
        expense += amt;
        const cat = tx.category || 'General';
        catMap[cat] = (catMap[cat] || 0) + amt;
      }
    }
  }

  const categories = [];
  for (const cat in catMap) {
    categories.push({ name: cat, amount: catMap[cat] });
  }
  categories.sort(function(a, b) { return b.amount - a.amount; });

  return {
    period: period,
    dateStr: period === 'today' ? todayStr : currentMonthStr,
    currency: currency,
    income: income,
    expense: expense,
    balance: income - expense,
    count: count,
    categories: categories
  };
}
