import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Trash2, 
  Save, 
  RotateCcw, 
  CheckCircle2, 
  AlertTriangle, 
  ArrowRight, 
  Layers, 
  Printer, 
  SlidersHorizontal 
} from 'lucide-react';
import { VoucherType, VoucherItemRow, PhysicalAuditRow, CompleteVoucher } from '../vege/vegeTypes';
import { VOUCHER_CONFIGS } from './voucherConstants';
import { getStoreData, KEYS } from '../../lib/dataStore';
import { ErpKeyBadge } from '../common/ErpKeyBadge';

export interface StockMovementGridProps {
  key?: React.Key;
  voucherType: 'Stock Journal' | 'Physical Journal';
  voucherData?: CompleteVoucher | null;
  onSave: (voucher: CompleteVoucher) => void;
  onPrint?: (voucher: CompleteVoucher) => void;
  onReset?: () => void;
  isSaving?: boolean;
}

export function StockMovementGrid({
  voucherType,
  voucherData,
  onSave,
  onPrint,
  onReset,
  isSaving = false
}: StockMovementGridProps) {
  const config = VOUCHER_CONFIGS[voucherType];

  const [voucherNo, setVoucherNo] = useState<string>('');
  const [voucherDate, setVoucherDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [sourceGodown, setSourceGodown] = useState<string>('Central Pharma Warehouse');
  const [destGodown, setDestGodown] = useState<string>('Counter Dispensary Unit');
  const [narration, setNarration] = useState<string>('');

  const [itemsMaster, setItemsMaster] = useState<any[]>([]);
  const [batchesMaster, setBatchesMaster] = useState<any[]>([]);

  // State for Stock Journal (Dual-Grid)
  const [sourceRows, setSourceRows] = useState<VoucherItemRow[]>([]);
  const [destRows, setDestRows] = useState<VoucherItemRow[]>([]);

  // State for Physical Journal (Audit Variance Grid)
  const [physicalRows, setPhysicalRows] = useState<PhysicalAuditRow[]>([]);

  useEffect(() => {
    const items = getStoreData(KEYS.ITEMS) || [];
    const batches = getStoreData(KEYS.BATCHES) || [];
    setItemsMaster(items);
    setBatchesMaster(batches);

    if (voucherData) {
      setVoucherNo(voucherData.voucherNo);
      setVoucherDate(voucherData.voucherDate);
      setSourceGodown(voucherData.partyName || 'Central Warehouse');
      setNarration(voucherData.globalNarration || '');

      if (voucherType === 'Stock Journal') {
        setSourceRows(voucherData.stockSourceRows || []);
        setDestRows(voucherData.stockDestRows || []);
      } else {
        setPhysicalRows(voucherData.physicalRows || []);
      }
    } else {
      const txns = getStoreData(KEYS.TRANSACTIONS) || [];
      const count = txns.filter((t: any) => t.voucherType === voucherType).length + 1;
      setVoucherNo(`${config.prefix}-${String(count).padStart(3, '0')}`);
      setVoucherDate(new Date().toISOString().split('T')[0]);
      setNarration(
        voucherType === 'Stock Journal'
          ? 'Internal Stock Transfer & Batch Rebalancing'
          : 'Physical Stock Count Reconciliation & Batch Variance Adjustment'
      );

      if (voucherType === 'Stock Journal') {
        const initialItem = items[0] || { id: 'it-1', name: 'Paracetamol 650mg', mrp: 20 };
        const initialBatch = batches[0] || { batchNo: 'BTH-101', expiry: '12/27', quantity: 100 };
        setSourceRows([
          {
            id: `src-${Date.now()}-1`,
            itemId: initialItem.id,
            itemName: initialItem.name,
            batchNo: initialBatch.batchNo,
            expiry: initialBatch.expiry,
            pack: '10s',
            qty: 20,
            rate: initialItem.purchaseRate || 14,
            gstRate: 12,
            taxableAmount: 20 * (initialItem.purchaseRate || 14),
            lineTotal: 20 * (initialItem.purchaseRate || 14) * 1.12,
            godown: 'Central Pharma Warehouse'
          }
        ]);
        setDestRows([
          {
            id: `dst-${Date.now()}-1`,
            itemId: initialItem.id,
            itemName: initialItem.name,
            batchNo: initialBatch.batchNo,
            expiry: initialBatch.expiry,
            pack: '10s',
            qty: 20,
            rate: initialItem.purchaseRate || 14,
            gstRate: 12,
            taxableAmount: 20 * (initialItem.purchaseRate || 14),
            lineTotal: 20 * (initialItem.purchaseRate || 14) * 1.12,
            godown: 'Counter Dispensary Unit'
          }
        ]);
      } else {
        // Physical Journal: Pre-populate from existing batches for instant auditing!
        const auditList: PhysicalAuditRow[] = batches.slice(0, 6).map((b: any, idx: number) => {
          const matchedItem = items.find((i: any) => i.id === b.itemId) || { name: b.itemName || 'Medicine Item', mrp: 50 };
          const bookQty = b.quantity || 40;
          // Sample variance for demonstration: one shortage, one matched, one surplus
          const physicalQty = idx === 1 ? bookQty - 2 : idx === 3 ? bookQty + 1 : bookQty;
          const diff = physicalQty - bookQty;
          const rate = b.purchaseRate || matchedItem.purchaseRate || 35;
          return {
            id: `phys-${Date.now()}-${idx}`,
            itemId: matchedItem.id,
            itemName: matchedItem.name,
            batchNo: b.batchNo || 'BTH-A1',
            expiry: b.expiry || '11/27',
            systemQty: bookQty,
            physicalQty,
            differenceQty: diff,
            rate,
            varianceValue: diff * rate,
            reason: diff < 0 ? 'Damage / Leakage in Rack' : diff > 0 ? 'Found unrecorded pack' : 'Exact Count Match'
          };
        });

        if (auditList.length === 0) {
          auditList.push({
            id: `phys-${Date.now()}-0`,
            itemName: 'Sample Medicine 500mg',
            batchNo: 'BTH-01',
            expiry: '12/27',
            systemQty: 50,
            physicalQty: 50,
            differenceQty: 0,
            rate: 25,
            varianceValue: 0,
            reason: 'Count Matched'
          });
        }
        setPhysicalRows(auditList);
      }
    }
  }, [voucherType, voucherData]);

  // Stock Journal Handlers
  const handleSourceRowChange = (index: number, field: keyof VoucherItemRow, value: any) => {
    setSourceRows(prev => {
      const next = [...prev];
      const cur = { ...next[index], [field]: value };
      const qty = Number(cur.qty) || 0;
      const rate = Number(cur.rate) || 0;
      cur.taxableAmount = qty * rate;
      cur.lineTotal = cur.taxableAmount * 1.12;
      next[index] = cur;
      return next;
    });
  };

  const handleDestRowChange = (index: number, field: keyof VoucherItemRow, value: any) => {
    setDestRows(prev => {
      const next = [...prev];
      const cur = { ...next[index], [field]: value };
      const qty = Number(cur.qty) || 0;
      const rate = Number(cur.rate) || 0;
      cur.taxableAmount = qty * rate;
      cur.lineTotal = cur.taxableAmount * 1.12;
      next[index] = cur;
      return next;
    });
  };

  // Physical Journal Handlers
  const handlePhysicalCountChange = (index: number, physicalCount: number) => {
    setPhysicalRows(prev => {
      const next = [...prev];
      const cur = { ...next[index] };
      const systemQty = cur.systemQty || 0;
      const diff = physicalCount - systemQty;
      const rate = cur.rate || 0;

      cur.physicalQty = physicalCount;
      cur.differenceQty = diff;
      cur.varianceValue = diff * rate;
      if (diff === 0) cur.reason = 'Exact Count Matched';
      else if (diff < 0 && cur.reason === 'Exact Count Matched') cur.reason = 'Breakage / Shortage';
      else if (diff > 0 && cur.reason === 'Exact Count Matched') cur.reason = 'Found Unrecorded Sample';

      next[index] = cur;
      return next;
    });
  };

  const handlePhysicalReasonChange = (index: number, reason: string) => {
    setPhysicalRows(prev => {
      const next = [...prev];
      next[index] = { ...next[index], reason };
      return next;
    });
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    if (voucherType === 'Stock Journal') {
      const totalAmount = sourceRows.reduce((a, b) => a + (b.lineTotal || 0), 0);
      const v: CompleteVoucher = {
        id: voucherData?.id || `vch-stk-${Date.now()}`,
        voucherType: 'Stock Journal',
        voucherNo,
        voucherDate,
        partyName: `${sourceGodown} -> ${destGodown}`,
        stockSourceRows: sourceRows,
        stockDestRows: destRows,
        totalAmount: Math.round(totalAmount),
        globalNarration: narration,
        status: 'Posted',
        createdAt: voucherData?.createdAt || new Date().toISOString()
      };
      onSave(v);
    } else {
      const netVarianceValue = physicalRows.reduce((a, b) => a + (b.varianceValue || 0), 0);
      const v: CompleteVoucher = {
        id: voucherData?.id || `vch-phy-${Date.now()}`,
        voucherType: 'Physical Journal',
        voucherNo,
        voucherDate,
        partyName: sourceGodown,
        physicalRows,
        totalAmount: Math.abs(Math.round(netVarianceValue)),
        globalNarration: narration,
        status: 'Posted',
        createdAt: voucherData?.createdAt || new Date().toISOString()
      };
      onSave(v);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col h-full bg-[#0a0f1d] text-slate-200 select-text">
      
      {/* 1. Header Bar */}
      <div className="p-3 bg-slate-950/80 border-b border-white/10 shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-2.5 pb-2 border-b border-white/5">
          <div className="flex items-center gap-2">
            <span className={`px-2 py-0.5 rounded text-[11px] font-mono font-bold uppercase border ${config.badgeClass}`}>
              {config.tag}
            </span>
            <div className="flex flex-col">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-bold text-white tracking-tight">{config.label}</span>
                <ErpKeyBadge keyLabel={config.keyLabel} modifier={config.modifier} size="xs" />
              </div>
              <span className="text-[10px] text-slate-400 font-sans">{config.description}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onReset && (
              <button
                type="button"
                onClick={onReset}
                className="flex items-center gap-1 px-2.5 py-1 rounded bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 text-xs font-mono transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}
            {onPrint && (
              <button
                type="button"
                onClick={() => {
                  const temp: CompleteVoucher = {
                    id: 'temp',
                    voucherType,
                    voucherNo,
                    voucherDate,
                    partyName: sourceGodown,
                    stockSourceRows: sourceRows,
                    stockDestRows: destRows,
                    physicalRows,
                    totalAmount: 0,
                    globalNarration: narration,
                    createdAt: new Date().toISOString()
                  };
                  onPrint(temp);
                }}
                className="flex items-center gap-1 px-2.5 py-1 rounded bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-200 text-xs font-mono transition-colors cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print</span>
              </button>
            )}
            <button
              type="submit"
              disabled={isSaving}
              data-shortcut="accept"
              className="flex items-center gap-1.5 px-4 py-1 rounded bg-teal-600 hover:bg-teal-500 text-white font-mono font-bold text-xs shadow-md shadow-teal-500/20 border border-teal-400/30 transition-all cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save [Ctrl+A]</span>
            </button>
          </div>
        </div>

        {/* Parameters */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 text-xs">
          <div>
            <label className="block text-[10px] font-mono text-slate-400 mb-0.5">Voucher Number</label>
            <input
              type="text"
              value={voucherNo}
              onChange={e => setVoucherNo(e.target.value)}
              className="w-full bg-slate-900 border border-white/10 rounded px-2 py-1 text-xs font-mono font-bold text-teal-300 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[10px] font-mono text-slate-400 mb-0.5">Voucher Date</label>
            <input
              type="date"
              value={voucherDate}
              onChange={e => setVoucherDate(e.target.value)}
              className="w-full bg-slate-900 border border-white/10 rounded px-2 py-1 text-xs font-mono text-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[10px] font-mono text-slate-400 mb-0.5">
              {voucherType === 'Stock Journal' ? 'Source Location' : 'Audited Godown'}
            </label>
            <select
              value={sourceGodown}
              onChange={e => setSourceGodown(e.target.value)}
              className="w-full bg-slate-900 border border-white/10 rounded px-2 py-1 text-xs font-sans text-white focus:outline-none"
            >
              <option value="Central Pharma Warehouse">Central Pharma Warehouse</option>
              <option value="Counter Dispensary Unit">Counter Dispensary Unit</option>
              <option value="Hospital OPD Pharmacy">Hospital OPD Pharmacy</option>
              <option value="Quarantine & Expiry Bay">Quarantine & Expiry Bay</option>
            </select>
          </div>

          {voucherType === 'Stock Journal' ? (
            <div>
              <label className="block text-[10px] font-mono text-slate-400 mb-0.5">Destination Location</label>
              <select
                value={destGodown}
                onChange={e => setDestGodown(e.target.value)}
                className="w-full bg-slate-900 border border-white/10 rounded px-2 py-1 text-xs font-sans text-teal-300 focus:outline-none"
              >
                <option value="Counter Dispensary Unit">Counter Dispensary Unit</option>
                <option value="Hospital OPD Pharmacy">Hospital OPD Pharmacy</option>
                <option value="Central Pharma Warehouse">Central Pharma Warehouse</option>
              </select>
            </div>
          ) : (
            <div>
              <label className="block text-[10px] font-mono text-slate-400 mb-0.5">Auditor / Verifier</label>
              <input
                type="text"
                readOnly
                value="Lead Pharmacist & Store Keeper"
                className="w-full bg-slate-900/60 border border-white/10 rounded px-2 py-1 text-xs font-sans text-slate-300"
              />
            </div>
          )}
        </div>
      </div>

      {/* 2. Grid Area */}
      <div className="flex-1 overflow-auto p-2 bg-[#060a14]">
        {voucherType === 'Stock Journal' ? (
          /* ========================================= */
          /* STOCK JOURNAL: DUAL-GRID (SOURCE VS DEST) */
          /* ========================================= */
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 h-full">
            
            {/* Left: Source / Outward Consumption */}
            <div className="border border-white/15 rounded-md overflow-hidden bg-slate-950/60 flex flex-col">
              <div className="bg-[#12192e] px-3 py-1.5 border-b border-white/15 flex items-center justify-between text-xs font-mono font-bold text-amber-300">
                <span>Source: Consumption (Outward)</span>
                <span className="text-[10px] text-slate-400">{sourceGodown}</span>
              </div>
              <div className="flex-1 overflow-auto">
                <table className="w-full text-left border-collapse text-[11px] font-sans">
                  <thead className="bg-[#0b1329] border-b border-white/10 text-slate-300 font-mono text-[10px] uppercase">
                    <tr>
                      <th className="p-1.5 w-6 text-center border-r border-white/10">#</th>
                      <th className="p-1.5 border-r border-white/10">Item Name</th>
                      <th className="p-1.5 w-20 border-r border-white/10">Batch</th>
                      <th className="p-1.5 w-16 text-right border-r border-white/10">Qty</th>
                      <th className="p-1.5 w-20 text-right border-r border-white/10">Rate</th>
                      <th className="p-1.5 w-24 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {sourceRows.map((r, i) => (
                      <tr key={r.id} className="hover:bg-white/5">
                        <td className="p-1 text-center font-mono text-slate-500 border-r border-white/10">{i + 1}</td>
                        <td className="p-1 border-r border-white/10 text-white font-medium">{r.itemName}</td>
                        <td className="p-1 border-r border-white/10 font-mono text-cyan-300 text-[10px]">{r.batchNo}</td>
                        <td className="p-1 border-r border-white/10 text-right">
                          <input
                            type="number"
                            min="1"
                            value={r.qty}
                            onChange={e => handleSourceRowChange(i, 'qty', Math.max(1, Number(e.target.value)))}
                            className="w-14 bg-slate-900 border border-white/10 rounded px-1 text-right text-xs font-mono text-white"
                          />
                        </td>
                        <td className="p-1 border-r border-white/10 text-right font-mono text-slate-300">₹{r.rate}</td>
                        <td className="p-1 text-right font-mono font-bold text-amber-300 tabular-nums">
                          ₹{(r.taxableAmount || 0).toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Right: Destination / Inward Production */}
            <div className="border border-white/15 rounded-md overflow-hidden bg-slate-950/60 flex flex-col">
              <div className="bg-[#12192e] px-3 py-1.5 border-b border-white/15 flex items-center justify-between text-xs font-mono font-bold text-teal-300">
                <span>Destination: Production / Inward</span>
                <span className="text-[10px] text-slate-400">{destGodown}</span>
              </div>
              <div className="flex-1 overflow-auto">
                <table className="w-full text-left border-collapse text-[11px] font-sans">
                  <thead className="bg-[#0b1329] border-b border-white/10 text-slate-300 font-mono text-[10px] uppercase">
                    <tr>
                      <th className="p-1.5 w-6 text-center border-r border-white/10">#</th>
                      <th className="p-1.5 border-r border-white/10">Item Name</th>
                      <th className="p-1.5 w-20 border-r border-white/10">Batch</th>
                      <th className="p-1.5 w-16 text-right border-r border-white/10">Qty</th>
                      <th className="p-1.5 w-20 text-right border-r border-white/10">Rate</th>
                      <th className="p-1.5 w-24 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {destRows.map((r, i) => (
                      <tr key={r.id} className="hover:bg-white/5">
                        <td className="p-1 text-center font-mono text-slate-500 border-r border-white/10">{i + 1}</td>
                        <td className="p-1 border-r border-white/10 text-white font-medium">{r.itemName}</td>
                        <td className="p-1 border-r border-white/10 font-mono text-cyan-300 text-[10px]">{r.batchNo}</td>
                        <td className="p-1 border-r border-white/10 text-right">
                          <input
                            type="number"
                            min="1"
                            value={r.qty}
                            onChange={e => handleDestRowChange(i, 'qty', Math.max(1, Number(e.target.value)))}
                            className="w-14 bg-slate-900 border border-white/10 rounded px-1 text-right text-xs font-mono text-white"
                          />
                        </td>
                        <td className="p-1 border-r border-white/10 text-right font-mono text-slate-300">₹{r.rate}</td>
                        <td className="p-1 text-right font-mono font-bold text-teal-300 tabular-nums">
                          ₹{(r.taxableAmount || 0).toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        ) : (
          /* ================================================= */
          /* PHYSICAL JOURNAL: AUDIT RECONCILIATION TABLE GRID */
          /* ================================================= */
          <div className="border border-white/15 rounded-md overflow-hidden bg-slate-950/60 shadow-xl">
            <table className="w-full text-left border-collapse text-[11px] font-sans">
              <thead className="bg-[#0b1329] border-b border-white/15 text-slate-300 font-mono text-[10px] uppercase select-none">
                <tr>
                  <th className="py-1.5 px-2 w-8 text-center border-r border-white/10">#</th>
                  <th className="py-1.5 px-2 min-w-[200px] border-r border-white/10">Medicine Item Master</th>
                  <th className="py-1.5 px-2 w-28 border-r border-white/10">Batch No</th>
                  <th className="py-1.5 px-2 w-20 border-r border-white/10">Exp</th>
                  <th className="py-1.5 px-2 w-24 text-right border-r border-white/10">Book Qty</th>
                  <th className="py-1.5 px-2 w-28 text-right border-r border-white/10 bg-teal-500/10">
                    Physical Count
                  </th>
                  <th className="py-1.5 px-2 w-24 text-right border-r border-white/10">Variance (±)</th>
                  <th className="py-1.5 px-2 w-24 text-right border-r border-white/10">Unit Cost (₹)</th>
                  <th className="py-1.5 px-2 w-28 text-right border-r border-white/10">Variance Val (₹)</th>
                  <th className="py-1.5 px-2 min-w-[180px]">Discrepancy / Audit Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {physicalRows.map((r, idx) => {
                  const isShortage = r.differenceQty < 0;
                  const isSurplus = r.differenceQty > 0;
                  return (
                    <tr 
                      key={r.id} 
                      className={`hover:bg-white/5 transition-colors ${
                        isShortage ? 'bg-rose-950/15' : isSurplus ? 'bg-emerald-950/15' : ''
                      }`}
                    >
                      <td className="py-1 px-1.5 text-center font-mono text-slate-400 border-r border-white/10">
                        {idx + 1}
                      </td>
                      <td className="py-1 px-2 font-medium text-white border-r border-white/10">
                        {r.itemName}
                      </td>
                      <td className="py-1 px-2 font-mono text-cyan-300 text-[10px] border-r border-white/10">
                        {r.batchNo}
                      </td>
                      <td className="py-1 px-2 font-mono text-slate-400 text-[10px] border-r border-white/10">
                        {r.expiry}
                      </td>
                      <td className="py-1 px-2 text-right font-mono text-slate-300 font-bold border-r border-white/10 tabular-nums">
                        {r.systemQty}
                      </td>
                      {/* Physical count entry cell */}
                      <td className="p-0.5 border-r border-white/10 bg-teal-500/5">
                        <input
                          type="number"
                          min="0"
                          value={r.physicalQty}
                          onChange={e => handlePhysicalCountChange(idx, Math.max(0, Number(e.target.value)))}
                          className="w-full bg-slate-900 border border-teal-500/30 rounded px-2 py-0.5 text-right font-mono font-bold text-white text-xs focus:outline-none focus:border-teal-400"
                        />
                      </td>
                      {/* Variance Indicator */}
                      <td className="py-1 px-2 text-right font-mono font-bold border-r border-white/10 tabular-nums">
                        <span className={isShortage ? 'text-rose-400' : isSurplus ? 'text-emerald-400' : 'text-slate-400'}>
                          {r.differenceQty > 0 ? `+${r.differenceQty}` : r.differenceQty}
                        </span>
                      </td>
                      <td className="py-1 px-2 text-right font-mono text-slate-400 border-r border-white/10 tabular-nums">
                        ₹{r.rate.toFixed(2)}
                      </td>
                      <td className="py-1 px-2 text-right font-mono font-bold border-r border-white/10 tabular-nums">
                        <span className={isShortage ? 'text-rose-400' : isSurplus ? 'text-emerald-400' : 'text-slate-400'}>
                          ₹{Math.abs(r.varianceValue).toFixed(2)}
                        </span>
                      </td>
                      {/* Reason input */}
                      <td className="p-0.5">
                        <input
                          type="text"
                          value={r.reason}
                          onChange={e => handlePhysicalReasonChange(idx, e.target.value)}
                          className="w-full bg-transparent px-2 py-0.5 text-xs text-slate-200 focus:outline-none focus:bg-slate-900 font-sans"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 3. Footer Narration & Save */}
      <div className="p-3 bg-slate-950 border-t border-white/10 shrink-0">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex-1 w-full">
            <input
              type="text"
              value={narration}
              onChange={e => setNarration(e.target.value)}
              placeholder="Enter stock audit reason, authorization number, or transfer notes..."
              className="w-full bg-slate-900 border border-white/10 rounded px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-teal-500 font-sans"
            />
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-1.5 rounded bg-teal-600 hover:bg-teal-500 text-white font-mono font-bold text-xs shadow-md shadow-teal-500/20 border border-teal-400/30 transition-all cursor-pointer"
            >
              Post & Commit Stock Journal [Ctrl+A]
            </button>
          </div>
        </div>
      </div>

    </form>
  );
}
