# AI Personal Finance OS - Step-by-Step Deployment Guide

Follow these steps to deploy your AI Personal Finance OS using Google Apps Script and LINE Official Account:

## Step 1: Create Google Sheet & Apps Script
1. Open https://sheets.google.com and create a blank Spreadsheet named **AI Personal Finance OS**.
2. Click **Extensions** > **Apps Script**.
3. Replace the default Code.gs files with the provided .gs files in this repository:
   - appsscript.json (Enable in Settings > Show appsscript.json manifest file in editor)
   - appsscript.gs
   - config.gs
   - line.gs
   - gemini.gs
   - sheet.gs
   - drive.gs
   - dashboard.gs
   - transaction.gs
   - validation.gs
   - utils.gs

## Step 2: Configure Script Properties
In Apps Script Editor, go to **Project Settings** (gear icon) > **Script Properties** and add:
- GEMINI_API_KEY: Your Gemini API Key from Google AI Studio.
- LINE_CHANNEL_ACCESS_TOKEN: Channel Access Token from LINE Developers Console.
- LINE_CHANNEL_SECRET: Channel Secret from LINE Developers Console.
- TIMEZONE: Asia/Bangkok

## Step 3: Run Initial Setup
Select function setupInitialEnvironment in appsscript.gs and click **Run**. Grant required Google authorizations.

## Step 4: Deploy Web App
1. Click **Deploy** > **New deployment**.
2. Select type **Web app**.
3. Description: AI Personal Finance OS v1.0
4. Execute as: **Me**
5. Who has access: **Anyone**
6. Click **Deploy** and copy the **Web app URL**.

## Step 5: Configure LINE Developers Webhook
1. Go to https://developers.line.me.
2. Go to Messaging API settings.
3. Paste the **Web app URL** into **Webhook URL**.
4. Enable **Use webhook**.