/**
 * LINE Flex Message Templates & Builders
 */

function buildReceiptFlex(data, config) {
  const currency = config.CURRENCY || '฿';
  const webAppUrl = 'https://script.google.com/macros/s/AKfycbyiTW6LVd3XSsYH6N6JXruDl1s7N7FH0kmxxqacV3sJtwWUWiTgGUOAj7iUqzV0JLyr/exec';
  const totalStr = (Number(data.total) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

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
        { type: 'text', text: '📅 วันที่', size: 'sm', color: '#64748b' },
        { type: 'text', text: String(data.date || 'Today'), size: 'sm', color: '#0f172a', align: 'end' }
      ]
    }
  ];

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

  // Items sample if available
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

  // Total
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
        { type: 'text', text: totalStr + ' ' + currency, size: 'xl', weight: 'bold', color: '#ef4444', align: 'end' }
      ]
    }
  );

  return {
    type: 'flex',
    altText: '✅ บันทึกสลิปสำเร็จ: ' + (data.merchant || '') + ' (' + totalStr + ' ' + currency + ')',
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

function buildQuickEntryFlex(items, config) {
  const currency = config.CURRENCY || '฿';
  const webAppUrl = 'https://script.google.com/macros/s/AKfycbyiTW6LVd3XSsYH6N6JXruDl1s7N7FH0kmxxqacV3sJtwWUWiTgGUOAj7iUqzV0JLyr/exec';
  
  let totalSum = 0;
  const listContents = [];

  for (var i = 0; i < items.length; i++) {
    const it = items[i];
    const amt = Number(it.amount) || 0;
    totalSum += amt;
    const isIncome = it.type === 'Income';

    listContents.push({
      type: 'box',
      layout: 'horizontal',
      margin: i === 0 ? 'none' : 'sm',
      contents: [
        {
          type: 'text',
          text: (isIncome ? '🔺 ' : '• ') + String(it.merchant).substring(0, 20),
          size: 'sm',
          color: '#1e293b',
          flex: 3
        },
        {
          type: 'text',
          text: (it.category || 'General'),
          size: 'xxs',
          color: '#64748b',
          align: 'center',
          gravity: 'center',
          flex: 2
        },
        {
          type: 'text',
          text: (isIncome ? '+' : '') + amt.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 2 }),
          size: 'sm',
          weight: 'bold',
          color: isIncome ? '#10b981' : '#ef4444',
          align: 'end',
          flex: 2
        }
      ]
    });
  }

  return {
    type: 'flex',
    altText: '✅ บันทึก ' + items.length + ' รายการสำเร็จ (รวม ' + totalSum + ' ' + currency + ')',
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
          { type: 'text', text: '✅ บันทึกสำเร็จ ' + items.length + ' รายการ', color: '#ffffff', size: 'md', weight: 'bold', margin: 'xs' }
        ]
      },
      body: {
        type: 'box',
        layout: 'vertical',
        paddingAll: '16px',
        contents: [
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
              { type: 'text', text: 'ยอดรวมทั้งหมด', size: 'sm', weight: 'bold', color: '#0f172a' },
              { type: 'text', text: totalSum.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 2 }) + ' ' + currency, size: 'md', weight: 'bold', color: '#0f172a', align: 'end' }
            ]
          }
        ]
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

function buildSummaryFlex(summary, config) {
  const currency = summary.currency || '฿';
  const webAppUrl = 'https://script.google.com/macros/s/AKfycbyiTW6LVd3XSsYH6N6JXruDl1s7N7FH0kmxxqacV3sJtwWUWiTgGUOAj7iUqzV0JLyr/exec';
  const periodLabel = summary.period === 'today' ? 'วันนี้ (' + summary.dateStr + ')' : 'เดือนนี้ (' + summary.dateStr + ')';

  const catBoxes = [];
  const topCats = summary.categories.slice(0, 4);
  for (var i = 0; i < topCats.length; i++) {
    const c = topCats[i];
    catBoxes.push({
      type: 'box',
      layout: 'horizontal',
      margin: 'xs',
      contents: [
        { type: 'text', text: '• ' + c.name, size: 'xs', color: '#334155', flex: 3 },
        { type: 'text', text: c.amount.toLocaleString('en-US') + ' ' + currency, size: 'xs', weight: 'bold', color: '#0f172a', align: 'end', flex: 2 }
      ]
    });
  }

  return {
    type: 'flex',
    altText: '📊 สรุปยอดเงิน ' + periodLabel + ': รายจ่าย ' + summary.expense.toLocaleString('en-US') + ' ' + currency,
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
          { type: 'text', text: '📊 สรุปภาพรวมการเงิน', color: '#ffffff', size: 'md', weight: 'bold', margin: 'xs' },
          { type: 'text', text: periodLabel, color: '#94a3b8', size: 'xs', margin: 'xs' }
        ]
      },
      body: {
        type: 'box',
        layout: 'vertical',
        paddingAll: '18px',
        contents: [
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
                  { type: 'text', text: summary.expense.toLocaleString('en-US') + ' ' + currency, size: 'sm', weight: 'bold', color: '#ef4444', margin: 'xs' }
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
                  { type: 'text', text: summary.income.toLocaleString('en-US') + ' ' + currency, size: 'sm', weight: 'bold', color: '#10b981', margin: 'xs' }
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
              { type: 'text', text: 'คงเหลือสุทธิ (Net Balance)', size: 'xs', color: '#475569', weight: 'bold' },
              {
                type: 'text',
                text: (summary.balance >= 0 ? '+' : '') + summary.balance.toLocaleString('en-US') + ' ' + currency,
                size: 'sm',
                weight: 'bold',
                color: summary.balance >= 0 ? '#10b981' : '#ef4444',
                align: 'end'
              }
            ]
          },
          catBoxes.length > 0 ? {
            type: 'box',
            layout: 'vertical',
            margin: 'md',
            contents: [
              { type: 'text', text: 'หมวดหมู่ที่มีการใช้จ่ายสูงสุด:', size: 'xs', color: '#64748b', weight: 'bold', margin: 'xs' },
              { type: 'box', layout: 'vertical', margin: 'xs', contents: catBoxes }
            ]
          } : {
            type: 'box',
            layout: 'vertical',
            margin: 'md',
            contents: [
              { type: 'text', text: 'ยังไม่มีรายการใช้จ่ายในหมวดหมู่นี้', size: 'xs', color: '#94a3b8', align: 'center' }
            ]
          }
        ]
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
