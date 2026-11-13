/**
 * Config & Secrets Manager using PropertiesService
 */

function getConfig() {
  const props = PropertiesService.getScriptProperties();
  return {
    GEMINI_API_KEY: props.getProperty('GEMINI_API_KEY') || '',
    LINE_CHANNEL_ACCESS_TOKEN: props.getProperty('LINE_CHANNEL_ACCESS_TOKEN') || '',
    LINE_CHANNEL_SECRET: props.getProperty('LINE_CHANNEL_SECRET') || '',
    SPREADSHEET_ID: props.getProperty('SPREADSHEET_ID') || SpreadsheetApp.getActiveSpreadsheet().getId(),
    DRIVE_FOLDER_ID: props.getProperty('DRIVE_FOLDER_ID') || '',
    TIMEZONE: props.getProperty('TIMEZONE') || 'Asia/Bangkok',
    CURRENCY: props.getProperty('CURRENCY') || '฿'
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