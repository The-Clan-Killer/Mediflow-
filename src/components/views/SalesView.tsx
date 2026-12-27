import React, { useState, useEffect, useMemo } from 'react';
import { 
  Plus, 
  Search, 
  Trash2, 
  Check, 
  ShoppingCart, 
  ArrowLeftRight, 
  DollarSign, 
  Percent, 
  Layers, 
  Calendar, 
  Building2, 
  RefreshCw, 
  AlertCircle, 
  Truck, 
  Printer, 
  Barcode, 
  FileText, 
  CheckCircle2, 
  TrendingUp, 
  Users, 
  TrendingDown, 
  Inbox, 
  FileCheck2,
  FileSpreadsheet
} from 'lucide-react';
import { 
  Medicine, 
  Customer, 
  InventoryBatch, 
  SalesItem, 
  SalesBill, 
  Quotation, 
  DeliveryChallan, 
  SalesReturn, 
  CreditNote 
} from './sales/salesTypes';
import { BillingWorkspace } from './sales/BillingWorkspace';
import { SalesReturnView } from './sales/SalesReturnView';
import { QuotationChallanView } from './sales/QuotationChallanView';
import { getStoreData, updateStoreData, KEYS } from '../../lib/dataStore';

export default function SalesView() {
  // --- MASTER STATE REPOSITORY ---
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [batches, setBatches] = useState<InventoryBatch[]>([]);
  const [salesBills, setSalesBills] = useState<SalesBill[]>([]);
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [challans, setChallans] = useState<DeliveryChallan[]>([]);
  const [returns, setReturns] = useState<SalesReturn[]>([]);
  const [creditNotes, setCreditNotes] = useState<CreditNote[]>([]);
  const [accounts, setAccounts] = useState<any[]>([]);

  // Sub view tabs
  const [activeTab, setActiveTab] = useState<'Workspace' | 'Invoice Ledger' | 'Returns' | 'Estimates & Challans'>('Workspace');
  
  // Workspace import transport state (for conversions from Quote / Challan)
  const [importedItems, setImportedItems] = useState<SalesItem[] | undefined>(undefined);
  const [importedCustomerName, setImportedCustomerName] = useState<string>('');
  const [importedBillingType, setImportedBillingType] = useState<'Retail' | 'Wholesale' | 'GST' | 'Credit' | undefined>(undefined);

  // Search filter for invoices tab
  const [invoiceSearch, setInvoiceSearch] = useState<string>('');

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(prev => prev === msg ? null : prev);
    }, 5000);
  };

  // --- INITIAL LOAD AND SYNC SYSTEM ---
  useEffect(() => {
    const loadAllSalesData = () => {
      // 1. Medicines
      const savedMeds = getStoreData(KEYS.ITEMS);
      setMedicines(savedMeds || []);

      // 2. Customers
      const savedCustomers = getStoreData(KEYS.CUSTOMERS);
      setCustomers(savedCustomers || []);

      // 3. Batches
      const savedBatches = getStoreData(KEYS.BATCHES);
      setBatches(savedBatches || []);

      // 4. Sales bills
      const savedSales = getStoreData(KEYS.SALES);
      setSalesBills(savedSales || []);

      // 5. Quotations
      const savedQuotes = getStoreData(KEYS.QUOTATIONS);
      setQuotations(savedQuotes || []);

      // 6. Challans
      const savedChallans = getStoreData(KEYS.CHALLANS);
      setChallans(savedChallans || []);

      // 7. Returns and Credit Notes
      const savedReturns = getStoreData(KEYS.RETURNS);
      setReturns(savedReturns || []);
      const savedNotes = getStoreData(KEYS.CREDIT_NOTES);
      setCreditNotes(savedNotes || []);

      // 8. Accounts ledger
      const savedAccs = getStoreData(KEYS.ACCOUNTS);
      setAccounts(savedAccs || []);
    };

    loadAllSalesData();
    window.addEventListener('storage', loadAllSalesData);
    window.addEventListener('mediflow-data-update', loadAllSalesData);

    return () => {
      window.removeEventListener('storage', loadAllSalesData);
      window.removeEventListener('mediflow-data-update', loadAllSalesData);
    };
  }, []);

  // --- ACTIONS SYSTEM COMPLIANCE ---

  // Commit Bill -> adjust inventory, adjustments, debtors, and accounts
  const handleAddBill = (
    bill: SalesBill, 
    updatedBatches: InventoryBatch[], 
    updatedMeds: Medicine[], 
    updatedCustomers: Customer[]
  ) => {
    // 1. Save new Bill
    const newBills = [bill, ...salesBills];
    setSalesBills(newBills);
    updateStoreData(KEYS.SALES, newBills);

    // 2. Save inventory updates
    setBatches(updatedBatches);
    updateStoreData(KEYS.BATCHES, updatedBatches);
    setMedicines(updatedMeds);
    updateStoreData(KEYS.ITEMS, updatedMeds);

    // 3. Save Customer lists (handles credit limits offsets)
    setCustomers(updatedCustomers);
    updateStoreData(KEYS.CUSTOMERS, updatedCustomers);

    // 4. Update ledger accounts dynamically !
    const updatedAccs = accounts.map(acc => {
      // Sales account Cr gets credited
      if (acc.ledger === 'Sales Account') {
        return { ...acc, balance: Number((acc.balance + bill.net_amount).toFixed(2)) };
      }
      // If cash paid
      if (bill.payment_mode === 'Cash' && acc.ledger === 'Cash Account') {
        return { ...acc, balance: Number((acc.balance + bill.net_amount).toFixed(2)) };
      }
      // If digital bank payment (UPI / Card)
      if ((bill.payment_mode === 'UPI' || bill.payment_mode === 'Card') && acc.ledger === 'HDFC Bank') {
        return { ...acc, balance: Number((acc.balance + bill.net_amount).toFixed(2)) };
      }
      // If Credit
      if (bill.payment_mode === 'Credit Account' && acc.ledger === 'Sundry Debtors') {
        return { ...acc, balance: Number((acc.balance + bill.net_amount).toFixed(2)) };
      }
      return acc;
    });
    setAccounts(updatedAccs);
    updateStoreData(KEYS.ACCOUNTS, updatedAccs);

    window.dispatchEvent(new CustomEvent('mediflow-data-update'));
  };

  // Convert Quotation Estimate to Invoice worksheet
  const handleConvertQuotation = (items: SalesItem[], customerName: string) => {
    setImportedItems(items.map(item => ({
      ...item,
      batch_no: '' // Reset batch to force selection during sales actual checkout
    })));
    setImportedCustomerName(customerName);
    setImportedBillingType('Wholesale');
    setActiveTab('Workspace');

    // Update quote status in register to 'Converted'
    const updatedQ = quotations.map(q => {
      if (q.customer_name === customerName && q.net_amount === parseFloat(items.reduce((s,c)=>s+c.net_amount, 0).toFixed(2))) {
        return { ...q, status: 'Converted to Bill' as const };
      }
      return q;
    });
    setQuotations(updatedQ);
    updateStoreData(KEYS.QUOTATIONS, updatedQ);
    window.dispatchEvent(new CustomEvent('mediflow-data-update'));
  };

  // Convert Delivery Challan (Shipped) to actual Tax Bill
  const handleConvertChallan = (items: SalesItem[], customerName: string) => {
    setImportedItems(items);
    setImportedCustomerName(customerName);
    setImportedBillingType('GST'); // Defaults to compliant GST Tax invoice
    setActiveTab('Workspace');

    // Update Challan to invoiced
    const updatedCh = challans.map(ch => {
      if (ch.customer_name === customerName && ch.net_amount === parseFloat(items.reduce((s,c)=>s+c.net_amount,0).toFixed(2))) {
        return { ...ch, status: 'Invoiced' as const };
      }
      return ch;
    });
    setChallans(updatedCh);
    updateStoreData(KEYS.CHALLANS, updatedCh);
    window.dispatchEvent(new CustomEvent('mediflow-data-update'));
  };

  // Log Product Returns (Credit Note issuing)
  const handleAddReturn = (
    newReturn: SalesReturn, 
    newCreditNote: CreditNote | null, 
    updatedBatches: InventoryBatch[], 
    updatedMeds: Medicine[], 
    updatedCustomers: Customer[]
  ) => {
    const updatedRet = [newReturn, ...returns];
    setReturns(updatedRet);
    updateStoreData(KEYS.RETURNS, updatedRet);

    if (newCreditNote) {
      const updatedNotes = [newCreditNote, ...creditNotes];
      setCreditNotes(updatedNotes);
      updateStoreData(KEYS.CREDIT_NOTES, updatedNotes);
    }

    setBatches(updatedBatches);
    updateStoreData(KEYS.BATCHES, updatedBatches);
    setMedicines(updatedMeds);
    updateStoreData(KEYS.ITEMS, updatedMeds);
    setCustomers(updatedCustomers);
    updateStoreData(KEYS.CUSTOMERS, updatedCustomers);

    // Reverse accounts ledger (Decrease Sundry debtors Cr or Cash balance debit depending on refund mode)
    const updatedAccs = accounts.map(acc => {
      if (acc.ledger === 'Sales Return Account' || acc.ledger === 'Sales Account') {
        return { ...acc, balance: Number((acc.balance - newReturn.refund_amount).toFixed(2)) };
      }
      if (newReturn.refund_mode === 'Cash Refund' && acc.ledger === 'Cash Account') {
        return { ...acc, balance: Number((acc.balance - newReturn.refund_amount).toFixed(2)) };
      }
      if (newReturn.refund_mode === 'Credit Note Issued' && acc.ledger === 'Sundry Debtors') {
        return { ...acc, balance: Number((acc.balance - newReturn.refund_amount).toFixed(2)) };
      }
      return acc;
    });
    setAccounts(updatedAccs);
    updateStoreData(KEYS.ACCOUNTS, updatedAccs);

    window.dispatchEvent(new CustomEvent('mediflow-data-update'));
  };

  // Draft Quotation adding
  const handleAddQuotation = (newQuote: Quotation) => {
    const updated = [newQuote, ...quotations];
    setQuotations(updated);
    updateStoreData(KEYS.QUOTATIONS, updated);
    window.dispatchEvent(new CustomEvent('mediflow-data-update'));
  };

  // Delivery Challan dispatch
  const handleAddChallan = (newChallan: DeliveryChallan) => {
    const updated = [newChallan, ...challans];
    setChallans(updated);
    updateStoreData(KEYS.CHALLANS, updated);
    window.dispatchEvent(new CustomEvent('mediflow-data-update'));
  };

  // Cancel/Void invoice bill
  const handleCancelInvoice = (billNo: string) => {
    const updated = salesBills.map(b => {
      if (b.bill_no === billNo) {
        return { ...b, status: 'CANCELLED' as const };
      }
      return b;
    });
    setSalesBills(updated);
    updateStoreData(KEYS.SALES, updated);
    window.dispatchEvent(new CustomEvent('mediflow-data-update'));
    showToast(`Invoice ${billNo} has been marked as CANCELLED!`);
  };

  // --- STATS ANALYTICS CORES ---
  const billingStats = useMemo(() => {
    // Total gross sales value today (excluding cancelled)
    const totalSalesVol = salesBills
      .filter(b => b.status !== 'CANCELLED')
      .reduce((sum, b) => sum + b.net_amount, 0);

    // Dynamic credit risk assessment
    const activeCreditDebt = customers.reduce((sum, c) => sum + c.outstanding, 0);

    // Estimations portfolio scope
    const openQuotesVolume = quotations
      .filter(q => q.status === 'Active')
      .reduce((sum, q) => sum + q.net_amount, 0);

    // Outward dispatches pending site receipts
    const pendingChallans = challans.filter(c => c.status === 'Shipped').length;

    return {
      totalSalesVol,
      activeCreditDebt,
      openQuotesVolume,
      pendingChallans
    };
  }, [salesBills, customers, quotations, challans]);

  // Invoice Ledger column filter search
  const filteredBills = useMemo(() => {
    const q = (invoiceSearch || '').trim().toLowerCase();
    return salesBills.filter(b => {
      if (!b) return false;
      if (!q) return true;
      const billNo = String(b.bill_no || '').toLowerCase();
      const custName = String(b.customer_name || '').toLowerCase();
      const billType = String(b.billing_type || '').toLowerCase();
      const payMode = String(b.payment_mode || '').toLowerCase();
      const docName = String(b.doctor_name || '').toLowerCase();
      return (
        billNo.includes(q) ||
        custName.includes(q) ||
        billType.includes(q) ||
        payMode.includes(q) ||
        docName.includes(q)
      );
    });
  }, [salesBills, invoiceSearch]);

  return (
    <div id="sales-module-root" className="min-h-screen bg-slate-950 text-slate-100 p-6 space-y-6">
      
      {/* HEADER SECTION WITH TITLE */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <ShoppingCart className="w-5 h-5 text-teal-400" /> Sales & Billing Module
          </h2>
        </div>

        {/* REFRESH SEED TRIGGERS */}
        <div className="flex items-center gap-1 bg-white/5 border border-white/10 p-1 rounded-lg text-xs font-semibold text-slate-400">
          <button
            onClick={() => {
              localStorage.removeItem('mediflow_sales_bills');
              localStorage.removeItem('mediflow_quotations');
              localStorage.removeItem('mediflow_delivery_challans');
              localStorage.removeItem('mediflow_sales_returns');
              localStorage.removeItem('mediflow_credit_notes');
              window.location.reload();
            }}
            className="px-3 py-1 hover:text-white hover:bg-white/10 rounded flex items-center gap-1 transition-all"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Re-sync Mock DB Seed
          </button>
        </div>
      </div>

      {/* DYNAMIC PERFORMANCE INSIGHTS STATS GRID */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        
        <div className="bg-slate-900 border border-white/10 rounded-xl p-4 flex items-center gap-4 hover:border-teal-500/30 transition-all">
          <div className="p-3 bg-teal-500/10 text-teal-400 rounded-lg">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Gross Sales Volume</p>
            <p className="text-lg font-black font-mono text-white mt-0.5">₹{billingStats.totalSalesVol.toLocaleString('en-IN')}</p>
            <p className="text-[10px] text-emerald-400 mt-0.5">● Real-time synced</p>
          </div>
        </div>

        <div className="bg-slate-900 border border-white/10 rounded-xl p-4 flex items-center gap-4 hover:border-rose-500/30 transition-all">
          <div className="p-3 bg-rose-500/10 text-rose-400 rounded-lg">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Corporate Credit Outstanding</p>
            <p className="text-lg font-black font-mono text-white mt-0.5">₹{billingStats.activeCreditDebt.toLocaleString('en-IN')}</p>
            <p className="text-[10px] text-rose-400 mt-0.5">Subject to limits</p>
          </div>
        </div>

        <div className="bg-slate-900 border border-white/10 rounded-xl p-4 flex items-center gap-4 hover:border-amber-500/30 transition-all">
          <div className="p-3 bg-amber-500/10 text-amber-400 rounded-lg">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Quotation Portfolio Pipeline</p>
            <p className="text-lg font-black font-mono text-white mt-0.5">₹{billingStats.openQuotesVolume.toLocaleString('en-IN')}</p>
            <p className="text-[10px] text-slate-400 mt-0.5">Convertible to invoices</p>
          </div>
        </div>

        <div className="bg-slate-900 border border-white/10 rounded-xl p-4 flex items-center gap-4 hover:border-orange-500/30 transition-all">
          <div className="p-3 bg-orange-500/10 text-orange-400 rounded-lg">
            <Truck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Transit Cargo Challans</p>
            <p className="text-lg font-black font-mono text-white mt-0.5">{billingStats.pendingChallans} Shipped</p>
            <p className="text-[10px] text-orange-400 mt-0.5">Awaiting site receipt</p>
          </div>
        </div>

      </div>

      {/* TOAST NOTIFIER BANNER */}
      {toastMessage && (
        <div className="bg-teal-500/15 border border-teal-500/30 p-3 rounded-lg text-teal-300 text-xs flex items-center gap-2 animate-pulse">
          <CheckCircle2 className="w-4.5 h-4.5 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* MASTER TAB BAR WORKSPACE CONTROL */}
      <div className="flex border-b border-white/10">
        {(['Workspace', 'Invoice Ledger', 'Returns', 'Estimates & Challans'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-5 py-3 text-xs font-bold transition-all relative ${
              activeTab === tab ? 'text-teal-400 border-b-2 border-teal-500' : 'text-slate-400 hover:text-white'
            }`}
          >
            {tab === 'Workspace' && 'Retail/Bulk POS Billing Workspace'}
            {tab === 'Invoice Ledger' && 'Invoices Registry & Ledger'}
            {tab === 'Returns' && 'Product Returns & Credit Notes'}
            {tab === 'Estimates & Challans' && 'Quotations & Freight Challans'}
          </button>
        ))}
      </div>

      {/* SWITCH SUB SCREENS MODULE CONTENT */}
      <div>
        {activeTab === 'Workspace' && (
          <BillingWorkspace
            medicines={medicines}
            customers={customers}
            batches={batches}
            onAddBill={handleAddBill}
            showToast={showToast}
            importedItems={importedItems}
            onClearImported={() => setImportedItems(undefined)}
            defaultBillingType={importedBillingType}
            defaultCustomerName={importedCustomerName}
          />
        )}

        {activeTab === 'Invoice Ledger' && (
          
          // --- HISTORIC SALES BILLS LEDGER GRIDS ---
          <div className="bg-white/5 border border-white/10 rounded-xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div>
                <h3 className="text-xs font-bold text-white uppercase tracking-wider">Historical Invoice Logbook</h3>
              </div>
              <div className="relative w-full sm:w-64">
                <input
                  type="text"
                  placeholder="Invoice #, client, billing type, mode..."
                  value={invoiceSearch}
                  onChange={(e) => setInvoiceSearch(e.target.value)}
                  className="w-full bg-black/45 border border-white/10 pl-8 p-2 rounded-lg text-xs text-white focus:outline-none"
                />
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-3" />
              </div>
            </div>

            <div className="border border-white/5 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs whitespace-nowrap">
                  <thead className="bg-black/35 text-[10px] text-slate-400 font-mono border-b border-white/10 uppercase font-semibold">
                    <tr>
                      <th className="px-4 py-3">Invoiced Bill #</th>
                      <th className="px-4 py-3">Date / Time</th>
                      <th className="px-4 py-3">Target Client</th>
                      <th className="px-4 py-3">Billing System</th>
                      <th className="px-4 py-3 text-right">Medicines (Sub)</th>
                      <th className="px-4 py-3 text-right">Net Value Charged</th>
                      <th className="px-4 py-3">Settled Mode</th>
                      <th className="px-4 py-3">Receipt status</th>
                      <th className="px-4 py-3 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {filteredBills.map((b, i) => (
                      <tr key={b.bill_no ? `${b.bill_no}-${i}` : `bill-${i}`} className={`hover:bg-white/5 transition-all ${b.status === 'CANCELLED' ? 'opacity-40 line-through' : ''}`}>
                        <td className="px-4 py-3 font-mono font-bold text-teal-400 text-[11px]">{b.bill_no || 'N/A'}</td>
                        <td className="px-4 py-3 font-mono text-[10px] text-slate-400">
                          <div>{b.date || ''}</div>
                          <div className="text-[9px] opacity-75">{b.time || ''}</div>
                        </td>
                        <td className="px-4 py-3 font-semibold text-white">
                          <div>{b.customer_name || 'Walk-in Customer'}</div>
                          {b.customer_phone && <span className="text-[9px] text-slate-400 font-mono font-normal block">Ph: {b.customer_phone}</span>}
                        </td>
                        <td className="px-4 py-3 text-slate-300 font-semibold">{b.billing_type || 'Retail'} Rate</td>
                        <td className="px-4 py-3 text-right text-[11px] text-slate-400 leading-tight">
                          {(b.items || []).map((it, idx) => (
                            <span key={idx} className="block font-medium">
                              {it.item_name} ×{it.qty} (₹{it.unit_price})
                            </span>
                          ))}
                        </td>
                        <td className="px-4 py-3 text-right font-bold text-white font-mono">₹{Number(b.net_amount || b.amount || 0).toFixed(2)}</td>
                        <td className="px-4 py-3 font-mono font-bold text-[10px] text-teal-300">{b.payment_mode || 'Cash'}</td>
                        <td className="px-4 py-3 text-xs">
                          <span className={`px-2 py-0.5 rounded text-[9px] font-bold tracking-tight uppercase ${
                            b.status === 'PAID' ? 'bg-emerald-500/10 text-emerald-400' : b.status === 'CREDIT' ? 'bg-indigo-500/10 text-indigo-400' : 'bg-rose-500/10 text-rose-400'
                          }`}>
                            {b.status || 'PAID'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          {b.status !== 'CANCELLED' && (
                            <button
                              title="Void Invoice"
                              onClick={() => handleCancelInvoice(b.bill_no)}
                              className="px-2 py-1 bg-rose-500/10 hover:bg-rose-600 text-rose-400 hover:text-white rounded text-[10px] font-bold transition-all"
                            >
                              Void Item
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                    {filteredBills.length === 0 && (
                      <tr>
                        <td colSpan={9} className="text-center p-8 text-slate-500 italic">
                          No matching invoices registered in archive logs.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'Returns' && (
          <SalesReturnView
            medicines={medicines}
            customers={customers}
            batches={batches}
            salesBills={salesBills}
            returns={returns}
            creditNotes={creditNotes}
            onAddReturn={handleAddReturn}
            showToast={showToast}
          />
        )}

        {activeTab === 'Estimates & Challans' && (
          <QuotationChallanView
            medicines={medicines}
            customers={customers}
            batches={batches}
            quotations={quotations}
            challans={challans}
            onAddQuotation={handleAddQuotation}
            onAddChallan={handleAddChallan}
            onConvertQuotationToBill={handleConvertQuotation}
            onConvertChallanToBill={handleConvertChallan}
            showToast={showToast}
          />
        )}
      </div>

    </div>
  );
}
