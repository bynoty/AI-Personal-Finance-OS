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

    const rawCurrency = String(row[19] || '').trim();
    const currency = rawCurrency ? normalizeCurrency(rawCurrency, 'THB') : 'THB';
    const account = String(row[20] || '').trim() || 'Personal';
    const claimStatus = normalizeClaimStatus(row[21]);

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
      createdAt: String(row[18] || '').trim(),
      currency: currency,
      currencyTagged: Boolean(rawCurrency),
      account: account,
      claimStatus: claimStatus
    });
  }

  return transactions.reverse();
}

/**
 * Calculate multi-currency financial summary for 'today' or 'month'
 * @param {string} period - 'today' or 'month'
 * @param {string} [paymentFilter] - optional normalized payment method ('Cash', 'Credit Card', 'Transfer', 'E-Wallet')
 * @param {string} [accountFilter] - optional account name ('Personal', 'Company', or custom)
 * @returns {object} Summary data with THB, MYR, payment, account, and pending claim breakdown
 */
function getFinancialSummary(period, paymentFilter, accountFilter) {
  const config = getConfig();
  const allTx = getAllTransactions();
  const now = new Date();
  const todayStr = Utilities.formatDate(now, 'Asia/Bangkok', 'yyyy-MM-dd');
  const currentMonthStr = Utilities.formatDate(now, 'Asia/Bangkok', 'yyyy-MM');
  const currency = config.CURRENCY || '฿';
  const rate = config.MYR_TO_THB_RATE || 7.70;
  const targetPayment = paymentFilter ? normalizePaymentMethod(paymentFilter, '', '') : '';
  const targetAccount = accountFilter ? String(accountFilter).trim() : '';

  let thbIncome = 0;
  let thbExpense = 0;
  let thbCount = 0;

  let myrIncome = 0;
  let myrExpense = 0;
  let myrCount = 0;

  let pendingClaimTHB = 0;
  let pendingClaimCount = 0;

  let count = 0;
  const catMap = {};
  const paymentExpenseTHB = { 'Cash': 0, 'Credit Card': 0, 'Transfer': 0, 'E-Wallet': 0 };
  const accountExpenseTHB = {};

  for (let i = 0; i < allTx.length; i++) {
    const tx = allTx[i];
    const txDate = String(tx.date || '').trim();
    if (!txDate) continue;

    let match = false;
    if (period === 'today') {
      match = (txDate === todayStr || txDate.indexOf(todayStr) === 0);
    } else if (period === 'all') {
      match = true;
    } else {
      match = (txDate.indexOf(currentMonthStr) === 0);
    }
    if (!match) continue;

    const txPaymentGroup = normalizePaymentMethod(tx.paymentMethod, tx.wallet, 'Cash');
    if (targetPayment && txPaymentGroup !== targetPayment) continue;

    const txAccount = String(tx.account || 'Personal').trim() || 'Personal';
    if (targetAccount && txAccount.toLowerCase() !== targetAccount.toLowerCase()) continue;

    count++;
    const amt = Number(tx.amount) || Number(tx.total) || 0;
    const curr = normalizeCurrency(tx.currency, 'THB');
    const amtTHB = curr === 'MYR' ? (amt * rate) : amt;

    if (curr === 'MYR') {
      myrCount++;
      if (tx.type === 'Income') myrIncome += amt;
      else myrExpense += amt;
    } else {
      thbCount++;
      if (tx.type === 'Income') thbIncome += amt;
      else thbExpense += amt;
    }

    if (tx.claimStatus === 'Pending') {
      pendingClaimTHB += amtTHB;
      pendingClaimCount++;
    }

    if (tx.type !== 'Income') {
      paymentExpenseTHB[txPaymentGroup] = (paymentExpenseTHB[txPaymentGroup] || 0) + amtTHB;
      accountExpenseTHB[txAccount] = (accountExpenseTHB[txAccount] || 0) + amtTHB;
      const cat = tx.category || 'General';
      if (!catMap[cat]) catMap[cat] = { amountTHB: 0, thb: 0, myr: 0 };
      catMap[cat].amountTHB += amtTHB;
      if (curr === 'MYR') catMap[cat].myr += amt;
      else catMap[cat].thb += amt;
    }
  }

  const totalIncomeTHB = thbIncome + (myrIncome * rate);
  const totalExpenseTHB = thbExpense + (myrExpense * rate);

  const categories = [];
  for (const cat in catMap) {
    categories.push({
      name: cat,
      amount: Math.round(catMap[cat].amountTHB * 100) / 100,
      thb: Math.round(catMap[cat].thb * 100) / 100,
      myr: Math.round(catMap[cat].myr * 100) / 100
    });
  }
  categories.sort(function(a, b) { return b.amount - a.amount; });

  const roundedAccountMap = {};
  for (const acc in accountExpenseTHB) {
    roundedAccountMap[acc] = Math.round(accountExpenseTHB[acc] * 100) / 100;
  }

  return {
    period: period,
    paymentFilter: targetPayment || '',
    accountFilter: targetAccount || '',
    dateStr: period === 'today' ? todayStr : currentMonthStr,
    currency: currency,
    rate: rate,
    income: Math.round(totalIncomeTHB * 100) / 100,
    expense: Math.round(totalExpenseTHB * 100) / 100,
    balance: Math.round((totalIncomeTHB - totalExpenseTHB) * 100) / 100,
    thbIncome: Math.round(thbIncome * 100) / 100,
    thbExpense: Math.round(thbExpense * 100) / 100,
    thbBalance: Math.round((thbIncome - thbExpense) * 100) / 100,
    thbCount: thbCount,
    myrIncome: Math.round(myrIncome * 100) / 100,
    myrExpense: Math.round(myrExpense * 100) / 100,
    myrBalance: Math.round((myrIncome - myrExpense) * 100) / 100,
    myrCount: myrCount,
    paymentExpenseTHB: {
      'Cash': Math.round(paymentExpenseTHB['Cash'] * 100) / 100,
      'Credit Card': Math.round(paymentExpenseTHB['Credit Card'] * 100) / 100,
      'Transfer': Math.round(paymentExpenseTHB['Transfer'] * 100) / 100,
      'E-Wallet': Math.round(paymentExpenseTHB['E-Wallet'] * 100) / 100
    },
    accountExpenseTHB: roundedAccountMap,
    pendingClaimTHB: Math.round(pendingClaimTHB * 100) / 100,
    pendingClaimCount: pendingClaimCount,
    count: count,
    categories: categories
  };
}

/**
 * Get all transactions currently marked 'Pending' (รอเบิก) across all dates
 */
function getPendingClaimsSummary() {
  const config = getConfig();
  const rate = config.MYR_TO_THB_RATE || 7.70;
  const allTx = getAllTransactions();
  let thbTotal = 0;
  let myrTotal = 0;
  const items = [];

  for (let i = 0; i < allTx.length; i++) {
    const tx = allTx[i];
    if (tx.claimStatus !== 'Pending') continue;
    const amt = Number(tx.amount) || Number(tx.total) || 0;
    const curr = normalizeCurrency(tx.currency, 'THB');
    if (curr === 'MYR') myrTotal += amt;
    else thbTotal += amt;
    items.push({
      id: tx.id,
      date: tx.date,
      merchant: tx.merchant,
      amount: amt,
      currency: curr,
      account: tx.account || 'Company'
    });
  }

  return {
    rate: rate,
    count: items.length,
    thbTotal: Math.round(thbTotal * 100) / 100,
    myrTotal: Math.round(myrTotal * 100) / 100,
    totalTHB: Math.round((thbTotal + myrTotal * rate) * 100) / 100,
    items: items
  };
}
