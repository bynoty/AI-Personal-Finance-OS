/**
 * AI Personal Finance OS - Google Apps Script Entry Point
 * Handles WebApp HTML rendering (doGet) and LINE Webhook events (doPost).
 */

function doGet(e) {
  try {
    if (e && e.parameter && e.parameter.action === 'testGemini') {
      const config = getConfig();
      const model = e.parameter.model || 'gemini-flash-lite-latest';
      const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent?key=' + config.GEMINI_API_KEY;
      const resp = UrlFetchApp.fetch(url, {
        method: 'post',
        contentType: 'application/json',
        payload: JSON.stringify({ contents: [{ parts: [{ text: 'Hello, reply with OK' }] }] }),
        muteHttpExceptions: true
      });
      return ContentService.createTextOutput(resp.getContentText()).setMimeType(ContentService.MimeType.JSON);
    }

    if (e && e.parameter && e.parameter.action === 'listModels') {
      const config = getConfig();
      const url = 'https://generativelanguage.googleapis.com/v1beta/models?key=' + config.GEMINI_API_KEY;
      const resp = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
      return ContentService.createTextOutput(resp.getContentText()).setMimeType(ContentService.MimeType.JSON);
    }

    const html = HtmlService.createTemplateFromFile('dashboard')
      .evaluate()
      .setTitle('AI Personal Finance OS')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
      .addMetaTag('viewport', 'width=device-width, initial-scale=1');
    return html;
  } catch (err) {
    return HtmlService.createHtmlOutput('Error loading dashboard: ' + err.message);
  }
}

function doPost(e) {
  try {
    if (!e || !e.postData) {
      return ContentService.createTextOutput(JSON.stringify({ status: 'no_data' }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    const postContent = e.postData.contents;
    if (e.parameter && e.parameter.signature) {
      if (!validateLineSignature(postContent, e.parameter.signature)) {
        Logger.log('Invalid LINE signature');
        return ContentService.createTextOutput('Unauthorized').setMimeType(ContentService.MimeType.TEXT);
      }
    }

    const events = JSON.parse(postContent).events;
    if (!events || !events.length) {
      return ContentService.createTextOutput('OK').setMimeType(ContentService.MimeType.TEXT);
    }

    for (var i = 0; i < events.length; i++) {
      handleLineEvent(events[i]);
    }

    return ContentService.createTextOutput('OK').setMimeType(ContentService.MimeType.TEXT);
  } catch (error) {
    Logger.log('doPost Error: ' + error.toString());
    return ContentService.createTextOutput('Error: ' + error.toString())
      .setMimeType(ContentService.MimeType.TEXT);
  }
}

function setupInitialEnvironment() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  ensureSheetsStructure(ss);
  getOrCreateDriveFolder();
  Logger.log('Environment Setup Complete!');
}