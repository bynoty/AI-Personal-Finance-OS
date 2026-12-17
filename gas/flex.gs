/**
 * LINE Flex Message Templates & Builders (Multi-Currency THB & MYR/RM)
 */

function buildReceiptFlex(data, config) {
  const currencies = getCurrenciesWeb();
  const curr = normalizeCurrency(data.currency, (config && config.DEFAULT_CURRENCY) || 'THB');
  const rate = getRateToTHB(curr, currencies, config);
  const webAppUrl = 'https://script.google.com/macros/s/AKfycbyiTW6LVd3XSsYH6N6JXruDl1s7N7FH0kmxxqacV3sJtwWUWiTgGUOAj7iUqzV0JLyr/exec';
  const totalNum = Number(data.total) || 0;
  const totalDisplay = formatMoneyAmount(totalNum, curr, currencies);
  const currMeta = getCurrencyMeta(curr, currencies, config);
  const currBadge = currMeta.flag + ' ' + currMeta.code + ' (' + currMeta.symbol + ')';
  const accName = String(data.account || (config && config.DEFAULT_ACCOUNT) || 'Personal').trim() || 'Personal';
  const claimStat = normalizeClaimStatus(data.claimStatus);
  const payLabel = getPaymentMethodLabel(data.paymentMethod || data.wallet) + (data.cardName ? ' (' + data.cardName + ')' : '');

  const bodyContents = [
    {
      type: 'box',
      layout: 'horizontal',
      contents: [
        {
          type: 'text',
          text: String(data.merchant || 'General').substring(0, 24),
          size: 'lg',
          weight: 'bold',
          color: '#0f172a',
          flex: 3
        },
        {
          type: 'text',
          text: String(data.category || 'Others'),
          size: 'xs',
          color: '#0284c7',
          weight: 'bold',
          align: 'end',
          gravity: 'center',
          flex: 2
        }
      ]
    },
    {
      type: 'separator',
      margin: 'md'
    },
    {
      type: 'box',
      layout: 'horizontal',
      margin: 'md',
      contents: [
        { type: 'text', text: '🗂️ บัญชี', size: 'sm', color: '#64748b' },
        { type: 'text', text: getAccountDisplayLabel(accName), size: 'sm', weight: 'bold', color: accName.toLowerCase() === 'company' ? '#4f46e5' : '#0f172a', align: 'end' }
      ]
    },
    {
      type: 'box',
      layout: 'horizontal',
      margin: 'xs',
      contents: [
        { type: 'text', text: '💱 สกุลเงิน', size: 'sm', color: '#64748b' },
        { type: 'text', text: currBadge, size: 'sm', weight: 'bold', color: curr === 'MYR' ? '#d97706' : '#0284c7', align: 'end' }
      ]
    },
    {
      type: 'box',
      layout: 'horizontal',
      margin: 'xs',
      contents: [
        { type: 'text', text: '💳 ช่องทางชำระ', size: 'sm', color: '#64748b' },
        { type: 'text', text: payLabel, size: 'sm', weight: 'bold', color: normalizePaymentMethod(data.paymentMethod, data.wallet, 'Cash') === 'Credit Card' ? '#7c3aed' : '#0f172a', align: 'end' }
      ]
    },
    {
      type: 'box',
      layout: 'horizontal',
      margin: 'xs',
      contents: [
        { type: 'text', text: '📅 วันที่', size: 'sm', color: '#64748b' },
        { type: 'text', text: String(data.date || 'Today'), size: 'sm', color: '#0f172a', align: 'end' }
      ]
    }
  ];

  if (claimStat) {
    bodyContents.push({
      type: 'box',
      layout: 'horizontal',
      margin: 'xs',
      contents: [
        { type: 'text', text: '🧾 สถานะเบิก', size: 'sm', color: '#64748b' },
        { type: 'text', text: getClaimStatusLabel(claimStat), size: 'sm', weight: 'bold', color: claimStat === 'Pending' ? '#d97706' : '#10b981', align: 'end' }
      ]
    });
  }

  if (data.time) {
    bodyContents.push({
      type: 'box',
      layout: 'horizontal',
      margin: 'xs',
      contents: [
        { type: 'text', text: '⏰ เวลา', size: 'sm', color: '#64748b' },
        { type: 'text', text: String(data.time), size: 'sm', color: '#0f172a', align: 'end' }
      ]
    });
  }

  if (data.items && data.items.length) {
    bodyContents.push({
      type: 'box',
      layout: 'horizontal',
      margin: 'xs',
      contents: [
        { type: 'text', text: '📦 รายการสินค้า', size: 'sm', color: '#64748b' },
        { type: 'text', text: data.items.length + ' รายการ', size: 'sm', color: '#0f172a', align: 'end' }
      ]
    });
  }

  bodyContents.push(
    {
      type: 'separator',
      margin: 'md'
    },
    {
      type: 'box',
      layout: 'horizontal',
      margin: 'md',
      contents: [
        { type: 'text', text: 'ยอดชำระ', size: 'md', weight: 'bold', color: '#0f172a', gravity: 'center' },
        { type: 'text', text: totalDisplay, size: 'xl', weight: 'bold', color: '#ef4444', align: 'end' }
      ]
    }
  );

  if (curr !== 'THB') {
    const thbApprox = formatMoneyAmount(totalNum * rate, 'THB', currencies);
    bodyContents.push({
      type: 'text',
      text: '≈ ' + thbApprox + ' (เรท 1 ' + curr + ' = ' + rate + ' ฿)',
      size: 'xs',
      color: '#64748b',
      align: 'end',
      margin: 'xs'
    });
  }

  return {
    type: 'flex',
    altText: '✅ บันทึกสลิปสำเร็จ: ' + (data.merchant || '') + ' (' + totalDisplay + ')',
    contents: {
      type: 'bubble',
      size: 'mega',
      header: {
        type: 'box',
        layout: 'vertical',
        backgroundColor: '#0f172a',
        paddingAll: '16px',
        contents: [
          { type: 'text', text: 'AI PERSONAL FINANCE OS', color: '#10b981', size: 'xxs', weight: 'bold' },
          { type: 'text', text: '🧾 บันทึกใบเสร็จเรียบร้อย', color: '#ffffff', size: 'md', weight: 'bold', margin: 'xs' }
        ]
      },
      body: {
        type: 'box',
        layout: 'vertical',
        paddingAll: '18px',
        contents: bodyContents
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        paddingAll: '12px',
        backgroundColor: '#f8fafc',
        contents: [
          {
            type: 'button',
            action: {
              type: 'uri',
              label: '📊 เปิดดู Live Dashboard',
              uri: webAppUrl
            },
            style: 'primary',
            color: '#0f172a',
            height: 'sm'
          }
        ]
      }
    }
  };
}

/**
 * Build smart LINE Quick Reply pop-up menu bar (max 13 items, each label <= 20 chars)
 * Adapts account & currency toggle buttons dynamically to current active mode.
 */
function buildQuickReplyBar(config) {
  const webAppUrl = 'https://script.google.com/macros/s/AKfycbyiTW6LVd3XSsYH6N6JXruDl1s7N7FH0kmxxqacV3sJtwWUWiTgGUOAj7iUqzV0JLyr/exec';
  const currAcc = String((config && config.DEFAULT_ACCOUNT) || 'Personal').trim().toLowerCase();
  const currMode = String((config && config.DEFAULT_CURRENCY) || 'THB').trim().toUpperCase();

  const accToggleItem = currAcc === 'company'
    ? { type: 'action', action: { type: 'message', label: '👤 บัญชีส่วนตัว', text: 'acc personal' } }
    : { type: 'action', action: { type: 'message', label: '🏢 บัญชีบริษัท', text: 'acc company' } };

  const currToggleItem = currMode === 'MYR'
    ? { type: 'action', action: { type: 'message', label: '🇹🇭 โหมด THB', text: 'mode thb' } }
    : { type: 'action', action: { type: 'message', label: '🇲🇾 โหมด RM', text: 'mode rm' } };

  return {
    items: [
      { type: 'action', action: { type: 'camera', label: '📸 ถ่ายสลิป' } },
      { type: 'action', action: { type: 'cameraRoll', label: '🖼️ เลือกรูปสลิป' } },
      { type: 'action', action: { type: 'message', label: '📅 สรุปวันนี้', text: 'สรุปวันนี้' } },
      { type: 'action', action: { type: 'message', label: '🗓️ สรุปเดือนนี้', text: 'สรุปเดือนนี้' } },
      { type: 'action', action: { type: 'message', label: '⏳ ยอดรอเบิก', text: 'รอเบิก' } },
      { type: 'action', action: { type: 'message', label: '💳 สรุปบัตร', text: 'สรุปบัตรเครดิต' } },
      { type: 'action', action: { type: 'message', label: '💵 สรุปเงินสด', text: 'สรุปเงินสด' } },
      accToggleItem,
      currToggleItem,
      { type: 'action', action: { type: 'uri', label: '📊 เปิดเว็บ', uri: webAppUrl } }
    ]
  };
}

function buildQuickEntryFlex(items, config) {
  const currencies = getCurrenciesWeb();
  const defaultCurr = (config && config.DEFAULT_CURRENCY) || 'THB';
  const webAppUrl = 'https://script.google.com/macros/s/AKfycbyiTW6LVd3XSsYH6N6JXruDl1s7N7FH0kmxxqacV3sJtwWUWiTgGUOAj7iUqzV0JLyr/exec';

  let totalTHB = 0;
  const byCurr = {};
  const listContents = [];

  for (var i = 0; i < items.length; i++) {
    const it = items[i];
    const amt = Number(it.amount) || 0;
    const curr = normalizeCurrency(it.currency, defaultCurr);
    const isIncome = it.type === 'Income';
    const cRate = getRateToTHB(curr, currencies, config);
    totalTHB += amt * cRate;
    byCurr[curr] = (byCurr[curr] || 0) + amt;

    const amtDisplay = (isIncome ? '+' : '') + formatMoneyAmount(amt, curr, currencies);
    const flag = getCurrencyFlag(curr, currencies);
    const cardTag = it.cardName ? (' • ' + it.cardName) : '';

    listContents.push({
      type: 'box',
      layout: 'horizontal',
      margin: i === 0 ? 'none' : 'sm',
      contents: [
        {
          type: 'text',
          text: (isIncome ? '🔺 ' : '• ') + String(it.merchant).substring(0, 18),
          size: 'sm',
          color: '#1e293b',
          flex: 3
        },
        {
          type: 'text',
          text: flag + ' ' + (it.category || 'General') + cardTag,
          size: 'xxs',
          color: '#64748b',
          align: 'center',
          gravity: 'center',
          flex: 2
        },
        {
          type: 'text',
          text: amtDisplay,
          size: 'sm',
          weight: 'bold',
          color: isIncome ? '#10b981' : '#ef4444',
          align: 'end',
          flex: 2
        }
      ]
    });
  }

  const activeCurrs = Object.keys(byCurr);
  let totalLabel = 'ยอดรวมทั้งหมด';
  let totalDisplay = '';
  let subNote = '';

  if (activeCurrs.length === 1) {
    const onlyCurr = activeCurrs[0];
    totalDisplay = formatMoneyAmount(byCurr[onlyCurr], onlyCurr, currencies);
    if (onlyCurr !== 'THB') {
      subNote = '≈ ' + formatMoneyAmount(totalTHB, 'THB', currencies) + ' (เรท ' + getRateToTHB(onlyCurr, currencies, config) + ')';
    }
  } else {
    totalLabel = 'รวมเทียบเท่าบาท';
    totalDisplay = '≈ ' + formatMoneyAmount(totalTHB, 'THB', currencies);
    subNote = activeCurrs.map(function(c) { return getCurrencyFlag(c, currencies) + ' ' + formatMoneyAmount(byCurr[c], c, currencies); }).join(' + ');
  }

  const bodyContents = [
    {
      type: 'box',
      layout: 'vertical',
      contents: listContents
    },
    {
      type: 'separator',
      margin: 'md'
    },
    {
      type: 'box',
      layout: 'horizontal',
      margin: 'md',
      contents: [
        { type: 'text', text: totalLabel, size: 'sm', weight: 'bold', color: '#0f172a' },
        { type: 'text', text: totalDisplay, size: 'md', weight: 'bold', color: '#0f172a', align: 'end' }
      ]
    }
  ];

  if (subNote) {
    bodyContents.push({
      type: 'text',
      text: subNote,
      size: 'xs',
      color: '#64748b',
      align: 'end',
      margin: 'xs'
    });
  }

  return {
    type: 'flex',
    altText: '✅ บันทึก ' + items.length + ' รายการสำเร็จ (' + totalDisplay + ')',
    contents: {
      type: 'bubble',
      size: 'mega',
      header: {
        type: 'box',
        layout: 'vertical',
        backgroundColor: '#0f172a',
        paddingAll: '16px',
        contents: [
          { type: 'text', text: 'AI PERSONAL FINANCE OS', color: '#10b981', size: 'xxs', weight: 'bold' },
          { type: 'text', text: '✅ บันทึกสำเร็จ ' + items.length + ' รายการ', color: '#ffffff', size: 'md', weight: 'bold', margin: 'xs' },
          { type: 'text', text: 'บัญชี: ' + getAccountDisplayLabel((items[0] && items[0].account) || (config && config.DEFAULT_ACCOUNT) || 'Personal'), color: '#94a3b8', size: 'xs', margin: 'xs' }
        ]
      },
      body: {
        type: 'box',
        layout: 'vertical',
        paddingAll: '16px',
        contents: bodyContents
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        paddingAll: '12px',
        backgroundColor: '#f8fafc',
        contents: [
          {
            type: 'button',
            action: {
              type: 'uri',
              label: '📊 เปิดดู Live Dashboard',
              uri: webAppUrl
            },
            style: 'primary',
            color: '#0f172a',
            height: 'sm'
          }
        ]
      }
    }
  };
}

/**
 * Build smart LINE Quick Reply pop-up menu bar (max 13 items, each label <= 20 chars)
 * Adapts account & currency toggle buttons dynamically to current active mode.
 */
function buildQuickReplyBar(config) {
  const webAppUrl = 'https://script.google.com/macros/s/AKfycbyiTW6LVd3XSsYH6N6JXruDl1s7N7FH0kmxxqacV3sJtwWUWiTgGUOAj7iUqzV0JLyr/exec';
  const currAcc = String((config && config.DEFAULT_ACCOUNT) || 'Personal').trim().toLowerCase();
  const currMode = String((config && config.DEFAULT_CURRENCY) || 'THB').trim().toUpperCase();

  const accToggleItem = currAcc === 'company'
    ? { type: 'action', action: { type: 'message', label: '👤 บัญชีส่วนตัว', text: 'acc personal' } }
    : { type: 'action', action: { type: 'message', label: '🏢 บัญชีบริษัท', text: 'acc company' } };

  const currToggleItem = currMode === 'MYR'
    ? { type: 'action', action: { type: 'message', label: '🇹🇭 โหมด THB', text: 'mode thb' } }
    : { type: 'action', action: { type: 'message', label: '🇲🇾 โหมด RM', text: 'mode rm' } };

  return {
    items: [
      { type: 'action', action: { type: 'camera', label: '📸 ถ่ายสลิป' } },
      { type: 'action', action: { type: 'cameraRoll', label: '🖼️ เลือกรูปสลิป' } },
      { type: 'action', action: { type: 'message', label: '📅 สรุปวันนี้', text: 'สรุปวันนี้' } },
      { type: 'action', action: { type: 'message', label: '🗓️ สรุปเดือนนี้', text: 'สรุปเดือนนี้' } },
      { type: 'action', action: { type: 'message', label: '⏳ ยอดรอเบิก', text: 'รอเบิก' } },
      { type: 'action', action: { type: 'message', label: '💳 สรุปบัตร', text: 'สรุปบัตรเครดิต' } },
      { type: 'action', action: { type: 'message', label: '💵 สรุปเงินสด', text: 'สรุปเงินสด' } },
      accToggleItem,
      currToggleItem,
      { type: 'action', action: { type: 'uri', label: '📊 เปิดเว็บ', uri: webAppUrl } }
    ]
  };
}

function buildSummaryFlex(summary, config) {
  const rate = summary.rate || (config && config.MYR_TO_THB_RATE) || 7.70;
  const webAppUrl = 'https://script.google.com/macros/s/AKfycbyiTW6LVd3XSsYH6N6JXruDl1s7N7FH0kmxxqacV3sJtwWUWiTgGUOAj7iUqzV0JLyr/exec';
  const periodLabel = summary.period === 'today' ? 'วันนี้ (' + summary.dateStr + ')' : 'เดือนนี้ (' + summary.dateStr + ')';
  let headerTitle = '📊 สรุปภาพรวมการเงิน';
  if (summary.cardFilter) {
    headerTitle = '💳 สรุปบัตรเครดิต (' + summary.cardFilter + ')';
  } else if (summary.accountFilter) {
    headerTitle = '📊 สรุปบัญชี ' + getAccountDisplayLabel(summary.accountFilter);
  } else if (summary.paymentFilter) {
    headerTitle = '📊 สรุปยอด ' + getPaymentMethodLabel(summary.paymentFilter);
  }

  const hasMYR = (summary.myrCount || 0) > 0;
  const hasTHB = (summary.thbCount || 0) > 0;

  const catBoxes = [];
  const topCats = (summary.categories || []).slice(0, 4);
  for (var i = 0; i < topCats.length; i++) {
    const c = topCats[i];
    let catValText = '';
    if (hasMYR && !hasTHB && c.myr > 0) {
      catValText = formatMoneyAmount(c.myr, 'MYR');
    } else if (hasMYR && hasTHB && c.myr > 0 && c.thb === 0) {
      catValText = formatMoneyAmount(c.myr, 'MYR');
    } else {
      catValText = (hasMYR ? '≈ ' : '') + formatMoneyAmount(c.amount, 'THB');
    }

    catBoxes.push({
      type: 'box',
      layout: 'horizontal',
      margin: 'xs',
      contents: [
        { type: 'text', text: '• ' + c.name, size: 'xs', color: '#334155', flex: 3 },
        { type: 'text', text: catValText, size: 'xs', weight: 'bold', color: '#0f172a', align: 'end', flex: 2 }
      ]
    });
  }

  // Main KPI display (if only MYR, highlight MYR; otherwise show combined THB equivalent)
  const mainExpenseText = (hasMYR && !hasTHB)
    ? formatMoneyAmount(summary.myrExpense, 'MYR')
    : (hasMYR ? '≈ ' : '') + formatMoneyAmount(summary.expense, 'THB');

  const mainIncomeText = (hasMYR && !hasTHB)
    ? formatMoneyAmount(summary.myrIncome, 'MYR')
    : (hasMYR ? '≈ ' : '') + formatMoneyAmount(summary.income, 'THB');

  const mainBalanceVal = (hasMYR && !hasTHB) ? summary.myrBalance : summary.balance;
  const mainBalanceText = (mainBalanceVal >= 0 ? '+' : '-') + (
    (hasMYR && !hasTHB)
      ? formatMoneyAmount(Math.abs(mainBalanceVal), 'MYR')
      : formatMoneyAmount(Math.abs(mainBalanceVal), 'THB')
  );

  const bodyContents = [
    {
      type: 'box',
      layout: 'horizontal',
      contents: [
        {
          type: 'box',
          layout: 'vertical',
          backgroundColor: '#fef2f2',
          cornerRadius: 'md',
          paddingAll: '10px',
          contents: [
            { type: 'text', text: 'รายจ่าย (Expense)', size: 'xxs', color: '#991b1b', weight: 'bold' },
            { type: 'text', text: mainExpenseText, size: 'sm', weight: 'bold', color: '#ef4444', margin: 'xs' }
          ],
          flex: 1
        },
        {
          type: 'box',
          layout: 'vertical',
          backgroundColor: '#ecfdf5',
          cornerRadius: 'md',
          paddingAll: '10px',
          margin: 'sm',
          contents: [
            { type: 'text', text: 'รายรับ (Income)', size: 'xxs', color: '#065f46', weight: 'bold' },
            { type: 'text', text: mainIncomeText, size: 'sm', weight: 'bold', color: '#10b981', margin: 'xs' }
          ],
          flex: 1
        }
      ]
    },
    {
      type: 'box',
      layout: 'horizontal',
      margin: 'md',
      backgroundColor: '#f8fafc',
      cornerRadius: 'md',
      paddingAll: '10px',
      contents: [
        { type: 'text', text: 'คงเหลือสุทธิ', size: 'xs', color: '#475569', weight: 'bold', gravity: 'center' },
        {
          type: 'text',
          text: mainBalanceText,
          size: 'sm',
          weight: 'bold',
          color: mainBalanceVal >= 0 ? '#10b981' : '#ef4444',
          align: 'end'
        }
      ]
    }
  ];

  // Multi-currency breakdown box whenever any non-THB currency is involved
  const currTotalsMap = summary.currencyTotals || {};
  const activeCurrKeys = Object.keys(currTotalsMap).filter(function(c) { return currTotalsMap[c].count > 0; });
  const hasNonTHB = activeCurrKeys.some(function(c) { return c !== 'THB'; });
  if (hasNonTHB) {
    const cList = summary.currenciesList || getCurrenciesWeb();
    const splitContents = [
      { type: 'text', text: '💱 แยกตามสกุลเงิน', size: 'xxs', color: '#475569', weight: 'bold' }
    ];
    for (var ck = 0; ck < activeCurrKeys.length; ck++) {
      var code = activeCurrKeys[ck];
      var cm = getCurrencyMeta(code, cList, config);
      splitContents.push({
        type: 'box',
        layout: 'horizontal',
        margin: 'xs',
        contents: [
          { type: 'text', text: cm.flag + ' ' + code, size: 'xs', color: '#334155', flex: 2 },
          { type: 'text', text: 'จ่าย ' + formatMoneyAmount(currTotalsMap[code].expense, code, cList), size: 'xs', weight: 'bold', color: code === 'THB' ? '#0f172a' : '#d97706', align: 'end', flex: 3 }
        ]
      });
    }
    bodyContents.push({
      type: 'box',
      layout: 'vertical',
      margin: 'md',
      backgroundColor: '#fffbeb',
      cornerRadius: 'md',
      paddingAll: '10px',
      contents: splitContents
    });
  }

  // Per-Credit Card breakdown when multiple cards used (or filtered to Credit Card)
  if (!summary.cardFilter && summary.cardExpenseTHB) {
    const cardKeys = Object.keys(summary.cardExpenseTHB).filter(function(k) { return summary.cardExpenseTHB[k] > 0; });
    if (cardKeys.length > 0 && (summary.paymentFilter === 'Credit Card' || cardKeys.length > 1)) {
      const cardRows = [
        { type: 'text', text: '💳 แยกตามชื่อบัตรเครดิต (เทียบเท่า ฿)', size: 'xxs', color: '#475569', weight: 'bold' }
      ];
      for (var cdi = 0; cdi < cardKeys.length; cdi++) {
        var cKey = cardKeys[cdi];
        cardRows.push({
          type: 'box', layout: 'horizontal', margin: 'xs',
          contents: [
            { type: 'text', text: '💳 ' + cKey, size: 'xs', color: '#334155', flex: 3 },
            { type: 'text', text: formatMoneyAmount(summary.cardExpenseTHB[cKey], 'THB'), size: 'xs', weight: 'bold', color: '#7c3aed', align: 'end', flex: 2 }
          ]
        });
      }
      bodyContents.push({
        type: 'box',
        layout: 'vertical',
        margin: 'md',
        backgroundColor: '#f5f3ff',
        cornerRadius: 'md',
        paddingAll: '10px',
        contents: cardRows
      });
    }
  }

  // Cash vs Credit Card quick breakdown when unfiltered
  if (!summary.paymentFilter && summary.paymentExpenseTHB) {
    const pCash = summary.paymentExpenseTHB['Cash'] || 0;
    const pCredit = summary.paymentExpenseTHB['Credit Card'] || 0;
    const pTransfer = summary.paymentExpenseTHB['Transfer'] || 0;
    const pEwallet = summary.paymentExpenseTHB['E-Wallet'] || 0;
    if (pCash > 0 || pCredit > 0 || pTransfer > 0 || pEwallet > 0) {
      const payRows = [
        { type: 'text', text: '💳 แยกตามช่องทางชำระ (เทียบเท่า ฿)', size: 'xxs', color: '#475569', weight: 'bold' }
      ];
      if (pCash > 0) {
        payRows.push({
          type: 'box', layout: 'horizontal', margin: 'xs',
          contents: [
            { type: 'text', text: '💵 เงินสด (Cash)', size: 'xs', color: '#334155', flex: 3 },
            { type: 'text', text: formatMoneyAmount(pCash, 'THB'), size: 'xs', weight: 'bold', color: '#0f172a', align: 'end', flex: 2 }
          ]
        });
      }
      if (pCredit > 0) {
        payRows.push({
          type: 'box', layout: 'horizontal', margin: 'xs',
          contents: [
            { type: 'text', text: '💳 บัตรเครดิต (Credit)', size: 'xs', color: '#334155', flex: 3 },
            { type: 'text', text: formatMoneyAmount(pCredit, 'THB'), size: 'xs', weight: 'bold', color: '#7c3aed', align: 'end', flex: 2 }
          ]
        });
      }
      if (pTransfer > 0) {
        payRows.push({
          type: 'box', layout: 'horizontal', margin: 'xs',
          contents: [
            { type: 'text', text: '📱 โอน/QR', size: 'xs', color: '#334155', flex: 3 },
            { type: 'text', text: formatMoneyAmount(pTransfer, 'THB'), size: 'xs', weight: 'bold', color: '#0284c7', align: 'end', flex: 2 }
          ]
        });
      }
      if (pEwallet > 0) {
        payRows.push({
          type: 'box', layout: 'horizontal', margin: 'xs',
          contents: [
            { type: 'text', text: '📲 E-Wallet', size: 'xs', color: '#334155', flex: 3 },
            { type: 'text', text: formatMoneyAmount(pEwallet, 'THB'), size: 'xs', weight: 'bold', color: '#0f766e', align: 'end', flex: 2 }
          ]
        });
      }
      bodyContents.push({
        type: 'box',
        layout: 'vertical',
        margin: 'md',
        backgroundColor: '#f5f3ff',
        cornerRadius: 'md',
        paddingAll: '10px',
        contents: payRows
      });
    }
  }

  // Account breakdown box when unfiltered and >1 account has spending
  if (!summary.accountFilter && summary.accountExpenseTHB) {
    const accNames = Object.keys(summary.accountExpenseTHB).filter(function(k) { return summary.accountExpenseTHB[k] > 0; });
    if (accNames.length > 1) {
      const accRows = [
        { type: 'text', text: '🗂️ แยกตามบัญชี (เทียบเท่า ฿)', size: 'xxs', color: '#475569', weight: 'bold' }
      ];
      for (var a = 0; a < accNames.length; a++) {
        var aName = accNames[a];
        accRows.push({
          type: 'box', layout: 'horizontal', margin: 'xs',
          contents: [
            { type: 'text', text: getAccountDisplayLabel(aName), size: 'xs', color: '#334155', flex: 3 },
            { type: 'text', text: formatMoneyAmount(summary.accountExpenseTHB[aName], 'THB'), size: 'xs', weight: 'bold', color: aName.toLowerCase() === 'company' ? '#4f46e5' : '#0f172a', align: 'end', flex: 2 }
          ]
        });
      }
      bodyContents.push({
        type: 'box',
        layout: 'vertical',
        margin: 'md',
        backgroundColor: '#eef2ff',
        cornerRadius: 'md',
        paddingAll: '10px',
        contents: accRows
      });
    }
  }

  // Pending Reimbursement alert box
  if ((summary.pendingClaimCount || 0) > 0) {
    bodyContents.push({
      type: 'box',
      layout: 'horizontal',
      margin: 'md',
      backgroundColor: '#fef3c7',
      cornerRadius: 'md',
      paddingAll: '10px',
      contents: [
        { type: 'text', text: '⏳ รอเบิกคืน (' + summary.pendingClaimCount + ' รายการ)', size: 'xs', color: '#92400e', weight: 'bold', flex: 3 },
        { type: 'text', text: formatMoneyAmount(summary.pendingClaimTHB, 'THB'), size: 'xs', weight: 'bold', color: '#b45309', align: 'end', flex: 2 }
      ]
    });
  }

  if (catBoxes.length > 0) {
    bodyContents.push({
      type: 'box',
      layout: 'vertical',
      margin: 'md',
      contents: [
        { type: 'text', text: 'หมวดหมู่ที่ใช้จ่ายสูงสุด:', size: 'xs', color: '#64748b', weight: 'bold', margin: 'xs' },
        { type: 'box', layout: 'vertical', margin: 'xs', contents: catBoxes }
      ]
    });
  } else {
    bodyContents.push({
      type: 'box',
      layout: 'vertical',
      margin: 'md',
      contents: [
        { type: 'text', text: 'ยังไม่มีรายการใช้จ่ายในช่วงเวลานี้', size: 'xs', color: '#94a3b8', align: 'center' }
      ]
    });
  }

  return {
    type: 'flex',
    altText: '📊 สรุปยอดเงิน ' + periodLabel + ': รายจ่าย ' + mainExpenseText,
    contents: {
      type: 'bubble',
      size: 'mega',
      header: {
        type: 'box',
        layout: 'vertical',
        backgroundColor: '#0f172a',
        paddingAll: '16px',
        contents: [
          { type: 'text', text: 'AI PERSONAL FINANCE OS', color: '#10b981', size: 'xxs', weight: 'bold' },
          { type: 'text', text: headerTitle, color: '#ffffff', size: 'md', weight: 'bold', margin: 'xs' },
          { type: 'text', text: periodLabel + ' • ' + (summary.count || 0) + ' รายการ', color: '#94a3b8', size: 'xs', margin: 'xs' }
        ]
      },
      body: {
        type: 'box',
        layout: 'vertical',
        paddingAll: '18px',
        contents: bodyContents
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        paddingAll: '12px',
        backgroundColor: '#f8fafc',
        contents: [
          {
            type: 'button',
            action: {
              type: 'uri',
              label: '📊 เปิดดู Live Dashboard',
              uri: webAppUrl
            },
            style: 'primary',
            color: '#0f172a',
            height: 'sm'
          }
        ]
      }
    }
  };
}

/**
 * Build smart LINE Quick Reply pop-up menu bar (max 13 items, each label <= 20 chars)
 * Adapts account & currency toggle buttons dynamically to current active mode.
 */
function buildQuickReplyBar(config) {
  const webAppUrl = 'https://script.google.com/macros/s/AKfycbyiTW6LVd3XSsYH6N6JXruDl1s7N7FH0kmxxqacV3sJtwWUWiTgGUOAj7iUqzV0JLyr/exec';
  const currAcc = String((config && config.DEFAULT_ACCOUNT) || 'Personal').trim().toLowerCase();
  const currMode = String((config && config.DEFAULT_CURRENCY) || 'THB').trim().toUpperCase();

  const accToggleItem = currAcc === 'company'
    ? { type: 'action', action: { type: 'message', label: '👤 บัญชีส่วนตัว', text: 'acc personal' } }
    : { type: 'action', action: { type: 'message', label: '🏢 บัญชีบริษัท', text: 'acc company' } };

  const currToggleItem = currMode === 'MYR'
    ? { type: 'action', action: { type: 'message', label: '🇹🇭 โหมด THB', text: 'mode thb' } }
    : { type: 'action', action: { type: 'message', label: '🇲🇾 โหมด RM', text: 'mode rm' } };

  return {
    items: [
      { type: 'action', action: { type: 'camera', label: '📸 ถ่ายสลิป' } },
      { type: 'action', action: { type: 'cameraRoll', label: '🖼️ เลือกรูปสลิป' } },
      { type: 'action', action: { type: 'message', label: '📅 สรุปวันนี้', text: 'สรุปวันนี้' } },
      { type: 'action', action: { type: 'message', label: '🗓️ สรุปเดือนนี้', text: 'สรุปเดือนนี้' } },
      { type: 'action', action: { type: 'message', label: '⏳ ยอดรอเบิก', text: 'รอเบิก' } },
      { type: 'action', action: { type: 'message', label: '💳 สรุปบัตร', text: 'สรุปบัตรเครดิต' } },
      { type: 'action', action: { type: 'message', label: '💵 สรุปเงินสด', text: 'สรุปเงินสด' } },
      accToggleItem,
      currToggleItem,
      { type: 'action', action: { type: 'uri', label: '📊 เปิดเว็บ', uri: webAppUrl } }
    ]
  };
}

/**
 * Build smart LINE Quick Reply pop-up menu bar (max 13 items, each label <= 20 chars)
 * Adapts account & currency toggle buttons dynamically to current active mode.
 */
function buildQuickReplyBar(config) {
  const webAppUrl = 'https://script.google.com/macros/s/AKfycbyiTW6LVd3XSsYH6N6JXruDl1s7N7FH0kmxxqacV3sJtwWUWiTgGUOAj7iUqzV0JLyr/exec';
  const currAcc = String((config && config.DEFAULT_ACCOUNT) || 'Personal').trim().toLowerCase();
  const currMode = String((config && config.DEFAULT_CURRENCY) || 'THB').trim().toUpperCase();

  const accToggleItem = currAcc === 'company'
    ? { type: 'action', action: { type: 'message', label: '👤 บัญชีส่วนตัว', text: 'acc personal' } }
    : { type: 'action', action: { type: 'message', label: '🏢 บัญชีบริษัท', text: 'acc company' } };

  const currToggleItem = currMode === 'MYR'
    ? { type: 'action', action: { type: 'message', label: '🇹🇭 โหมด THB', text: 'mode thb' } }
    : { type: 'action', action: { type: 'message', label: '🇲🇾 โหมด RM', text: 'mode rm' } };

  return {
    items: [
      { type: 'action', action: { type: 'camera', label: '📸 ถ่ายสลิป' } },
      { type: 'action', action: { type: 'cameraRoll', label: '🖼️ เลือกรูปสลิป' } },
      { type: 'action', action: { type: 'message', label: '📅 สรุปวันนี้', text: 'สรุปวันนี้' } },
      { type: 'action', action: { type: 'message', label: '🗓️ สรุปเดือนนี้', text: 'สรุปเดือนนี้' } },
      { type: 'action', action: { type: 'message', label: '⏳ ยอดรอเบิก', text: 'รอเบิก' } },
      { type: 'action', action: { type: 'message', label: '💳 สรุปบัตร', text: 'สรุปบัตรเครดิต' } },
      { type: 'action', action: { type: 'message', label: '💵 สรุปเงินสด', text: 'สรุปเงินสด' } },
      accToggleItem,
      currToggleItem,
      { type: 'action', action: { type: 'uri', label: '📊 เปิดเว็บ', uri: webAppUrl } }
    ]
  };
}

function buildPendingClaimsFlex(pendingData, config) {
  const rate = pendingData.rate || (config && config.MYR_TO_THB_RATE) || 7.70;
  const webAppUrl = 'https://script.google.com/macros/s/AKfycbyiTW6LVd3XSsYH6N6JXruDl1s7N7FH0kmxxqacV3sJtwWUWiTgGUOAj7iUqzV0JLyr/exec';

  const itemBoxes = [];
  const sampleItems = (pendingData.items || []).slice(0, 6);
  for (var i = 0; i < sampleItems.length; i++) {
    var it = sampleItems[i];
    itemBoxes.push({
      type: 'box',
      layout: 'horizontal',
      margin: i === 0 ? 'none' : 'xs',
      contents: [
        { type: 'text', text: '• ' + String(it.merchant || '-').substring(0, 18), size: 'xs', color: '#1e293b', flex: 3 },
        { type: 'text', text: formatMoneyAmount(it.amount, it.currency), size: 'xs', weight: 'bold', color: '#b45309', align: 'end', flex: 2 }
      ]
    });
  }

  const bodyContents = [
    {
      type: 'box',
      layout: 'horizontal',
      backgroundColor: '#fef3c7',
      cornerRadius: 'md',
      paddingAll: '12px',
      contents: [
        { type: 'text', text: 'รวมยอดรอเบิกคืน', size: 'sm', weight: 'bold', color: '#92400e', gravity: 'center' },
        { type: 'text', text: (pendingData.myrTotal > 0 ? '≈ ' : '') + formatMoneyAmount(pendingData.totalTHB, 'THB'), size: 'md', weight: 'bold', color: '#b45309', align: 'end' }
      ]
    }
  ];

  if (pendingData.thbTotal > 0 || pendingData.myrTotal > 0) {
    const splitLine = '🇹🇭 ' + formatMoneyAmount(pendingData.thbTotal, 'THB') + ' | 🇲🇾 ' + formatMoneyAmount(pendingData.myrTotal, 'MYR') + ' (เรท ' + rate + ')';
    bodyContents.push({
      type: 'text',
      text: splitLine,
      size: 'xxs',
      color: '#64748b',
      align: 'end',
      margin: 'xs'
    });
  }

  if (itemBoxes.length > 0) {
    bodyContents.push({
      type: 'box',
      layout: 'vertical',
      margin: 'md',
      contents: [
        { type: 'text', text: 'รายการรอเบิกล่าสุด:', size: 'xs', color: '#64748b', weight: 'bold', margin: 'xs' },
        { type: 'box', layout: 'vertical', margin: 'xs', contents: itemBoxes }
      ]
    });
    if (pendingData.count > sampleItems.length) {
      bodyContents.push({
        type: 'text',
        text: '...และอีก ' + (pendingData.count - sampleItems.length) + ' รายการใน Dashboard',
        size: 'xxs',
        color: '#94a3b8',
        align: 'center',
        margin: 'xs'
      });
    }
  } else {
    bodyContents.push({
      type: 'box',
      layout: 'vertical',
      margin: 'md',
      contents: [
        { type: 'text', text: '🎉 ไม่มีรายการค้างรอเบิกคืนในขณะนี้ครับ', size: 'xs', color: '#10b981', align: 'center', weight: 'bold' }
      ]
    });
  }

  return {
    type: 'flex',
    altText: '⏳ สรุปรายการรอเบิกคืน: ' + pendingData.count + ' รายการ (' + formatMoneyAmount(pendingData.totalTHB, 'THB') + ')',
    contents: {
      type: 'bubble',
      size: 'mega',
      header: {
        type: 'box',
        layout: 'vertical',
        backgroundColor: '#78350f',
        paddingAll: '16px',
        contents: [
          { type: 'text', text: 'REIMBURSEMENT TRACKER', color: '#fcd34d', size: 'xxs', weight: 'bold' },
          { type: 'text', text: '⏳ สรุปรายการรอเบิกเงินคืน', color: '#ffffff', size: 'md', weight: 'bold', margin: 'xs' },
          { type: 'text', text: 'ทั้งหมด ' + (pendingData.count || 0) + ' รายการที่ยังไม่ได้เบิก', color: '#fde68a', size: 'xs', margin: 'xs' }
        ]
      },
      body: {
        type: 'box',
        layout: 'vertical',
        paddingAll: '16px',
        contents: bodyContents
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        paddingAll: '12px',
        backgroundColor: '#f8fafc',
        contents: [
          {
            type: 'button',
            action: {
              type: 'uri',
              label: '📊 เปิดดูและส่งเบิกใน Dashboard',
              uri: webAppUrl
            },
            style: 'primary',
            color: '#0f172a',
            height: 'sm'
          }
        ]
      }
    }
  };
}

/**
 * Build smart LINE Quick Reply pop-up menu bar (max 13 items, each label <= 20 chars)
 * Adapts account & currency toggle buttons dynamically to current active mode.
 */
function buildQuickReplyBar(config) {
  const webAppUrl = 'https://script.google.com/macros/s/AKfycbyiTW6LVd3XSsYH6N6JXruDl1s7N7FH0kmxxqacV3sJtwWUWiTgGUOAj7iUqzV0JLyr/exec';
  const currAcc = String((config && config.DEFAULT_ACCOUNT) || 'Personal').trim().toLowerCase();
  const currMode = String((config && config.DEFAULT_CURRENCY) || 'THB').trim().toUpperCase();

  const accToggleItem = currAcc === 'company'
    ? { type: 'action', action: { type: 'message', label: '👤 บัญชีส่วนตัว', text: 'acc personal' } }
    : { type: 'action', action: { type: 'message', label: '🏢 บัญชีบริษัท', text: 'acc company' } };

  const currToggleItem = currMode === 'MYR'
    ? { type: 'action', action: { type: 'message', label: '🇹🇭 โหมด THB', text: 'mode thb' } }
    : { type: 'action', action: { type: 'message', label: '🇲🇾 โหมด RM', text: 'mode rm' } };

  return {
    items: [
      { type: 'action', action: { type: 'camera', label: '📸 ถ่ายสลิป' } },
      { type: 'action', action: { type: 'cameraRoll', label: '🖼️ เลือกรูปสลิป' } },
      { type: 'action', action: { type: 'message', label: '📅 สรุปวันนี้', text: 'สรุปวันนี้' } },
      { type: 'action', action: { type: 'message', label: '🗓️ สรุปเดือนนี้', text: 'สรุปเดือนนี้' } },
      { type: 'action', action: { type: 'message', label: '⏳ ยอดรอเบิก', text: 'รอเบิก' } },
      { type: 'action', action: { type: 'message', label: '💳 สรุปบัตร', text: 'สรุปบัตรเครดิต' } },
      { type: 'action', action: { type: 'message', label: '💵 สรุปเงินสด', text: 'สรุปเงินสด' } },
      accToggleItem,
      currToggleItem,
      { type: 'action', action: { type: 'uri', label: '📊 เปิดเว็บ', uri: webAppUrl } }
    ]
  };
}
