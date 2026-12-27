import React, { useState, useEffect } from 'react';
import { 
  Minus, 
  Square, 
  Copy, 
  X, 
  Search, 
  Database, 
  Clock, 
  Monitor, 
  Building2,
  CheckCircle2,
  LogOut
} from 'lucide-react';
import { ThemeToggle } from './ThemeToggle';
import { getStoreData } from '../lib/dataStore';
import { ErpKeyBadge } from './common/ErpKeyBadge';

interface DesktopTitlebarProps {
  onSwitchCompany: () => void;
  activeView: string;
}

export function DesktopTitlebar({ onSwitchCompany, activeView }: DesktopTitlebarProps) {
  const [time, setTime] = useState<string>('');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [companyName, setCompanyName] = useState<string>('Hind Medilab Pharma Ltd.');
  const [showExitConfirm, setShowExitConfirm] = useState<boolean>(false);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTime(now.toLocaleTimeString('en-US', { hour12: false }));
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    try {
      const currentId = localStorage.getItem('CURRENT_COMPANY_ID');
      const companies = getStoreData('COMPANIES') || [];
      const match = companies.find((c: any) => c.id === currentId);
      if (match?.name) {
        setCompanyName(match.name);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  const handleSearchFocus = () => {
    const input = document.getElementById('global-search-input');
    if (input) {
      input.focus();
    }
  };

  return (
    <>
      <div 
        className="h-8 bg-[#070b14] select-none border-b border-white/10 flex items-center justify-between px-2 text-xs text-slate-300 shrink-0 z-50 font-sans"
        role="region"
        aria-label="Desktop Titlebar"
      >
        {/* Left: App Icon & Company Badge */}
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex items-center gap-1.5 px-1.5 py-0.5 rounded text-white font-bold tracking-tight">
            <Monitor className="w-3.5 h-3.5 text-teal-400" />
            <span className="text-[11px] font-semibold tracking-wide">MediFlow ERP</span>
            <span className="text-[9px] text-slate-400 font-mono">v2.4</span>
          </div>

          <div className="hidden sm:flex items-center gap-1.5 pl-2 border-l border-white/10 text-slate-400 font-mono text-[11px] truncate">
            <Building2 className="w-3 h-3 text-cyan-400 shrink-0" />
            <span className="text-white font-medium truncate max-w-[220px]" title={companyName}>
              {companyName}
            </span>
            <span className="text-slate-400 text-[10px]">· FY 2024-25</span>
          </div>

          <div className="hidden md:flex items-center gap-1 pl-2 border-l border-white/10 text-slate-400 text-[11px] font-mono">
            <span>Module:</span>
            <span className="text-teal-300 font-semibold">{activeView}</span>
          </div>
        </div>

        {/* Center: Desktop Quick Command trigger */}
        <div className="hidden lg:flex items-center justify-center flex-1 max-w-sm px-4">
          <button 
            type="button"
            onClick={handleSearchFocus}
            title="Focus global search (Ctrl+K or Alt+S)"
            className="w-full flex items-center justify-between px-2.5 py-0.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded text-[11px] text-slate-400 transition-colors"
          >
            <span className="flex items-center gap-1.5">
              <Search className="w-3 h-3 text-slate-400" />
              <span>Search inventory, vouchers, ledgers...</span>
            </span>
            <div className="flex items-center gap-1">
              <span className="text-[10px] text-slate-400 font-mono">Alt+</span>
              <ErpKeyBadge keyLabel="S" modifier="alt" size="xs" />
            </div>
          </button>
        </div>

        {/* Right: Telemetry & Native Window Controls */}
        <div className="flex items-center gap-2">
          {/* System storage indicator */}
          <div 
            className="hidden sm:flex items-center gap-1 text-[10px] font-mono text-slate-400 px-1.5 py-0.5 rounded"
            title="Data is persisted locally in browser workstation storage"
          >
            <Database className="w-3 h-3 text-teal-400" />
            <span className="text-slate-300">Local DB</span>
            <CheckCircle2 className="w-2.5 h-2.5 text-emerald-400" />
          </div>

          {/* Clock */}
          <div 
            className="hidden sm:flex items-center gap-1 text-[10px] font-mono text-slate-400 px-1.5 py-0.5"
            title="Current workstation time"
          >
            <Clock className="w-3 h-3 text-slate-400" />
            <span className="tabular-nums text-slate-300">{time || '00:00:00'}</span>
          </div>

          {/* Theme toggle */}
          <div className="scale-90 origin-right">
            <ThemeToggle />
          </div>

          {/* Window Chrome Controls */}
          <div className="flex items-center border-l border-white/10 pl-1 ml-1">
            <button 
              type="button"
              onClick={() => {
                const el = document.getElementById('mediflow-desktop-container');
                if (el) el.classList.toggle('opacity-75');
              }}
              title="Minimize window view"
              className="w-7 h-6 flex items-center justify-center hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <button 
              type="button"
              onClick={handleToggleFullscreen}
              title={isFullscreen ? "Restore window size" : "Maximize window view"}
              className="w-7 h-6 flex items-center justify-center hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
            >
              {isFullscreen ? <Copy className="w-3 h-3 rotate-180" /> : <Square className="w-3 h-3" />}
            </button>
            <button 
              type="button"
              onClick={() => setShowExitConfirm(true)}
              title="Close window / Switch company"
              className="w-7 h-6 flex items-center justify-center hover:bg-rose-600 text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Close Confirmation Dialog */}
      {showExitConfirm && (
        <div className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0b1120] border border-white/20 rounded-xl max-w-sm w-full p-5 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-rose-500/20 text-rose-400 flex items-center justify-center border border-rose-500/30">
                <LogOut className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Exit Workstation</h3>
                <p className="text-xs text-slate-400">Save active session and switch company?</p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
              <button 
                type="button"
                onClick={() => setShowExitConfirm(false)}
                className="px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-white/5 rounded border border-white/10 transition-colors"
              >
                Cancel
              </button>
              <button 
                type="button"
                onClick={() => {
                  setShowExitConfirm(false);
                  onSwitchCompany();
                }}
                className="px-3 py-1.5 text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 rounded transition-colors shadow"
              >
                Exit / Switch
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
