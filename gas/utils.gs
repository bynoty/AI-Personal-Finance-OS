/**
 * Shared Utilities & Helpers
 */

function formatDate(dateObj) {
  return Utilities.formatDate(dateObj || new Date(), 'Asia/Bangkok', 'yyyy-MM-dd');
}

function formatCurrency(num, symbol) {
  symbol = symbol || '฿';
  return symbol + Number(num || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}