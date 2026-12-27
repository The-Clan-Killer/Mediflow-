import React, { useState, useEffect, useRef } from 'react';
import { 
  Plus, 
  Trash2, 
  Save, 
  Printer, 
  RotateCcw, 
  Calendar, 
  User, 
  Building2, 
  FileText, 
  Hash, 
  AlertCircle,
  HelpCircle
} from 'lucide-react';
import { VoucherType, VoucherItemRow, CompleteVoucher } from '../vege/vegeTypes';
import { VOUCHER_CONFIGS } from './voucherConstants';
import { getStoreData, KEYS } from '../../lib/dataStore';
import { ErpKeyBadge } from '../common/ErpKeyBadge';

export interface TradeItemGridProps {
  key?: React.Key;
  voucherType: VoucherType;
  voucherData?: CompleteVoucher | null;
  onSave: (voucher: CompleteVoucher) => void;
  onPrint?: (voucher: CompleteVoucher) => void;
  onReset?: () => void;
  isSaving?: boolean;
}

export function TradeItemGrid({
  voucherType,
  voucherData,
  onSave,
  onPrint,
  onReset,
  isSaving = false
}: TradeItemGridProps) {
  const config = VOUCHER_CONFIGS[voucherType] || VOUCHER_CONFIGS.Sales;

  // Master Data Cache
  const [itemsMaster, setItemsMaster] = useState<any[]>([]);
  const [batchesMaster, setBatchesMaster] = useState<any[]>([]);
  const [partiesMaster, setPartiesMaster] = useState<any[]>([]);

  // Header State
  const [voucherNo, setVoucherNo] = useState<string>('');
  const [voucherDate, setVoucherDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [partyName, setPartyName] = useState<string>('');
  const [paymentMode, setPaymentMode] = useState<'Cash' | 'Credit' | 'Bank' | 'UPI'>('Cash');
  const [refNo, setRefNo] = useState<string>('');
  const [refDate, setRefDate] = useState<string>('');
  const [narration, setNarration] = useState<string>('');

  // Item Grid Rows
  const [rows, setRows] = useState<VoucherItemRow[]>([]);

  // Load masters and setup initial form
  useEffect(() => {
    const items = getStoreData(KEYS.ITEMS) || [];
    const batches = getStoreData(KEYS.BATCHES) || [];
    const isSupplier = voucherType === 'Purchase' || voucherType === 'Purchase Return' || voucherType === 'Debit Note';
    const parties = isSupplier ? (getStoreData(KEYS.SUPPLIERS) || []) : (getStoreData(KEYS.CUSTOMERS) || []);

    setItemsMaster(items);
    setBatchesMaster(batches);
    setPartiesMaster(parties);

    if (voucherData) {
      // Editing existing voucher
      setVoucherNo(voucherData.voucherNo);
      setVoucherDate(voucherData.voucherDate);
      setPartyName(voucherData.partyName || '');
      setPaymentMode(voucherData.paymentMode || 'Cash');
      setRefNo(voucherData.refNo || '');
      setRefDate(voucherData.refDate || '');
      setNarration(voucherData.globalNarration || '');
      if (voucherData.itemRows && voucherData.itemRows.length > 0) {
        setRows(voucherData.itemRows);
      } else {
        setRows([createEmptyRow()]);
      }
    } else {
      // Generate new voucher number
      const txns = getStoreData(KEYS.TRANSACTIONS) || [];
      const count = txns.filter((t: any) => t.voucherType === voucherType).length + 1;
      const formattedNo = `${config.prefix}-${String(count).padStart(3, '0')}`;
      
      setVoucherNo(formattedNo);
      setVoucherDate(new Date().toISOString().split('T')[0]);
      setPartyName(parties[0]?.name || (isSupplier ? 'Apex Pharmaceuticals' : 'Walk-in Cash Customer'));
      setPaymentMode('Cash');
      setRefNo('');
      setRefDate('');
      setNarration(`${config.label} recorded in MediFlow Central Ledger`);
      
      // Default initial row
      if (items.length > 0) {
        const firstItem = items[0];
        const itemBatch = batches.find((b: any) => b.itemId === firstItem.id) || batches[0];
        const defaultRate = isSupplier ? (firstItem.purchaseRate || 40) : (firstItem.mrp || 65);
        const gst = firstItem.gstRate || 12;
        const taxable = defaultRate * 10;
        const total = taxable * (1 + gst / 100);

        setRows([
          {
            id: `row-${Date.now()}-1`,
            itemId: firstItem.id,
            itemName: firstItem.name,
            batchNo: itemBatch?.batchNo || 'BT-2026A',
            expiry: itemBatch?.expiry || '12/27',
            pack: firstItem.packSize || '10x10 Tabs',
            qty: 10,
            freeQty: 0,
            rate: defaultRate,
            discountPercent: 0,
            gstRate: gst,
            taxableAmount: taxable,
            cgstAmount: (taxable * (gst / 200)),
            sgstAmount: (taxable * (gst / 200)),
            lineTotal: total,
            godown: 'Main Warehouse'
          }
        ]);
      } else {
        setRows([createEmptyRow()]);
      }
    }
  }, [voucherType, voucherData]);

  const createEmptyRow = (): VoucherItemRow => ({
    id: `row-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
    itemName: '',
    batchNo: '',
    expiry: '',
    pack: '10s',
    qty: 1,
    freeQty: 0,
    rate: 0,
    discountPercent: 0,
    gstRate: 12,
    taxableAmount: 0,
    cgstAmount: 0,
    sgstAmount: 0,
    lineTotal: 0,
    godown: 'Main Warehouse'
  });

  const handleItemSelect = (index: number, selectedItemName: string) => {
    const item = itemsMaster.find(i => i.name === selectedItemName);
    if (!item) return;

    const isSupplier = voucherType === 'Purchase' || voucherType === 'Purchase Return';
    const rate = isSupplier ? (item.purchaseRate || item.mrp * 0.7 || 50) : (item.mrp || 80);
    const itemBatch = batchesMaster.find(b => b.itemId === item.id) || batchesMaster[0];
    const gst = item.gstRate || 12;

    setRows(prev => {
      const next = [...prev];
      const current = next[index];
      const qty = current.qty || 1;
      const disc = current.discountPercent || 0;
      const taxable = (qty * rate) * (1 - disc / 100);
      const lineTotal = taxable * (1 + gst / 100);

      next[index] = {
        ...current,
        itemId: item.id,
        itemName: item.name,
        batchNo: itemBatch?.batchNo || 'BTH-991',
        expiry: itemBatch?.expiry || '10/28',
        pack: item.packSize || '10 Tabs',
        rate,
        gstRate: gst,
        taxableAmount: Math.round(taxable * 100) / 100,
        cgstAmount: Math.round((taxable * (gst / 200)) * 100) / 100,
        sgstAmount: Math.round((taxable * (gst / 200)) * 100) / 100,
        lineTotal: Math.round(lineTotal * 100) / 100
      };
      return next;
    });
  };

  const handleRowChange = (index: number, field: keyof VoucherItemRow, value: any) => {
    setRows(prev => {
      const next = [...prev];
      const current = { ...next[index], [field]: value };
      
      // Auto-recalculate line amounts
      const qty = Number(current.qty) || 0;
      const rate = Number(current.rate) || 0;
      const disc = Number(current.discountPercent) || 0;
      const gst = Number(current.gstRate) || 0;

      const taxable = (qty * rate) * (1 - disc / 100);
      const taxAmt = taxable * (gst / 100);
      const lineTotal = taxable + taxAmt;

      current.taxableAmount = Math.round(taxable * 100) / 100;
      current.cgstAmount = Math.round((taxAmt / 2) * 100) / 100;
      current.sgstAmount = Math.round((taxAmt / 2) * 100) / 100;
      current.lineTotal = Math.round(lineTotal * 100) / 100;

      next[index] = current;
      return next;
    });
  };

  const handleAddRow = () => {
    setRows(prev => [...prev, createEmptyRow()]);
  };

  const handleDeleteRow = (index: number) => {
    if (rows.length <= 1) {
      setRows([createEmptyRow()]);
      return;
    }
    setRows(prev => prev.filter((_, i) => i !== index));
  };

  // Grand Calculations
  const totalItems = rows.filter(r => r.itemName.trim() !== '').length;
  const totalQty = rows.reduce((acc, r) => acc + (Number(r.qty) || 0), 0);
  const totalFree = rows.reduce((acc, r) => acc + (Number(r.freeQty) || 0), 0);
  const subtotal = rows.reduce((acc, r) => acc + (Number(r.taxableAmount) || 0), 0);
  const totalTax = rows.reduce((acc, r) => acc + ((Number(r.cgstAmount) || 0) + (Number(r.sgstAmount) || 0)), 0);
  const grossAmount = subtotal + totalTax;
  const roundOff = Math.round((Math.round(grossAmount) - grossAmount) * 100) / 100;
  const netPayable = Math.round(grossAmount);

  const handleFormSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    const validRows = rows.filter(r => r.itemName.trim() !== '' && (r.qty || 0) > 0);
    if (validRows.length === 0) {
      alert('Please add at least one valid item line to save the voucher.');
      return;
    }

    const completeVoucher: CompleteVoucher = {
      id: voucherData?.id || `vch-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      voucherType,
      voucherNo,
      voucherDate,
      partyName,
      partyType: (voucherType === 'Purchase' || voucherType === 'Purchase Return') ? 'Supplier' : 'Customer',
      paymentMode,
      refNo,
      refDate,
      itemRows: validRows,
      subtotal: Math.round(subtotal * 100) / 100,
      totalTax: Math.round(totalTax * 100) / 100,
      roundOff,
      totalAmount: netPayable,
      totalDebit: (voucherType === 'Purchase' || voucherType === 'Sales Return') ? netPayable : 0,
      totalCredit: (voucherType === 'Sales' || voucherType === 'Purchase Return') ? netPayable : 0,
      globalNarration: narration,
      status: 'Posted',
      createdAt: voucherData?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    onSave(completeVoucher);
  };

  return (
    <form onSubmit={handleFormSubmit} className="flex flex-col h-full bg-[#0a0f1d] text-slate-200 select-text">
      
      {/* 1. Header Parameter Bar (High-Density Desktop Layout) */}
      <div className="p-3 bg-slate-950/80 border-b border-white/10 shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-2.5 pb-2 border-b border-white/5">
          
          {/* Voucher Title & Type Indicator */}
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

          {/* Quick Actions */}
          <div className="flex items-center gap-2">
            {onReset && (
              <button
                type="button"
                onClick={onReset}
                className="flex items-center gap-1 px-2.5 py-1 rounded bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 text-xs font-mono transition-colors cursor-pointer"
                title="Clear current form inputs"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}

            {onPrint && (
              <button
                type="button"
                onClick={() => {
                  const tempVoucher: CompleteVoucher = {
                    id: voucherData?.id || 'temp',
                    voucherType,
                    voucherNo,
                    voucherDate,
                    partyName,
                    itemRows: rows,
                    totalAmount: netPayable,
                    subtotal,
                    totalTax,
                    globalNarration: narration,
                    createdAt: new Date().toISOString()
                  };
                  onPrint(tempVoucher);
                }}
                className="flex items-center gap-1 px-2.5 py-1 rounded bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-200 text-xs font-mono transition-colors cursor-pointer"
                title="Print thermal voucher slip (Ctrl+P)"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print (Ctrl+P)</span>
              </button>
            )}

            <button
              type="submit"
              disabled={isSaving}
              data-shortcut="accept"
              className="flex items-center gap-1.5 px-4 py-1 rounded bg-teal-600 hover:bg-teal-500 text-white font-mono font-bold text-xs shadow-md shadow-teal-500/20 border border-teal-400/30 transition-all cursor-pointer disabled:opacity-50"
              title="Save & Post Voucher to Central Ledger (Ctrl+A)"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save [Ctrl+A]</span>
            </button>
          </div>
        </div>

        {/* Header Fields Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 pt-2 text-xs">
          
          {/* Voucher No */}
          <div>
            <label className="block text-[10px] font-mono text-slate-400 mb-0.5">Voucher Number</label>
            <div className="relative">
              <input
                type="text"
                value={voucherNo}
                onChange={e => setVoucherNo(e.target.value)}
                required
                className="w-full bg-slate-900 border border-white/10 rounded px-2 py-1 text-xs font-mono font-bold text-teal-300 focus:outline-none focus:border-teal-500"
              />
            </div>
          </div>

          {/* Date */}
          <div>
            <label className="block text-[10px] font-mono text-slate-400 mb-0.5">Voucher Date</label>
            <input
              type="date"
              value={voucherDate}
              onChange={e => setVoucherDate(e.target.value)}
              required
              className="w-full bg-slate-900 border border-white/10 rounded px-2 py-1 text-xs font-mono text-white focus:outline-none focus:border-teal-500"
            />
          </div>

          {/* Party Name */}
          <div className="col-span-2">
            <label className="block text-[10px] font-mono text-slate-400 mb-0.5 flex items-center justify-between">
              <span>{config.partyLabel}</span>
              <span className="text-teal-400 font-semibold">{partyName ? 'Selected' : 'Required'}</span>
            </label>
            <div className="flex gap-1">
              <select
                value={partyName}
                onChange={e => setPartyName(e.target.value)}
                className="w-full bg-slate-900 border border-white/10 rounded px-2 py-1 text-xs text-white focus:outline-none focus:border-teal-500 font-sans"
              >
                {partiesMaster.map((p, idx) => (
                  <option key={p.id || idx} value={p.name}>
                    {p.name} {p.phone ? `(${p.phone})` : ''}
                  </option>
                ))}
                {partiesMaster.length === 0 && (
                  <option value={partyName || 'Cash Counter Customer'}>
                    {partyName || 'Cash Counter Customer'}
                  </option>
                )}
              </select>
            </div>
          </div>

          {/* Reference No */}
          <div>
            <label className="block text-[10px] font-mono text-slate-400 mb-0.5">Ref / Inv No</label>
            <input
              type="text"
              placeholder="e.g. INV-9041"
              value={refNo}
              onChange={e => setRefNo(e.target.value)}
              className="w-full bg-slate-900 border border-white/10 rounded px-2 py-1 text-xs font-mono text-white focus:outline-none focus:border-teal-500"
            />
          </div>

          {/* Payment Mode */}
          <div>
            <label className="block text-[10px] font-mono text-slate-400 mb-0.5">Payment Terms</label>
            <select
              value={paymentMode}
              onChange={e => setPaymentMode(e.target.value as any)}
              className="w-full bg-slate-900 border border-white/10 rounded px-2 py-1 text-xs font-mono text-white focus:outline-none focus:border-teal-500"
            >
              <option value="Cash">Cash Currency</option>
              <option value="Credit">Credit (Khata)</option>
              <option value="Bank">Bank NEFT/RTGS</option>
              <option value="UPI">UPI Dynamic QR</option>
            </select>
          </div>

        </div>
      </div>

      {/* 2. Gridlines Row Table Container (High-Density ERP Layout) */}
      <div className="flex-1 overflow-auto p-2 bg-[#060a14]">
        <div className="border border-white/15 rounded-md overflow-hidden bg-slate-950/60 shadow-xl">
          <table className="w-full text-left border-collapse text-[11px] font-sans">
            
            {/* Table Header with Visible Gridlines */}
            <thead className="bg-[#0b1329] border-b border-white/15 text-slate-300 font-mono text-[10px] uppercase select-none">
              <tr>
                <th className="py-1.5 px-2 w-8 text-center border-r border-white/10">#</th>
                <th className="py-1.5 px-2 min-w-[200px] border-r border-white/10">Item Name & Strength</th>
                <th className="py-1.5 px-2 w-28 border-r border-white/10">Batch No</th>
                <th className="py-1.5 px-2 w-20 border-r border-white/10">Exp (MM/YY)</th>
                <th className="py-1.5 px-2 w-20 border-r border-white/10">Pack</th>
                <th className="py-1.5 px-2 w-20 text-right border-r border-white/10">Qty</th>
                <th className="py-1.5 px-2 w-16 text-right border-r border-white/10">Free</th>
                <th className="py-1.5 px-2 w-24 text-right border-r border-white/10">Rate (₹)</th>
                <th className="py-1.5 px-2 w-16 text-right border-r border-white/10">Disc %</th>
                <th className="py-1.5 px-2 w-16 text-right border-r border-white/10">GST %</th>
                <th className="py-1.5 px-2 w-28 text-right border-r border-white/10">Taxable (₹)</th>
                <th className="py-1.5 px-2 w-32 text-right border-r border-white/10">Line Total (₹)</th>
                <th className="py-1.5 px-2 w-10 text-center">Del</th>
              </tr>
            </thead>

            {/* Table Body with Gridlines */}
            <tbody className="divide-y divide-white/10">
              {rows.map((row, idx) => (
                <tr 
                  key={row.id}
                  className="hover:bg-teal-500/5 transition-colors group focus-within:bg-teal-500/10"
                >
                  {/* Row Number */}
                  <td className="py-1 px-1.5 text-center font-mono text-[10px] text-slate-400 border-r border-white/10">
                    {idx + 1}
                  </td>

                  {/* Item Name Autocomplete */}
                  <td className="p-0.5 border-r border-white/10">
                    <div className="relative">
                      <select
                        value={row.itemName}
                        onChange={e => handleItemSelect(idx, e.target.value)}
                        className="w-full bg-transparent px-2 py-1 text-slate-200 text-xs focus:outline-none focus:bg-slate-900 font-sans cursor-pointer"
                      >
                        <option value="" className="bg-slate-900 text-slate-400">-- Select Item --</option>
                        {itemsMaster.map(item => (
                          <option key={item.id} value={item.name} className="bg-slate-900 text-white">
                            {item.name} · {item.dosageForm || 'Pharma'} ({item.packSize || 'Standard'})
                          </option>
                        ))}
                      </select>
                    </div>
                  </td>

                  {/* Batch No */}
                  <td className="p-0.5 border-r border-white/10">
                    <input
                      type="text"
                      value={row.batchNo || ''}
                      placeholder="BATCH-01"
                      onChange={e => handleRowChange(idx, 'batchNo', e.target.value)}
                      className="w-full bg-transparent px-2 py-1 text-xs font-mono text-cyan-300 focus:outline-none focus:bg-slate-900"
                    />
                  </td>

                  {/* Expiry */}
                  <td className="p-0.5 border-r border-white/10">
                    <input
                      type="text"
                      placeholder="12/28"
                      value={row.expiry || ''}
                      onChange={e => handleRowChange(idx, 'expiry', e.target.value)}
                      className="w-full bg-transparent px-1.5 py-1 text-xs font-mono text-slate-300 text-center focus:outline-none focus:bg-slate-900"
                    />
                  </td>

                  {/* Pack */}
                  <td className="p-0.5 border-r border-white/10">
                    <input
                      type="text"
                      value={row.pack || '10s'}
                      onChange={e => handleRowChange(idx, 'pack', e.target.value)}
                      className="w-full bg-transparent px-1.5 py-1 text-xs font-mono text-slate-400 text-center focus:outline-none focus:bg-slate-900"
                    />
                  </td>

                  {/* Quantity */}
                  <td className="p-0.5 border-r border-white/10">
                    <input
                      type="number"
                      min="1"
                      value={row.qty}
                      onChange={e => handleRowChange(idx, 'qty', Math.max(1, Number(e.target.value)))}
                      className="w-full bg-transparent px-1.5 py-1 text-xs font-mono font-bold text-white text-right focus:outline-none focus:bg-slate-900"
                    />
                  </td>

                  {/* Free Qty */}
                  <td className="p-0.5 border-r border-white/10">
                    <input
                      type="number"
                      min="0"
                      value={row.freeQty || 0}
                      onChange={e => handleRowChange(idx, 'freeQty', Math.max(0, Number(e.target.value)))}
                      className="w-full bg-transparent px-1.5 py-1 text-xs font-mono text-slate-400 text-right focus:outline-none focus:bg-slate-900"
                    />
                  </td>

                  {/* Rate */}
                  <td className="p-0.5 border-r border-white/10">
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={row.rate}
                      onChange={e => handleRowChange(idx, 'rate', Number(e.target.value))}
                      className="w-full bg-transparent px-1.5 py-1 text-xs font-mono text-emerald-300 text-right focus:outline-none focus:bg-slate-900 font-semibold"
                    />
                  </td>

                  {/* Discount % */}
                  <td className="p-0.5 border-r border-white/10">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.1"
                      value={row.discountPercent || 0}
                      onChange={e => handleRowChange(idx, 'discountPercent', Number(e.target.value))}
                      className="w-full bg-transparent px-1.5 py-1 text-xs font-mono text-amber-300 text-right focus:outline-none focus:bg-slate-900"
                    />
                  </td>

                  {/* GST % */}
                  <td className="p-0.5 border-r border-white/10">
                    <select
                      value={row.gstRate}
                      onChange={e => handleRowChange(idx, 'gstRate', Number(e.target.value))}
                      className="w-full bg-transparent px-1 py-1 text-xs font-mono text-slate-300 text-right focus:outline-none focus:bg-slate-900 cursor-pointer"
                    >
                      <option value={0} className="bg-slate-900">0%</option>
                      <option value={5} className="bg-slate-900">5%</option>
                      <option value={12} className="bg-slate-900">12%</option>
                      <option value={18} className="bg-slate-900">18%</option>
                      <option value={28} className="bg-slate-900">28%</option>
                    </select>
                  </td>

                  {/* Taxable Amount */}
                  <td className="py-1 px-2 text-right font-mono text-xs text-slate-300 border-r border-white/10 tabular-nums">
                    ₹{row.taxableAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>

                  {/* Line Total */}
                  <td className="py-1 px-2 text-right font-mono text-xs font-bold text-white border-r border-white/10 tabular-nums">
                    ₹{row.lineTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>

                  {/* Delete Button */}
                  <td className="py-1 px-1 text-center">
                    <button
                      type="button"
                      onClick={() => handleDeleteRow(idx)}
                      className="p-1 rounded text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                      title="Remove Row"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>

            {/* Table Footer with Summary Gridline Bar */}
            <tfoot className="bg-[#091124] border-t-2 border-white/20 text-slate-300 font-mono text-xs">
              <tr>
                <td colSpan={2} className="py-2 px-3 border-r border-white/10">
                  <button
                    type="button"
                    onClick={handleAddRow}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-teal-500/20 hover:bg-teal-500/30 text-teal-300 border border-teal-500/40 text-[11px] font-mono transition-colors cursor-pointer font-bold"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Item Line [Enter]</span>
                  </button>
                </td>
                <td colSpan={3} className="py-2 px-2 text-right font-mono text-[11px] text-slate-400 border-r border-white/10">
                  <span>Count: <strong className="text-white">{totalItems} Items</strong></span>
                </td>
                <td className="py-2 px-2 text-right font-mono font-bold text-white border-r border-white/10 tabular-nums">
                  {totalQty}
                </td>
                <td className="py-2 px-2 text-right font-mono text-slate-400 border-r border-white/10 tabular-nums">
                  {totalFree}
                </td>
                <td colSpan={3} className="py-2 px-2 text-right font-mono text-[11px] text-slate-400 border-r border-white/10">
                  Subtotal Taxable:
                </td>
                <td className="py-2 px-2 text-right font-mono font-bold text-slate-200 border-r border-white/10 tabular-nums">
                  ₹{subtotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
                <td className="py-2 px-2 text-right font-mono font-bold text-teal-300 border-r border-white/10 tabular-nums text-sm">
                  ₹{netPayable.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* 3. Bottom Financial Summary Ribbon & Global Narration */}
      <div className="p-3 bg-slate-950 border-t border-white/10 shrink-0">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
          
          {/* Narration Input */}
          <div className="col-span-1 md:col-span-2">
            <label className="block text-[10px] font-mono text-slate-400 mb-0.5">Global Voucher Narration / Remarks</label>
            <input
              type="text"
              value={narration}
              onChange={e => setNarration(e.target.value)}
              placeholder="Enter remarks, consignee terms, or transport details..."
              className="w-full bg-slate-900 border border-white/10 rounded px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-teal-500 font-sans"
            />
          </div>

          {/* Tax Breakdown */}
          <div className="flex flex-col gap-1 text-[11px] font-mono bg-white/5 p-2 rounded border border-white/5">
            <div className="flex justify-between text-slate-400">
              <span>Gross Taxable:</span>
              <span className="text-slate-200 tabular-nums">₹{subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Total GST:</span>
              <span className="text-cyan-300 tabular-nums">₹{totalTax.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Round Off:</span>
              <span className="text-amber-300 tabular-nums">{roundOff >= 0 ? `+${roundOff.toFixed(2)}` : roundOff.toFixed(2)}</span>
            </div>
          </div>

          {/* Grand Net Total Banner */}
          <div className="bg-teal-950/60 border border-teal-500/40 p-2 rounded flex flex-col justify-between">
            <span className="text-[10px] font-mono uppercase tracking-wider text-teal-400 font-semibold">Net Total Payable</span>
            <div className="flex items-baseline justify-between">
              <span className="text-xs text-teal-300/80 font-mono">INR</span>
              <span className="text-xl font-bold font-mono text-white tracking-tight tabular-nums">
                ₹{netPayable.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
          </div>

        </div>
      </div>

    </form>
  );
}
