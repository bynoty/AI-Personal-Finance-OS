/**
 * Config & Secrets Manager using PropertiesService
 */

function getConfig() {
  const props = PropertiesService.getScriptProperties();
  let ssId = props.getProperty('SPREADSHEET_ID') || '';
  if (!ssId) {
    try {
      const activeSs = SpreadsheetApp.getActiveSpreadsheet();
      if (activeSs) ssId = activeSs.getId();
    } catch (e) {}
  }

  const defaultCurrency = normalizeCurrency(props.getProperty('DEFAULT_CURRENCY'), 'THB');
  const rateRaw = parseFloat(props.getProperty('MYR_TO_THB_RATE'));
  const myrToThbRate = (!isNaN(rateRaw) && rateRaw > 0) ? rateRaw : 7.70;

  return {
    GEMINI_API_KEY: props.getProperty('GEMINI_API_KEY') || '',
    LINE_CHANNEL_ACCESS_TOKEN: props.getProperty('LINE_CHANNEL_ACCESS_TOKEN') || '',
    LINE_CHANNEL_SECRET: props.getProperty('LINE_CHANNEL_SECRET') || '',
    SPREADSHEET_ID: ssId,
    DRIVE_FOLDER_ID: props.getProperty('DRIVE_FOLDER_ID') || '',
    TIMEZONE: props.getProperty('TIMEZONE') || 'Asia/Bangkok',
    CURRENCY: props.getProperty('CURRENCY') || '฿',
    DEFAULT_CURRENCY: defaultCurrency,
    MYR_TO_THB_RATE: myrToThbRate
  };
}

function normalizeCurrency(curr, fallback) {
  const fb = (fallback && String(fallback).toUpperCase().indexOf('M') === 0) ? 'MYR' : 'THB';
  if (!curr) return fb;
  const s = String(curr).trim().toUpperCase();
  if (s === 'RM' || s === 'MYR' || s === 'RINGGIT' || s === 'ริงกิต' || s === 'MALAYSIA' || s === 'MY') {
    return 'MYR';
  }
  if (s === 'THB' || s === '฿' || s === 'BAHT' || s === 'บาท' || s === 'บ.' || s === 'TH') {
    return 'THB';
  }
  return fb;
}

function getCurrencySymbol(curr) {
  return normalizeCurrency(curr, 'THB') === 'MYR' ? 'RM' : '฿';
}

function formatMoneyAmount(amount, curr) {
  const num = Number(amount) || 0;
  const formatted = num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return normalizeCurrency(curr, 'THB') === 'MYR' ? ('RM ' + formatted) : ('฿' + formatted);
}

function setDefaultCurrencyMode(curr) {
  const normalized = normalizeCurrency(curr, 'THB');
  PropertiesService.getScriptProperties().setProperty('DEFAULT_CURRENCY', normalized);
  return { success: true, defaultCurrency: normalized };
}

function setExchangeRateWeb(rate) {
  try {
    const num = parseFloat(rate);
    if (isNaN(num) || num <= 0 || num > 100) {
      return { success: false, error: 'กรุณาระบุอัตราแลกเปลี่ยนที่ถูกต้อง (เช่น 7.70)' };
    }
    const rounded = Math.round(num * 10000) / 10000;
    PropertiesService.getScriptProperties().setProperty('MYR_TO_THB_RATE', String(rounded));
    return { success: true, rate: rounded };
  } catch (err) {
    return { success: false, error: err.message || err.toString() };
  }
}

function getCurrencySettingsWeb() {
  const cfg = getConfig();
  return {
    defaultCurrency: cfg.DEFAULT_CURRENCY,
    myrToThbRate: cfg.MYR_TO_THB_RATE
  };
}

function setScriptProperties(configObj) {
  const props = PropertiesService.getScriptProperties();
  for (const key in configObj) {
    if (configObj[key]) {
      props.setProperty(key, configObj[key]);
    }
  }
  Logger.log('Properties updated successfully.');
}