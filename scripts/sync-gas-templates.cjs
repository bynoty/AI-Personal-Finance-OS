const fs = require('fs');
const path = require('path');

const gasDir = path.join(__dirname, '..', 'gas');
const targetFile = path.join(__dirname, '..', 'src', 'data', 'gasTemplates.ts');

const metadata = {
  'appsscript.json': {
    language: 'json',
    description: 'Apps Script Manifest file with OAuth scopes and WebApp configuration.'
  },
  'Code.gs': {
    language: 'javascript',
    description: 'Main entry point handling WebApp GET/POST requests and Webhook triggers.'
  },
  'config.gs': {
    language: 'javascript',
    description: 'Configuration loader with fallback for ScriptProperties and hardcoded IDs.'
  },
  'flex.gs': {
    language: 'javascript',
    description: 'LINE Flex Message v2 builders for digital receipts, quick text summaries, and financial analytics cards.'
  },
  'line.gs': {
    language: 'javascript',
    description: 'LINE Messaging API integration, message parser, receipt image downloader, and reply pusher.'
  },
  'gemini.gs': {
    language: 'javascript',
    description: 'Multimodal Gemini AI vision and text parser with automatic model fallback.'
  },
  'sheet.gs': {
    language: 'javascript',
    description: 'Google Sheets DB controller, auto-structure initializer, and duplicate receipt detector.'
  },
  'drive.gs': {
    language: 'javascript',
    description: 'Google Drive folder organizer for storing receipt image attachments.'
  },
  'transaction.gs': {
    language: 'javascript',
    description: 'Transaction query, financial summary calculations, and Sheet retrieval utilities.'
  },
  'validation.gs': {
    language: 'javascript',
    description: 'Input sanitization and transaction amount / date validation helpers.'
  },
  'utils.gs': {
    language: 'javascript',
    description: 'General formatting and response building helper utilities.'
  },
  'dashboard.html': {
    language: 'html',
    description: 'Full-featured embedded responsive WebApp dashboard interface.'
  },
  'README.md': {
    language: 'markdown',
    description: 'Overview and architecture guide for Google Apps Script backend.'
  },
  'INSTALL.md': {
    language: 'markdown',
    description: 'Step-by-step installation and clasp deployment instructions.'
  }
};

const gasFiles = [];

const fileOrder = [
  'appsscript.json',
  'Code.gs',
  'config.gs',
  'flex.gs',
  'line.gs',
  'gemini.gs',
  'sheet.gs',
  'drive.gs',
  'transaction.gs',
  'validation.gs',
  'utils.gs',
  'dashboard.html',
  'README.md',
  'INSTALL.md'
];

for (const filename of fileOrder) {
  const filePath = path.join(gasDir, filename);
  if (!fs.existsSync(filePath)) continue;

  const content = fs.readFileSync(filePath, 'utf8');
  const meta = metadata[filename] || { language: 'text', description: filename };

  gasFiles.push({
    filename,
    language: meta.language,
    description: meta.description,
    content
  });
}

const tsContent = `export interface GasFile {
  filename: string;
  language: string;
  description: string;
  content: string;
}

export const GAS_FILES: GasFile[] = ${JSON.stringify(gasFiles, null, 2)};
`;

fs.writeFileSync(targetFile, tsContent, 'utf8');
console.log('Successfully synchronized gasTemplates.ts with gas/ files! Total files: ' + gasFiles.length);
