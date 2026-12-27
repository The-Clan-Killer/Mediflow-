import React, { useState, useEffect } from 'react';
import { Calendar, Clock, Filter, CheckCircle2 } from 'lucide-react';
import { formatPeriodLabel } from '../../../lib/gstPeriodUtils';

interface GstPeriodSelectorProps {
  periodValue: string;
  onPeriodChange: (periodStr: string, label: string) => void;
  compact?: boolean;
}

export function GstPeriodSelector({ periodValue, onPeriodChange, compact = false }: GstPeriodSelectorProps) {
  const [mode, setMode] = useState<'monthly' | 'quarterly' | 'annual' | 'custom'>('monthly');

  // Monthly state
  const [month, setMonth] = useState('06');
  const [year, setYear] = useState('2026');

  // Quarterly state
  const [quarter, setQuarter] = useState<'Q1' | 'Q2' | 'Q3' | 'Q4'>('Q1');
  const [quarterFy, setQuarterFy] = useState('2026-27');

  // Annual state
  const [annualFy, setAnnualFy] = useState('2026-27');

  // Custom range state
  const [startDate, setStartDate] = useState('2026-04-01');
  const [endDate, setEndDate] = useState('2026-06-30');

  // Recalculate on any state change
  useEffect(() => {
    let periodStr = '';
    let label = '';

    if (mode === 'monthly') {
      periodStr = `${year}-${month}`;
      const monthNames = [
        'April', 'May', 'June', 'July', 'August', 'September',
        'October', 'November', 'December', 'January', 'February', 'March'
      ];
      // month values: 01=Jan, 02=Feb, 03=Mar, 04=Apr, ...
      const mNum = parseInt(month, 10);
      const mDate = new Date(parseInt(year, 10), mNum - 1, 1);
      const mName = mDate.toLocaleString('en-US', { month: 'long' });
      label = `${mName} ${year}`;
    } else if (mode === 'quarterly') {
      const [startYrStr] = quarterFy.split('-');
      const startYr = parseInt(startYrStr, 10);
      const nextYr = startYr + 1;

      if (quarter === 'Q1') {
        periodStr = `${startYr}-04-01:${startYr}-06-30`;
        label = `Q1 (Apr-Jun) FY ${quarterFy}`;
      } else if (quarter === 'Q2') {
        periodStr = `${startYr}-07-01:${startYr}-09-30`;
        label = `Q2 (Jul-Sep) FY ${quarterFy}`;
      } else if (quarter === 'Q3') {
        periodStr = `${startYr}-10-01:${startYr}-12-31`;
        label = `Q3 (Oct-Dec) FY ${quarterFy}`;
      } else {
        periodStr = `${nextYr}-01-01:${nextYr}-03-31`;
        label = `Q4 (Jan-Mar) FY ${quarterFy}`;
      }
    } else if (mode === 'annual') {
      const [startYrStr] = annualFy.split('-');
      const startYr = parseInt(startYrStr, 10);
      const nextYr = startYr + 1;
      periodStr = `${startYr}-04-01:${nextYr}-03-31`;
      label = `FY ${annualFy} (Apr ${startYr} - Mar ${nextYr})`;
    } else if (mode === 'custom') {
      periodStr = `${startDate}:${endDate}`;
      label = `${startDate} to ${endDate}`;
    }

    onPeriodChange(periodStr, label);
  }, [mode, month, year, quarter, quarterFy, annualFy, startDate, endDate]);

  return (
    <div className="bg-slate-900 border border-white/10 rounded-xl p-4 space-y-4 shadow-lg">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-white/10">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-indigo-400" />
          <span className="text-xs font-bold uppercase tracking-wider text-white font-mono">Filing Period Option</span>
        </div>
        <span className="text-[10px] text-teal-400 bg-teal-500/10 border border-teal-500/20 px-2 py-0.5 rounded-full font-mono font-bold">
          Active: {formatPeriodLabel(periodValue)}
        </span>
      </div>

      {/* Mode Switcher Pills */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 bg-black/40 border border-white/5 p-1 rounded-lg">
        <button
          type="button"
          onClick={() => setMode('monthly')}
          className={`px-2.5 py-1.5 rounded-md text-xs font-bold transition-all text-center ${
            mode === 'monthly' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white hover:bg-white/5'
          }`}
        >
          Monthly
        </button>
        <button
          type="button"
          onClick={() => setMode('quarterly')}
          className={`px-2.5 py-1.5 rounded-md text-xs font-bold transition-all text-center ${
            mode === 'quarterly' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white hover:bg-white/5'
          }`}
        >
          Quarterly
        </button>
        <button
          type="button"
          onClick={() => setMode('annual')}
          className={`px-2.5 py-1.5 rounded-md text-xs font-bold transition-all text-center ${
            mode === 'annual' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white hover:bg-white/5'
          }`}
        >
          Financial Year
        </button>
        <button
          type="button"
          onClick={() => setMode('custom')}
          className={`px-2.5 py-1.5 rounded-md text-xs font-bold transition-all text-center ${
            mode === 'custom' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white hover:bg-white/5'
          }`}
        >
          Custom Range
        </button>
      </div>

      {/* Mode Controls */}
      {mode === 'monthly' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1 font-mono">Select Month</label>
            <select
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="w-full bg-slate-950 border border-white/10 rounded-lg p-2 text-xs text-white outline-none cursor-pointer focus:border-indigo-500 font-semibold"
            >
              <option value="04">April</option>
              <option value="05">May</option>
              <option value="06">June</option>
              <option value="07">July</option>
              <option value="08">August</option>
              <option value="09">September</option>
              <option value="10">October</option>
              <option value="11">November</option>
              <option value="12">December</option>
              <option value="01">January</option>
              <option value="02">February</option>
              <option value="03">March</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1 font-mono">Select Year</label>
            <select
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="w-full bg-slate-950 border border-white/10 rounded-lg p-2 text-xs text-white outline-none cursor-pointer focus:border-indigo-500 font-semibold"
            >
              <option value="2024">2024</option>
              <option value="2025">2025</option>
              <option value="2026">2026</option>
              <option value="2027">2027</option>
              <option value="2028">2028</option>
            </select>
          </div>
        </div>
      )}

      {mode === 'quarterly' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1 font-mono">Select Quarter</label>
            <select
              value={quarter}
              onChange={(e) => setQuarter(e.target.value as any)}
              className="w-full bg-slate-950 border border-white/10 rounded-lg p-2 text-xs text-white outline-none cursor-pointer focus:border-indigo-500 font-semibold"
            >
              <option value="Q1">Q1 (April - June)</option>
              <option value="Q2">Q2 (July - September)</option>
              <option value="Q3">Q3 (October - December)</option>
              <option value="Q4">Q4 (January - March)</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1 font-mono">Financial Year</label>
            <select
              value={quarterFy}
              onChange={(e) => setQuarterFy(e.target.value)}
              className="w-full bg-slate-950 border border-white/10 rounded-lg p-2 text-xs text-white outline-none cursor-pointer focus:border-indigo-500 font-semibold"
            >
              <option value="2024-25">FY 2024-25</option>
              <option value="2025-26">FY 2025-26</option>
              <option value="2026-27">FY 2026-27</option>
              <option value="2027-28">FY 2027-28</option>
            </select>
          </div>
        </div>
      )}

      {mode === 'annual' && (
        <div>
          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1 font-mono">Financial Year (Full 12 Months)</label>
          <select
            value={annualFy}
            onChange={(e) => setAnnualFy(e.target.value)}
            className="w-full bg-slate-950 border border-white/10 rounded-lg p-2 text-xs text-white outline-none cursor-pointer focus:border-indigo-500 font-semibold"
          >
            <option value="2024-25">FY 2024-25 (01 Apr 2024 – 31 Mar 2025)</option>
            <option value="2025-26">FY 2025-26 (01 Apr 2025 – 31 Mar 2026)</option>
            <option value="2026-27">FY 2026-27 (01 Apr 2026 – 31 Mar 2027)</option>
            <option value="2027-28">FY 2027-28 (01 Apr 2027 – 31 Mar 2028)</option>
          </select>
        </div>
      )}

      {mode === 'custom' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1 font-mono">From Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full bg-slate-950 border border-white/10 rounded-lg p-2 text-xs text-white outline-none cursor-pointer focus:border-indigo-500 font-mono font-bold"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1 font-mono">To Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full bg-slate-950 border border-white/10 rounded-lg p-2 text-xs text-white outline-none cursor-pointer focus:border-indigo-500 font-mono font-bold"
            />
          </div>
        </div>
      )}
    </div>
  );
}
