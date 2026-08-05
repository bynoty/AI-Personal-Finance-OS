import React, { useState } from 'react';
import { Code2, Copy, Check, Download, ExternalLink, BookOpen, Layers, CheckCircle2, FileCode, Terminal } from 'lucide-react';
import { GAS_FILES, GasFile } from '../data/gasTemplates';

export const GasDeploymentView: React.FC = () => {
  const [selectedFilename, setSelectedFilename] = useState<string>("appsscript.gs");
  const [copied, setCopied] = useState(false);

  const selectedFile = GAS_FILES.find(f => f.filename === selectedFilename) || GAS_FILES[0];

  const handleCopyCode = () => {
    navigator.clipboard.writeText(selectedFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadFile = () => {
    const element = document.createElement("a");
    const file = new Blob([selectedFile.content], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = selectedFile.filename;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-fadeIn">
      
      {/* Header */}
      <div className="bg-slate-900 text-white rounded-2xl p-6 border border-slate-800 shadow-xl space-y-3">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center text-slate-950 font-bold">
            <Code2 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold tracking-tight">Google Apps Script & LINE Deployment Suite</h2>
            <p className="text-xs text-slate-400">
              Complete source code bundle for deploying your AI Personal Finance OS on Google Apps Script and linking with LINE Official Account.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: File Explorer List (4 Cols) */}
        <div className="lg:col-span-4 space-y-3">
          <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm space-y-2">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider px-2">Deliverable Files ({GAS_FILES.length})</p>
            
            <div className="space-y-1">
              {GAS_FILES.map(file => {
                const isSelected = file.filename === selectedFilename;
                return (
                  <button
                    key={file.filename}
                    onClick={() => { setSelectedFilename(file.filename); setCopied(false); }}
                    className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-mono transition-all flex items-center justify-between ${
                      isSelected
                        ? 'bg-slate-900 text-emerald-400 font-bold shadow-sm'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <div className="flex items-center space-x-2 truncate">
                      <FileCode className={`w-3.5 h-3.5 ${isSelected ? 'text-emerald-400' : 'text-slate-400'}`} />
                      <span className="truncate">{file.filename}</span>
                    </div>
                    <span className="text-[10px] opacity-60 font-sans uppercase">{file.language}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* External Useful Links */}
          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 text-xs text-slate-600 space-y-2">
            <p className="font-bold text-slate-800">Quick External Links</p>
            <div className="space-y-1 text-[11px]">
              <a
                href="https://script.google.com"
                target="_blank"
                rel="noreferrer"
                className="flex items-center space-x-1.5 text-emerald-600 hover:underline font-semibold"
              >
                <span>Google Apps Script Console</span>
                <ExternalLink className="w-3 h-3" />
              </a>
              <a
                href="https://developers.line.me"
                target="_blank"
                rel="noreferrer"
                className="flex items-center space-x-1.5 text-emerald-600 hover:underline font-semibold"
              >
                <span>LINE Developers Console</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </div>

        {/* Right Column: Code Viewer & Quick Export (8 Cols) */}
        <div className="lg:col-span-8 space-y-4">
          
          <div className="bg-slate-950 text-slate-200 rounded-2xl border border-slate-800 shadow-lg overflow-hidden">
            
            {/* Viewer Header */}
            <div className="px-4 py-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
              <div>
                <p className="font-mono text-xs font-bold text-emerald-400">{selectedFile.filename}</p>
                <p className="text-[11px] text-slate-400 mt-0.5">{selectedFile.description}</p>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  onClick={handleCopyCode}
                  className="inline-flex items-center space-x-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs px-3 py-1.5 rounded-lg border border-slate-700 transition-colors"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-400 font-bold">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>

                <button
                  onClick={handleDownloadFile}
                  className="inline-flex items-center space-x-1.5 bg-emerald-600 hover:bg-emerald-500 text-slate-950 text-xs font-bold px-3 py-1.5 rounded-lg transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </button>
              </div>
            </div>

            {/* Code Content */}
            <div className="p-4 max-h-[500px] overflow-y-auto font-mono text-xs text-slate-300 leading-relaxed bg-slate-950 selection:bg-emerald-500/30 selection:text-emerald-200">
              <pre className="whitespace-pre-wrap">{selectedFile.content}</pre>
            </div>

          </div>

          {/* Installation Checklist */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-3">
            <h3 className="font-bold text-slate-900 text-sm flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>4-Step Deployment Summary</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-600">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <p className="font-bold text-slate-800">1. Create Apps Script Project</p>
                <p className="text-[11px] text-slate-500">Open Google Sheets &gt; Extensions &gt; Apps Script. Create matching files from left panel.</p>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <p className="font-bold text-slate-800">2. Set Script Properties</p>
                <p className="text-[11px] text-slate-500">In Settings &gt; Script Properties, add GEMINI_API_KEY and LINE_CHANNEL_ACCESS_TOKEN.</p>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <p className="font-bold text-slate-800">3. Run setupInitialEnvironment</p>
                <p className="text-[11px] text-slate-500">Run setupInitialEnvironment in appsscript.gs to generate sheet headers automatically.</p>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <p className="font-bold text-slate-800">4. Deploy WebApp & LINE</p>
                <p className="text-[11px] text-slate-500">Deploy as Web App (Anyone), copy URL and paste into LINE Messaging API Webhook URL.</p>
              </div>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
};
