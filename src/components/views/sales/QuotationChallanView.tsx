import React, { useState, useMemo } from 'react';
import { 
  FileText, 
  Truck, 
  Plus, 
  Trash2, 
  CheckCircle2, 
  Calendar, 
  ShoppingCart, 
  ArrowRight, 
  Receipt, 
  User, 
  MapPin, 
  ArrowUpRight 
} from 'lucide-react';
import { Medicine, Customer, InventoryBatch, SalesItem, Quotation, DeliveryChallan } from './salesTypes';

interface QuotationChallanProps {
  medicines: Medicine[];
  customers: Customer[];
  batches: InventoryBatch[];
  quotations: Quotation[];
  challans: DeliveryChallan[];
  onAddQuotation: (newQuote: Quotation) => void;
  onAddChallan: (newChallan: DeliveryChallan) => void;
  onConvertQuotationToBill: (items: SalesItem[], customerName: string) => void;
  onConvertChallanToBill: (items: SalesItem[], customerName: string) => void;
  showToast: (msg: string) => void;
}

export function QuotationChallanView({
  medicines,
  customers,
  batches,
  quotations,
  challans,
  onAddQuotation,
  onAddChallan,
  onConvertQuotationToBill,
  onConvertChallanToBill,
  showToast
}: QuotationChallanProps) {
  // --- SUB TAB CONTROL LOCAL ---
  const [activeTab, setActiveTab] = useState<'Quotations' | 'Delivery Challans'>('Quotations');

  // --- 1. QUOTATION WORKSPACE FORM STATES ---
  const [qCustomer, setQCustomer] = useState<string>('');
  const [qCustomerPhone, setQCustomerPhone] = useState<string>('');
  const [qRemarks, setQRemarks] = useState<string>('');
  const [qDaysValidity, setQDaysValidity] = useState<number>(30);
  
  // Quotation items
  const [qCart, setQCart] = useState<SalesItem[]>([]);
  
  // Row addon
  const [qAddonItem, setQAddonItem] = useState<string>('');
  const [qAddonQty, setQAddonQty] = useState<number>(1);
  const [qAddonPrice, setQAddonPrice] = useState<number>(0);

  // --- 2. DELIVERY CHALLAN FORM STATES ---
  const [dcCustomer, setDcCustomer] = useState<string>('');
  const [dcCustomerPhone, setDcCustomerPhone] = useState<string>('');
  const [dcShippingAddress, setDcShippingAddress] = useState<string>('Main Hospital Pharmacy Block');
  const [dcTransportMode, setDcTransportMode] = useState<string>('Road Freight Express');
  const [dcVehicleNo, setDcVehicleNo] = useState<string>('MH-02-CD-4592');
  const [dcRemarks, setDcRemarks] = useState<string>('');

  // Challan items
  const [dcCart, setDcCart] = useState<SalesItem[]>([]);
  
  // Row addon
  const [dcAddonItem, setDcAddonItem] = useState<string>('');
  const [dcAddonBatch, setDcAddonBatch] = useState<string>('');
  const [dcAddonQty, setDcAddonQty] = useState<number>(1);

  // --- QUOTATION ITEM LOGIC ---
  const handleQItemSelect = (itemCode: string) => {
    setQAddonItem(itemCode);
    const med = medicines.find(m => m.item_code === itemCode);
    if (med) setQAddonPrice(med.mrp);
  };

  const handleAddQRow = () => {
    if (!qAddonItem) return;
    const med = medicines.find(m => m.item_code === qAddonItem);
    if (!med) return;

    const lineVal = qAddonQty * qAddonPrice;
    const gstRate = 12; // default
    const cgst_amount = lineVal * (gstRate / 2 / 100);
    const sgst_amount = lineVal * (gstRate / 2 / 100);

    const newItem: SalesItem = {
      item_code: qAddonItem,
      item_name: med.item_name,
      batch_no: 'QUOTE_ESTIMATE',
      qty: qAddonQty,
      mrp: med.mrp,
      unit_price: qAddonPrice,
      cgst_pct: gstRate / 2,
      sgst_pct: gstRate / 2,
      igst_pct: 0,
      discount_pct: 0,
      discount_amt: 0,
      taxable_value: lineVal,
      cgst_amount,
      sgst_amount,
      igst_amount: 0,
      net_amount: lineVal + cgst_amount + sgst_amount
    };

    setQCart(prev => [...prev, newItem]);
    showToast(`Added ${med.item_name} to quotation estimate.`);
    setQAddonQty(1);
  };

  const handleRemoveQRow = (idx: number) => {
    setQCart(prev => prev.filter((_, i) => i !== idx));
  };

  const qTotals = useMemo(() => {
    let subtotal = 0;
    let tax_total = 0;
    qCart.forEach(item => {
      subtotal += item.taxable_value;
      tax_total += item.cgst_amount + item.sgst_amount;
    });
    return {
      subtotal,
      tax_total,
      net_amount: subtotal + tax_total
    };
  }, [qCart]);

  const handleSubmitQuotation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!qCustomer) {
      showToast('Error: Please indicate a target customer for the quotation.');
      return;
    }
    if (qCart.length === 0) {
      showToast('Error: Estimate cart sheet cannot be bare.');
      return;
    }

    const nextQuoteNo = 'QT-' + Math.floor(10000 + Math.random() * 90000);
    const expDate = new Date();
    expDate.setDate(expDate.getDate() + qDaysValidity);

    const quoteDoc: Quotation = {
      quote_no: nextQuoteNo,
      date: new Date().toISOString().split('T')[0],
      expiry_date: expDate.toISOString().split('T')[0],
      customer_name: qCustomer,
      customer_phone: qCustomerPhone || 'N/A',
      items: [...qCart],
      subtotal: Number(qTotals.subtotal.toFixed(2)),
      tax_total: Number(qTotals.tax_total.toFixed(2)),
      net_amount: Number(qTotals.net_amount.toFixed(2)),
      status: 'Active',
      remarks: qRemarks || 'Pharmaceutic estimate scheme'
    };

    onAddQuotation(quoteDoc);
    showToast(`SUCCESS: Quotation ${nextQuoteNo} generated for ${qCustomer}.`);
    
    // Clear
    setQCart([]);
    setQRemarks('');
    setQCustomerPhone('');
  };

  // --- CHALLAN ITEM LOGIC ---
  const handleDcItemSelect = (itemCode: string) => {
    setDcAddonItem(itemCode);
    // Bind first matching batch
    const bt = batches.find(b => b.item_code === itemCode && b.qty > 0);
    if (bt) {
      setDcAddonBatch(bt.batch_no);
    } else {
      setDcAddonBatch('');
    }
  };

  const handleAddDcRow = () => {
    if (!dcAddonItem) return;
    const med = medicines.find(m => m.item_code === dcAddonItem);
    if (!med) return;

    const bt = batches.find(b => b.batch_no === dcAddonBatch && b.item_code === dcAddonItem);
    const price = bt ? bt.mrp : med.mrp;
    const itemVal = dcAddonQty * price;

    const newItem: SalesItem = {
      item_code: dcAddonItem,
      item_name: med.item_name,
      batch_no: dcAddonBatch || 'CHALLAN_DISPATCH',
      qty: dcAddonQty,
      mrp: med.mrp,
      unit_price: price,
      cgst_pct: 6,
      sgst_pct: 6,
      igst_pct: 0,
      discount_pct: 0,
      discount_amt: 0,
      taxable_value: itemVal,
      cgst_amount: itemVal * 0.06,
      sgst_amount: itemVal * 0.06,
      igst_amount: 0,
      net_amount: itemVal * 1.12
    };

    setDcCart(prev => [...prev, newItem]);
    showToast(`Added ${med.item_name} (Batch: ${dcAddonBatch || 'Direct'}) to dispatch list.`);
    setDcAddonQty(1);
  };

  const handleRemoveDcRow = (idx: number) => {
    setDcCart(prev => prev.filter((_, i) => i !== idx));
  };

  const dcTotals = useMemo(() => {
    return dcCart.reduce((acc, curr) => acc + curr.net_amount, 0);
  }, [dcCart]);

  const handleSubmitChallan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dcCustomer) {
      showToast('Error: Please choose dispatch destination.');
      return;
    }
    if (dcCart.length === 0) {
      showToast('Error: Shipment row ledger is empty.');
      return;
    }

    const nextDcNo = 'DC-' + Math.floor(10000 + Math.random() * 90000);
    const challanDoc: DeliveryChallan = {
      dc_no: nextDcNo,
      date: new Date().toISOString().split('T')[0],
      customer_name: dcCustomer,
      customer_phone: dcCustomerPhone || 'N/A',
      shipping_address: dcShippingAddress,
      items: [...dcCart],
      transport_mode: dcTransportMode,
      vehicle_no: dcVehicleNo,
      net_amount: Number(dcTotals.toFixed(2)),
      remarks: dcRemarks || 'Truck shipment dispatch',
      status: 'Shipped'
    };

    onAddChallan(challanDoc);
    showToast(`SUCCESS: Delivery Challan ${nextDcNo} published to freight system!`);

    // Clear
    setDcCart([]);
    setDcRemarks('');
    setDcCustomerPhone('');
  };


  return (
    <div className="space-y-6">

      {/* SEGMENT TOGGLE BUTTONS */}
      <div className="flex bg-white/5 border border-white/10 p-1 rounded-xl w-72">
        <button
          onClick={() => setActiveTab('Quotations')}
          className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
            activeTab === 'Quotations' ? 'bg-teal-500 text-slate-900' : 'text-slate-400 hover:text-white'
          }`}
        >
          <FileText className="w-4 h-4" /> Quotation Builder
        </button>
        <button
          onClick={() => setActiveTab('Delivery Challans')}
          className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
            activeTab === 'Delivery Challans' ? 'bg-teal-500 text-slate-900' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Truck className="w-4 h-4" /> Transit Challans
        </button>
      </div>

      {activeTab === 'Quotations' ? (
        
        // --- QUOTATIONS SUB-SCREEN ---
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          
          {/* QUOTE CREATOR */}
          <form onSubmit={handleSubmitQuotation} className="xl:col-span-5 bg-white/5 border border-white/10 rounded-xl p-5 space-y-4">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1">
              Ref Draft Quotation Estimator
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Target Customer</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Apollo Pharmacy Corp"
                  value={qCustomer}
                  onChange={(e) => setQCustomer(e.target.value)}
                  className="w-full bg-black/45 border border-white/10 p-2 text-xs rounded-lg text-white font-semibold focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Customer Phone</label>
                <input
                  type="text"
                  placeholder="+91 XXXXX XXXXX"
                  value={qCustomerPhone}
                  onChange={(e) => setQCustomerPhone(e.target.value)}
                  className="w-full bg-black/45 border border-white/10 p-2 text-xs rounded-lg text-white font-mono focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Quote Validity (Days)</label>
                <select
                  value={qDaysValidity}
                  onChange={(e) => setQDaysValidity(parseInt(e.target.value, 10))}
                  className="w-full bg-black/45 border border-white/10 p-2 text-xs rounded-lg text-white"
                >
                  <option value={7}>7 Days</option>
                  <option value={15}>15 Days</option>
                  <option value={30}>30 Days</option>
                  <option value={90}>3 Months</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">General estimate context</label>
                <input
                  type="text"
                  placeholder="Corporate bidding context"
                  value={qRemarks}
                  onChange={(e) => setQRemarks(e.target.value)}
                  className="w-full bg-black/45 border border-white/10 p-2 text-xs rounded-lg text-white focus:outline-none"
                />
              </div>
            </div>

            {/* QUICK LINE CARDS ADDER */}
            <div className="bg-black/40 p-4 border border-white/5 rounded-xl space-y-3">
              <p className="text-[10px] font-bold text-teal-400 uppercase tracking-widest">Pricing Item Worksheet</p>
              
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div className="sm:col-span-2">
                  <label className="block text-[10px] text-slate-400 mb-1">Select Medicine</label>
                  <select
                    value={qAddonItem}
                    onChange={(e) => handleQItemSelect(e.target.value)}
                    className="w-full bg-slate-900 border border-white/10 p-2 text-xs rounded text-white"
                  >
                    <option value="">-- Choose drug --</option>
                    {medicines.map(m => (
                      <option key={m.item_code} value={m.item_code}>{m.item_name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">MRP/Unit Quote</label>
                  <input
                    type="number"
                    value={qAddonPrice}
                    onChange={(e) => setQAddonPrice(parseFloat(e.target.value) || 0)}
                    className="w-full bg-slate-900 border border-white/10 p-2 text-xs rounded text-white font-mono font-bold"
                  />
                </div>
              </div>

              <div className="flex justify-between items-end gap-3">
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Quantity</label>
                  <input
                    type="number"
                    min="1"
                    value={qAddonQty}
                    onChange={(e) => setQAddonQty(parseInt(e.target.value, 10))}
                    className="bg-slate-900 border border-white/10 p-1.5 w-24 text-xs rounded text-white"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleAddQRow}
                  className="px-3 py-1.5 bg-teal-600/20 hover:bg-teal-600 text-teal-400 hover:text-white rounded text-[11px] font-bold transition-all flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Stage Item
                </button>
              </div>
            </div>

            {/* QUOTE WORKSHEET GRID */}
            <div className="border border-white/5 rounded-xl overflow-hidden max-h-40 overflow-y-auto">
              <table className="w-full text-left text-[11px]">
                <thead className="bg-black/35 font-mono text-[9px] text-slate-400 border-b border-white/10">
                  <tr>
                    <th className="px-3 py-2">Item</th>
                    <th className="px-3 py-2 text-right">Qty</th>
                    <th className="px-3 py-2 text-right">Price</th>
                    <th className="px-3 py-2 text-right font-bold">Total</th>
                    <th className="px-3 py-2 text-center">Rmv</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {qCart.map((row, idx) => (
                    <tr key={idx}>
                      <td className="px-3 py-1.5 text-white font-semibold">{row.item_name}</td>
                      <td className="px-3 py-1.5 text-right font-mono">{row.qty}</td>
                      <td className="px-3 py-1.5 text-right font-mono">₹{row.unit_price}</td>
                      <td className="px-3 py-1.5 text-right font-mono font-bold">₹{row.net_amount.toFixed(2)}</td>
                      <td className="px-3 py-1.5 text-center">
                        <button type="button" onClick={() => handleRemoveQRow(idx)} className="text-rose-400">
                          <Trash2 className="w-3" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {qCart.length === 0 && (
                    <tr>
                      <td colSpan={5} className="text-center p-4 text-slate-500 italic">Cart lists are bare.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex justify-between items-center bg-black/45 p-3 rounded-lg border border-white/5 text-xs text-slate-400">
              <span>Net Value: <strong className="text-white">₹{qTotals.net_amount.toFixed(2)}</strong></span>
              <span>Incl. 12% GST</span>
            </div>

            <button
              type="submit"
              className="w-full bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold py-2 rounded-xl text-xs transition-all shadow-md"
            >
              Compile & Save Draft Quotation
            </button>
          </form>

          {/* QUOTE LOG LISTING */}
          <div className="xl:col-span-7 bg-white/5 border border-white/10 rounded-xl p-5 space-y-4">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">Active Quotation Ledger</h3>

            <div className="border border-white/5 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs whitespace-nowrap">
                  <thead className="bg-black/35 text-[10px] text-slate-400 font-mono border-b border-white/10 uppercase">
                    <tr>
                      <th className="px-4 py-2">Quotation No</th>
                      <th className="px-4 py-2">Customer Name</th>
                      <th className="px-4 py-2">Generate Date</th>
                      <th className="px-4 py-2 text-right">Est. amount</th>
                      <th className="px-4 py-2">Expires</th>
                      <th className="px-4 py-2 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {quotations.map((q, id) => (
                      <tr key={id} className="hover:bg-white/5">
                        <td className="px-4 py-3 font-mono font-bold text-teal-400">{q.quote_no}</td>
                        <td className="px-4 py-3 font-semibold text-white">{q.customer_name}</td>
                        <td className="px-4 py-3 font-mono text-[10px] text-slate-400">{q.date}</td>
                        <td className="px-4 py-3 text-right font-bold text-white">₹{q.net_amount.toFixed(2)}</td>
                        <td className="px-4 py-3 font-mono text-[10px] text-rose-400">{q.expiry_date}</td>
                        <td className="px-4 py-3 text-center">
                          {q.status === 'Active' ? (
                            <button
                              onClick={() => onConvertQuotationToBill(q.items, q.customer_name)}
                              className="px-2 py-1 bg-teal-600/35 hover:bg-teal-600 text-teal-200 hover:text-white text-[10px] rounded font-bold transition-all flex items-center justify-center gap-1.5 mx-auto"
                            >
                              Convert to Bill <ArrowRight className="w-3 h-3" />
                            </button>
                          ) : (
                            <span className="text-[10px] text-slate-500 bg-white/5 px-2 py-0.5 rounded">
                              {q.status}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                    {quotations.length === 0 && (
                      <tr>
                        <td colSpan={6} className="text-center p-8 text-slate-500 italic">No Quotations submitted in database.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

        </div>
      ) : (
        
        // --- DELIVERY CHALLANS SUB-SCREEN ---
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          
          {/* DISPATCH CONSOLE */}
          <form onSubmit={handleSubmitChallan} className="xl:col-span-5 bg-white/5 border border-white/10 rounded-xl p-5 space-y-4">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
              <Truck className="w-4 h-4 text-orange-400" /> Dispatch Delivery Challan (Cargo)
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Destination Clinic/Cust</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Apex Biotech Lab"
                  value={dcCustomer}
                  onChange={(e) => setDcCustomer(e.target.value)}
                  className="w-full bg-black/45 border border-white/10 p-2 text-xs rounded-lg text-white font-semibold focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Customer Phone</label>
                <input
                  type="text"
                  placeholder="+91 XXXXX XXXXX"
                  value={dcCustomerPhone}
                  onChange={(e) => setDcCustomerPhone(e.target.value)}
                  className="w-full bg-black/45 border border-white/10 p-2 text-xs rounded-lg text-white font-mono focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Physical Shipping Destination Address</label>
              <textarea
                rows={2}
                value={dcShippingAddress}
                onChange={(e) => setDcShippingAddress(e.target.value)}
                className="w-full bg-black/45 border border-white/10 p-2 text-xs rounded-lg text-white focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Transit Cargo Mode</label>
                <input
                  type="text"
                  value={dcTransportMode}
                  onChange={(e) => setDcTransportMode(e.target.value)}
                  className="w-full bg-black/45 border border-white/10 p-2 text-xs rounded-lg text-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Freight Vehicle Registration</label>
                <input
                  type="text"
                  value={dcVehicleNo}
                  onChange={(e) => setDcVehicleNo(e.target.value)}
                  className="w-full bg-black/45 border border-white/10 p-2 text-xs rounded-lg text-white focus:outline-none font-mono"
                />
              </div>
            </div>

            {/* ADD CHALLAN ROW SECTION */}
            <div className="bg-black/40 p-4 border border-white/5 rounded-xl space-y-3">
              <p className="text-[10px] font-bold text-orange-400 uppercase tracking-widest">Cargo Dispatch Row</p>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Select Dispatch Item</label>
                  <select
                    value={dcAddonItem}
                    onChange={(e) => handleDcItemSelect(e.target.value)}
                    className="w-full bg-slate-900 border border-white/10 p-2 text-xs rounded text-white"
                  >
                    <option value="">-- Choose drug --</option>
                    {medicines.map(m => (
                      <option key={m.item_code} value={m.item_code}>{m.item_name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Assigned Stock Batch</label>
                  <input
                    type="text"
                    value={dcAddonBatch}
                    onChange={(e) => setDcAddonBatch(e.target.value.toUpperCase())}
                    className="w-full bg-slate-900 border border-white/10 p-2 text-xs rounded text-white font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-between items-end">
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Shipped Quantity</label>
                  <input
                    type="number"
                    min="1"
                    value={dcAddonQty}
                    onChange={(e) => setDcAddonQty(parseInt(e.target.value, 10))}
                    className="bg-slate-900 border border-white/10 p-2 w-28 text-xs rounded text-white"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleAddDcRow}
                  className="px-3.5 py-1.5 bg-orange-600/20 hover:bg-orange-600 text-orange-400 hover:text-white rounded text-[11px] font-bold transition-all flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Pack Parcel
                </button>
              </div>
            </div>

            {/* CARGO DISPATCH LIST */}
            <div className="border border-white/5 rounded-xl overflow-hidden max-h-40 overflow-y-auto">
              <table className="w-full text-left text-[11px]">
                <thead className="bg-black/35 font-mono text-[9px] text-slate-400 border-b border-white/10">
                  <tr>
                    <th className="px-3 py-2">Cargo Medicine</th>
                    <th className="px-3 py-2">Assigned Batch</th>
                    <th className="px-3 py-2 text-right">Pack Qty</th>
                    <th className="px-3 py-2 text-center">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {dcCart.map((row, idx) => (
                    <tr key={idx}>
                      <td className="px-3 py-1.5 text-white font-semibold">{row.item_name}</td>
                      <td className="px-3 py-1.5 font-mono text-amber-400 text-[10px]">{row.batch_no}</td>
                      <td className="px-3 py-1.5 text-right font-mono font-medium">{row.qty}</td>
                      <td className="px-3 py-1.5 text-center">
                        <button type="button" onClick={() => handleRemoveDcRow(idx)} className="text-rose-400">
                          <Trash2 className="w-3" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {dcCart.length === 0 && (
                    <tr>
                      <td colSpan={4} className="text-center p-4 text-slate-500 italic">Cargo box is currently empty.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <button
              type="submit"
              className="w-full bg-orange-600 hover:bg-orange-500 text-white font-bold py-2 rounded-xl text-xs transition-all shadow-md"
            >
              Issue Manifest & Dispatch Cargo
            </button>
          </form>

          {/* CHALLAN LEDGER LISTING */}
          <div className="xl:col-span-7 bg-white/5 border border-white/10 rounded-xl p-5 space-y-4">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">Shipped Challans Ledger</h3>

            <div className="border border-white/5 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs whitespace-nowrap">
                  <thead className="bg-black/35 text-[10px] text-slate-400 font-mono border-b border-white/10 uppercase">
                    <tr>
                      <th className="px-4 py-2">Challan No</th>
                      <th className="px-4 py-2">Client name</th>
                      <th className="px-4 py-2">Freight vehicle</th>
                      <th className="px-4 py-2">Cargo items</th>
                      <th className="px-4 py-2">Status</th>
                      <th className="px-4 py-2 text-center">Process Bill</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {challans.map((ch, id) => (
                      <tr key={id} className="hover:bg-white/5">
                        <td className="px-4 py-3 font-mono font-bold text-orange-400">{ch.dc_no}</td>
                        <td className="px-4 py-3 font-semibold text-white">{ch.customer_name}</td>
                        <td className="px-4 py-3 font-mono text-[10px] text-slate-300">{ch.vehicle_no}</td>
                        <td className="px-4 py-3 text-slate-400 text-[10px] font-medium">
                          {ch.items.length} units ({ch.items.map(it => it.qty).reduce((s,c)=>s+c, 0)} packages)
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <span className={`px-2 py-0.5 rounded text-[9px] font-bold tracking-tight bg-orange-500/10 text-orange-400`}>
                            {ch.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          {ch.status === 'Shipped' ? (
                            <button
                              onClick={() => onConvertChallanToBill(ch.items, ch.customer_name)}
                              className="px-2 py-1 bg-gradient-to-r from-orange-600 to-amber-600 hover:brightness-110 text-white text-[10px] rounded font-bold transition-all flex items-center justify-center gap-1 mx-auto"
                            >
                              Generate Tax Bill <ArrowUpRight className="w-3 h-3" />
                            </button>
                          ) : (
                            <span className="text-[10px] text-slate-500 bg-white/5 px-2 py-0.5 rounded">
                              Invoiced
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                    {challans.length === 0 && (
                      <tr>
                        <td colSpan={6} className="text-center p-8 text-slate-500 italic">No cargo delivery challans registered.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

        </div>

      )}

    </div>
  );
}
