import React, { useState, useMemo, useEffect } from 'react';
import { 
  ArrowLeftRight, 
  Search, 
  Trash2, 
  Plus, 
  FileCheck2, 
  TrendingDown, 
  DollarSign, 
  AlertCircle,
  Truck,
  RotateCcw
} from 'lucide-react';
import { Medicine, Customer, InventoryBatch, SalesBill, SalesReturn, CreditNote } from './salesTypes';

interface SalesReturnViewProps {
  medicines: Medicine[];
  customers: Customer[];
  batches: InventoryBatch[];
  salesBills: SalesBill[];
  returns: SalesReturn[];
  creditNotes: CreditNote[];
  onAddReturn: (
    newReturn: SalesReturn, 
    newCreditNote: CreditNote | null, 
    updatedBatches: InventoryBatch[], 
    updatedMeds: Medicine[], 
    updatedCustomers: Customer[]
  ) => void;
  showToast: (msg: string) => void;
}

export function SalesReturnView({
  medicines,
  customers,
  batches,
  salesBills,
  returns,
  creditNotes,
  onAddReturn,
  showToast
}: SalesReturnViewProps) {
  // --- FORM STATES ----
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [selectedBillNo, setSelectedBillNo] = useState<string>('');
  const [selectedItemCode, setSelectedItemCode] = useState<string>('');
  const [selectedBatchNo, setSelectedBatchNo] = useState<string>('');
  const [returnQty, setReturnQty] = useState<number>(1);
  const [returnRate, setReturnRate] = useState<number>(0);
  const [returnReason, setReturnReason] = useState<string>('Damaged during customer transit');
  const [refundMode, setRefundMode] = useState<'Cash Refund' | 'Credit Note Issued'>('Credit Note Issued');

  // Search filter for lists
  const [returnFilter, setReturnFilter] = useState<string>('');

  // Dropdown options based on chosen Customer
  const customerBills = useMemo(() => {
    if (!selectedCustomerId) return salesBills;
    return salesBills.filter(b => b.customer_name === selectedCustomerId);
  }, [selectedCustomerId, salesBills]);

  // Dropdown details when choosing Bill
  const billItems = useMemo(() => {
    if (!selectedBillNo) return [];
    const bill = salesBills.find(b => b.bill_no === selectedBillNo);
    return bill ? bill.items : [];
  }, [selectedBillNo, salesBills]);

  // Auto set refund rates based on item select
  useEffect(() => {
    if (selectedItemCode) {
      const selectedLine = billItems.find(i => i.item_code === selectedItemCode);
      if (selectedLine) {
        setReturnRate(selectedLine.unit_price);
        setSelectedBatchNo(selectedLine.batch_no);
        setReturnQty(Math.min(1, selectedLine.qty));
      }
    }
  }, [selectedItemCode, billItems]);

  const handleProcessReturn = (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedCustomerId) {
      showToast('Error: Please select a customer to log return items.');
      return;
    }

    if (!selectedItemCode) {
      showToast('Error: Please select a valid drug item from list.');
      return;
    }

    if (returnQty <= 0) {
      showToast('Error: Return quantity must be positive.');
      return;
    }

    // Verify returning batch
    const med = medicines.find(m => m.item_code === selectedItemCode);
    if (!med) return;

    const returnAmt = returnQty * returnRate;
    const nextReturnNo = 'RET-' + Math.floor(10000 + Math.random() * 90000);

    // 1. Create Return Voucher Doc
    const newReturn: SalesReturn = {
      return_no: nextReturnNo,
      date: new Date().toISOString().split('T')[0],
      bill_no: selectedBillNo || 'DIRECT_RETURN',
      customer_name: selectedCustomerId,
      item_code: selectedItemCode,
      item_name: med.item_name,
      batch_no: selectedBatchNo || 'DIRECT_STOCK',
      qty: returnQty,
      refund_rate: returnRate,
      refund_amount: Number(returnAmt.toFixed(2)),
      refund_mode: refundMode,
      reason: returnReason
    };

    // 2. Adjust physical batches and medicine master totals (Increment Stock)
    const updatedMeds = [...medicines];
    const updatedBatches = [...batches];

    // Find and update batch
    const batchIdx = updatedBatches.findIndex(b => b.batch_no === selectedBatchNo && b.item_code === selectedItemCode);
    if (batchIdx !== -1) {
      updatedBatches[batchIdx] = {
        ...updatedBatches[batchIdx],
        qty: updatedBatches[batchIdx].qty + returnQty
      };
    } else {
      // Re-create simple batch wrapper if not synced or direct
      updatedBatches.push({
        batch_no: selectedBatchNo || 'RET-STOCK',
        item_code: selectedItemCode,
        qty: returnQty,
        mfg_date: '2026-01-01',
        expiry_date: '2028-12-31',
        mrp: med.mrp,
        purchase_price: med.purchase_price || (med.mrp * 0.6),
        location: med.shelf || 'Returned Block',
        supplier: 'Unknown'
      });
    }

    // Increment absolute medicine master stock total
    const medIdx = updatedMeds.findIndex(m => m.item_code === selectedItemCode);
    if (medIdx !== -1) {
      updatedMeds[medIdx] = {
        ...updatedMeds[medIdx],
        stock: updatedMeds[medIdx].stock + returnQty
      };
    }

    // 3. IF Credit Note requested, generate CreditNote and reduce customer outstanding debt
    let creditNoteDoc: CreditNote | null = null;
    const updatedCustomers = customers.map(c => {
      if (c.name === selectedCustomerId) {
        if (refundMode === 'Credit Note Issued') {
          const nextNoteNo = 'CN-' + Math.floor(10000 + Math.random() * 90000);
          creditNoteDoc = {
            note_no: nextNoteNo,
            date: new Date().toISOString().split('T')[0],
            customer_name: selectedCustomerId,
            reference_no: nextReturnNo,
            amount: Number(returnAmt.toFixed(2)),
            status: 'Unadjusted',
            reason: `Return refund for ${med.item_name} because of: ${returnReason}`
          };
          
          // Deduct from outstanding balance
          return {
            ...c,
            outstanding: Number(Math.max(0, c.outstanding - returnAmt).toFixed(2))
          };
        }
      }
      return c;
    });

    onAddReturn(newReturn, creditNoteDoc, updatedBatches, updatedMeds, updatedCustomers);
    showToast(`SUCCESS: Sales Return voucher ${nextReturnNo} finalized. Stock incremented!`);

    // Reset Form
    setSelectedBillNo('');
    setSelectedItemCode('');
    setSelectedBatchNo('');
    setReturnQty(1);
    setReturnRate(0);
  };

  const filteredReturns = useMemo(() => {
    return returns.filter(r => {
      return (
        r.customer_name.toLowerCase().includes(returnFilter.toLowerCase()) ||
        r.return_no.toLowerCase().includes(returnFilter.toLowerCase()) ||
        r.item_name.toLowerCase().includes(returnFilter.toLowerCase())
      );
    });
  }, [returns, returnFilter]);

  return (
    <div className="space-y-6">
      
      {/* HEADER BAR */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
        
        {/* INPUT BOX */}
        <form onSubmit={handleProcessReturn} className="md:col-span-1 bg-white/5 border border-white/10 rounded-xl p-5 space-y-4">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
            <RotateCcw className="w-4 h-4 text-rose-400" /> Log Sales Return
          </h3>

          <div>
            <label className="block text-[10px] text-slate-400 uppercase font-bold tracking-wider mb-1">Customer</label>
            <select
              value={selectedCustomerId}
              onChange={(e) => {
                setSelectedCustomerId(e.target.value);
                setSelectedBillNo('');
                setSelectedItemCode('');
              }}
              className="w-full bg-black/45 border border-white/10 rounded-lg p-2 text-xs text-white"
            >
              <option value="">-- Choose Customer --</option>
              {customers.map(c => (
                <option key={c.name} value={c.name}>{c.name} (Debt: ₹{c.outstanding})</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] text-slate-400 uppercase font-bold tracking-wider mb-1">Prior Invoice Match</label>
            <select
              value={selectedBillNo}
              onChange={(e) => {
                setSelectedBillNo(e.target.value);
                setSelectedItemCode('');
              }}
              className="w-full bg-black/45 border border-white/10 rounded-lg p-2 text-xs text-white"
            >
              <option value="">-- Optional: Choose Prior Sale Bill --</option>
              {customerBills.map(b => (
                <option key={b.bill_no} value={b.bill_no}>{b.bill_no} (Value: ₹{b.net_amount} | Date: {b.date})</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] text-slate-400 uppercase font-bold tracking-wider mb-1">Returning Medicine</label>
            <select
              value={selectedItemCode}
              onChange={(e) => setSelectedItemCode(e.target.value)}
              className="w-full bg-black/45 border border-white/10 rounded-lg p-2 text-xs text-white"
            >
              <option value="">-- Choose returning item --</option>
              {selectedBillNo ? (
                billItems.map(item => (
                  <option key={item.item_code} value={item.item_code}>{item.item_name} (Qty: {item.qty})</option>
                ))
              ) : (
                medicines.map(m => (
                  <option key={m.item_code} value={m.item_code}>{m.item_name}</option>
                ))
              )}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] text-slate-400 uppercase font-bold mb-1">Return Qty</label>
              <input
                type="number"
                min="1"
                value={returnQty}
                onChange={(e) => setReturnQty(parseInt(e.target.value, 10))}
                className="w-full bg-black/45 border border-white/10 rounded-lg p-2 text-xs text-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 uppercase font-bold mb-1">Rate Refund (₹)</label>
              <input
                type="number"
                step="0.01"
                value={returnRate}
                onChange={(e) => setReturnRate(parseFloat(e.target.value))}
                className="w-full bg-black/45 border border-white/10 rounded-lg p-2 text-xs text-white focus:outline-none font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] text-slate-400 uppercase font-bold mb-1">Specific Return Batch</label>
            <input
              type="text"
              placeholder="e.g. BAT-A109"
              value={selectedBatchNo}
              onChange={(e) => setSelectedBatchNo(e.target.value.toUpperCase())}
              className="w-full bg-black/45 border border-white/10 rounded-lg p-2 text-xs text-white focus:outline-none font-mono"
            />
          </div>

          <div>
            <label className="block text-[10px] text-slate-400 uppercase font-bold mb-1">Reason for return</label>
            <select
              value={returnReason}
              onChange={(e) => setReturnReason(e.target.value)}
              className="w-full bg-black/45 border border-white/10 rounded-lg p-2 text-xs text-white"
            >
              <option value="Damaged during customer transit">Damaged transit</option>
              <option value="Near Expiry stock return">Near expiry</option>
              <option value="Wrong prescription packed">Wrong pack</option>
              <option value="Customer canceled therapy midway">Canceled therapy</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] text-slate-400 uppercase font-bold tracking-wider mb-1">Settlement/Refund Mode</label>
            <select
              value={refundMode}
              onChange={(e) => setRefundMode(e.target.value as any)}
              className="w-full bg-black/45 border border-white/10 rounded-lg p-2 text-xs text-white"
            >
              <option value="Credit Note Issued">Issue Credit Note (Offset Outstanding Ledger)</option>
              <option value="Cash Refund">Instant Cash Refund</option>
            </select>
          </div>

          <button
            type="submit"
            className="w-full bg-rose-600 hover:bg-rose-500 text-white font-bold py-2 rounded-lg text-xs transition-all shadow"
          >
            Log Return Voucher & Increment Stock
          </button>
        </form>

        {/* RETURNS REGISTRY AND ACTIVE CREDIT NOTES */}
        <div className="md:col-span-2 space-y-6">
          
          {/* RETURNS LEDGER */}
          <div className="bg-white/5 border border-white/10 rounded-xl p-5 space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">Returns Ledger (Vouchers)</h3>
              <div className="relative w-48">
                <input
                  type="text"
                  placeholder="Quick Search Return..."
                  value={returnFilter}
                  onChange={(e) => setReturnFilter(e.target.value)}
                  className="w-full bg-black/45 border border-white/10 rounded-lg pl-8 p-1.5 text-[11px] text-white focus:outline-none"
                />
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2.5" />
              </div>
            </div>

            <div className="border border-white/5 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs whitespace-nowrap">
                  <thead className="bg-black/35 text-[10px] text-slate-400 font-mono border-b border-white/10 uppercase">
                    <tr>
                      <th className="px-4 py-2">Return No</th>
                      <th className="px-4 py-2">Date</th>
                      <th className="px-4 py-2">Customer</th>
                      <th className="px-4 py-2">Product Name</th>
                      <th className="px-4 py-2 text-right">Qty</th>
                      <th className="px-4 py-2 text-right">Refund value</th>
                      <th className="px-4 py-2">Refund Mode</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {filteredReturns.map((ret, i) => (
                      <tr key={i} className="hover:bg-white/5">
                        <td className="px-4 py-2.5 font-mono text-[10px] font-bold text-rose-400">{ret.return_no}</td>
                        <td className="px-4 py-2.5 font-mono text-[10px] text-slate-400">{ret.date}</td>
                        <td className="px-4 py-2.5 font-semibold text-white">{ret.customer_name}</td>
                        <td className="px-4 py-2.5 text-slate-200">
                          <div>
                            <span className="block font-bold">{ret.item_name}</span>
                            <span className="text-[9px] text-amber-400 font-mono">Batch: {ret.batch_no}</span>
                          </div>
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono font-medium">{ret.qty}</td>
                        <td className="px-4 py-2.5 text-right font-bold text-white">₹{ret.refund_amount.toFixed(2)}</td>
                        <td className="px-4 py-2.5 font-mono text-[10px]">
                          <span className={`px-2 py-0.5 rounded ${
                            ret.refund_mode === 'Cash Refund' ? 'bg-amber-500/10 text-amber-400' : 'bg-indigo-500/10 text-indigo-400'
                          }`}>
                            {ret.refund_mode}
                          </span>
                        </td>
                      </tr>
                    ))}
                    {filteredReturns.length === 0 && (
                      <tr>
                        <td colSpan={7} className="text-center p-8 text-slate-500 italic">
                          No historic product returns filed.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* ACTIVE CREDIT NOTES LEDGER */}
          <div className="bg-white/5 border border-white/10 rounded-xl p-5 space-y-4">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
              <DollarSign className="w-4 h-4 text-emerald-400" /> Active Credit Note Offsets
            </h3>

            <div className="border border-white/5 rounded-xl overflow-hidden">
              <table className="w-full text-left text-xs whitespace-nowrap">
                <thead className="bg-black/35 text-[10px] text-slate-400 font-mono border-b border-white/10 uppercase">
                  <tr>
                    <th className="px-4 py-2">Credit Note No</th>
                    <th className="px-4 py-2">Customer</th>
                    <th className="px-4 py-2">Reference Returns</th>
                    <th className="px-4 py-2 text-right">Credit Value</th>
                    <th className="px-4 py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {creditNotes.map((note, i) => (
                    <tr key={i} className="hover:bg-white/5">
                      <td className="px-4 py-2.5 font-mono font-bold text-emerald-400 text-[10px]">{note.note_no}</td>
                      <td className="px-4 py-2.5 font-semibold text-white">{note.customer_name}</td>
                      <td className="px-4 py-2.5 font-mono text-slate-500 text-[10px]">{note.reference_no}</td>
                      <td className="px-4 py-2.5 text-right font-bold text-emerald-300">₹{note.amount.toFixed(2)}</td>
                      <td className="px-4 py-2.5">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-bold tracking-tight bg-emerald-500/10 text-emerald-400`}>
                          {note.status} (Adjusted against Debt)
                        </span>
                      </td>
                    </tr>
                  ))}
                  {creditNotes.length === 0 && (
                    <tr>
                      <td colSpan={5} className="text-center p-5 text-slate-500 italic">
                        No credit notes generated.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
