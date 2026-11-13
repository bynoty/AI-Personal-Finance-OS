/**
 * Input Sanitization & Validation Module
 */

function sanitizeText(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function validateAmount(amount) {
  const num = parseFloat(amount);
  return !isNaN(num) && num >= 0 ? num : 0;
}