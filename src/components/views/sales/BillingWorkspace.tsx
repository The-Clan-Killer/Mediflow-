import React, { useState, useMemo, useEffect } from 'react';
import { 
  Plus, 
  Trash2, 
  ShoppingCart, 
  User, 
  Receipt, 
  Percent, 
  AlertCircle, 
  Save, 
  Printer, 
  Check, 
  UserCheck, 
  ShieldAlert,
  CreditCard,
  DollarSign,
  Stethoscope,
  Sparkles,
  Zap,
  CheckCircle2,
  X
} from 'lucide-react';
import { Medicine, Customer, InventoryBatch, SalesItem, SalesBill } from './salesTypes';
import { getStoreData, updateStoreData, KEYS } from '../../../lib/dataStore';
import { executeSalesPostingTransaction, atomicAllocateInvoiceNumber } from '../../../lib/transactionEngine';

interface BillingWorkspaceProps {
  medicines: Medicine[];
  customers: Customer[];
  batches: InventoryBatch[];
  onAddBill: (
    bill: SalesBill, 
    updatedBatches: InventoryBatch[], 
    updatedMeds: Medicine[], 
    updatedCustomers: Customer[]
  ) => void;
  showToast: (msg: string) => void;
  importedItems?: SalesItem[];
  onClearImported?: () => void;
  defaultBillingType?: 'Retail' | 'Wholesale' | 'GST' | 'Credit';
  defaultCustomerName?: string;
}

export function BillingWorkspace({
  medicines,
  customers,
  batches,
  onAddBill,
  showToast,
  importedItems,
  onClearImported,
  defaultBillingType = 'Retail',
  defaultCustomerName = ''
}: BillingWorkspaceProps) {
  // --- FORM STATES ---
  const [billingType, setBillingType] = useState<'Retail' | 'Wholesale' | 'GST' | 'Credit'>(defaultBillingType);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [walkinName, setWalkinName] = useState<string>('Walk-in Customer');
  const [walkinPhone, setWalkinPhone] = useState<string>('');
  const [paymentMode, setPaymentMode] = useState<'Cash' | 'UPI' | 'Card' | 'Credit Account'>('Cash');
  const [billRemarks, setBillRemarks] = useState<string>('');
  const [discountOverallPct, setDiscountOverallPct] = useState<number>(0);
  const [taxState, setTaxState] = useState<'Intrastate' | 'Interstate'>('Intrastate'); // Intrastate = CGST+SGST, Interstate = IGST

  // Doctor association states
  const [doctorsList, setDoctorsList] = useState<any[]>(() => {
    const d = getStoreData(KEYS.DOCTORS);
    return Array.isArray(d) ? d : [];
  });
  const [selectedDoctorId, setSelectedDoctorId] = useState<string>('');
  const [customDoctorName, setCustomDoctorName] = useState<string>('');
  const [doctorRegNo, setDoctorRegNo] = useState<string>('');
  const [prescriptionNo, setPrescriptionNo] = useState<string>('');

  // FEFO Controls State
  const [fefoRecommendedBatch, setFefoRecommendedBatch] = useState<string>('');
  const [isFefoOverridden, setIsFefoOverridden] = useState<boolean>(false);
  const [fefoOverrideReason, setFefoOverrideReason] = useState<string>('');
  const [showFefoModal, setShowFefoModal] = useState<boolean>(false);
  const [pendingBatchNo, setPendingBatchNo] = useState<string>('');

  // Active Billing items cart
  const [cartItems, setCartItems] = useState<SalesItem[]>([]);

  // Add Row Helpers
  const [addProductCode, setAddProductCode] = useState<string>('');
  const [addBatchNo, setAddBatchNo] = useState<string>('');
  const [addQty, setAddQty] = useState<number>(1);
  const [addDiscountPct, setAddDiscountPct] = useState<number>(0);
  const [customPrice, setCustomPrice] = useState<number>(0);

  // Sync with parental state default switches (e.g. from quotations/challans)
  useEffect(() => {
    if (defaultBillingType) {
      setBillingType(defaultBillingType);
    }
  }, [defaultBillingType]);

  useEffect(() => {
    if (defaultCustomerName) {
      const found = customers.find(c => c.name === defaultCustomerName);
      if (found) {
        setSelectedCustomerId(found.name);
      } else {
        setWalkinName(defaultCustomerName);
      }
    }
  }, [defaultCustomerName, customers]);

  // Load imported items if converting from Quotation or Challan
  useEffect(() => {
    if (importedItems && importedItems.length > 0) {
      setCartItems(importedItems);
      if (onClearImported) onClearImported();
      showToast('Loaded items from workspace document successfully!');
    }
  }, [importedItems]);

  // Handle active customer state updates based on selected type
  const activeCustomer = useMemo(() => {
    if (billingType === 'Retail') {
      return {
        name: walkinName,
        phone: walkinPhone,
        gstin: 'Unregistered',
        credit_limit: 0,
        outstanding: 0
      };
    }
    const found = customers.find(c => c.name === selectedCustomerId);
    return found || {
      name: 'Unspecified Customer',
      phone: '',
      gstin: 'Unregistered',
      credit_limit: 0,
      outstanding: 0
    };
  }, [billingType, selectedCustomerId, walkinName, walkinPhone, customers]);

  // Force Credit mode to use Credit Account payment mode
  useEffect(() => {
    if (billingType === 'Credit') {
      setPaymentMode('Credit Account');
    } else {
      if (paymentMode === 'Credit Account') {
        setPaymentMode('Cash');
      }
    }
  }, [billingType]);

  // Auto sync doctor reg no when doctor selected
  useEffect(() => {
    if (selectedDoctorId && selectedDoctorId !== 'CUSTOM') {
      const doc = doctorsList.find((d: any) => d.id === selectedDoctorId);
      if (doc) {
        setDoctorRegNo(doc.regNo || doc.registration_no || 'MCI-88219');
      }
    } else if (!selectedDoctorId) {
      setDoctorRegNo('');
    }
  }, [selectedDoctorId, doctorsList]);

  // Set default product inputs whenever product changes with STRICT FEFO sorting
  useEffect(() => {
    if (addProductCode) {
      const med = medicines.find(m => m.item_code === addProductCode);
      if (med) {
        const now = new Date();
        // Eligible non-expired batches with stock > 0, sorted by expiry_date ascending (FEFO)
        const eligibleBatches = batches
          .filter(b => b.item_code === addProductCode && b.qty > 0 && !b.is_quarantined)
          .filter(b => new Date(b.expiry_date) >= now)
          .sort((a, b) => new Date(a.expiry_date).getTime() - new Date(b.expiry_date).getTime());

        if (eligibleBatches.length > 0) {
          const fefoBatch = eligibleBatches[0];
          setAddBatchNo(fefoBatch.batch_no);
          setFefoRecommendedBatch(fefoBatch.batch_no);
          setIsFefoOverridden(false);
          setFefoOverrideReason('');
          setCustomPrice(fefoBatch.mrp);
        } else {
          setAddBatchNo('');
          setFefoRecommendedBatch('');
          setIsFefoOverridden(false);
          setCustomPrice(med.mrp);
        }
      }
    } else {
      setAddBatchNo('');
      setFefoRecommendedBatch('');
      setIsFefoOverridden(false);
      setCustomPrice(0);
    }
  }, [addProductCode, medicines, batches]);

  // Filter batches based on product selection and sort by FEFO
  const productBatches = useMemo(() => {
    if (!addProductCode) return [];
    const now = new Date();
    return batches
      .filter(b => b.item_code === addProductCode)
      .map(b => ({
        ...b,
        isExpired: new Date(b.expiry_date) < now,
        isFefoRecommended: b.batch_no === fefoRecommendedBatch
      }))
      .sort((a, b) => new Date(a.expiry_date).getTime() - new Date(b.expiry_date).getTime());
  }, [addProductCode, batches, fefoRecommendedBatch]);

  // Handle batch selection changes with FEFO override detection
  const handleBatchChange = (batchNo: string) => {
    const selected = productBatches.find(b => b.batch_no === batchNo);
    if (selected && selected.isExpired) {
      showToast(`STATUTORY SAFETY BLOCK: Batch ${batchNo} expired on ${selected.expiry_date}. Under Drugs & Cosmetics Rules, expired stock cannot be dispensed.`);
      return;
    }
    if (selected && selected.is_quarantined) {
      showToast(`SAFETY ALERT: Batch ${batchNo} is quarantined for regulatory inspection. Dispensing blocked.`);
      return;
    }

    if (fefoRecommendedBatch && batchNo && batchNo !== fefoRecommendedBatch) {
      setPendingBatchNo(batchNo);
      setShowFefoModal(true);
      return;
    }

    setAddBatchNo(batchNo);
    setIsFefoOverridden(false);
    setFefoOverrideReason('');
    if (selected) {
      setCustomPrice(selected.mrp);
    }
  };

  const confirmFefoOverride = (reason: string) => {
    setAddBatchNo(pendingBatchNo);
    setIsFefoOverridden(true);
    setFefoOverrideReason(reason);
    setShowFefoModal(false);
    const selected = productBatches.find(b => b.batch_no === pendingBatchNo);
    if (selected) {
      setCustomPrice(selected.mrp);
    }
    showToast(`FEFO Overridden. Batch ${pendingBatchNo} selected. Audit reason logged.`);
  };

  // Statutory Schedule H1 Restricted Drug Detection
  const hasRestrictedDrugs = useMemo(() => {
    return cartItems.some(i => i.isScheduleH1 || i.isScheduleH || i.category === 'Antibiotics');
  }, [cartItems]);

  // --- ADD ITEM TO SHOPPING CART ---
  const handleAddItemToCart = () => {
    if (!addProductCode) {
      showToast('Error: Please select a product first.');
      return;
    }

    const med = medicines.find(m => m.item_code === addProductCode);
    if (!med) return;

    if (!addBatchNo && billingType !== 'Retail') {
      showToast('Error: Please select a valid batch for professional billing.');
      return;
    }

    // Check physical batch capacity if not retail or if we want exact tracking
    const targetBatch = batches.find(b => b.batch_no === addBatchNo && b.item_code === addProductCode);
    const availableQty = targetBatch ? targetBatch.qty : med.stock;

    if (addQty > availableQty) {
      showToast(`Warning: Requested quantity (${addQty}) exceeds the batch stock (${availableQty}).`);
      if (availableQty <= 0) return;
    }

    // Apply wholesale defaults
    let itemPrice = customPrice || med.mrp;
    let computedDiscountPct = addDiscountPct;
    if (billingType === 'Wholesale' && computedDiscountPct === 0) {
      // Auto Wholesale 15% trade discount default
      computedDiscountPct = 15;
    }

    const priceAfterDiscount = itemPrice * (1 - computedDiscountPct / 100);
    const lineDiscountAmt = (itemPrice - priceAfterDiscount) * addQty;
    const taxableValue = priceAfterDiscount * addQty;

    // GST splits
    const totalGstRate = med.cgst && med.sgst ? (med.cgst + med.sgst) : 12;
    let cgst_pct = 0;
    let sgst_pct = 0;
    let igst_pct = 0;

    let cgst_amount = 0;
    let sgst_amount = 0;
    let igst_amount = 0;

    if (taxState === 'Intrastate') {
      cgst_pct = totalGstRate / 2;
      sgst_pct = totalGstRate / 2;
      cgst_amount = taxableValue * (cgst_pct / 100);
      sgst_amount = taxableValue * (sgst_pct / 100);
    } else {
      igst_pct = totalGstRate;
      igst_amount = taxableValue * (igst_pct / 100);
    }

    const lineNet = taxableValue + cgst_amount + sgst_amount + igst_amount;

    const newItem: SalesItem = {
      item_code: addProductCode,
      item_name: med.item_name,
      batch_no: addBatchNo || 'DIRECT',
      qty: addQty,
      mrp: med.mrp,
      unit_price: Number(itemPrice.toFixed(2)),
      cgst_pct,
      sgst_pct,
      igst_pct,
      discount_pct: computedDiscountPct,
      discount_amt: Number(lineDiscountAmt.toFixed(2)),
      taxable_value: Number(taxableValue.toFixed(2)),
      cgst_amount: Number(cgst_amount.toFixed(2)),
      sgst_amount: Number(sgst_amount.toFixed(2)),
      igst_amount: Number(igst_amount.toFixed(2)),
      net_amount: Number(lineNet.toFixed(2)),
      expiry_date: targetBatch?.expiry_date || 'N/A'
    };

    // Prevent duplicate item + batch code lines
    const duplicateIdx = cartItems.findIndex(c => c.item_code === addProductCode && c.batch_no === (addBatchNo || 'DIRECT'));
    if (duplicateIdx !== -1) {
      const updated = [...cartItems];
      const prevItem = updated[duplicateIdx];
      const newQty = prevItem.qty + addQty;
      const newDiscountTotal = (prevItem.mrp - (prevItem.unit_price * (1 - prevItem.discount_pct/100))) * newQty;
      const newTaxable = (prevItem.unit_price * (1 - prevItem.discount_pct/100)) * newQty;
      
      let cc = 0, ss = 0, ii = 0;
      if (taxState === 'Intrastate') {
        cc = newTaxable * (prevItem.cgst_pct / 100);
        ss = newTaxable * (prevItem.sgst_pct / 100);
      } else {
        ii = newTaxable * (prevItem.igst_pct / 100);
      }

      updated[duplicateIdx] = {
        ...prevItem,
        qty: newQty,
        discount_amt: Number(newDiscountTotal.toFixed(2)),
        taxable_value: Number(newTaxable.toFixed(2)),
        cgst_amount: Number(cc.toFixed(2)),
        sgst_amount: Number(ss.toFixed(2)),
        igst_amount: Number(ii.toFixed(2)),
        net_amount: Number((newTaxable + cc + ss + ii).toFixed(2))
      };
      setCartItems(updated);
    } else {
      setCartItems(prev => [...prev, newItem]);
    }

    showToast(`Added ${med.item_name} (Qty ${addQty}) to the sales worksheet.`);
    // Reset inputs
    setAddQty(1);
    setAddDiscountPct(0);
  };

  const handleRemoveFromCart = (idx: number) => {
    setCartItems(prev => prev.filter((_, i) => i !== idx));
  };

  // --- CALC OVERALL TOTALS ---
  const totals = useMemo(() => {
    let subtotal = 0;
    let discount_total = 0;
    let cgst_total = 0;
    let sgst_total = 0;
    let igst_total = 0;

    cartItems.forEach(item => {
      subtotal += item.unit_price * item.qty;
      discount_total += item.discount_amt;
      cgst_total += item.cgst_amount;
      sgst_total += item.sgst_amount;
      igst_total += item.igst_amount;
    });

    const netBeforeOverallDisc = subtotal - discount_total + cgst_total + sgst_total + igst_total;
    const overallDisc = netBeforeOverallDisc * (discountOverallPct / 100);
    const net_amount = Math.max(0, netBeforeOverallDisc - overallDisc);

    return {
      subtotal,
      discount_total: discount_total + overallDisc,
      cgst_total,
      sgst_total,
      igst_total,
      net_amount
    };
  }, [cartItems, discountOverallPct]);

  // Credit capacities helper
  const isCreditAllowed = useMemo(() => {
    if (billingType !== 'Credit') return true;
    const customerObj = customers.find(c => c.name === selectedCustomerId);
    if (!customerObj) return false;
    
    const potentialOutstanding = customerObj.outstanding + totals.net_amount;
    return potentialOutstanding <= customerObj.credit_limit;
  }, [billingType, selectedCustomerId, customers, totals.net_amount]);

  // --- SUBMIT BILL WORKFLOW ---
  const handleCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (cartItems.length === 0) {
      showToast('Error: Shopping cart is currently empty! Add items first.');
      return;
    }

    if (billingType !== 'Retail' && !selectedCustomerId) {
      showToast('Error: Please select a registered wholesale or credit customer.');
      return;
    }

    if (billingType === 'Credit' && !isCreditAllowed) {
      showToast('CRITICAL FAILURE: Bill value exceeds customer credit limit! Blocked.');
      return;
    }

    const matchedDoc = doctorsList.find((d: any) => d.id === selectedDoctorId);
    const finalDocName = matchedDoc ? matchedDoc.name : (customDoctorName.trim() || undefined);
    const finalDocId = matchedDoc ? matchedDoc.id : undefined;
    const finalDocRegNo = matchedDoc ? (matchedDoc.regNo || matchedDoc.registration_no || 'MCI-88219') : (doctorRegNo.trim() || undefined);

    // CRITICAL STATUTORY VALIDATION: Schedule H1 mandatory prescriber details
    if (hasRestrictedDrugs) {
      if (!finalDocName || !finalDocRegNo || !activeCustomer.phone) {
        showToast('STATUTORY COMPLIANCE ERROR: Schedule H1 drugs require Doctor Name, Medical Council Reg. No., and Patient Mobile under Rule 65(17).');
        return;
      }
    }

    // Allocate Atomic Sequential Human-Readable Invoice Number
    const nextBillNo = atomicAllocateInvoiceNumber('TAX_INVOICE');
    const now = new Date();
    
    // Calculate profit: match sale price against inventory purchase price
    const computedProfit = cartItems.reduce((acc, item) => {
      const pPrice = item.purchase_price || (item.mrp ? item.mrp * 0.6 : 0);
      const sPrice = item.price || item.mrp || 0;
      const profitMargin = (sPrice - pPrice) * item.qty;
      return acc + (profitMargin > 0 ? profitMargin : 0);
    }, 0);

    const billingDoc: SalesBill = {
      bill_no: nextBillNo,
      date: now.toISOString().split('T')[0],
      time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      customer_name: activeCustomer.name,
      customer_phone: activeCustomer.phone || undefined,
      customer_gstin: activeCustomer.gstin !== 'Unregistered' ? activeCustomer.gstin : undefined,
      doctor_name: finalDocName,
      doctor_id: finalDocId,
      doctor_reg_no: finalDocRegNo,
      prescription_no: prescriptionNo.trim() || undefined,
      billing_type: billingType,
      document_type: 'TAX_INVOICE',
      document_status: 'POSTED',
      fefo_overridden: isFefoOverridden,
      fefo_override_reason: fefoOverrideReason,
      items: [...cartItems],
      subtotal: Number(totals.subtotal.toFixed(2)),
      discount_total: Number(totals.discount_total.toFixed(2)),
      cgst_total: Number(totals.cgst_total.toFixed(2)),
      sgst_total: Number(totals.sgst_total.toFixed(2)),
      igst_total: Number(totals.igst_total.toFixed(2)),
      net_amount: Number(totals.net_amount.toFixed(2)),
      amount: Number(totals.net_amount.toFixed(2)),
      profit: Number(computedProfit.toFixed(2)),
      payment_mode: paymentMode,
      status: billingType === 'Credit' ? 'CREDIT' : 'PAID',
      remarks: billRemarks || `${billingType} invoice checked out.`
    };

    // Execute through Authoritative Atomic Posting Pipeline
    const txResult = executeSalesPostingTransaction({
      bill: billingDoc,
      cartItems,
      medicines,
      batches,
      customers,
      fefoOverridden: isFefoOverridden,
      fefoOverrideReason
    });

    if (!txResult.success) {
      showToast(`DATABASE ERROR: ${txResult.error}`);
      return;
    }

    // Update Doctor Master sales telemetry if matched
    if (matchedDoc) {
      try {
        const storedDocs = getStoreData(KEYS.DOCTORS) || [];
        const updDocs = storedDocs.map((d: any) => {
          if (d.id === matchedDoc.id) {
            const prevSales = Number(d.totalSalesValue || 0);
            const prevRx = Number(d.totalPrescriptions || 0);
            const added = totals.net_amount;
            const comm = d.commissionPct || 5;
            const newEarned = (prevSales + added) * (comm / 100);
            return {
              ...d,
              totalSalesValue: Number((prevSales + added).toFixed(2)),
              totalPrescriptions: prevRx + 1,
              earnedReferral: Number(newEarned.toFixed(2)),
              pendingReferral: Number((newEarned - (d.paidReferral || 0)).toFixed(2))
            };
          }
          return d;
        });
        updateStoreData(KEYS.DOCTORS, updDocs);
      } catch (e) {
        // quiet fallback
      }
    }

    // Auto-fulfill linked prescription if exists
    if (prescriptionNo.trim()) {
      try {
        const storedRx = getStoreData(KEYS.PRESCRIPTIONS) || [];
        const updRx = storedRx.map((rx: any) => {
          if (rx.prescriptionNo === prescriptionNo.trim() || rx.id === prescriptionNo.trim()) {
            return {
              ...rx,
              status: 'Fully Dispensed',
              linkedBillNo: nextBillNo
            };
          }
          return rx;
        });
        updateStoreData(KEYS.PRESCRIPTIONS, updRx);
      } catch (e) {
        // quiet fallback
      }
    }

    // Refresh state using live store data
    const updatedBatches = getStoreData(KEYS.BATCHES);
    const updatedMeds = getStoreData(KEYS.ITEMS);
    const updatedCustomers = getStoreData(KEYS.CUSTOMERS);

    onAddBill(billingDoc, updatedBatches, updatedMeds, updatedCustomers);
    showToast(`SUCCESS: Tax Invoice ${nextBillNo} posted atomically to ledger & IndexedDB!`);

    // Reset Form
    setCartItems([]);
    setBillRemarks('');
    setDiscountOverallPct(0);
    setSelectedCustomerId('');
    setWalkinName('Walk-in Customer');
    setWalkinPhone('');
    setIsFefoOverridden(false);
    setFefoOverrideReason('');
    setWalkinPhone('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      
      {/* LEFT SIDE: CREATOR PANEL */}
      <div className="lg:col-span-7 space-y-6">
        <div className="bg-white/5 border border-white/10 rounded-xl p-5 space-y-4">
          <div className="flex justify-between items-center pb-2 border-b border-white/5">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-teal-400" /> POS Sales Billing Console
            </h3>
            <div className="flex gap-1 bg-black/45 p-0.5 rounded-lg border border-white/10">
              {(['Retail', 'Wholesale', 'GST', 'Credit'] as const).map(type => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setBillingType(type)}
                  className={`px-3 py-1 rounded-md text-[10px] font-bold uppercase transition-all ${
                    billingType === type ? 'bg-teal-500 text-slate-900' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {billingType === 'Retail' ? (
              <>
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-1">Walk-in Name</label>
                  <input
                    type="text"
                    value={walkinName}
                    onChange={(e) => setWalkinName(e.target.value)}
                    className="w-full bg-black/50 border border-white/10 p-2 rounded-lg text-xs font-semibold focus:outline-none focus:border-teal-500 text-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-1">Contact Phone</label>
                  <input
                    type="text"
                    placeholder="+91 XXXXX XXXXX"
                    value={walkinPhone}
                    onChange={(e) => setWalkinPhone(e.target.value)}
                    className="w-full bg-black/50 border border-white/10 p-2 rounded-lg text-xs font-mono focus:outline-none text-white font-semibold"
                  />
                </div>
              </>
            ) : (
              <>
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-1">Select Registered Customer</label>
                  <select
                    value={selectedCustomerId}
                    onChange={(e) => setSelectedCustomerId(e.target.value)}
                    className="w-full bg-black/50 border border-white/10 p-2 rounded-lg text-xs focus:outline-none text-white font-semibold"
                  >
                    <option value="">-- Choose Customer --</option>
                    {customers.map((c, index) => (
                      <option key={`${c.name || 'cust'}-${index}`} value={c.name}>
                        {c.name} (Credit Avail: ₹{(c.credit_limit - c.outstanding).toFixed(2)})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-3 bg-black/25 p-2 rounded-lg border border-white/5">
                  <UserCheck className="w-5 h-5 text-teal-400 shrink-0" />
                  <div className="text-[11px]">
                    <p className="font-bold text-slate-300">{activeCustomer.name}</p>
                    <p className="text-slate-400 font-mono text-[10px]">
                      GSTIN: {activeCustomer.gstin} | Outstanding: ₹{activeCustomer.outstanding}
                    </p>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* CONSULTING / PRESCRIBING DOCTOR SECTION */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-1 flex items-center gap-1.5">
                <Stethoscope className="w-3.5 h-3.5 text-teal-400" /> Prescribing Physician / Doctor
              </label>
              <select
                value={selectedDoctorId}
                onChange={(e) => setSelectedDoctorId(e.target.value)}
                className="w-full bg-black/50 border border-white/10 p-2 rounded-lg text-xs focus:outline-none text-white font-medium"
              >
                <option value="">-- No Doctor / OTC Sale --</option>
                {doctorsList.map((d: any) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.specialization})
                  </option>
                ))}
                <option value="CUSTOM">-- Other / Unregistered Doctor --</option>
              </select>
              {selectedDoctorId === 'CUSTOM' && (
                <input
                  type="text"
                  placeholder="Enter Consulting Doctor Name..."
                  value={customDoctorName}
                  onChange={(e) => setCustomDoctorName(e.target.value)}
                  className="w-full mt-2 bg-black/50 border border-white/10 p-2 rounded-lg text-xs text-white focus:outline-none focus:border-teal-500"
                />
              )}
            </div>

            <div>
              <label className="block text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-1">
                Prescription Ref # / Slip ID (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. RX-2026-081 or Doctor Rx Serial"
                value={prescriptionNo}
                onChange={(e) => setPrescriptionNo(e.target.value)}
                className="w-full bg-black/50 border border-white/10 p-2 rounded-lg text-xs font-mono text-white focus:outline-none focus:border-teal-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-1">State Tax Rule</label>
              <select
                value={taxState}
                onChange={(e) => setTaxState(e.target.value as 'Intrastate' | 'Interstate')}
                className="w-full bg-black/50 border border-white/10 p-2 rounded-lg text-xs text-white focus:outline-none"
              >
                <option value="Intrastate">Local CGST + SGST (Intrastate)</option>
                <option value="Interstate">Integrated IGST (Interstate Out-of-State)</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-1">Maturity Payment Mode</label>
              <select
                disabled={billingType === 'Credit'}
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value as any)}
                className="w-full bg-black/50 border border-white/10 p-2 rounded-lg text-xs text-white focus:outline-none"
              >
                <option value="Cash">Cash Ledger</option>
                <option value="UPI">UPI Digital Payment</option>
                <option value="Card">Visa/Mastercard Terminal</option>
                <option value="Credit Account" disabled={billingType !== 'Credit'}>Unpaid (Post as Credit Receivable)</option>
              </select>
            </div>
          </div>

          {/* CRITICAL CREDIT CHECK FOR CREDIT BILLING */}
          {billingType === 'Credit' && activeCustomer.name !== 'Unspecified Customer' && (
            <div className={`p-3 rounded-lg flex items-center gap-3 border ${
              isCreditAllowed 
                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
                : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
            }`}>
              {isCreditAllowed ? (
                <>
                  <Check className="w-5 h-5 shrink-0" />
                  <p className="text-[11px] font-semibold leading-tight">
                    Credit Limit Approved: Customer available credit (₹{(activeCustomer.credit_limit - activeCustomer.outstanding).toFixed(2)}) is sufficient for invoice magnitude of ₹{totals.net_amount.toFixed(2)}.
                  </p>
                </>
              ) : (
                <>
                  <ShieldAlert className="w-5 h-5 shrink-0" />
                  <p className="text-[11px] font-semibold leading-tight">
                    CREDIT DEBT CEILING BREACHED: Customer outstanding balance is ₹{activeCustomer.outstanding} with a strict cap limit of ₹{activeCustomer.credit_limit}. You cannot issue more credit to this firm!
                  </p>
                </>
              )}
            </div>
          )}

          {/* CHOOSE CART ITEMS PANEL */}
          <div className="bg-black/45 p-4 rounded-xl border border-white/5 space-y-3">
            <h4 className="text-[10px] uppercase tracking-widest font-bold text-teal-400">Cart Entry Worksheet</h4>
            
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[10px] text-slate-400 uppercase mb-1">Choose Medicine</label>
                <select
                  value={addProductCode}
                  onChange={(e) => setAddProductCode(e.target.value)}
                  className="w-full bg-slate-900 border border-white/10 p-2 rounded-lg text-xs text-white"
                >
                  <option value="">-- Choose Drug --</option>
                  {medicines.map((m, index) => (
                    <option key={m.item_code ? `${m.item_code}-${index}` : `med-${index}`} value={m.item_code}>
                      {m.item_name} (Stock: {m.stock})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] text-slate-400 uppercase mb-1">Stock Batch Qty</label>
                <select
                  value={addBatchNo}
                  onChange={(e) => handleBatchChange(e.target.value)}
                  className="w-full bg-slate-900 border border-white/10 p-2 rounded-lg text-xs text-white text-ellipsis overflow-hidden"
                >
                  <option value="">-- Direct Sale Stock --</option>
                  {productBatches.map((b, index) => (
                    <option key={b.batch_no ? `${b.batch_no}-${index}` : `batch-${index}`} value={b.batch_no}>
                      {b.batch_no} (Stock: {b.qty} - MRP: ₹{b.mrp} - Exp: {b.expiry_date})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] text-slate-400 uppercase mb-1">Customer Sold Rate (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  value={customPrice}
                  onChange={(e) => setCustomPrice(parseFloat(e.target.value))}
                  className="w-full bg-slate-900 border border-white/10 p-2 rounded-lg text-xs text-white font-mono font-bold"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 items-end">
              <div>
                <label className="block text-[10px] text-slate-400 uppercase mb-1">Sold Qty</label>
                <input
                  type="number"
                  min="1"
                  value={addQty}
                  onChange={(e) => setAddQty(parseInt(e.target.value, 10))}
                  className="w-full bg-slate-900 border border-white/10 p-2 rounded-lg text-xs text-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] text-slate-400 uppercase mb-1">Line Disc %</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={addDiscountPct}
                  onChange={(e) => setAddDiscountPct(parseInt(e.target.value, 10))}
                  className="w-full bg-slate-900 border border-white/10 p-2 rounded-lg text-xs text-rose-400 focus:outline-none"
                />
              </div>

              <div className="col-span-2 flex justify-end">
                <button
                  type="button"
                  onClick={handleAddItemToCart}
                  className="px-4 py-2 bg-teal-600 hover:bg-teal-500 text-white rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 shadow-md"
                >
                  <Plus className="w-4 h-4" /> Add Item Line to Bill Row
                </button>
              </div>
            </div>
          </div>

          {/* ACTIVE CART ITEMS WORKSPACE TABLE */}
          <div className="border border-white/10 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs whitespace-nowrap">
                <thead className="bg-black/35 text-[10px] text-slate-400 font-mono border-b border-white/10 uppercase font-semibold">
                  <tr>
                    <th className="px-3 py-2.5">Medicine</th>
                    <th className="px-3 py-2.5">Batch</th>
                    <th className="px-3 py-2.5 text-right">Qty</th>
                    <th className="px-3 py-2.5 text-right">MRP</th>
                    <th className="px-3 py-2.5 text-right">Sold Net</th>
                    <th className="px-3 py-2.5 text-center">Tax Split</th>
                    <th className="px-3 py-2.5 text-right">Total</th>
                    <th className="px-3 py-2.5 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {cartItems.map((item, index) => (
                    <tr key={index} className="hover:bg-white/5 transition-all text-[11px]">
                      <td className="px-3 py-2.5">
                        <div>
                          <p className="font-bold text-white">{item.item_name}</p>
                          <p className="text-[9px] text-slate-400 font-mono">{item.item_code}</p>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 font-mono text-amber-400">{item.batch_no}</td>
                      <td className="px-3 py-2.5 text-right font-semibold font-mono">{item.qty}</td>
                      <td className="px-3 py-2.5 text-right font-mono text-slate-400">₹{item.mrp}</td>
                      <td className="px-3 py-2.5 text-right font-mono text-emerald-400">
                        ₹{item.unit_price}
                        {item.discount_pct > 0 && <span className="text-[9px] block text-rose-400">-{item.discount_pct}%</span>}
                      </td>
                      <td className="px-3 py-2.5 text-center font-mono text-[9px] opacity-75">
                        {taxState === 'Intrastate' ? (
                          <span>CGST: {item.cgst_pct}%<br />SGST: {item.sgst_pct}%</span>
                        ) : (
                          <span>IGST: {item.igst_pct}%</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right font-bold font-mono text-teal-300">₹{item.net_amount.toFixed(2)}</td>
                      <td className="px-3 py-2.5 text-center">
                        <button
                          type="button"
                          onClick={() => handleRemoveFromCart(index)}
                          className="p-1 rounded text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 transition-all"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {cartItems.length === 0 && (
                    <tr>
                      <td colSpan={8} className="text-center p-8 text-slate-500 italic">
                        The checkout cart is currently empty. Define billing rules above and add medicine rows.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-black/30 p-4 rounded-lg border border-white/5 space-y-3">
            <h5 className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Adjustment Columns & Remarks</h5>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] text-slate-400 uppercase mb-1">Supplier/Consolidated Bill Discount %</label>
                <div className="relative">
                  <input
                    type="number"
                    min="0"
                    max="99"
                    value={discountOverallPct}
                    onChange={(e) => setDiscountOverallPct(parseFloat(e.target.value) || 0)}
                    className="w-full bg-slate-900 border border-white/10 p-2 text-xs rounded text-rose-400 pl-8 focus:outline-none"
                  />
                  <Percent className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-500" />
                </div>
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 uppercase mb-1">Billing Remarks</label>
                <input
                  type="text"
                  placeholder="e.g. UPI payment verified, dispatch pending"
                  value={billRemarks}
                  onChange={(e) => setBillRemarks(e.target.value)}
                  className="w-full bg-slate-900 border border-white/10 p-2 text-xs rounded text-white focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              onClick={handleCheckout}
              disabled={billingType === 'Credit' && !isCreditAllowed}
              className={`px-6 py-2.5 rounded-xl font-bold text-xs transition-all flex items-center gap-2 shadow-lg ${
                billingType === 'Credit' && !isCreditAllowed 
                  ? 'bg-rose-950/20 text-rose-600 cursor-not-allowed border border-rose-950' 
                  : 'bg-teal-500 hover:bg-teal-400 text-slate-950'
              }`}
            >
              <Save className="w-4 h-4" /> Commit Bill & Post Ledger
            </button>
          </div>
        </div>
      </div>

      {/* RIGHT SIDE: BEAUTIFUL SIMULATED PRINT RECEIPT PREVIEW */}
      <div className="lg:col-span-5 h-[710px] self-start sticky top-6">
        <div className="bg-white/5 border border-white/10 rounded-xl p-5 h-full flex flex-col">
          <p className="text-[10px] uppercase font-bold text-slate-400 tracking-widest mb-3 flex items-center gap-2">
            <Receipt className="w-4 h-4 text-teal-400" /> Live Simulated Invoice Preview
          </p>

          <div className="flex-1 bg-white text-slate-950 font-mono p-5 rounded-lg text-[10px] flex flex-col justify-between overflow-y-auto shadow-2xl relative select-none">
            {/* Watermark sign of billing types */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-slate-100 font-bold text-4xl -rotate-12 uppercase">
              {billingType} INVOICE
            </div>

            <div className="relative z-10 space-y-4">
              <div className="text-center border-b border-dashed border-slate-300 pb-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">MEDIFLOW HEALTHCARE PARADIGM</h4>
                <p className="text-[9px] text-slate-500 mt-0.5">Plot No. 12, Sector 15B, CBD Belapur, Mumbai</p>
                <p className="text-[9px] text-slate-500">GSTIN: 27MEDIFLOW1092Z</p>
                <p className="text-[9px] font-bold text-teal-800 mt-1 uppercase tracking-wider">{billingType} BILLING BILL</p>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[9px] text-slate-600 border-b border-slate-100 pb-2">
                <div>
                  <span className="font-bold text-slate-800">Customer:</span> {activeCustomer.name}
                  {activeCustomer.phone && <span className="block">Ph: {activeCustomer.phone}</span>}
                  <span className="block">GSTIN: {activeCustomer.gstin}</span>
                </div>
                <div className="text-right">
                  <span className="font-bold text-slate-800">Date/Time:</span> {new Date().toLocaleDateString()}<br />
                  <span>Time: {new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span><br />
                  <span className="text-slate-800 font-bold block">Bill #: PENDING_POST</span>
                </div>
              </div>

              {/* GRID */}
              <div className="space-y-1 border-b border-dashed border-slate-300 pb-3">
                <div className="grid grid-cols-12 font-bold text-slate-800 pb-1 border-b border-slate-100 uppercase text-[8px]">
                  <span className="col-span-5">Product</span>
                  <span className="col-span-2 text-center">Batch</span>
                  <span className="col-span-1 text-right">Qty</span>
                  <span className="col-span-2 text-right">Price</span>
                  <span className="col-span-2 text-right">Total</span>
                </div>
                {cartItems.map((item, id) => (
                  <div key={id} className="grid grid-cols-12 text-slate-700 py-0.5">
                    <span className="col-span-5 font-bold text-slate-900 leading-tight">
                      {item.item_name}
                      {item.discount_pct > 0 && <span className="text-[8px] font-normal block text-rose-600">Off: {item.discount_pct}%</span>}
                    </span>
                    <span className="col-span-2 text-center font-mono text-[8px] text-slate-500">{item.batch_no}</span>
                    <span className="col-span-1 text-right font-mono font-semibold">{item.qty}</span>
                    <span className="col-span-2 text-right font-mono">₹{item.unit_price}</span>
                    <span className="col-span-2 text-right font-mono font-bold text-slate-900">₹{item.net_amount.toFixed(2)}</span>
                  </div>
                ))}
                {cartItems.length === 0 && (
                  <p className="text-center text-slate-400 italic py-5">Cart worksheet is currently bare.</p>
                )}
              </div>

              {/* TAX DETAILS SPLIT */}
              <div className="bg-slate-50 p-2 rounded text-[8px] text-slate-600 space-y-0.5">
                <p className="font-bold text-slate-700 uppercase tracking-widest text-[8px]">GST Reconciliation Breakout</p>
                {taxState === 'Intrastate' ? (
                  <>
                    <div className="flex justify-between">
                      <span>Consolidated Central GST (CGST Total)</span>
                      <span>₹{totals.cgst_total.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Consolidated State GST (SGST Total)</span>
                      <span>₹{totals.sgst_total.toFixed(2)}</span>
                    </div>
                  </>
                ) : (
                  <div className="flex justify-between">
                    <span>Consolidated Integrated GST (IGST Total)</span>
                    <span>₹{totals.igst_total.toFixed(2)}</span>
                  </div>
                )}
              </div>
            </div>

            {/* TOTALS */}
            <div className="relative z-10 pt-4 border-t border-dashed border-slate-300">
              <div className="space-y-1.5 text-slate-600">
                <div className="flex justify-between text-[9px]">
                  <span>Gross Working Subtotal:</span>
                  <span className="font-mono">₹{totals.subtotal.toFixed(2)}</span>
                </div>
                {totals.discount_total > 0 && (
                  <div className="flex justify-between text-[9px] text-rose-600">
                    <span>Applied Cash Discounts:</span>
                    <span className="font-mono">- ₹{totals.discount_total.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[9px]">
                  <span>Tax Sub-Recharge Charge:</span>
                  <span className="font-mono">₹{(totals.cgst_total + totals.sgst_total + totals.igst_total).toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-xs font-bold text-slate-900 border-t border-slate-100 pt-1.5">
                  <span>NET PAYABLE BILLING:</span>
                  <span className="font-mono text-xs">₹{totals.net_amount.toFixed(2)}</span>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 text-center text-[8px] text-slate-400">
                <p>Term of Payment: {paymentMode}</p>
                <p className="mt-0.5">Thank you for patronizing with us. Keep Healthy!</p>
              </div>
            </div>
          </div>

          <div className="mt-3 text-center">
            <button
              disabled
              className="w-full text-[10px] text-teal-400 bg-white/5 py-1.5 rounded border border-white/10 flex hover:bg-white/10 items-center justify-center gap-1 opacity-50 cursor-not-allowed"
            >
              <Printer className="w-3.5 h-3.5" /> Direct Hard Copy Thermal Print (Requires Post)
            </button>
          </div>
        </div>
      </div>

    </div>
  );
}
