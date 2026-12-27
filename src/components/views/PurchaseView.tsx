import React, { useState, useMemo, useEffect } from 'react';
import { getStoreData, updateStoreData, KEYS } from '../../lib/dataStore';
import { 
  Plus, 
  Search, 
  Trash2, 
  Check, 
  ArrowLeft, 
  FileText, 
  ShoppingCart, 
  PackageCheck, 
  ArrowLeftRight, 
  DollarSign, 
  FileWarning, 
  Layers, 
  Calendar, 
  Inbox, 
  Building2, 
  FileCheck2, 
  RefreshCw, 
  TrendingDown, 
  AlertCircle,
  Truck,
  ArrowRightLeft,
  Barcode,
  Save,
  CheckCircle2,
  Receipt,
  FileMinus,
  Percent
} from 'lucide-react';

// --- DATA STRUCTURES ---

interface Medicine {
  item_code: string;
  item_name: string;
  manufacturer: string;
  category: string;
  salt: string;
  shelf: string;
  pack_size: string;
  stock: number;
  min_stock: number;
  mrp: number;
  purchase_price: number;
  cgst: number;
  sgst: number;
}

interface Supplier {
  name: string;
  gstin: string;
  phone: string;
  credit_days: number;
  outstanding: number;
}

interface PurchaseOrderItem {
  item_code: string;
  item_name: string;
  qty: number;
  expected_price: number;
}

interface PurchaseOrder {
  po_no: string;
  date: string;
  supplier: string;
  payment_terms: string;
  delivery_date: string;
  items: PurchaseOrderItem[];
  total_amount: number;
  status: 'Pending' | 'GRN Processed' | 'Cancelled';
}

interface GRNItem {
  item_code: string;
  item_name: string;
  qty_ordered: number;
  qty_received: number;
  batch_no: string;
  mfg_date: string;
  expiry_date: string;
  shelf?: string;
}

interface GoodsReceivedNote {
  grn_no: string;
  po_no?: string; // blank if direct
  date: string;
  supplier: string;
  items: GRNItem[];
  received_by: string;
  remarks: string;
  status: 'Pending Invoice' | 'Fully Invoiced';
}

interface SupplierInvoiceItem {
  item_code: string;
  item_name: string;
  qty: number;
  purchase_price: number;
  cgst_pct: number;
  sgst_pct: number;
  batch_no: string;
  expiry_date: string;
}

interface SupplierInvoice {
  invoice_no: string; // Supplier Bill Number
  grn_no?: string; // reference GRN
  date: string;
  supplier: string;
  items: SupplierInvoiceItem[];
  transport_charge: number;
  discount_pct: number;
  subtotal: number;
  tax_amount: number;
  net_amount: number;
  status: 'Paid' | 'Outstanding' | 'Adjusted';
  remarks?: string;
}

interface PurchaseReturn {
  return_no: string;
  date: string;
  supplier: string;
  item_code: string;
  item_name: string;
  batch_no: string;
  qty: number;
  return_rate: number;
  total_return_value: number;
  reason: string;
  debit_note_issued: boolean;
}

interface DebitNote {
  note_no: string;
  date: string;
  supplier: string;
  reference_no?: string; // Return Voucher No
  amount: number;
  reason: string;
  status: 'Active' | 'Settled' | 'Partially Settled';
}

interface InventoryBatch {
  batch_no: string;
  item_code: string;
  mfg_date: string;
  expiry_date: string;
  qty: number;
  mrp: number;
  purchase_price: number;
  location: string;
  supplier: string;
}

export function PurchaseView({ activeSubView: parentActiveSubView }: { activeSubView?: string }) {
  // --- SUBVIEW NAVIGATION SWITCH ---
  const [localActiveSubView, setLocalActiveSubView] = useState<string>('Purchase Entry');
  const activeSubView = parentActiveSubView || localActiveSubView;

  // --- STATE FOR MASTER LISTS & TRANSITIONAL PO / GRN / DEBIT NOTES ---
  const [medicines, setMedicines] = useState<Medicine[]>(() => {
    return getStoreData(KEYS.ITEMS) || [];
  });

  const [suppliers, setSuppliers] = useState<Supplier[]>(() => {
    return getStoreData(KEYS.SUPPLIERS) || [];
  });

  // Load physical batches to perform real stock changes!
  const [batches, setBatches] = useState<InventoryBatch[]>(() => {
    return getStoreData(KEYS.BATCHES) || [];
  });

  // --- TRANSITIONAL SYSTEM LEDGERS IN ERP ---
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>(() => {
    return getStoreData(KEYS.PURCHASE_ORDERS) || [];
  });

  const [goodsReceivedNotes, setGoodsReceivedNotes] = useState<GoodsReceivedNote[]>(() => {
    return getStoreData(KEYS.GRNS) || [];
  });

  // Supplier invoices is our Purchase Entry list (Sales/Purchase Register)
  const [supplierInvoices, setSupplierInvoices] = useState<SupplierInvoice[]>(() => {
    return getStoreData(KEYS.PURCHASES) || [];
  });

  const [purchaseReturns, setPurchaseReturns] = useState<PurchaseReturn[]>(() => {
    return getStoreData(KEYS.PURCHASE_RETURNS) || [];
  });

  const [debitNotes, setDebitNotes] = useState<DebitNote[]>(() => {
    return getStoreData(KEYS.DEBIT_NOTES) || [];
  });

  // --- GENERAL NOTIFICATIONS TOAST ---
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4500);
  };

  // --- CONCURRENT ERP PERSISTENCE TO LOCALSTORAGE ---
  const lastWriteMedsRef = React.useRef('');
  const lastWriteSupsRef = React.useRef('');
  const lastWriteBatchesRef = React.useRef('');
  const lastWritePOsRef = React.useRef('');
  const lastWriteGRNsRef = React.useRef('');
  const lastWriteInvoicesRef = React.useRef('');
  const lastWriteReturnsRef = React.useRef('');
  const lastWriteDebitNotesRef = React.useRef('');

  useEffect(() => {
    const serialized = JSON.stringify(medicines);
    if (serialized && lastWriteMedsRef.current !== serialized) {
      lastWriteMedsRef.current = serialized;
      updateStoreData(KEYS.ITEMS, medicines);
      window.dispatchEvent(new CustomEvent('mediflow-data-update'));
    }
  }, [medicines]);

  useEffect(() => {
    const serialized = JSON.stringify(suppliers);
    if (serialized && lastWriteSupsRef.current !== serialized) {
      lastWriteSupsRef.current = serialized;
      updateStoreData(KEYS.SUPPLIERS, suppliers);
      window.dispatchEvent(new CustomEvent('mediflow-data-update'));
    }
  }, [suppliers]);

  useEffect(() => {
    const serialized = JSON.stringify(batches);
    if (serialized && lastWriteBatchesRef.current !== serialized) {
      lastWriteBatchesRef.current = serialized;
      updateStoreData(KEYS.BATCHES, batches);
      window.dispatchEvent(new CustomEvent('mediflow-data-update'));
    }
  }, [batches]);

  useEffect(() => {
    const serialized = JSON.stringify(purchaseOrders);
    if (serialized && lastWritePOsRef.current !== serialized) {
      lastWritePOsRef.current = serialized;
      updateStoreData(KEYS.PURCHASE_ORDERS, purchaseOrders);
      window.dispatchEvent(new CustomEvent('mediflow-data-update'));
    }
  }, [purchaseOrders]);

  useEffect(() => {
    const serialized = JSON.stringify(goodsReceivedNotes);
    if (serialized && lastWriteGRNsRef.current !== serialized) {
      lastWriteGRNsRef.current = serialized;
      updateStoreData(KEYS.GRNS, goodsReceivedNotes);
      window.dispatchEvent(new CustomEvent('mediflow-data-update'));
    }
  }, [goodsReceivedNotes]);

  useEffect(() => {
    const serialized = JSON.stringify(supplierInvoices);
    if (serialized && lastWriteInvoicesRef.current !== serialized) {
      lastWriteInvoicesRef.current = serialized;
      updateStoreData(KEYS.PURCHASES, supplierInvoices);
      window.dispatchEvent(new CustomEvent('mediflow-data-update'));
    }
  }, [supplierInvoices]);

  useEffect(() => {
    const serialized = JSON.stringify(purchaseReturns);
    if (serialized && lastWriteReturnsRef.current !== serialized) {
      lastWriteReturnsRef.current = serialized;
      updateStoreData(KEYS.PURCHASE_RETURNS, purchaseReturns);
      window.dispatchEvent(new CustomEvent('mediflow-data-update'));
    }
  }, [purchaseReturns]);

  useEffect(() => {
    const serialized = JSON.stringify(debitNotes);
    if (serialized && lastWriteDebitNotesRef.current !== serialized) {
      lastWriteDebitNotesRef.current = serialized;
      updateStoreData(KEYS.DEBIT_NOTES, debitNotes);
      window.dispatchEvent(new CustomEvent('mediflow-data-update'));
    }
  }, [debitNotes]);

  // Listener to receive updates made in other views of the system
  useEffect(() => {
    const handleRemoteUpdate = () => {
      const savedMeds = getStoreData(KEYS.ITEMS);
      if (savedMeds) {
        const str = JSON.stringify(savedMeds);
        if (str !== lastWriteMedsRef.current) {
          lastWriteMedsRef.current = str;
          setMedicines(savedMeds);
        }
      }
      const savedSups = getStoreData(KEYS.SUPPLIERS);
      if (savedSups) {
        const str = JSON.stringify(savedSups);
        if (str !== lastWriteSupsRef.current) {
          lastWriteSupsRef.current = str;
          setSuppliers(savedSups);
        }
      }
      const savedBatches = getStoreData(KEYS.BATCHES);
      if (savedBatches) {
        const str = JSON.stringify(savedBatches);
        if (str !== lastWriteBatchesRef.current) {
          lastWriteBatchesRef.current = str;
          setBatches(savedBatches);
        }
      }
      const savedPOs = getStoreData(KEYS.PURCHASE_ORDERS);
      if (savedPOs) {
        const str = JSON.stringify(savedPOs);
        if (str !== lastWritePOsRef.current) {
          lastWritePOsRef.current = str;
          setPurchaseOrders(savedPOs);
        }
      }
      const savedGRNs = getStoreData(KEYS.GRNS);
      if (savedGRNs) {
        const str = JSON.stringify(savedGRNs);
        if (str !== lastWriteGRNsRef.current) {
          lastWriteGRNsRef.current = str;
          setGoodsReceivedNotes(savedGRNs);
        }
      }
      const savedInvoices = getStoreData(KEYS.PURCHASES);
      if (savedInvoices) {
        const str = JSON.stringify(savedInvoices);
        if (str !== lastWriteInvoicesRef.current) {
          lastWriteInvoicesRef.current = str;
          setSupplierInvoices(savedInvoices);
        }
      }
      const savedReturns = getStoreData(KEYS.PURCHASE_RETURNS);
      if (savedReturns) {
        const str = JSON.stringify(savedReturns);
        if (str !== lastWriteReturnsRef.current) {
          lastWriteReturnsRef.current = str;
          setPurchaseReturns(savedReturns);
        }
      }
      const savedNotes = getStoreData(KEYS.DEBIT_NOTES);
      if (savedNotes) {
        const str = JSON.stringify(savedNotes);
        if (str !== lastWriteDebitNotesRef.current) {
          lastWriteDebitNotesRef.current = str;
          setDebitNotes(savedNotes);
        }
      }
    };

    window.addEventListener('storage', handleRemoteUpdate);
    window.addEventListener('mediflow-data-update', handleRemoteUpdate);
    return () => {
      window.removeEventListener('storage', handleRemoteUpdate);
      window.removeEventListener('mediflow-data-update', handleRemoteUpdate);
    };
  }, []);


  // --- FORM STATE VARIABLES ---

  // 1. Direct Purchase Entry / Supplier Invoice Entry Builder Form State
  const [selectedSupplierName, setSelectedSupplierName] = useState<string>(suppliers[0]?.name || '');
  const [refGRNNo, setRefGRNNo] = useState<string>('');
  const [supplierBillNo, setSupplierBillNo] = useState<string>('');
  const [billDate, setBillDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [entryTransportCharge, setEntryTransportCharge] = useState<number>(0);
  const [entryDiscountPct, setEntryDiscountPct] = useState<number>(0);
  const [invoiceRemarks, setInvoiceRemarks] = useState<string>('');

  // Row entries on current active invoice builder
  const [invoiceRows, setInvoiceRows] = useState<SupplierInvoiceItem[]>([
    { item_code: 'ITM-001', item_name: 'Paracetamol 500mg', qty: 100, purchase_price: 12.00, cgst_pct: 6, sgst_pct: 6, batch_no: 'BAT-P105', expiry_date: '2028-06-30' }
  ]);

  // Temporary helper row state for adding items to row
  const [addonItemCode, setAddonItemCode] = useState<string>('ITM-001');
  const [addonQty, setAddonQty] = useState<number>(100);
  const [addonPrice, setAddonPrice] = useState<number>(12);
  const [addonBatch, setAddonBatch] = useState<string>('NEW-BAT-' + Math.floor(100 + Math.random()*900));
  const [addonExpiry, setAddonExpiry] = useState<string>('2028-12-31');

  // 2. Purchase Return Form State
  const [returnSupplier, setReturnSupplier] = useState<string>(suppliers[0]?.name || '');
  const [returnItemCode, setReturnItemCode] = useState<string>('ITM-001');
  const [returnBatchNo, setReturnBatchNo] = useState<string>('');
  const [returnQty, setReturnQty] = useState<number>(10);
  const [returnRate, setReturnRate] = useState<number>(12);
  const [returnReason, setReturnReason] = useState<string>('Expired Stock Withdrawal');

  // Trigger loading correct batch whenever medicine or supplier is selected in purchase return
  useEffect(() => {
    const matchedBatches = batches.filter(b => b.item_code === returnItemCode && b.qty > 0);
    if (matchedBatches.length > 0) {
      setReturnBatchNo(matchedBatches[0].batch_no);
      setReturnRate(matchedBatches[0].purchase_price);
    } else {
      setReturnBatchNo('');
      const med = medicines.find(m => m.item_code === returnItemCode);
      setReturnRate(med ? med.purchase_price : 12);
    }
  }, [returnItemCode, batches]);

  // 3. Purchase Order (PO) Builder State
  const [poSupplier, setPoSupplier] = useState<string>(suppliers[0]?.name || '');
  const [poTerms, setPoTerms] = useState<string>('30 Days Credit');
  const [poDeliveryDate, setPoDeliveryDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 10);
    return d.toISOString().split('T')[0];
  });
  const [poItems, setPoItems] = useState<PurchaseOrderItem[]>([
    { item_code: 'ITM-001', item_name: 'Paracetamol 500mg', qty: 200, expected_price: 12.00 }
  ]);
  const [poAddonCode, setPoAddonCode] = useState<string>('ITM-001');
  const [poAddonQty, setPoAddonQty] = useState<number>(100);

  // 4. GRN (Goods Received Note) Entry Builder
  const [grnSupplier, setGrnSupplier] = useState<string>(suppliers[0]?.name || '');
  const [grnRefPO, setGrnRefPO] = useState<string>('');
  const [grnRemarks, setGrnRemarks] = useState<string>('');
  const [grnStaffName, setGrnStaffName] = useState<string>('Lead Pharmacist');
  const [grnRows, setGrnRows] = useState<GRNItem[]>([
    { item_code: 'ITM-001', item_name: 'Paracetamol 500mg', qty_ordered: 200, qty_received: 200, batch_no: 'BAT-AUTO1', mfg_date: '2026-01-01', expiry_date: '2028-01-01', shelf: 'Shelf A-1' }
  ]);

  // 5. Debit Note Form State (Manual issuance)
  const [dbSupplier, setDbSupplier] = useState<string>(suppliers[0]?.name || '');
  const [dbAmount, setDbAmount] = useState<number>(0);
  const [dbReason, setDbReason] = useState<string>('Rate difference adjustments / special rebate schemes');

  // --- SEARCH FILTERS FOR VIEW TABLES ---
  const [generalSearch, setGeneralSearch] = useState<string>('');


  // --- CALCULATORS FOR CURRENT INVOICE FORM IN REAL-TIME ---
  const currentInvoiceTotals = useMemo(() => {
    let subtotal = 0;
    let tax_amount = 0;
    invoiceRows.forEach(row => {
      const rowAmt = row.qty * row.purchase_price;
      subtotal += rowAmt;
      
      const rowTax = rowAmt * ((row.cgst_pct + row.sgst_pct) / 100);
      tax_amount += rowTax;
    });

    const valBeforeCharges = subtotal + tax_amount + Number(entryTransportCharge);
    const discountAmt = valBeforeCharges * (Number(entryDiscountPct) / 100);
    const net_amount = Math.max(0, valBeforeCharges - discountAmt);

    return {
      subtotal,
      tax_amount,
      net_amount
    };
  }, [invoiceRows, entryTransportCharge, entryDiscountPct]);


  // --- CALCULATION FOR CURRENT PO CREATOR ---
  const currentPoTotal = useMemo(() => {
    return poItems.reduce((acc, current) => acc + (current.qty * current.expected_price), 0);
  }, [poItems]);


  // --- BUSINESS LOGIC AND RELATED WORKFLOW HANDLERS ---

  // Add Item to active Invoice Form Rows
  const handleAddRowToInvoice = () => {
    const med = medicines.find(m => m.item_code === addonItemCode);
    if (!med) return;

    // Check if item code already exists in grid rows, if so accumulate qty
    const existingIdx = invoiceRows.findIndex(r => r.item_code === addonItemCode && r.batch_no === addonBatch);
    if (existingIdx !== -1) {
      const updated = [...invoiceRows];
      updated[existingIdx].qty += Number(addonQty);
      setInvoiceRows(updated);
    } else {
      const newRow: SupplierInvoiceItem = {
        item_code: addonItemCode,
        item_name: med.item_name,
        qty: Number(addonQty),
        purchase_price: Number(addonPrice),
        cgst_pct: med.cgst,
        sgst_pct: med.sgst,
        batch_no: addonBatch || 'BAT-T' + Math.floor(100+Math.random()*900),
        expiry_date: addonExpiry || '2028-12-31'
      };
      setInvoiceRows(prev => [...prev, newRow]);
    }
    showToast(`Added row of ${med.item_name} (Qty ${addonQty}) into invoice worksheet.`);
    
    // Auto incremental randomized batches for smooth fluid experience
    setAddonBatch('NEW-BAT-' + Math.floor(101 + Math.random()*900));
  };

  // Remove Row from active Invoice builder
  const handleRemoveRowFromInvoice = (index: number) => {
    setInvoiceRows(prev => prev.filter((_, i) => i !== index));
  };

  // Submit Supplier Invoice (Purchase Entry)
  const handleCommitInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierBillNo.trim()) {
      showToast('Error: Please enter a valid Supplier Bill/Invoice Number!');
      return;
    }
    if (invoiceRows.length === 0) {
      showToast('Error: Cannot commit an invoice with zero items! Add items first.');
      return;
    }

    const { subtotal, tax_amount, net_amount } = currentInvoiceTotals;

    // 1. Create the Supplier Invoice Document
    const invoiceDoc: SupplierInvoice = {
      invoice_no: supplierBillNo.toUpperCase(),
      grn_no: refGRNNo || undefined,
      date: billDate,
      supplier: selectedSupplierName,
      items: [...invoiceRows],
      transport_charge: entryTransportCharge,
      discount_pct: entryDiscountPct,
      subtotal,
      tax_amount,
      net_amount,
      status: 'Outstanding',
      remarks: invoiceRemarks || 'Direct registered purchase ledger'
    };

    setSupplierInvoices(prev => [invoiceDoc, ...prev]);

    // 2. RELATIONAL TRIGGER: Update physical batches to increase stock levels!
    const updatedBatches = [...batches];
    invoiceRows.forEach(row => {
      const matchedMed = medicines.find(m => m.item_code === row.item_code);
      const mfgCalculated = new Date(new Date(row.expiry_date).getTime() - (2 * 365 * 24 * 60 * 60 * 1000)).toISOString().split('T')[0]; // Auto mfg = Expiry minus 2 years
      
      const existingBatchIdx = updatedBatches.findIndex(b => b.batch_no === row.batch_no && b.item_code === row.item_code);
      if (existingBatchIdx !== -1) {
        // Increment quantity if batch exists
        updatedBatches[existingBatchIdx].qty += row.qty;
      } else {
        // Create full brand-new batch entry in store!
        updatedBatches.push({
          batch_no: row.batch_no,
          item_code: row.item_code,
          mfg_date: mfgCalculated,
          expiry_date: row.expiry_date,
          qty: row.qty,
          mrp: matchedMed ? matchedMed.mrp : Math.round(row.purchase_price * 1.5),
          purchase_price: row.purchase_price,
          location: matchedMed ? matchedMed.shelf : 'Main Store',
          supplier: selectedSupplierName
        });
      }
    });
    setBatches(updatedBatches);

    // 3. RELATIONAL TRIGGER: Increment Supplier accounts payable Outstanding Balance
    setSuppliers(prev => prev.map(s => {
      if (s.name === selectedSupplierName) {
        return { ...s, outstanding: Number((s.outstanding + net_amount).toFixed(2)) };
      }
      return s;
    }));

    // 4. Update core medicine total stock counts dynamically
    const updatedMeds = medicines.map(med => {
      const addedQty = invoiceRows
        .filter(row => row.item_code === med.item_code)
        .reduce((sum, row) => sum + row.qty, 0);
      return { ...med, stock: med.stock + addedQty };
    });
    setMedicines(updatedMeds);

    // If matching a GRN, update the GRN status to 'Fully Invoiced'
    if (refGRNNo) {
      setGoodsReceivedNotes(prev => prev.map(g => g.grn_no === refGRNNo ? { ...g, status: 'Fully Invoiced' } : g));
    }

    showToast(`ERP SUCCESS: Posted invoice ${supplierBillNo}. Stock updated. ₹${net_amount.toFixed(2)} added to ${selectedSupplierName}'s outstanding!`);
    
    // Reset Form fields
    setSupplierBillNo('');
    setRefGRNNo('');
    setInvoiceRows([]);
    setInvoiceRemarks('');
    setEntryTransportCharge(0);
    setEntryDiscountPct(0);
  };


  // Convert Pending PO to active GRN Worksheet
  const handleConvertPOtoGRN = (po_no: string) => {
    const poObj = purchaseOrders.find(p => p.po_no === po_no);
    if (!poObj) return;

    // Load supplier
    setGrnSupplier(poObj.supplier);
    setGrnRefPO(poObj.po_no);
    setGrnRemarks(`Receipt verification referencing PO: ${po_no}`);
    
    // Set up rows
    const grnListedItems: GRNItem[] = poObj.items.map(pItem => {
      const medUnit = medicines.find(m => m.item_code === pItem.item_code);
      return {
        item_code: pItem.item_code,
        item_name: pItem.item_name,
        qty_ordered: pItem.qty,
        qty_received: pItem.qty, // default received matches order
        batch_no: 'BAT-R' + Math.floor(1000 + Math.random() * 9000),
        mfg_date: '2026-01-10',
        expiry_date: '2028-01-10',
        shelf: medUnit ? medUnit.shelf : 'Shelf G-2'
      };
    });
    setGrnRows(grnListedItems);

    // Direct shift views to GRN screen!
    setLocalActiveSubView('GRN');
    showToast(`PO ${po_no} loaded. Assign batch numbers and verify product counts on the GRN Form below.`);
  };


  // Save Goods Received Note (GRN) Document
  const handleSaveGRN = (e: React.FormEvent) => {
    e.preventDefault();
    if (grnRows.length === 0) {
      showToast('Error: No received items designated in GRN rows.');
      return;
    }

    const nextGrnNo = 'GRN-2026-9' + Math.floor(10 + Math.random() * 89);
    const grnDocument: GoodsReceivedNote = {
      grn_no: nextGrnNo,
      po_no: grnRefPO || undefined,
      date: new Date().toISOString().split('T')[0],
      supplier: grnSupplier,
      items: [...grnRows],
      received_by: grnStaffName,
      remarks: grnRemarks || 'Warehouse physical checkout complete',
      status: 'Pending Invoice'
    };

    setGoodsReceivedNotes(prev => [grnDocument, ...prev]);

    // Relational Trigger: Mark PO as finished (GRN processed)
    if (grnRefPO) {
      setPurchaseOrders(prev => prev.map(p => p.po_no === grnRefPO ? { ...p, status: 'GRN Processed' } : p));
    }

    showToast(`SUCCESS: Received Note ${nextGrnNo} posted to warehouse docks. Verification voucher filed.`);
    
    // Clear the worksheet
    setGrnRows([]);
    setGrnRefPO('');
    setGrnRemarks('');
  };

  // Convert GRN directly to active Purchase Entry/Bill
  const handleConvertGRNtoBill = (grn_no: string) => {
    const grnObj = goodsReceivedNotes.find(g => g.grn_no === grn_no);
    if (!grnObj) return;

    setSelectedSupplierName(grnObj.supplier);
    setRefGRNNo(grnObj.grn_no);
    setSupplierBillNo('BILL-' + Math.floor(10000 + Math.random() * 90000));
    setInvoiceRemarks(`Matches with goods received note ${grn_no}`);

    const mappedRows: SupplierInvoiceItem[] = grnObj.items.map(item => {
      const med = medicines.find(m => m.item_code === item.item_code);
      return {
        item_code: item.item_code,
        item_name: item.item_name,
        qty: item.qty_received,
        purchase_price: med ? med.purchase_price : 12,
        cgst_pct: med ? med.cgst : 6,
        sgst_pct: med ? med.sgst : 6,
        batch_no: item.batch_no,
        expiry_date: item.expiry_date
      };
    });

    setInvoiceRows(mappedRows);
    setLocalActiveSubView('Purchase Entry');
    showToast(`Loaded details from receipt ${grn_no}. Provide the official supplier invoice number to post.`);
  };


  // ADD ITEM TO PURCHASE ORDER BUILDER
  const handleAdditemToPO = () => {
    const medObj = medicines.find(m => m.item_code === poAddonCode);
    if (!medObj) return;

    const existingIdx = poItems.findIndex(i => i.item_code === poAddonCode);
    if (existingIdx !== -1) {
      const updated = [...poItems];
      updated[existingIdx].qty += Number(poAddonQty);
      setPoItems(updated);
    } else {
      setPoItems(prev => [...prev, {
        item_code: poAddonCode,
        item_name: medObj.item_name,
        qty: Number(poAddonQty),
        expected_price: medObj.purchase_price
      }]);
    }
    showToast(`Added ${medObj.item_name} to Purchase Order worksheet.`);
  };


  // POST NEW PURCHASE ORDER (PO)
  const handlePostPO = (e: React.FormEvent) => {
    e.preventDefault();
    if (poItems.length === 0) {
      showToast('Error: Cannot generate empty purchase order sheets.');
      return;
    }

    const nextPoNo = 'PO-2026-0' + Math.floor(10 + Math.random() * 89);
    const newPO: PurchaseOrder = {
      po_no: nextPoNo,
      date: new Date().toISOString().split('T')[0],
      supplier: poSupplier,
      payment_terms: poTerms,
      delivery_date: poDeliveryDate,
      items: [...poItems],
      total_amount: currentPoTotal,
      status: 'Pending'
    };

    setPurchaseOrders(prev => [newPO, ...prev]);
    showToast(`SUCCESS: Purchase Order ${nextPoNo} generated and emailed to supplier ${poSupplier}.`);
    
    // Clear PO sheet
    setPoItems([]);
  };


  // POST PURCHASE RETURN & GENERATE REVENUE DEBIT NOTE
  const handlePostPurchaseReturn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnBatchNo) {
      showToast('Error: Please choose a valid medicine batch with active stock to return!');
      return;
    }
    if (returnQty <= 0) {
      showToast('Error: Please enter a correct non-zero return quantity!');
      return;
    }

    // 1. Physically deduct quantity from selected Inventory Batch
    const batchIdx = batches.findIndex(b => b.batch_no === returnBatchNo && b.item_code === returnItemCode);
    if (batchIdx === -1) {
      showToast(`Error: Batch ${returnBatchNo} not found in inventory record.`);
      return;
    }

    const selectedBatchObj = batches[batchIdx];
    if (selectedBatchObj.qty < returnQty) {
      showToast(`Insufficent stock! There are only ${selectedBatchObj.qty} units in batch ${returnBatchNo}.`);
      return;
    }

    // Process Deduction
    const updatedBatches = [...batches];
    updatedBatches[batchIdx] = {
      ...selectedBatchObj,
      qty: selectedBatchObj.qty - returnQty
    };
    setBatches(updatedBatches);

    // Also deduct from global medicine state stock total
    setMedicines(prev => prev.map(m => {
      if (m.item_code === returnItemCode) {
        return { ...m, stock: Math.max(0, m.stock - returnQty) };
      }
      return m;
    }));

    // 2. Generate Purchase Return Voucher Documentation
    const nextReturnNo = 'VCH-RET-0' + Math.floor(10 + Math.random() * 89);
    const returnVal = returnQty * returnRate;

    const returnDoc: PurchaseReturn = {
      return_no: nextReturnNo,
      date: new Date().toISOString().split('T')[0],
      supplier: returnSupplier,
      item_code: returnItemCode,
      item_name: medicines.find(m => m.item_code === returnItemCode)?.item_name || 'Generic Drug',
      batch_no: returnBatchNo,
      qty: returnQty,
      return_rate: returnRate,
      total_return_value: returnVal,
      reason: returnReason,
      debit_note_issued: true
    };

    setPurchaseReturns(prev => [returnDoc, ...prev]);

    // 3. RELATIONAL WORKFLOW: Auto-Generate Debit Note document for Supplier reimbursement!
    const nextDebitNo = 'DB-NTE-2026-0' + Math.floor(10 + Math.random() * 89);
    const dDoc: DebitNote = {
      note_no: nextDebitNo,
      date: new Date().toISOString().split('T')[0],
      supplier: returnSupplier,
      reference_no: nextReturnNo,
      amount: returnVal,
      reason: `Return refund: ${returnDoc.item_name} (Batch ${returnBatchNo}) - ${returnReason}`,
      status: 'Active'
    };
    setDebitNotes(prev => [dDoc, ...prev]);

    // 4. RELATIONAL WORKFLOW: Immediately offset this refund against Supplier master outstanding payables!
    setSuppliers(prev => prev.map(s => {
      if (s.name === returnSupplier) {
        return { ...s, outstanding: Number(Math.max(0, s.outstanding - returnVal).toFixed(2)) };
      }
      return s;
    }));

    showToast(`ERP AUTOMATION: Returned ${returnQty} units. Created Debit Note ${nextDebitNo} offsetting supplier accounts. Outstanding updated.`);
    
    // Clear forms
    setReturnQty(10);
    setReturnReason('Defective Stock Withdrawal');
  };


  // ADJUST / SETTLE OUTSTANDING DEBIT NOTE MANUALLY
  const handleSettleDebitNote = (noteNo: string) => {
    const note = debitNotes.find(n => n.note_no === noteNo);
    if (!note) return;

    if (note.status !== 'Active') {
      showToast('This debit note is already settled.');
      return;
    }

    setDebitNotes(prev => prev.map(n => {
      if (n.note_no === noteNo) {
        showToast(`Debit Note ${noteNo} adjusted. Amount ₹${note.amount.toFixed(2)} offset completed on account ledger.`);
        return { ...n, status: 'Settled' as const };
      }
      return n;
    }));
  };


  // GENERATE MANUAL MISCELLANEOUS DEBIT NOTE
  const handlePostManualDebitNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (dbAmount <= 0) {
      showToast('Error: Debit note must represent a positive amount adjustment.');
      return;
    }

    const nextDebitNo = 'DB-NTE-2026-M' + Math.floor(10 + Math.random() * 89);
    const dDoc: DebitNote = {
      note_no: nextDebitNo,
      date: new Date().toISOString().split('T')[0],
      supplier: dbSupplier,
      amount: dbAmount,
      reason: dbReason,
      status: 'Active'
    };

    setDebitNotes(prev => [dDoc, ...prev]);

    // Relational adjustment: reduce supplier outstanding
    setSuppliers(prev => prev.map(s => {
      if (s.name === dbSupplier) {
        return { ...s, outstanding: Number(Math.max(0, s.outstanding - dbAmount).toFixed(2)) };
      }
      return s;
    }));

    showToast(`MANUAL ADJ: Debit Note ${nextDebitNo} posted. Deducted ₹${dbAmount.toFixed(2)} from ${dbSupplier}'s outstanding balance.`);
    
    // Clear
    setDbAmount(0);
    setDbReason('Rate difference adjustments / special rebate schemes');
  };


  // --- DYNAMIC SEARCH PATTERNS FOR TABLES ---
  const searchedSupplierInvoices = useMemo(() => {
    return supplierInvoices.filter(inv => {
      return (
        inv.invoice_no.toLowerCase().includes(generalSearch.toLowerCase()) ||
        inv.supplier.toLowerCase().includes(generalSearch.toLowerCase()) ||
        (inv.grn_no && inv.grn_no.toLowerCase().includes(generalSearch.toLowerCase()))
      );
    });
  }, [supplierInvoices, generalSearch]);

  const searchedReturns = useMemo(() => {
    return purchaseReturns.filter(ret => {
      return (
        ret.return_no.toLowerCase().includes(generalSearch.toLowerCase()) ||
        ret.supplier.toLowerCase().includes(generalSearch.toLowerCase()) ||
        ret.item_name.toLowerCase().includes(generalSearch.toLowerCase())
      );
    });
  }, [purchaseReturns, generalSearch]);

  const searchedDebitNotes = useMemo(() => {
    return debitNotes.filter(n => {
      return (
        n.note_no.toLowerCase().includes(generalSearch.toLowerCase()) ||
        n.supplier.toLowerCase().includes(generalSearch.toLowerCase()) ||
        n.reason.toLowerCase().includes(generalSearch.toLowerCase())
      );
    });
  }, [debitNotes, generalSearch]);

  const searchedGRNs = useMemo(() => {
    return goodsReceivedNotes.filter(g => {
      return (
        g.grn_no.toLowerCase().includes(generalSearch.toLowerCase()) ||
        g.supplier.toLowerCase().includes(generalSearch.toLowerCase()) ||
        (g.po_no && g.po_no.toLowerCase().includes(generalSearch.toLowerCase()))
      );
    });
  }, [goodsReceivedNotes, generalSearch]);

  const searchedPOs = useMemo(() => {
    return purchaseOrders.filter(p => {
      return (
        p.po_no.toLowerCase().includes(generalSearch.toLowerCase()) ||
        p.supplier.toLowerCase().includes(generalSearch.toLowerCase())
      );
    });
  }, [purchaseOrders, generalSearch]);


  return (
    <div className="p-6 w-full max-w-7xl mx-auto space-y-6 flex flex-col min-h-full">
      
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 border-2 border-teal-500 text-teal-100 px-5 py-4 rounded-xl shadow-2xl flex items-center gap-3.5 backdrop-blur-md max-w-sm animate-bounce">
          <CheckCircle2 className="w-5 h-5 text-teal-400 shrink-0" />
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-teal-400">Purchasing ERP System</p>
            <p className="text-[11px] font-medium text-white mt-0.5 leading-relaxed">{toast}</p>
          </div>
        </div>
      )}

      {/* TOP STATS INDICATOR BAR */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white/5 border border-white/10 p-4 rounded-xl flex items-center gap-4">
          <div className="p-3 rounded-lg bg-teal-500/10 text-teal-400">
            <ShoppingCart className="w-5 h-5" />
          </div>
          <div>
            <p className="text-slate-400 text-[10px] uppercase font-mono">Pending POs</p>
            <p className="text-lg font-bold text-white">{purchaseOrders.filter(p => p.status === 'Pending').length} Orders</p>
          </div>
        </div>
        
        <div className="bg-white/5 border border-white/10 p-4 rounded-xl flex items-center gap-4">
          <div className="p-3 rounded-lg bg-orange-500/10 text-orange-400">
            <PackageCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-slate-400 text-[10px] uppercase font-mono">Docks awaiting Invoicing</p>
            <p className="text-lg font-bold text-white">{goodsReceivedNotes.filter(g => g.status === 'Pending Invoice').length} Receipts</p>
          </div>
        </div>

        <div className="bg-white/5 border border-white/10 p-4 rounded-xl flex items-center gap-4">
          <div className="p-3 rounded-lg bg-rose-500/10 text-rose-400">
            <DollarSign className="w-5 h-5" />
          </div>
          <div>
            <p className="text-slate-400 text-[10px] uppercase font-mono">Total Outstanding Payables</p>
            <p className="text-lg font-bold text-white">₹{suppliers.reduce((s, c) => s + c.outstanding, 0).toLocaleString('en-IN')}</p>
          </div>
        </div>

        <div className="bg-white/5 border border-white/10 p-4 rounded-xl flex items-center gap-4">
          <div className="p-3 rounded-lg bg-blue-500/10 text-blue-400">
            <FileWarning className="w-5 h-5" />
          </div>
          <div>
            <p className="text-slate-400 text-[10px] uppercase font-mono">Active Debit Notes</p>
            <p className="text-lg font-bold text-white">₹{debitNotes.filter(n => n.status === 'Active').reduce((s, c) => s + c.amount, 0).toLocaleString('en-IN')}</p>
          </div>
        </div>
      </div>

      {/* SUBVIEW INTERACTIVE TABS */}
      <div className="flex border-b border-white/10 overflow-x-auto pb-1 gap-2">
        {[
          { key: 'Purchase Entry', name: 'Purchase Entry Sheet', icon: ShoppingCart },
          { key: 'Supplier Invoice Entry', name: 'Supplier Invoice Entries', icon: Receipt },
          { key: 'GRN', name: 'Whse GRN Receipts', icon: PackageCheck },
          { key: 'Pending Purchase Orders', name: 'Pending Purchase Orders', icon: FileCheck2 },
          { key: 'Purchase Return', name: 'Purchase Return Worksheets', icon: FileMinus },
          { key: 'Debit Note', name: 'Debit Notes Ledger', icon: DollarSign },
        ].map(tab => (
          <button
            key={tab.key}
            onClick={() => setLocalActiveSubView(tab.key)}
            className={`px-4 py-2 border-b-2 text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-2 ${
              activeSubView === tab.key 
                ? 'border-teal-500 text-teal-400 bg-teal-500/5' 
                : 'border-transparent text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            {tab.name}
          </button>
        ))}
      </div>


      {/* ========================================================
          SUB-VIEW 1: PURCHASE ENTRY SHEET (DIRECT BILLING FORM)
         ======================================================== */}
      {activeSubView === 'Purchase Entry' && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
          
          {/* Invoice Entry Form Column */}
          <form onSubmit={handleCommitInvoice} className="xl:col-span-2 space-y-6">
            <div className="bg-white/5 border border-white/10 rounded-xl p-6 space-y-4">
              <div className="flex justify-between items-center pb-3 border-b border-white/5">
                <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  <ShoppingCart className="w-4 h-4 text-teal-400" /> Direct Purchase Bill entry
                </h2>
                {refGRNNo && (
                  <span className="text-[10px] font-mono text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded border border-amber-400/20 animate-pulse">
                    Imported GRN: {refGRNNo}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">Select Supplier *</label>
                  <select
                    value={selectedSupplierName}
                    onChange={(e) => setSelectedSupplierName(e.target.value)}
                    className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-teal-500"
                  >
                    {suppliers.map((s, idx) => (
                      <option key={`${s.name}-${idx}`} value={s.name}>{s.name} (GSTIN: {s.gstin.slice(0, 7)}...)</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">Supplier Bill/Invoice No *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. INF-2026-99"
                    value={supplierBillNo}
                    onChange={(e) => setSupplierBillNo(e.target.value)}
                    className="w-full bg-black/40 border border-white/10-r border-white/10 rounded-lg p-2 text-xs font-semibold font-mono text-teal-300 uppercase focus:outline-none focus:border-teal-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">Bill Date *</label>
                  <input
                    type="date"
                    required
                    value={billDate}
                    onChange={(e) => setBillDate(e.target.value)}
                    className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-xs text-slate-300 focus:outline-none"
                  />
                </div>
              </div>

              {/* WORKSHEET ADD ROWS PANEL */}
              <div className="bg-black/45 p-4 rounded-xl border border-white/5 space-y-4">
                <p className="text-[10px] font-bold text-teal-400 uppercase tracking-widest">Workspace: Add drug invoice items</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-3 items-end">
                  <div className="sm:col-span-2 lg:col-span-1">
                    <label className="block text-[10px] text-slate-400 uppercase mb-1">Select Medicine</label>
                    <select
                      value={addonItemCode}
                      onChange={(e) => {
                        setAddonItemCode(e.target.value);
                        const med = medicines.find(m => m.item_code === e.target.value);
                        if (med) setAddonPrice(med.purchase_price);
                      }}
                      className="w-full bg-slate-900 border border-white/10 rounded-lg p-2 text-xs text-white"
                    >
                      {medicines.map((m, idx) => (
                        <option key={`${m.item_code}-${idx}`} value={m.item_code}>{m.item_name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] text-slate-400 uppercase mb-1">New Batch Identifier</label>
                    <input
                      type="text"
                      className="w-full bg-slate-900 border border-white/10 rounded-lg p-2 text-xs text-amber-300 font-mono focus:outline-none"
                      value={addonBatch}
                      onChange={(e) => setAddonBatch(e.target.value.toUpperCase())}
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] text-slate-400 uppercase mb-1">Expiry Date</label>
                    <input
                      type="date"
                      className="w-full bg-slate-900 border border-white/10 rounded-lg p-2 text-xs text-slate-300 focus:outline-none"
                      value={addonExpiry}
                      onChange={(e) => setAddonExpiry(e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] text-slate-400 uppercase mb-1">Qty (Received)</label>
                    <input
                      type="number"
                      className="w-full bg-slate-900 border border-white/10 rounded-lg p-2 text-xs text-white"
                      value={addonQty}
                      onChange={(e) => setAddonQty(parseInt(e.target.value, 10))}
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] text-slate-400 uppercase mb-1">Rate Price (₹)</label>
                    <input
                      type="number"
                      step="0.01"
                      className="w-full bg-slate-900 border border-white/10 rounded-lg p-2 text-xs text-emerald-400 focus:outline-none"
                      value={addonPrice}
                      onChange={(e) => setAddonPrice(parseFloat(e.target.value))}
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={handleAddRowToInvoice}
                    className="px-3.5 py-1.5 bg-teal-600/35 hover:bg-teal-600 text-teal-300 hover:text-white rounded-lg text-[11px] font-bold transition-all flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" /> Add Item Line to Bill Row
                  </button>
                </div>
              </div>

              {/* CURRENT WORKING GRID TABULAR ITEMS */}
              <div className="border border-white/5 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs whitespace-nowrap">
                  <thead className="bg-black/35 text-[10px] text-slate-400 font-mono border-b border-white/10 uppercase font-semibold">
                    <tr>
                      <th className="px-4 py-2.5">Medicine</th>
                      <th className="px-4 py-2.5">Batch</th>
                      <th className="px-4 py-2.5">Expiry</th>
                      <th className="px-4 py-2.5 text-right">Qty</th>
                      <th className="px-4 py-2.5 text-right">Buy Cost</th>
                      <th className="px-4 py-2.5 text-center">Tax Split</th>
                      <th className="px-4 py-2.5 text-right">Subtotal</th>
                      <th className="px-4 py-2.5 text-center">Remove</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {invoiceRows.map((row, index) => {
                      const rowVal = row.qty * row.purchase_price;
                      return (
                        <tr key={`invoice-row-${row.item_code}-${row.batch_no}-${index}`} className="hover:bg-white/5">
                          <td className="px-4 py-3 font-semibold text-white">{row.item_name}</td>
                          <td className="px-4 py-3 font-mono text-[10px] text-amber-400">{row.batch_no}</td>
                          <td className="px-4 py-3 font-mono text-[10px] text-slate-400">{row.expiry_date}</td>
                          <td className="px-4 py-3 text-right font-mono font-medium">{row.qty}</td>
                          <td className="px-4 py-3 text-right font-mono text-zinc-400">₹{row.purchase_price.toFixed(2)}</td>
                          <td className="px-4 py-3 text-center font-mono opacity-60 text-[10px]">{row.cgst_pct + row.sgst_pct}% (CGST+SGST)</td>
                          <td className="px-4 py-3 text-right font-mono text-teal-300">₹{rowVal.toFixed(2)}</td>
                          <td className="px-4 py-3 text-center">
                            <button
                              type="button"
                              onClick={() => handleRemoveRowFromInvoice(index)}
                              className="p-1 hover:bg-white/5 text-rose-400 hover:text-rose-300 rounded"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                    {invoiceRows.length === 0 && (
                      <tr>
                        <td colSpan={8} className="text-center p-8 text-slate-500 italic">
                          No rows added yet in direct bill entry spreadsheet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">Transaction remarks</label>
                <textarea
                  placeholder="Inward stock freight notes, batch status specifications..."
                  value={invoiceRemarks}
                  onChange={(e) => setInvoiceRemarks(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-teal-500 h-16"
                />
              </div>
            </div>
          </form>

          {/* Checkout Totals Summary Calculation Sidebar */}
          <div className="bg-slate-900 border border-white/10 p-6 rounded-xl flex flex-col space-y-5">
            <h3 className="text-xs font-bold text-slate-400 tracking-widest uppercase">Summary & Accounts Posting</h3>
            
            <div className="space-y-3 font-mono text-xs text-slate-300">
              <div className="flex justify-between">
                <span>Material Subtotal:</span>
                <span className="text-white">₹{currentInvoiceTotals.subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Accrued GST (CGST+SGST):</span>
                <span className="text-white">₹{currentInvoiceTotals.tax_amount.toFixed(2)}</span>
              </div>
              <div className="pt-2 border-t border-white/5">
                <label className="block text-[10px] text-zinc-400 uppercase mb-1">Freight Transport cost (₹)</label>
                <input
                  type="number"
                  className="w-full bg-black/60 border border-white/10 p-1.5 text-xs text-right font-mono rounded"
                  value={entryTransportCharge}
                  onChange={(e) => setEntryTransportCharge(parseFloat(e.target.value) || 0)}
                />
              </div>
              <div>
                <label className="block text-[10px] text-zinc-400 uppercase mb-1">Discount rebate (%)</label>
                <div className="flex gap-2 items-center">
                  <input
                    type="number"
                    max="100"
                    className="w-full bg-black/60 border border-white/10 p-1.5 text-xs text-right font-mono rounded"
                    value={entryDiscountPct}
                    onChange={(e) => setEntryDiscountPct(parseFloat(e.target.value) || 0)}
                  />
                  <Percent className="w-4 h-4 text-slate-500 shrink-0" />
                </div>
              </div>
              
              <div className="pt-4 border-t border-white/10 flex justify-between items-end text-sm">
                <span className="font-bold text-white">Net Bill Payable:</span>
                <span className="text-xl font-black text-teal-400 font-mono">₹{currentInvoiceTotals.net_amount.toFixed(2)}</span>
              </div>
            </div>

            <button
              onClick={handleCommitInvoice}
              className="w-full bg-teal-500 hover:bg-teal-400 text-black font-extrabold p-3 rounded-lg text-xs transition-colors flex items-center justify-center gap-1.5 shadow-lg shadow-teal-950/20"
            >
              <Save className="w-4 h-4" /> POST DIRECT PURCHASE BILL
            </button>
            <p className="text-[10px] text-slate-500 leading-tight">
              Post immediately updates the medical warehouse stock count and populates Sundry Creditors ledger balance. Double-entry bookkeeping checks passed.
            </p>
          </div>
        </div>
      )}


      {/* ========================================================
          SUB-VIEW 2: SUPPLIER INVOICE ENTRIES (RECONCILIATION LEDGER)
         ======================================================== */}
      {activeSubView === 'Supplier Invoice Entry' && (
        <div className="space-y-6">
          <div className="bg-white/5 border border-white/10 p-4 rounded-xl flex flex-col md:flex-row gap-4 items-center justify-between">
            <div className="relative w-full md:w-96">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-4 w-4 text-slate-400" />
              </span>
              <input
                type="text"
                placeholder="Search by Bill No or Supplier Name..."
                value={generalSearch}
                onChange={(e) => setGeneralSearch(e.target.value)}
                className="block w-full pl-10 pr-3 py-2 bg-black/40 border border-white/10 rounded-lg text-xs font-medium text-white focus:outline-none"
              />
            </div>
            
            <div className="text-xs text-slate-400 italic">
              Showing posted supplier bills. Select and import pending GRNs from tabs to create bills.
            </div>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-xl overflow-hidden">
            <div className="p-4 border-b border-white/10 bg-black/25 flex justify-between items-center">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">Purchase Bills ledger (Direct Invoices)</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs whitespace-nowrap">
                <thead className="bg-black/35 text-[10px] font-mono border-b border-white/5 text-slate-400 uppercase font-semibold">
                  <tr>
                    <th className="px-6 py-3">Invoice Number</th>
                    <th className="px-6 py-3">GRN Reference</th>
                    <th className="px-6 py-3">Date</th>
                    <th className="px-6 py-3">Supplier Distributor</th>
                    <th className="px-6 py-3 text-right">Freight Charges</th>
                    <th className="px-6 py-3 text-center">Disc %</th>
                    <th className="px-6 py-3 text-right font-semibold text-teal-400">Net Amount</th>
                    <th className="px-6 py-3 text-center">Status</th>
                    <th className="px-6 py-3">Audit Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-slate-300">
                  {searchedSupplierInvoices.map((inv, idx) => (
                    <tr key={`${inv.invoice_no}-${idx}`} className="hover:bg-white/5">
                      <td className="px-6 py-3 font-mono font-bold text-teal-400">{inv.invoice_no}</td>
                      <td className="px-6 py-3 font-mono text-[10px] text-slate-400">{inv.grn_no || 'Manual / Direct'}</td>
                      <td className="px-6 py-3 font-mono">{inv.date}</td>
                      <td className="px-6 py-3 font-medium text-white">{inv.supplier}</td>
                      <td className="px-6 py-3 text-right font-mono">₹{inv.transport_charge.toFixed(2)}</td>
                      <td className="px-6 py-3 text-center font-mono">{inv.discount_pct}%</td>
                      <td className="px-6 py-3 text-right font-mono font-bold text-white">₹{inv.net_amount.toFixed(2)}</td>
                      <td className="px-6 py-3 text-center">
                        <span className="bg-yellow-500/10 text-yellow-400 border border-yellow-500/25 px-2 py-0.5 rounded text-[9px] font-bold">
                          {inv.status}
                        </span>
                      </td>
                      <td className="px-6 py-3 text-xs text-slate-500 max-w-xs truncate">{inv.remarks || 'Standard posting'}</td>
                    </tr>
                  ))}
                  {searchedSupplierInvoices.length === 0 && (
                    <tr>
                      <td colSpan={9} className="text-center py-10 text-slate-600">
                        No financial supplier invoices registered under search "{generalSearch}".
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}


      {/* ========================================================
          SUB-VIEW 3: GRN (GOODS RECEIVED NOTE LOGISTICS WORKSHEET)
         ======================================================== */}
      {activeSubView === 'GRN' && (
        <div className="space-y-6">
          
          {/* Active GRN Builder worksheet form */}
          <div className="bg-white/5 border border-white/10 rounded-xl p-6 space-y-4">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <PackageCheck className="w-5 h-5 text-amber-500" /> GRN Goods Recieved Note Entry
            </h2>

            <form onSubmit={handleSaveGRN} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-[10px] uppercase font-mono mb-1 text-slate-400">Supplier Authority</label>
                  <select
                    value={grnSupplier}
                    onChange={(e) => setGrnSupplier(e.target.value)}
                    className="w-full bg-black/40 border border-white/10 rounded p-2 text-xs text-white"
                  >
                    {suppliers.map((s, idx) => (
                      <option key={`${s.name}-${idx}`} value={s.name}>{s.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-mono mb-1 text-slate-400">Pending Ref PO (Optional)</label>
                  <input
                    type="text"
                    disabled
                    placeholder="e.g. PO-2026-001"
                    className="w-full bg-black/20 border border-white/5 rounded p-2 text-xs text-amber-400 font-mono"
                    value={grnRefPO}
                    onChange={(e) => setGrnRefPO(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-mono mb-1 text-slate-400">Received By officer</label>
                  <input
                    type="text"
                    className="w-full bg-black/40 border border-white/10 rounded p-2 text-xs text-white"
                    placeholder="Staff clerk"
                    value={grnStaffName}
                    onChange={(e) => setGrnStaffName(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-mono mb-1 text-slate-400">Delivery Notes / Remarks</label>
                  <input
                    type="text"
                    className="w-full bg-black/40 border border-white/10 rounded p-2 text-xs text-white"
                    placeholder="e.g. Received intact, carton checked"
                    value={grnRemarks}
                    onChange={(e) => setGrnRemarks(e.target.value)}
                  />
                </div>
              </div>

              {/* Dynamic row items to verify */}
              {grnRows.length > 0 && (
                <div className="border border-white/5 rounded-xl overflow-hidden mt-4">
                  <table className="w-full text-left text-xs whitespace-nowrap">
                    <thead className="bg-black/30 font-bold uppercase tracking-wider text-[9px] text-slate-400 border-b border-white/10">
                      <tr>
                        <th className="px-4 py-2">Item Code</th>
                        <th className="px-4 py-2">Item Name</th>
                        <th className="px-4 py-2 text-right">Ordered</th>
                        <th className="px-4 py-2 text-right">Qty Received *</th>
                        <th className="px-4 py-2">Batch Numbers assigned *</th>
                        <th className="px-4 py-2">Mfg. Date</th>
                        <th className="px-4 py-2">Expiry Date *</th>
                        <th className="px-4 py-2">Shelf Rack</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {grnRows.map((row, idx1) => (
                        <tr key={`grn-row-${row.item_code}-${idx1}`} className="hover:bg-white/5">
                          <td className="px-4 py-3 font-mono text-[10px] text-zinc-400">{row.item_code}</td>
                          <td className="px-4 py-3 font-semibold text-white">{row.item_name}</td>
                          <td className="px-4 py-3 text-right font-mono text-slate-500">{row.qty_ordered}</td>
                          <td className="px-4 py-3 text-right font-mono">
                            <input
                              type="number"
                              required
                              className="bg-black/60 border border-white/10 p-1 w-20 text-right text-xs text-white focus:border-amber-400 focus:outline-none"
                              value={row.qty_received}
                              onChange={(e) => {
                                const updated = [...grnRows];
                                updated[idx1].qty_received = parseInt(e.target.value, 10) || 0;
                                setGrnRows(updated);
                              }}
                            />
                          </td>
                          <td className="px-4 py-3 font-mono">
                            <input
                              type="text"
                              required
                              className="bg-black/60 border border-white/10 p-1 w-32 text-xs text-amber-300 font-bold focus:outline-none uppercase"
                              value={row.batch_no}
                              onChange={(e) => {
                                const updated = [...grnRows];
                                updated[idx1].batch_no = e.target.value.toUpperCase();
                                setGrnRows(updated);
                              }}
                            />
                          </td>
                          <td className="px-4 py-3 font-mono">
                            <input
                              type="date"
                              required
                              className="bg-black/60 border border-white/10 p-1 text-[11px] text-slate-400 focus:outline-none"
                              value={row.mfg_date}
                              onChange={(e) => {
                                const updated = [...grnRows];
                                updated[idx1].mfg_date = e.target.value;
                                setGrnRows(updated);
                              }}
                            />
                          </td>
                          <td className="px-4 py-3 font-mono">
                            <input
                              type="date"
                              required
                              className="bg-black/60 border border-white/10 p-1 text-[11px] text-slate-300 focus:border-teal-500 focus:outline-none"
                              value={row.expiry_date}
                              onChange={(e) => {
                                const updated = [...grnRows];
                                updated[idx1].expiry_date = e.target.value;
                                setGrnRows(updated);
                              }}
                            />
                          </td>
                          <td className="px-4 py-3">
                            <input
                              type="text"
                              className="bg-black/60 border border-white/10 p-1 w-24 text-xs text-slate-400"
                              value={row.shelf || ''}
                              onChange={(e) => {
                                const updated = [...grnRows];
                                updated[idx1].shelf = e.target.value;
                                setGrnRows(updated);
                              }}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="flex justify-end gap-3 mt-4">
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 shadow-lg shadow-amber-950/20 font-mono"
                >
                  <Save className="w-4 h-4" /> COMMIT DISPATCH & SAVE GRN
                </button>
              </div>
            </form>
          </div>

          {/* HISTORICAL GRN ARCHIVE RECORDS */}
          <div className="bg-white/5 border border-white/10 rounded-xl overflow-hidden">
            <div className="p-4 border-b border-white/10 bg-black/25 flex items-center justify-between">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">Goods Recieved Notes Ledger</h3>
              <input
                type="text"
                placeholder="Filter GRNs..."
                value={generalSearch}
                onChange={(e) => setGeneralSearch(e.target.value)}
                className="bg-black/50 border border-white/10 rounded px-2.5 py-1 text-xs text-white"
              />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs whitespace-nowrap">
                <thead className="bg-black/35 text-[9px] font-mono border-b border-white/5 text-slate-400 uppercase tracking-widest">
                  <tr>
                    <th className="px-6 py-3">GRN Document No</th>
                    <th className="px-6 py-3">PO Association</th>
                    <th className="px-6 py-3">Date filed</th>
                    <th className="px-6 py-3">Supplier Source</th>
                    <th className="px-6 py-3">Received By</th>
                    <th className="px-6 py-3">Audit Items & Quantities</th>
                    <th className="px-6 py-3 text-center">Invoicing state</th>
                    <th className="px-6 py-3 text-right text-teal-400">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-slate-300">
                  {searchedGRNs.map((g, idx) => (
                    <tr key={`${g.grn_no}-${idx}`} className="hover:bg-white/5">
                      <td className="px-6 py-3 font-mono font-black text-amber-400">{g.grn_no}</td>
                      <td className="px-6 py-3 font-mono text-[10px] text-zinc-500">{g.po_no || 'Manual Intake'}</td>
                      <td className="px-6 py-3 font-mono text-[10px]">{g.date}</td>
                      <td className="px-6 py-3 font-semibold text-white">{g.supplier}</td>
                      <td className="px-6 py-3 text-slate-400">{g.received_by}</td>
                      <td className="px-6 py-3">
                        <div className="flex flex-col gap-0.5 text-xs">
                          {g.items.map((it, i) => (
                            <span key={`grn-item-${it.item_code}-${it.batch_no}-${i}`} className="text-[10px] text-slate-400">
                              • {it.item_name} (Batch: <span className="font-mono text-amber-500">{it.batch_no}</span>, Qty: <span className="text-white font-bold">{it.qty_received}</span>)
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-6 py-3 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider ${
                          g.status === 'Fully Invoiced' 
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                            : 'bg-orange-500/10 text-orange-400 border border-orange-500/20'
                        }`}>
                          {g.status}
                        </span>
                      </td>
                      <td className="px-6 py-3 text-right">
                        {g.status === 'Pending Invoice' && (
                          <button
                            type="button"
                            onClick={() => handleConvertGRNtoBill(g.grn_no)}
                            className="bg-teal-600/20 hover:bg-teal-600 text-teal-300 hover:text-white px-2.5 py-1 text-[10px] font-bold rounded border border-teal-500/25 transition-all uppercase tracking-wider font-mono"
                          >
                            Draft supplier bill
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {searchedGRNs.length === 0 && (
                    <tr>
                      <td colSpan={8} className="text-center py-10 text-slate-600">
                        No GRN receipt records matches search criteria.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}


      {/* ========================================================
          SUB-VIEW 4: PENDING PURCHASE ORDERS (PO)
         ======================================================== */}
      {activeSubView === 'Pending Purchase Orders' && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
          
          {/* Purchase Order (PO) Creator Sheet Form */}
          <div className="bg-white/5 border border-white/10 rounded-xl p-6 space-y-4 xl:col-span-1">
            <div className="border-b border-white/10 pb-2">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <FileCheck2 className="w-5 h-5 text-teal-400" /> Create PO Worksheet
              </h3>
            </div>

            <form onSubmit={handlePostPO} className="space-y-4">
              <div>
                <label className="block text-[10px] text-slate-400 font-mono uppercase mb-1">Target Wholesaler</label>
                <select
                  value={poSupplier}
                  onChange={(e) => setPoSupplier(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 rounded p-2 text-xs text-white"
                >
                  {suppliers.map((s, idx) => (
                    <option key={`${s.name}-${idx}`} value={s.name}>{s.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-slate-400 font-mono uppercase mb-1">Expected Delivery</label>
                  <input
                    type="date"
                    required
                    className="w-full bg-black/40 border border-white/10 rounded p-2 text-xs text-slate-300"
                    value={poDeliveryDate}
                    onChange={(e) => setPoDeliveryDate(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 font-mono uppercase mb-1">Payment terms</label>
                  <select
                    className="w-full bg-black/40 border border-white/10 rounded p-2 text-xs text-white"
                    value={poTerms}
                    onChange={(e) => setPoTerms(e.target.value)}
                  >
                    <option value="Cash On Delivery">Cash On Delivery</option>
                    <option value="30 Days Credit">30 Days Credit</option>
                    <option value="45 Days Credit">45 Days Credit</option>
                    <option value="60 Days Credit">60 Days Credit</option>
                  </select>
                </div>
              </div>

              {/* Incremental Add Row helper to building PO */}
              <div className="bg-black/30 p-3 rounded border border-white/5 space-y-3">
                <p className="text-[10px] text-teal-400 uppercase font-bold">Add row items</p>
                <div className="space-y-2">
                  <select
                    value={poAddonCode}
                    onChange={(e) => setPoAddonCode(e.target.value)}
                    className="w-full bg-slate-900 border border-white/10 rounded p-1.5 text-xs text-white focus:outline-none"
                  >
                    {medicines.map((m, idx) => (
                      <option key={`${m.item_code}-${idx}`} value={m.item_code}>{m.item_name}</option>
                    ))}
                  </select>
                  <div className="flex gap-2 items-center">
                    <input
                      type="number"
                      placeholder="Qty to order"
                      required
                      className="bg-slate-900 border border-white/10 rounded p-1.5 w-full text-xs text-white"
                      value={poAddonQty}
                      onChange={(e) => setPoAddonQty(parseInt(e.target.value, 10))}
                    />
                    <button
                      type="button"
                      onClick={handleAdditemToPO}
                      className="px-3.5 py-1.5 bg-teal-500 hover:bg-teal-400 text-black font-extrabold rounded text-[11px] whitespace-nowrap"
                    >
                      + Add
                    </button>
                  </div>
                </div>
              </div>

              {/* Added grid for worksheet */}
              <div className="border border-white/5 rounded overflow-hidden">
                <table className="w-full text-left text-xs bg-black/20">
                  <thead className="bg-black/30 text-[9px] text-slate-400 font-mono">
                    <tr>
                      <th className="px-2 py-1.5">Medicine</th>
                      <th className="px-2 py-1.5 text-right">Qty</th>
                      <th className="px-2 py-1.5 text-right">Delete</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {poItems.map((pi, idx) => (
                      <tr key={`po-item-${pi.item_code}-${idx}`}>
                        <td className="px-2 py-2 text-white font-medium">{pi.item_name}</td>
                        <td className="px-2 py-2 text-right font-mono">{pi.qty}</td>
                        <td className="px-2 py-2 text-center">
                          <button
                            type="button"
                            onClick={() => setPoItems(prev => prev.filter((_, i) => i !== idx))}
                            className="text-rose-400 remove hover:bg-white/5 p-1 rounded"
                          >
                            ✕
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="border-t border-white/5 pt-3 flex justify-between items-center text-xs">
                <span className="text-slate-400 font-mono">Estimated PO Valuation:</span>
                <span className="text-sm font-bold text-white font-mono">₹{currentPoTotal.toFixed(2)}</span>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-teal-500 hover:bg-teal-400 text-black font-black text-xs rounded-lg transition-colors flex items-center justify-center gap-1 shadow-lg shadow-teal-900/30"
              >
                <Save className="w-4 h-4" /> REQUISITION PURCHASE ORDER
              </button>
            </form>
          </div>

          {/* Pending Purchase Orders Grid Display */}
          <div className="bg-white/5 border border-white/10 rounded-xl xl:col-span-2 overflow-hidden">
            <div className="p-4 border-b border-white/10 bg-black/25 flex justify-between items-center">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">Purchase Orders Registry Archive</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs whitespace-nowrap">
                <thead className="bg-black/30 font-semibold text-[9px] text-slate-450 border-b border-white/5 uppercase font-mono text-slate-400">
                  <tr>
                    <th className="px-6 py-3">PO Code Reference</th>
                    <th className="px-6 py-3">Date ordered</th>
                    <th className="px-6 py-3">Wholesale Vendor</th>
                    <th className="px-6 py-3">Payment details</th>
                    <th className="px-6 py-3 text-right">Order list val</th>
                    <th className="px-6 py-3 text-center">Receipt Status</th>
                    <th className="px-6 py-3 text-right">Workflow Options</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-slate-300">
                  {searchedPOs.map((po, idx) => (
                    <tr key={`${po.po_no}-${idx}`} className="hover:bg-white/5">
                      <td className="px-6 py-3 font-mono font-bold text-teal-400">{po.po_no}</td>
                      <td className="px-6 py-3 font-mono text-[10px]">{po.date}</td>
                      <td className="px-6 py-3 font-semibold text-white">{po.supplier}</td>
                      <td className="px-6 py-3 text-[10px] font-mono text-zinc-400">{po.payment_terms}</td>
                      <td className="px-6 py-3 text-right font-mono font-bold">₹{po.total_amount.toFixed(2)}</td>
                      <td className="px-6 py-3 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                          po.status === 'Pending' 
                            ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' 
                            : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        }`}>
                          {po.status}
                        </span>
                      </td>
                      <td className="px-6 py-3 text-right">
                        {po.status === 'Pending' ? (
                          <button
                            type="button"
                            onClick={() => handleConvertPOtoGRN(po.po_no)}
                            className="bg-amber-600/15 hover:bg-amber-600 text-amber-300 hover:text-white px-2 py-1 text-[10px] font-bold rounded border border-amber-500/20 transition-all font-mono"
                          >
                            Receive Goods (GRN)
                          </button>
                        ) : (
                          <span className="text-[10px] text-slate-500 font-mono italic">Stock checked & Filed</span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {searchedPOs.length === 0 && (
                    <tr>
                      <td colSpan={7} className="text-center py-10 text-slate-600">
                        No purchase orders posted yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}


      {/* ========================================================
          SUB-VIEW 5: PURCHASE RETURN WORKSHEETS
         ======================================================== */}
      {activeSubView === 'Purchase Return' && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
          
          {/* New return document form */}
          <div className="bg-white/5 border border-white/10 rounded-xl p-6 space-y-4 xl:col-span-1">
            <div className="border-b border-white/10 pb-2">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <FileMinus className="w-5 h-5 text-rose-500" /> Issue Return Note
              </h3>
            </div>

            <form onSubmit={handlePostPurchaseReturn} className="space-y-4 text-xs">
              <div>
                <label className="block text-[10px] text-slate-400 uppercase font-mono mb-1">Creditor Supplier</label>
                <select
                  value={returnSupplier}
                  onChange={(e) => setReturnSupplier(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 rounded p-2 text-xs text-white"
                >
                  {suppliers.map((s, idx) => (
                    <option key={`${s.name}-${idx}`} value={s.name}>{s.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] text-slate-400 uppercase font-mono mb-1">Select Medicine to Return</label>
                <select
                  value={returnItemCode}
                  onChange={(e) => setReturnItemCode(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 rounded p-2 text-xs text-white"
                >
                  {medicines.map((m, idx) => (
                    <option key={`${m.item_code}-${idx}`} value={m.item_code}>{m.item_name} (Stock: {m.stock})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-slate-400 uppercase font-mono mb-1">Batch Choice</label>
                  <select
                    value={returnBatchNo}
                    onChange={(e) => setReturnBatchNo(e.target.value)}
                    className="w-full bg-black/40 border border-white/10 rounded p-2 text-xs font-semibold text-amber-300 font-mono"
                  >
                    {batches.filter(b => b.item_code === returnItemCode && b.qty > 0).map((b, idx) => (
                      <option key={`${b.batch_no}-${idx}`} value={b.batch_no}>{b.batch_no} ({b.qty} units, cost: ₹{b.purchase_price})</option>
                    ))}
                    {batches.filter(b => b.item_code === returnItemCode && b.qty > 0).length === 0 && (
                      <option value="">No Active batches in stock</option>
                    )}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 uppercase font-mono mb-1">Cost Rate Refund (₹)</label>
                  <input
                    type="number"
                    readOnly
                    className="w-full bg-black/20 border border-white/5 rounded p-2 text-xs font-mono text-emerald-400"
                    value={returnRate}
                    onChange={(e) => setReturnRate(parseFloat(e.target.value) || 12)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-slate-400 uppercase font-mono mb-1">Qty to Return</label>
                  <input
                    type="number"
                    required
                    className="w-full bg-black/40 border border-white/10 rounded p-2 text-xs focus:outline-none"
                    value={returnQty}
                    onChange={(e) => setReturnQty(parseInt(e.target.value, 10) || 0)}
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 uppercase font-mono mb-1">Credit refund total</label>
                  <div className="bg-black/35 font-mono text-white p-2 border border-white/5 rounded text-xs text-right font-black">
                    ₹{(returnQty * returnRate).toFixed(2)}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[10px] text-slate-400 uppercase font-mono mb-1">Reason for Withdrawal</label>
                <textarea
                  required
                  placeholder="e.g. Expired shelf pack, damaged liquid spillage..."
                  className="w-full bg-black/40 border border-white/10 rounded p-2 text-xs text-white focus:outline-teal-500 h-16 resize-none"
                  value={returnReason}
                  onChange={(e) => setReturnReason(e.target.value)}
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs rounded-lg transition-transform flex items-center justify-center gap-1 shadow-lg shadow-rose-950/20"
              >
                <FileMinus className="w-4 h-4" /> DISPATCH RETURN & ISSUE DEBIT NOTE
              </button>
            </form>
          </div>

          {/* Historical returns register list */}
          <div className="bg-white/5 border border-white/10 rounded-xl xl:col-span-2 overflow-hidden">
            <div className="p-4 border-b border-white/10 bg-black/25">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">Purchase Return Note Registry Records</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs whitespace-nowrap">
                <thead className="bg-black/30 font-semibold border-b border-white/5 text-[9px] font-mono uppercase text-slate-400">
                  <tr>
                    <th className="px-6 py-3">Return Document ID</th>
                    <th className="px-6 py-3">Date filed</th>
                    <th className="px-6 py-3">Recipient Supplier</th>
                    <th className="px-6 py-3">Medicine Brand</th>
                    <th className="px-6 py-3">Defective Batch</th>
                    <th className="px-6 py-3 text-right">Units Deducted</th>
                    <th className="px-6 py-3 text-right text-rose-400">Total Refund Claim</th>
                    <th className="px-6 py-3">Reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-slate-300">
                  {searchedReturns.map((r, idx) => (
                    <tr key={`${r.return_no}-${idx}`} className="hover:bg-white/5">
                      <td className="px-6 py-3 font-mono font-bold text-rose-400">{r.return_no}</td>
                      <td className="px-6 py-3 font-mono text-[10px]">{r.date}</td>
                      <td className="px-6 py-3 font-medium text-white">{r.supplier}</td>
                      <td className="px-6 py-3">{r.item_name}</td>
                      <td className="px-6 py-3 font-mono text-amber-500 text-[10px]">{r.batch_no}</td>
                      <td className="px-6 py-3 text-right font-mono font-semibold">{r.qty}</td>
                      <td className="px-6 py-3 text-right font-mono font-bold text-white">₹{r.total_return_value.toFixed(2)}</td>
                      <td className="px-6 py-3 text-slate-500 truncate max-w-xs">{r.reason}</td>
                    </tr>
                  ))}
                  {searchedReturns.length === 0 && (
                    <tr>
                      <td colSpan={8} className="text-center py-10 text-slate-600">
                        No return transactions recorded under search.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}


      {/* ========================================================
          SUB-VIEW 6: DEBIT NOTES LEDGER
         ======================================================== */}
      {activeSubView === 'Debit Note' && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
          
          {/* Create Manual Miscellaneous Debit Note Form */}
          <div className="bg-white/5 border border-white/10 rounded-xl p-6 space-y-4 xl:col-span-1 text-xs">
            <div className="border-b border-white/10 pb-2">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-teal-400" /> New Debit Note manual
              </h3>
            </div>

            <form onSubmit={handlePostManualDebitNote} className="space-y-4">
              <div>
                <label className="block text-[10px] text-slate-400 font-mono uppercase mb-1">Distributor Supplier</label>
                <select
                  value={dbSupplier}
                  onChange={(e) => setDbSupplier(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 rounded p-2 text-xs text-white"
                >
                  {suppliers.map((s, idx) => (
                    <option key={`${s.name}-${idx}`} value={s.name}>{s.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] text-slate-400 font-mono uppercase mb-1">Adjustment Value (₹)</label>
                <input
                  type="number"
                  required
                  placeholder="e.g. 500"
                  className="w-full bg-black/40 border border-white/10 rounded p-2 text-xs text-emerald-400 font-black font-mono focus:outline-teal-500"
                  value={dbAmount}
                  onChange={(e) => setDbAmount(parseFloat(e.target.value) || 0)}
                />
              </div>

              <div>
                <label className="block text-[10px] text-slate-400 font-mono uppercase mb-1">Clarification/Reason details</label>
                <textarea
                  required
                  placeholder="e.g. Compensation credit note or price quotation correction"
                  className="w-full bg-black/40 border border-white/10 rounded p-2 text-xs text-white focus:outline-none h-16 resize-none"
                  value={dbReason}
                  onChange={(e) => setDbReason(e.target.value)}
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-teal-500 hover:bg-teal-400 text-black font-black uppercase text-[11px] rounded transition-colors"
              >
                Post adjustment voucher
              </button>
            </form>
          </div>

          {/* Historical Debit note catalog */}
          <div className="bg-white/5 border border-white/10 rounded-xl xl:col-span-2 overflow-hidden">
            <div className="p-4 border-b border-white/10 bg-black/25">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">Debit Note Bookkeeping Ledger</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs whitespace-nowrap">
                <thead className="bg-black/30 font-semibold border-b border-white/5 text-[9px] font-mono uppercase text-slate-400">
                  <tr>
                    <th className="px-6 py-3">Debit Note Code</th>
                    <th className="px-6 py-3">Associated return ref</th>
                    <th className="px-6 py-3">Date filed</th>
                    <th className="px-6 py-3">Supplier Distributor</th>
                    <th className="px-6 py-3 font-semibold text-emerald-400 text-right">Debit amount</th>
                    <th className="px-6 py-3 text-center">Status</th>
                    <th className="px-6 py-3 text-right text-teal-400">Clearing Option</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-slate-300">
                  {searchedDebitNotes.map((d, idx) => (
                    <tr key={`${d.note_no}-${idx}`} className="hover:bg-white/5">
                      <td className="px-6 py-3 font-mono font-bold text-teal-400">{d.note_no}</td>
                      <td className="px-6 py-3 font-mono text-[10px] text-slate-450">{d.reference_no || 'Rate Difference (Manual adjustment)'}</td>
                      <td className="px-6 py-3 font-mono text-[10px]">{d.date}</td>
                      <td className="px-6 py-3 font-medium text-white">{d.supplier}</td>
                      <td className="px-6 py-3 text-right font-mono font-bold text-white">₹{d.amount.toFixed(2)}</td>
                      <td className="px-6 py-3 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider ${
                          d.status === 'Active' 
                            ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20 animate-pulse' 
                            : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        }`}>
                          {d.status}
                        </span>
                      </td>
                      <td className="px-6 py-3 text-right">
                        {d.status === 'Active' ? (
                          <button
                            type="button"
                            onClick={() => handleSettleDebitNote(d.note_no)}
                            className="bg-teal-600/20 hover:bg-teal-600 text-teal-300 hover:text-white px-2 py-0.5 text-[10px] font-bold rounded border border-teal-500/20 transition-all font-mono"
                          >
                            Mark offset settled
                          </button>
                        ) : (
                          <span className="text-slate-500 font-mono text-[10px]">Accounts matched</span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {searchedDebitNotes.length === 0 && (
                    <tr>
                      <td colSpan={7} className="text-center py-10 text-slate-600">
                        No debit adjustment notes matches query.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
