import React, { useState, useEffect } from 'react';
import { Settings, Save, RefreshCw, Cpu, Database, Check, AlertCircle, Download, Upload, ShieldCheck } from 'lucide-react';
import { AppConfig } from '../types';

interface SettingsViewProps {
  config: AppConfig;
  onUpdateConfig: (newCfg: AppConfig) => void;
  onResetData: () => void;
  onExportData: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  config,
  onUpdateConfig,
  onResetData,
  onExportData
}) => {
  const [currencySymbol, setCurrencySymbol] = useState(config.currencySymbol);
  const [dateFormat, setDateFormat] = useState(config.dateFormat);
  const [timezone, setTimezone] = useState(config.timezone);
  const [spreadsheetId, setSpreadsheetId] = useState(config.spreadsheetId);
  const [driveFolderId, setDriveFolderId] = useState(config.driveFolderId);
  const [lineChannelToken, setLineChannelToken] = useState(config.lineChannelToken);

  const [savedSuccess, setSavedSuccess] = useState(false);
  const [testingHealth, setTestingHealth] = useState(false);
  const [geminiActive, setGeminiActive] = useState(config.hasGeminiKey);

  useEffect(() => {
    checkHealth();
  }, []);

  const checkHealth = async () => {
    setTestingHealth(true);
    try {
      const res = await fetch('/api/health');
      const data = await res.json();
      setGeminiActive(Boolean(data.hasGeminiKey));
      onUpdateConfig({ ...config, hasGeminiKey: Boolean(data.hasGeminiKey) });
    } catch {
      setGeminiActive(false);
    } finally {
      setTestingHealth(false);
    }
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateConfig({
      ...config,
      currencySymbol,
      dateFormat,
      timezone,
      spreadsheetId,
      driveFolderId,
      lineChannelToken
    });
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2000);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fadeIn">
      
      {/* Header */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm flex items-center space-x-3">
        <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
          <Settings className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-900">System Configuration</h2>
          <p className="text-xs text-slate-500">Configure currency, Google Sheets, Drive folder, and test AI connectivity.</p>
        </div>
      </div>

      {/* AI Status Card */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
              geminiActive ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'
            }`}>
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Gemini AI Status</h3>
              <p className="text-xs text-slate-500">
                {geminiActive 
                  ? "GEMINI_API_KEY detected & active on server!" 
                  : "Using smart offline simulation mode. To enable live Gemini AI, ensure GEMINI_API_KEY is configured in AI Studio secrets."}
              </p>
            </div>
          </div>

          <button
            onClick={checkHealth}
            disabled={testingHealth}
            className="p-2 text-slate-500 hover:text-slate-800 rounded-xl hover:bg-slate-100 transition-colors"
            title="Check Gemini API Status"
          >
            <RefreshCw className={`w-4 h-4 ${testingHealth ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Config Form */}
      <form onSubmit={handleSaveSettings} className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-5">
        <h3 className="text-sm font-bold text-slate-900 pb-2 border-b border-slate-100">Preferences & Integration IDs</h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="font-semibold text-slate-700 block mb-1">Currency Symbol</label>
            <input
              type="text"
              value={currencySymbol}
              onChange={e => setCurrencySymbol(e.target.value)}
              className="w-full p-2.5 border border-slate-200 rounded-xl font-bold text-slate-900 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Date Format</label>
            <input
              type="text"
              value={dateFormat}
              onChange={e => setDateFormat(e.target.value)}
              className="w-full p-2.5 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Timezone</label>
            <input
              type="text"
              value={timezone}
              onChange={e => setTimezone(e.target.value)}
              className="w-full p-2.5 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        <div className="space-y-3 text-xs pt-2 border-t border-slate-100">
          <div>
            <label className="font-semibold text-slate-700 block mb-1">Google Spreadsheet ID</label>
            <input
              type="text"
              value={spreadsheetId}
              onChange={e => setSpreadsheetId(e.target.value)}
              className="w-full p-2.5 border border-slate-200 rounded-xl text-slate-800 font-mono focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Google Drive Folder ID</label>
            <input
              type="text"
              value={driveFolderId}
              onChange={e => setDriveFolderId(e.target.value)}
              className="w-full p-2.5 border border-slate-200 rounded-xl text-slate-800 font-mono focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">LINE Channel Token (Optional)</label>
            <input
              type="text"
              value={lineChannelToken}
              onChange={e => setLineChannelToken(e.target.value)}
              className="w-full p-2.5 border border-slate-200 rounded-xl text-slate-800 font-mono focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        <div className="pt-3 flex items-center justify-between border-t border-slate-100">
          {savedSuccess ? (
            <span className="text-xs text-emerald-600 font-bold flex items-center space-x-1">
              <Check className="w-4 h-4" />
              <span>Settings Saved Successfully!</span>
            </span>
          ) : <span></span>}

          <button
            type="submit"
            className="inline-flex items-center space-x-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-md transition-all cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Save Settings</span>
          </button>
        </div>

      </form>

      {/* Data Export / Reset Box */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4">
        <h3 className="text-sm font-bold text-slate-900">Data Management</h3>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <button
            onClick={onExportData}
            className="inline-flex items-center space-x-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold px-4 py-2.5 rounded-xl transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Export Transactions Backup (JSON)</span>
          </button>

          <button
            onClick={() => {
              if (window.confirm("Are you sure you want to reset all transactions and categories to default sample data?")) {
                onResetData();
              }
            }}
            className="inline-flex items-center space-x-2 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold px-4 py-2.5 rounded-xl border border-rose-200 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Reset to Sample Data</span>
          </button>
        </div>
      </div>

    </div>
  );
};
