import { useState } from 'react';
import { Check, Copy, Download, FileCode2 } from 'lucide-react';
import { DELIVERABLE_FILES, downloadDeliverablesZip } from '../lib/deliverables';
import { FIREBASE_CONFIG_META } from '../firebase';
import type { Language } from '../types';
import { getCopy } from '../i18n';

interface Props {
  language: Language;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

export function SetupDeliverablesView({ language, onNotify }: Props) {
  const t = getCopy(language);
  const [activePath, setActivePath] = useState(DELIVERABLE_FILES[0].path);
  const [copied, setCopied] = useState(false);
  const [zipping, setZipping] = useState(false);

  const activeFile = DELIVERABLE_FILES.find((f) => f.path === activePath) ?? DELIVERABLE_FILES[0];

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      onNotify('error', 'Failed to copy file content.');
    }
  }

  async function handleDownloadZip() {
    setZipping(true);
    try {
      await downloadDeliverablesZip();
      onNotify('success', 'Downloaded bangla-tournament-firebase-config.zip');
    } catch {
      onNotify('error', 'Could not generate ZIP bundle.');
    } finally {
      setZipping(false);
    }
  }

  return (
    <section className="max-w-[1280px] mx-auto px-4 sm:px-6 pb-16">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {t.setup.heading}
          </h2>
          <p className="text-sm text-slate-400 mt-1 max-w-2xl">{t.setup.subheading}</p>
        </div>
        <button
          type="button"
          onClick={handleDownloadZip}
          disabled={zipping}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white arena-gradient-btn rounded-lg disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          {zipping ? t.common.loading : t.setup.downloadZip}
        </button>
      </div>

      {/* Active Firebase Project Info */}
      <div className="grid grid-cols-1 md:grid-cols-3 border border-slate-800/80 rounded-xl bg-[#0F1629] divide-y md:divide-y-0 md:divide-x divide-slate-800/80 mb-8 text-xs">
        <div className="p-4">
          <div className="text-slate-400">Firebase Project ID</div>
          <div className="text-slate-100 font-mono mt-1 break-all">
            {FIREBASE_CONFIG_META.projectId}
          </div>
        </div>
        <div className="p-4">
          <div className="text-slate-400">Firestore Database ID</div>
          <div className="text-slate-100 font-mono mt-1 break-all">
            {FIREBASE_CONFIG_META.firestoreDatabaseId}
          </div>
        </div>
        <div className="p-4">
          <div className="text-slate-400">Storage Bucket</div>
          <div className="text-slate-100 font-mono mt-1 break-all">
            {FIREBASE_CONFIG_META.storageBucket}
          </div>
        </div>
      </div>

      {/* File Browser & Viewer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 bg-[#0F1629] border border-slate-800/80 rounded-xl p-3 space-y-1">
          {DELIVERABLE_FILES.map((file) => {
            const active = file.path === activeFile.path;
            return (
              <button
                key={file.path}
                type="button"
                onClick={() => setActivePath(file.path)}
                className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors flex items-start gap-2.5 cursor-pointer ${
                  active
                    ? 'bg-[#1E2947] text-white'
                    : 'text-slate-300 hover:bg-[#151D35] hover:text-white'
                }`}
              >
                <FileCode2 className="w-4 h-4 mt-0.5 shrink-0 text-blue-400" />
                <div className="min-w-0">
                  <div className="text-xs font-mono truncate">{file.path}</div>
                  <div className="text-xs text-slate-400 truncate mt-0.5">{file.label}</div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-8 bg-[#0B1020] border border-slate-800/80 rounded-xl overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-[#0F1629] border-b border-slate-800/80">
            <div>
              <div className="text-sm font-mono text-white">{activeFile.path}</div>
              <div className="text-xs text-slate-400 mt-0.5">{activeFile.description}</div>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-slate-200 bg-[#151D35] hover:bg-[#1E2947] rounded-lg cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <pre className="p-4 text-xs text-slate-200 font-mono leading-relaxed overflow-x-auto max-h-[540px] whitespace-pre">
            {activeFile.content}
          </pre>
        </div>
      </div>

      <p className="text-xs text-slate-500 mt-6">
        Review and harden <span className="font-mono text-slate-400">firestore.rules</span> and{' '}
        <span className="font-mono text-slate-400">storage.rules</span> before sharing broadly in
        production.
      </p>
    </section>
  );
}
