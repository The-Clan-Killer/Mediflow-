import React from 'react';
import { Clock, ShieldAlert, LogOut, RefreshCw } from 'lucide-react';

interface IdleTimeoutModalProps {
  isOpen: boolean;
  secondsRemaining: number;
  onStayLoggedIn: () => void;
  onLogoutNow: () => void;
  timeoutMinutes?: number;
}

export function IdleTimeoutModal({
  isOpen,
  secondsRemaining,
  onStayLoggedIn,
  onLogoutNow,
  timeoutMinutes = 15,
}: IdleTimeoutModalProps) {
  if (!isOpen) return null;

  const minutes = Math.floor(secondsRemaining / 60);
  const seconds = secondsRemaining % 60;
  const formattedTime = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  const progressPercent = Math.max(0, Math.min(100, (secondsRemaining / 60) * 100));

  return (
    <div className="fixed inset-0 z-[250] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-fadeIn">
      <div className="max-w-md w-full bg-slate-900 border border-amber-500/40 rounded-2xl p-6 shadow-2xl shadow-amber-950/50 flex flex-col items-center text-center relative overflow-hidden">
        
        {/* Animated Background Pulse */}
        <div className="absolute -top-24 -left-24 w-48 h-48 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Header Icon */}
        <div className="relative mb-4">
          <div className="w-16 h-16 bg-amber-500/10 border border-amber-500/30 rounded-2xl flex items-center justify-center text-amber-400 shadow-inner">
            <Clock className="w-8 h-8 animate-pulse" />
          </div>
          <span className="absolute -top-1 -right-1 w-4 h-4 bg-amber-500 rounded-full animate-ping" />
          <span className="absolute -top-1 -right-1 w-4 h-4 bg-amber-500 rounded-full flex items-center justify-center text-[10px] text-black font-bold">!</span>
        </div>

        {/* Title & Description */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-full text-xs font-semibold mb-2">
          <ShieldAlert className="w-3.5 h-3.5" /> Security Compliance Timeout
        </div>

        <h3 className="text-xl font-bold text-white tracking-tight mb-2">
          Inactivity Warning
        </h3>

        <p className="text-sm text-slate-300 leading-relaxed mb-6">
          You have been inactive for over <span className="font-semibold text-white">{timeoutMinutes - 1} minutes</span>. For data security compliance, your session will automatically terminate in:
        </p>

        {/* Countdown Timer Display */}
        <div className="w-full bg-slate-950 border border-white/10 rounded-xl p-4 mb-6 flex flex-col items-center">
          <span className="text-4xl font-mono font-bold text-amber-400 tracking-wider">
            {formattedTime}
          </span>
          <span className="text-[11px] text-slate-400 uppercase tracking-wider font-semibold mt-1">
            Time Remaining
          </span>

          {/* Progress Bar */}
          <div className="w-full bg-slate-800 h-1.5 rounded-full mt-3 overflow-hidden">
            <div 
              className="bg-amber-500 h-full transition-all duration-1000 ease-linear rounded-full"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 w-full">
          <button
            onClick={onStayLoggedIn}
            className="flex-1 py-3 px-4 bg-gradient-to-r from-teal-600 to-indigo-600 hover:from-teal-500 hover:to-indigo-500 text-white rounded-xl font-bold text-sm shadow-lg shadow-teal-900/30 transition-all flex items-center justify-center gap-2 group"
          >
            <RefreshCw className="w-4 h-4 group-hover:rotate-180 transition-transform duration-500" />
            Stay Logged In
          </button>

          <button
            onClick={onLogoutNow}
            className="py-3 px-4 bg-white/5 hover:bg-rose-500/20 text-slate-300 hover:text-rose-300 border border-white/10 hover:border-rose-500/30 rounded-xl font-medium text-sm transition-all flex items-center justify-center gap-2"
          >
            <LogOut className="w-4 h-4" />
            Log Out Now
          </button>
        </div>

        <p className="text-[11px] text-slate-500 mt-4">
          Moving your mouse or pressing any key will also keep your session active.
        </p>
      </div>
    </div>
  );
}
