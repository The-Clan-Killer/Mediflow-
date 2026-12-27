import React, { useState, useMemo, useEffect } from 'react';
import { getStoreData, updateStoreData, KEYS } from '../../lib/dataStore';
import { 
  Plus, 
  Search, 
  Edit, 
  Trash2, 
  AlertTriangle, 
  RefreshCw, 
  Layers, 
  Calendar, 
  MapPin, 
  ArrowLeftRight, 
  CheckSquare, 
  Sliders, 
  Inbox, 
  Tag, 
  Activity, 
  TrendingUp, 
  CheckCircle,
  FileText,
  User,
  ShieldCheck,
  ChevronRight,
  Sparkles,
  PackageSearch
} from 'lucide-react';
import { openBatchTraceability } from '../BatchVendorTraceabilityModal';

interface InventoryItem {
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
  hsn_code?: string;
  gst_rate?: number;
}

interface Batch {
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

interface AdjustmentLog {
  id: string;
  date: string;
  item_code: string;
  item_name: string;
  batch_no: string;
  original_qty: number;
  adjusted_qty: number;
  type: 'Add' | 'Deduct';
  reason: string;
  operator: string;
}

interface TransferChallan {
  id: string;
  date: string;
  item_code: string;
  item_name: string;
  batch_no: string;
  qty: number;
  from_location: string;
  to_location: string;
  status: 'In Transit' | 'Received' | 'Verified';
  reference_no: string;
}

interface VerificationLog {
  id: string;
  date: string;
  category: string;
  verified_by: string;
  items_audited: number;
  variances_found: number;
  total_value_impact: number;
}

export function InventoryView({ activeSubView: parentActiveSubView }: { activeSubView?: string }) {
  // --- INVENTORY MASTER STATE ---
  const [items, setItems] = useState<InventoryItem[]>([]);

  // --- BATCH STATE ---
  const [batches, setBatches] = useState<Batch[]>([]);

  // --- LOGS & AUDIT TRAILS SYSTEM STATE ---
  const [adjustmentLogs, setAdjustmentLogs] = useState<AdjustmentLog[]>([]);

  const [transferChallans, setTransferChallans] = useState<TransferChallan[]>([]);

  const [verificationLogs, setVerificationLogs] = useState<VerificationLog[]>([]);

  // --- INTERACTIVE FORM STATES ---
  const [showAddItem, setShowAddItem] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [newItemData, setNewItemData] = useState<Partial<InventoryItem>>({
    item_code: '', item_name: '', manufacturer: '', category: 'Analgesic', salt: '', shelf: 'Shelf A-1', pack_size: '10 Tabs', stock: 0, min_stock: 100, mrp: 0, purchase_price: 0, cgst: 6, sgst: 6, hsn_code: '', gst_rate: 12
  });

  const hsnDictionary: Record<string, { desc: string, rate: number }> = {
    '30049099': { desc: 'Medicaments Not Elsewhere Specified', rate: 12 },
    '30049011': { desc: 'Ayurvedic Medicaments', rate: 5 },
    '84713010': { desc: 'Portable Computers', rate: 18 },
    '90189099': { desc: 'Medical Instruments', rate: 12 }
  };

  const handleHsnLookup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const code = e.target.value.trim();
    if (hsnDictionary[code]) {
      setNewItemData(prev => ({ ...prev, hsn_code: code, gst_rate: hsnDictionary[code].rate }));
      showToast(`HSN Found: ${hsnDictionary[code].desc} (GST: ${hsnDictionary[code].rate}%)`);
    } else {
      setNewItemData(prev => ({ ...prev, hsn_code: code }));
    }
  };

  const [showAddBatch, setShowAddBatch] = useState(false);
  const [newBatchData, setNewBatchData] = useState<Partial<Batch>>({
    batch_no: '', item_code: 'ITM-001', mfg_date: '2026-01-01', expiry_date: '2027-12-31', qty: 100, mrp: 20, purchase_price: 12, location: 'Main Store', supplier: 'Medico Suppliers'
  });

  const [newAdjustment, setNewAdjustment] = useState({
    item_code: 'ITM-001', batch_no: 'BAT-P102', type: 'Deduct' as 'Add' | 'Deduct', qty: 10, reason: 'Damaged Stock', operator: 'Admin User'
  });

  const [newTransfer, setNewTransfer] = useState({
    item_code: 'ITM-001', batch_no: 'BAT-P102', qty: 50, from_location: 'Godown A', to_location: 'Counter #1', reference_no: 'TRF-AUTO-' + Math.floor(100+Math.random()*900)
  });

  // --- FILTERS STATE ---
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [toast, setToast] = useState<string | null>(null);

  // --- SUBVIEW SELECTION SYSTEM ---
  // If the parent sidebar modifies are provided, we map it, but we also allow selecting locally!
  const [localActiveSubView, setLocalActiveSubView] = useState<string>('Item Master');
  const activeSubView = parentActiveSubView || localActiveSubView;

  // --- INITIAL SYNC TO LOCAL STORAGE ---
  useEffect(() => {
    const loadFromStorage = () => {
      const parsed = getStoreData(KEYS.ITEMS);
      if (parsed && parsed.length > 0) {
        const mapped = parsed.map((it: any) => ({
          item_code: it.code || it.item_code,
          item_name: it.name || it.item_name,
          manufacturer: it.manufacturer,
          category: it.category,
          salt: it.salt,
          shelf: it.shelf || 'Shelf A-1',
          pack_size: it.pack_size || '10 Tabs',
          stock: it.stock || 0,
          min_stock: it.minLevel || it.min_stock || 100,
          mrp: it.mrp || 20,
          purchase_price: it.purchase_price || 12,
          cgst: it.cgst || 6,
          sgst: it.sgst || 6
        }));
        setItems(mapped);
      } else {
        setItems([]);
      }
      const parsedB = getStoreData(KEYS.BATCHES);
      if (parsedB && parsedB.length > 0) {
        const mappedB = parsedB.map((bt: any) => ({
          batch_no: bt.batch_no,
          item_code: bt.item_code,
          mfg_date: bt.mfg_date || '2025-01-01',
          expiry_date: bt.exp_date || bt.expiry_date,
          qty: bt.qty,
          mrp: bt.mrp,
          purchase_price: bt.purchase_price || (bt.mrp * 0.6),
          location: bt.location || 'Main Store',
          supplier: bt.supplier
        }));
        setBatches(mappedB);
      } else {
        setBatches([]);
      }
    };

    loadFromStorage();
    window.addEventListener('storage', loadFromStorage);
    window.addEventListener('mediflow-data-update', loadFromStorage);
    return () => {
      window.removeEventListener('storage', loadFromStorage);
      window.removeEventListener('mediflow-data-update', loadFromStorage);
    };
  }, []);

  // Sync edits back to local storage and dispatch to refresh other components
  const lastSavedItemsRef = React.useRef<string>('');
  const lastSavedBatchesRef = React.useRef<string>('');

  useEffect(() => {
    const mappedItems = items.map(it => ({
      id: it.item_code,
      code: it.item_code,
      name: it.item_name,
      manufacturer: it.manufacturer,
      category: it.category,
      salt: it.salt,
      shelf: it.shelf,
      pack_size: it.pack_size,
      stock: it.stock,
      minLevel: it.min_stock,
      mrp: it.mrp,
      purchase_price: it.purchase_price,
      cgst: it.cgst,
      sgst: it.sgst
    }));
    const stringified = JSON.stringify(mappedItems);
    if (lastSavedItemsRef.current !== stringified) {
      lastSavedItemsRef.current = stringified;
      updateStoreData(KEYS.ITEMS, mappedItems);
      window.dispatchEvent(new CustomEvent('mediflow-data-update'));
    }
  }, [items]);

  useEffect(() => {
    const mappedBatches = batches.map(bt => ({
      id: bt.batch_no,
      item_code: bt.item_code,
      batch_no: bt.batch_no,
      exp_date: bt.expiry_date,
      qty: bt.qty,
      mrp: bt.mrp,
      purchase_price: bt.purchase_price,
      location: bt.location,
      supplier: bt.supplier
    }));
    const stringified = JSON.stringify(mappedBatches);
    if (lastSavedBatchesRef.current !== stringified) {
      lastSavedBatchesRef.current = stringified;
      updateStoreData(KEYS.BATCHES, mappedBatches);
      window.dispatchEvent(new CustomEvent('mediflow-data-update'));
    }
  }, [batches]);

  // Syncing initial quantities based on batch quantity sum to run an authentic double-entry relation
  const updateItemStockTotals = (currentItems: InventoryItem[], currentBatches: Batch[]) => {
    return currentItems.map(item => {
      const totalStock = currentBatches
        .filter(b => b.item_code === item.item_code)
        .reduce((sum, b) => sum + b.qty, 0);
      return { ...item, stock: totalStock };
    });
  };

  const syncedItems = useMemo(() => {
    return updateItemStockTotals(items, batches);
  }, [items, batches]);

  const showToast = (message: string) => {
    setToast(message);
    setTimeout(() => {
      setToast(null);
    }, 4500);
  };

  // --- ACTION HANDLERS ---
  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemData.item_code || !newItemData.item_name) {
      showToast('Error: Please fill in the Item Code and Product Name!');
      return;
    }
    if (items.some(i => i.item_code === newItemData.item_code)) {
      showToast('Error: Item with this code already exists!');
      return;
    }

    const gstRateValue = Number(newItemData.gst_rate) || 12;
    const halfRate = gstRateValue / 2;

    const createdItem: InventoryItem = {
      item_code: newItemData.item_code,
      item_name: newItemData.item_name,
      manufacturer: newItemData.manufacturer || 'General Pharma',
      category: newItemData.category || 'Analgesic',
      salt: newItemData.salt || 'NOS',
      shelf: newItemData.shelf || 'Shelf A-1',
      pack_size: newItemData.pack_size || '10 Tabs',
      stock: 0,
      min_stock: Number(newItemData.min_stock) || 100,
      mrp: Number(newItemData.mrp) || 0,
      purchase_price: Number(newItemData.purchase_price) || 0,
      cgst: halfRate,
      sgst: halfRate,
      hsn_code: newItemData.hsn_code || '',
      gst_rate: gstRateValue
    };

    setItems(prev => [...prev, createdItem]);
    setShowAddItem(false);
    showToast(`Successfully registered new drug product: ${createdItem.item_name}`);
    // Auto reset partial template
    setNewItemData({
      item_code: '', item_name: '', manufacturer: '', category: 'Analgesic', salt: '', shelf: 'Shelf A-1', pack_size: '10 Tabs', stock: 0, min_stock: 100, mrp: 0, purchase_price: 0, cgst: 6, sgst: 6, hsn_code: '', gst_rate: 12
    });
  };

  const handleEditItemSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;

    setItems(prev => prev.map(item => item.item_code === editingItem.item_code ? editingItem : item));
    setEditingItem(null);
    showToast(`Master Record for item ${editingItem.item_code} successfully updated.`);
  };

  const handleDeleteItem = (item_code: string, item_name: string) => {
    if (batches.some(b => b.item_code === item_code && b.qty > 0)) {
      showToast(`Cannot delete ${item_name} because there is active batch stock in Godowns!`);
      return;
    }
    setItems(prev => prev.filter(item => item.item_code !== item_code));
    showToast(`Deleted Drug Product entry: ${item_name}`);
  };

  const handleAddBatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBatchData.batch_no || !newBatchData.item_code) {
      showToast('Error: Please specify the Batch Number and correct Item Code!');
      return;
    }
    if (batches.some(b => b.batch_no === newBatchData.batch_no)) {
      showToast('Error: A batch with this number already exists in ERP records!');
      return;
    }

    const targetItem = items.find(i => i.item_code === newBatchData.item_code);
    const createdBatch: Batch = {
      batch_no: newBatchData.batch_no,
      item_code: newBatchData.item_code,
      mfg_date: newBatchData.mfg_date || '2026-01-01',
      expiry_date: newBatchData.expiry_date || '2027-12-31',
      qty: Number(newBatchData.qty) || 0,
      mrp: Number(newBatchData.mrp) || targetItem?.mrp || 0,
      purchase_price: Number(newBatchData.purchase_price) || targetItem?.purchase_price || 0,
      location: newBatchData.location || 'Main Store',
      supplier: newBatchData.supplier || 'Pharma Distributors',
    };

    setBatches(prev => [...prev, createdBatch]);
    setShowAddBatch(false);
    showToast(`Batch ${createdBatch.batch_no} registered for ${targetItem?.item_name || createdBatch.item_code}.`);
    // Reset Form
    setNewBatchData({
      batch_no: '', item_code: 'ITM-001', mfg_date: '2026-01-01', expiry_date: '2027-12-31', qty: 100, mrp: 20, purchase_price: 12, location: 'Main Store', supplier: 'Medico Suppliers'
    });
  };

  const handleAdjustStock = (e: React.FormEvent) => {
    e.preventDefault();
    const { item_code, batch_no, type, qty, reason, operator } = newAdjustment;
    if (qty <= 0) {
      showToast('Adjustment quantity must be greater than zero!');
      return;
    }

    const targetBatchIdx = batches.findIndex(b => b.batch_no === batch_no);
    if (targetBatchIdx === -1) {
      showToast('Error: Batch not found in inventory ledger!');
      return;
    }

    const targetBatch = batches[targetBatchIdx];
    const originalQty = targetBatch.qty;
    let finalQty = originalQty;

    if (type === 'Deduct') {
      if (originalQty < qty) {
        showToast(`Insufficent stock in batch ${batch_no} to deduct! Current Batch Qty: ${originalQty}`);
        return;
      }
      finalQty = originalQty - qty;
    } else {
      finalQty = originalQty + qty;
    }

    // Apply change to Batches
    const updated = [...batches];
    updated[targetBatchIdx] = { ...targetBatch, qty: finalQty };
    setBatches(updated);

    // Write Log
    const targetItemName = items.find(i => i.item_code === item_code)?.item_name || 'Unknown Medicine';
    const logId = 'ADJ-' + Math.floor(103 + Math.random() * 900);
    const dateFormatted = new Date().toISOString().split('T')[0] + ' ' + new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    
    const newLog: AdjustmentLog = {
      id: logId,
      date: dateFormatted,
      item_code,
      item_name: targetItemName,
      batch_no,
      original_qty: originalQty,
      adjusted_qty: finalQty,
      type,
      reason,
      operator
    };

    setAdjustmentLogs(prev => [newLog, ...prev]);
    showToast(`Stock Adjustment ${logId} posted to general ledger successfully!`);
  };

  const handleTransferStock = (e: React.FormEvent) => {
    e.preventDefault();
    const { item_code, batch_no, qty, from_location, to_location, reference_no } = newTransfer;
    if (qty <= 0) {
      showToast('Transfer quantity must be greater than zero!');
      return;
    }
    if (from_location === to_location) {
      showToast('Source location and destination location must be different!');
      return;
    }

    // Check if source batch has stock
    const srcBatchIdx = batches.findIndex(b => b.batch_no === batch_no && b.location === from_location);
    if (srcBatchIdx === -1) {
      showToast(`Error: Batch ${batch_no} is not present at source location "${from_location}"!`);
      return;
    }

    const srcBatch = batches[srcBatchIdx];
    if (srcBatch.qty < qty) {
      showToast(`Insufficient stock! ${srcBatch.qty} units available, whereas requested transfer is ${qty}.`);
      return;
    }

    // Deduct from source batch
    const updatedBatches = [...batches];
    updatedBatches[srcBatchIdx] = { ...srcBatch, qty: srcBatch.qty - qty };

    // Add or create in destination batch
    const destBatchIdx = batches.findIndex(b => b.batch_no === batch_no && b.location === to_location);
    if (destBatchIdx !== -1) {
      updatedBatches[destBatchIdx] = { 
        ...updatedBatches[destBatchIdx], 
        qty: updatedBatches[destBatchIdx].qty + qty 
      };
    } else {
      updatedBatches.push({
        batch_no: srcBatch.batch_no,
        item_code: srcBatch.item_code,
        mfg_date: srcBatch.mfg_date,
        expiry_date: srcBatch.expiry_date,
        qty: qty,
        mrp: srcBatch.mrp,
        purchase_price: srcBatch.purchase_price,
        location: to_location,
        supplier: srcBatch.supplier
      });
    }

    setBatches(updatedBatches);

    // Log the Challan
    const targetItemName = items.find(i => i.item_code === item_code)?.item_name || 'Unknown';
    const challan: TransferChallan = {
      id: 'TRF-' + Math.floor(8813 + Math.random() * 500),
      date: new Date().toISOString().split('T')[0] + ' ' + new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      item_code,
      item_name: targetItemName,
      batch_no,
      qty,
      from_location,
      to_location,
      status: 'In Transit',
      reference_no
    };

    setTransferChallans(prev => [challan, ...prev]);
    showToast(`Stock Transfer challan ${challan.id} generated! Items marked IN TRANSIT.`);
    
    // Auto reset/refresh the next auto reference number
    setNewTransfer(prev => ({
      ...prev,
      qty: 50,
      reference_no: 'TRF-AUTO-' + Math.floor(100+Math.random()*900)
    }));
  };

  const handleReceiveChallan = (challanId: string) => {
    setTransferChallans(prev => prev.map(c => {
      if (c.id === challanId) {
        showToast(`Transfer Challan ${challanId} confirmed and verified. Stock posted to physical shelves.`);
        return { ...c, status: 'Received' as const };
      }
      return c;
    }));
  };

  const handleVerifyChallanSign = (challanId: string) => {
    setTransferChallans(prev => prev.map(c => {
      if (c.id === challanId) {
        showToast(`Audit stamp completed for Challan ${challanId}. Marked: Verified.`);
        return { ...c, status: 'Verified' as const };
      }
      return c;
    }));
  };

  const handleActionExpiry = (batchNo: string, actionType: 'RTC' | 'WriteOff') => {
    // Find target batch
    const batch = batches.find(b => b.batch_no === batchNo);
    if (!batch) return;

    if (actionType === 'RTC') {
      showToast(`RTC Debit note matching batch ${batchNo} has been dispatched. Return Voucher logged.`);
    } else {
      showToast(`Asset write-off booked for batch ${batchNo}. Balance Sheet adjusted!`);
    }

    // Set batch qty to 0 representing action taken
    setBatches(prev => prev.map(b => b.batch_no === batchNo ? { ...b, qty: 0 } : b));
  };


  // --- PHYSICAL VERIFICATION AUDIT SCREEN SHEET STATE ---
  const [selectedAuditCategory, setSelectedAuditCategory] = useState<string>('Analgesic');
  const [physicalCounts, setPhysicalCounts] = useState<Record<string, number>>({});
  const [auditorName, setAuditorName] = useState<string>('Lead Pharmacist');

  const auditCategoryItems = useMemo(() => {
    return syncedItems.filter(item => item.category === selectedAuditCategory);
  }, [syncedItems, selectedAuditCategory]);

  const handlePhysicalCountChange = (itemCode: string, value: string) => {
    const parsed = parseInt(value, 10);
    setPhysicalCounts(prev => ({
      ...prev,
      [itemCode]: isNaN(parsed) ? 0 : parsed
    }));
  };

  const handlePostVerification = () => {
    if (auditCategoryItems.length === 0) {
      showToast('Select a category with items to audit.');
      return;
    }

    let variances = 0;
    let totalValueImpact = 0;

    const updatedBatches = [...batches];

    auditCategoryItems.forEach(item => {
      const physical = physicalCounts[item.item_code] !== undefined ? physicalCounts[item.item_code] : item.stock;
      const difference = physical - item.stock;

      if (difference !== 0) {
        variances += 1;
        totalValueImpact += Math.abs(difference * item.purchase_price);

        // Auto adjust client's stock by allocating the difference into their active batch or a discrepancy batch
        const categoryBatches = batches.filter(b => b.item_code === item.item_code);
        if (categoryBatches.length > 0) {
          // Adjust physical on the first batch
          const targetBatchNo = categoryBatches[0].batch_no;
          const idx = updatedBatches.findIndex(b => b.batch_no === targetBatchNo);
          if (idx !== -1) {
            updatedBatches[idx].qty = Math.max(0, updatedBatches[idx].qty + difference);
          }
        }
      }
    });

    setBatches(updatedBatches);

    const log: VerificationLog = {
      id: 'VRF-' + Math.floor(505 + Math.random() * 400),
      date: new Date().toISOString().split('T')[0],
      category: selectedAuditCategory,
      verified_by: auditorName,
      items_audited: auditCategoryItems.length,
      variances_found: variances,
      total_value_impact: totalValueImpact
    };

    setVerificationLogs(prev => [log, ...prev]);
    showToast(`Verification submitted! Found ${variances} stock discrepancies. System records aligned!`);
    setPhysicalCounts({}); // Clear counts sheet
  };


  // --- AUTO-ORDER SYSTEMS FOR REORDER LEVELS ---
  const handleAutoOrder = (itemCode: string, orderQty: number) => {
    showToast(`ERP Workflow: Auto-generated Purchase Order for ${itemCode} with Qty: ${orderQty} units. E-delivery posted to Supplier.`);
    
    // Simulate stock replenishment automatically after registering PO
    setTimeout(() => {
      setBatches(prev => prev.map(b => {
        if (b.item_code === itemCode && b.location === 'Main Store') {
          return { ...b, qty: b.qty + orderQty };
        }
        return b;
      }));
      showToast(`Receiving Workflow: Warehouse successfully received delivery challan for PO of ${itemCode}. Stock refreshed!`);
    }, 4000);
  };


  // --- FILTERED DATASETS ---
  const filteredItems = useMemo(() => {
    return syncedItems.filter(item => {
      const matchesSearch = 
        item.item_code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.item_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.salt.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.manufacturer.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesCategory = categoryFilter === 'All' || item.category === categoryFilter;
      
      return matchesSearch && matchesCategory;
    });
  }, [syncedItems, searchQuery, categoryFilter]);

  const categories = useMemo(() => {
    return ['All', ...Array.from(new Set(items.map(item => item.category)))];
  }, [items]);

  // Expiry stats helper (returns Expired / Expires Soon)
  const expiryAlarmItems = useMemo(() => {
    const today = new Date();
    const limit = new Date();
    limit.setDate(today.getDate() + 90); // 90 days warning threshold

    return batches.map(batch => {
      const parentMed = items.find(i => i.item_code === batch.item_code);
      const expiryDate = new Date(batch.expiry_date);
      const isExpired = expiryDate < today;
      const isCritical = !isExpired && expiryDate <= limit;
      
      let daysRemaining = Math.ceil((expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      if (daysRemaining < 0) daysRemaining = 0;

      return {
        ...batch,
        drug_name: parentMed?.item_name || 'Generic Drug',
        salt: parentMed?.salt || 'Not Specified',
        isExpired,
        isCritical,
        daysRemaining
      };
    }).filter(b => b.isExpired || b.isCritical);
  }, [batches, items]);


  return (
    <div className="p-6 w-full max-w-7xl mx-auto space-y-6 flex flex-col min-h-full">
      
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 bg-teal-900/95 border-2 border-teal-500 text-teal-100 px-5 py-4 rounded-xl shadow-2xl flex items-center gap-3.5 backdrop-blur-md max-w-sm animate-bounce">
          <Sparkles className="w-5 h-5 text-teal-400 shrink-0" />
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-teal-300">Mediflow ERP Message</p>
            <p className="text-[11px] font-medium text-white mt-0.5 leading-relaxed">{toast}</p>
          </div>
        </div>
      )}

      {/* Title Header with Breadcrumbs */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-white/5 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-400 font-mono tracking-wider uppercase">
            <span>MEDIFLOW ERP</span>
            <span>&gt;</span>
            <span className="text-teal-400 font-semibold">INVENTORY LOGISTICS</span>
            <span>&gt;</span>
            <span className="text-white bg-white/5 px-2 py-0.5 rounded text-[10px]">{activeSubView}</span>
          </div>
          <h1 className="text-2xl font-black text-white mt-1.5 tracking-tight flex items-center gap-3">
            <Layers className="w-6 h-6 text-teal-400" />
            {activeSubView}
          </h1>
        </div>

        {/* Rapid Action Buttons relative to active views */}
        <div className="flex flex-wrap gap-2">
          {activeSubView === 'Item Master' && (
            <button 
              onClick={() => setShowAddItem(true)}
              className="px-4 py-2 bg-teal-600 hover:bg-teal-500 text-white rounded-lg text-xs font-bold transition-all flex items-center gap-2 shadow-lg shadow-teal-950/40"
            >
              <Plus className="w-4 h-4" /> Add New Medicine Product
            </button>
          )}
          {activeSubView === 'Batch Wise Stock' && (
            <button 
              onClick={() => setShowAddBatch(true)}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold transition-all flex items-center gap-2 shadow-lg shadow-blue-950/40"
            >
              <Plus className="w-4 h-4" /> Create Brand-New Batch
            </button>
          )}
        </div>
      </div>

      {/* =======================================================
          1. ITEM MASTER MODULE
         ======================================================= */}
      {activeSubView === 'Item Master' && (
        <div className="space-y-6 flex-1 flex flex-col">
          {/* Filters & Search Controls */}
          <div className="bg-white/5 border border-white/10 p-4 rounded-xl flex flex-col md:flex-row gap-4 items-center justify-between">
            <div className="relative w-full md:w-96">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-4 w-4 text-slate-400" />
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by Code, Product Name, Composition, Salt..."
                className="block w-full pl-10 pr-3 py-2 bg-black/40 border border-white/10 rounded-lg text-xs font-medium placeholder-slate-500 text-white focus:outline-none focus:border-teal-500 font-mono"
              />
            </div>
            
            <div className="flex gap-2 items-center w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
              <span className="text-xs text-slate-400 font-mono uppercase whitespace-nowrap">Category:</span>
              {categories.map(cat => (
                <button
                  key={cat}
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3 py-1 text-xs rounded-full font-bold whitespace-nowrap transition-colors ${
                    categoryFilter === cat 
                      ? 'bg-teal-500 text-black font-extrabold' 
                      : 'bg-white/5 hover:bg-white/10 text-slate-300'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Table Container */}
          <div className="bg-white/5 border border-white/10 rounded-xl overflow-hidden flex-1">
            <div className="p-4 border-b border-white/10 bg-black/30 flex justify-between items-center">
              <h3 className="text-sm font-bold text-slate-200">System Medicine Index (Registered Products: {filteredItems.length})</h3>
              <span className="text-[10px] text-slate-500 font-mono">Double-click records to review full metadata</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs whitespace-nowrap border-collapse">
                <thead className="bg-black/20 border-b border-white/5 text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                  <tr>
                    <th className="px-6 py-3.5">Code</th>
                    <th className="px-6 py-3.5">Product Name</th>
                    <th className="px-6 py-3.5">Salt / Composition</th>
                    <th className="px-6 py-3.5">Manufacturer</th>
                    <th className="px-6 py-3.5">Category</th>
                    <th className="px-6 py-3.5">Shelf Location</th>
                    <th className="px-6 py-3.5">Pack</th>
                    <th className="px-6 py-3.5 text-right">MRP</th>
                    <th className="px-6 py-3.5 text-right">Cost Price</th>
                    <th className="px-6 py-3.5 text-center">Tax (GST)</th>
                    <th className="px-6 py-3.5 text-center">Stock</th>
                    <th className="px-6 py-3.5 text-right">Options</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-slate-300">
                  {filteredItems.map(item => {
                    const isLowStock = item.stock <= item.min_stock;
                    return (
                      <tr key={item.item_code} className="hover:bg-white/5 transition-colors group">
                        <td className="px-6 py-3 font-mono text-zinc-400 font-bold text-[11px]">{item.item_code}</td>
                        <td className="px-6 py-3">
                          <div>
                            <span className="font-bold text-white tracking-tight text-sm group-hover:text-teal-400 transition-colors">{item.item_name}</span>
                          </div>
                        </td>
                        <td className="px-6 py-3 font-mono italic max-w-[180px] truncate text-[11px] text-slate-400" title={item.salt}>{item.salt}</td>
                        <td className="px-6 py-3 font-medium">{item.manufacturer}</td>
                        <td className="px-6 py-3">
                          <span className="bg-white/5 px-2.5 py-0.5 rounded text-[10px] font-semibold text-slate-300 border border-white/5">{item.category}</span>
                        </td>
                        <td className="px-6 py-3 text-slate-400 font-mono text-[11px]">{item.shelf}</td>
                        <td className="px-6 py-3 opacity-85 text-center">{item.pack_size}</td>
                        <td className="px-6 py-3 text-right font-mono text-white text-[11.5px] font-medium">₹{item.mrp.toFixed(2)}</td>
                        <td className="px-6 py-3 text-right font-mono text-teal-400 text-[11.5px] font-medium">₹{item.purchase_price.toFixed(2)}</td>
                        <td className="px-6 py-3 text-center text-xs text-slate-500 font-mono">{item.cgst + item.sgst}%</td>
                        <td className="px-6 py-3 text-center">
                          <span className={`px-2 py-1 font-mono font-bold rounded-lg text-xs ${
                            item.stock === 0 
                              ? 'bg-rose-500/20 text-rose-400 border border-rose-500/20' 
                              : isLowStock 
                              ? 'bg-amber-500/20 text-amber-400 border border-amber-500/25' 
                              : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/10'
                          }`}>
                            {item.stock} Units
                          </span>
                        </td>
                        <td className="px-6 py-3 text-right">
                          <div className="flex justify-end gap-1.5">
                            <button 
                              onClick={() => setEditingItem(item)}
                              className="p-1 hover:bg-white/5 text-blue-400 hover:text-white rounded transition-all"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button 
                              onClick={() => handleDeleteItem(item.item_code, item.item_name)}
                              className="p-1 hover:bg-white/5 text-rose-400 hover:text-white rounded transition-all"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredItems.length === 0 && (
                    <tr>
                      <td colSpan={12} className="px-6 py-12 text-center text-slate-500 font-medium italic">
                        <Inbox className="w-8 h-8 text-slate-600 mx-auto mb-3" />
                        No product matches found under query "{searchQuery}"
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* ADD ITEM DIALOG (LOCAL MODAL OVERLAY) */}
          {showAddItem && (
            <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-slate-900 border border-white/10 rounded-2xl max-w-2xl w-full flex flex-col overflow-hidden shadow-2xl">
                <div className="p-5 border-b border-white/10 bg-black/40 flex justify-between items-center text-white">
                  <h3 className="font-bold flex items-center gap-2 text-base">
                    <Plus className="w-5 h-5 text-teal-400" /> Register Drug into Medical Database
                  </h3>
                  <button 
                    onClick={() => setShowAddItem(false)}
                    className="text-slate-400 hover:text-white text-sm font-semibold p-1 hover:bg-white/5 rounded"
                  >
                    ✕ Close
                  </button>
                </div>
                <form onSubmit={handleAddItem} className="p-6 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Item Code *</label>
                      <input 
                        type="text" 
                        required
                        placeholder="e.g. ITM-007" 
                        value={newItemData.item_code}
                        onChange={(e) => setNewItemData(prev => ({ ...prev, item_code: e.target.value }))}
                        className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-xs font-semibold font-mono text-teal-300 focus:outline-none focus:border-teal-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Drug Brand Name *</label>
                      <input 
                        type="text" 
                        required
                        placeholder="e.g. Limcee 500mg" 
                        value={newItemData.item_name}
                        onChange={(e) => setNewItemData(prev => ({ ...prev, item_name: e.target.value }))}
                        className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-teal-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Generic Salt Composition</label>
                      <input 
                        type="text" 
                        placeholder="e.g. Vitamin C + Zinc" 
                        value={newItemData.salt}
                        onChange={(e) => setNewItemData(prev => ({ ...prev, salt: e.target.value }))}
                        className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-teal-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Manufacturer Pharmaceutical</label>
                      <input 
                        type="text" 
                        placeholder="e.g. Abbott Labs" 
                        value={newItemData.manufacturer}
                        onChange={(e) => setNewItemData(prev => ({ ...prev, manufacturer: e.target.value }))}
                        className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-teal-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Category Group</label>
                      <select 
                        value={newItemData.category}
                        onChange={(e) => setNewItemData(prev => ({ ...prev, category: e.target.value }))}
                        className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-xs text-slate-300 focus:outline-none focus:border-teal-500"
                      >
                        <option value="Analgesic">Analgesic (Pain Relief)</option>
                        <option value="Antibiotic">Antibiotic (Kill Bacteria)</option>
                        <option value="Antihistamine">Antihistamine (Allergies)</option>
                        <option value="Antacid">Antacid (Acid Reflux)</option>
                        <option value="Antihypertensive">Antihypertensive (Blood Pressure)</option>
                        <option value="Vitamin">Vitamin & Supplement</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Shelf Location Rack</label>
                      <input 
                        type="text" 
                        placeholder="e.g. Rack G-1" 
                        value={newItemData.shelf}
                        onChange={(e) => setNewItemData(prev => ({ ...prev, shelf: e.target.value }))}
                        className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-teal-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Packaging Unit Size</label>
                      <input 
                        type="text" 
                        placeholder="e.g. 10 Strip Tabs" 
                        value={newItemData.pack_size}
                        onChange={(e) => setNewItemData(prev => ({ ...prev, pack_size: e.target.value }))}
                        className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-teal-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                        HSN / SAC Code <span className="text-teal-400 ml-1 ml-auto lowercase text-[9px] font-normal tracking-normal">(Auto Validate)</span>
                      </label>
                      <input 
                        type="text" 
                        placeholder="e.g. 30049099" 
                        value={newItemData.hsn_code || ''}
                        onChange={handleHsnLookup}
                        className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-xs text-teal-300 font-mono focus:outline-none focus:border-teal-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Tax Slab (GST %)</label>
                      <select 
                        value={newItemData.gst_rate || 0}
                        onChange={(e) => setNewItemData(prev => ({ ...prev, gst_rate: parseFloat(e.target.value) }))}
                        className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-teal-500"
                      >
                        <option value={0}>0% - Exempted</option>
                        <option value={5}>5% (2.5% CGST / 2.5% SGST)</option>
                        <option value={12}>12% (6.0% CGST / 6.0% SGST)</option>
                        <option value={18}>18% (9.0% CGST / 9.0% SGST)</option>
                        <option value={28}>28% (14.0% CGST / 14.0% SGST)</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-3 border-t border-white/5 pt-4">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">MRP Rate (₹)</label>
                      <input 
                        type="number" 
                        step="0.01" 
                        required
                        value={newItemData.mrp}
                        onChange={(e) => setNewItemData(prev => ({ ...prev, mrp: parseFloat(e.target.value) }))}
                        className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-xs text-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Purchase Rate (₹)</label>
                      <input 
                        type="number" 
                        step="0.01" 
                        required
                        value={newItemData.purchase_price}
                        onChange={(e) => setNewItemData(prev => ({ ...prev, purchase_price: parseFloat(e.target.value) }))}
                        className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-xs text-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Min Alert Level</label>
                      <input 
                        type="number" 
                        required
                        value={newItemData.min_stock}
                        onChange={(e) => setNewItemData(prev => ({ ...prev, min_stock: parseInt(e.target.value, 10) }))}
                        className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-xs text-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Total GST rate</label>
                      <select 
                        value={newItemData.cgst !== undefined ? (newItemData.cgst * 2) : 12}
                        onChange={(e) => {
                          const val = Number(e.target.value) / 2;
                          setNewItemData(prev => ({ ...prev, cgst: val, sgst: val }));
                        }}
                        className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-xs text-slate-300 focus:outline-none"
                      >
                        <option value="5">5% (Surg)</option>
                        <option value="12">12% (Nonsched)</option>
                        <option value="18">18% (Sched H)</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
                    <button 
                      type="button" 
                      onClick={() => setShowAddItem(false)}
                      className="px-4 py-2 bg-white/5 hover:bg-white/10 text-slate-300 rounded-lg text-xs font-bold transition-colors"
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit" 
                      className="px-5 py-2 bg-teal-600 hover:bg-teal-500 text-white rounded-lg text-xs font-bold transition-colors shadow-lg shadow-teal-950/40"
                    >
                      Register Product
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* EDIT ITEM DIALOG (LOCAL MODAL OVERLAY) */}
          {editingItem && (
            <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-slate-900 border border-white/10 rounded-2xl max-w-2xl w-full flex flex-col overflow-hidden shadow-2xl">
                <div className="p-5 border-b border-white/10 bg-black/40 flex justify-between items-center text-white">
                  <h3 className="font-bold flex items-center gap-2 text-base">
                    <Edit className="w-5 h-5 text-blue-400" /> Edit Medicine Entry [{editingItem.item_code}]
                  </h3>
                  <button 
                    onClick={() => setEditingItem(null)}
                    className="text-slate-400 hover:text-white text-sm font-semibold p-1 hover:bg-white/5 rounded"
                  >
                    ✕ Close
                  </button>
                </div>
                <form onSubmit={handleEditItemSubmit} className="p-6 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Item Code (Non-editable)</label>
                      <input 
                        type="text" 
                        disabled 
                        value={editingItem.item_code} 
                        className="w-full bg-black/20 border border-white/5 rounded-lg p-2 text-xs font-semibold font-mono text-slate-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Drug Brand Name</label>
                      <input 
                        type="text" 
                        value={editingItem.item_name}
                        onChange={(e) => setEditingItem(prev => (prev ? { ...prev, item_name: e.target.value } : null))}
                        className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-teal-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Generic Composition</label>
                      <input 
                        type="text" 
                        value={editingItem.salt}
                        onChange={(e) => setEditingItem(prev => (prev ? { ...prev, salt: e.target.value } : null))}
                        className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-teal-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Manufacturer</label>
                      <input 
                        type="text" 
                        value={editingItem.manufacturer}
                        onChange={(e) => setEditingItem(prev => (prev ? { ...prev, manufacturer: e.target.value } : null))}
                        className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-teal-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Category Group</label>
                      <input 
                        type="text" 
                        value={editingItem.category}
                        onChange={(e) => setEditingItem(prev => (prev ? { ...prev, category: e.target.value } : null))}
                        className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-teal-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Shelf / Dispensing Rack</label>
                      <input 
                        type="text" 
                        value={editingItem.shelf}
                        onChange={(e) => setEditingItem(prev => (prev ? { ...prev, shelf: e.target.value } : null))}
                        className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-xs text-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Pack Size</label>
                      <input 
                        type="text" 
                        value={editingItem.pack_size}
                        onChange={(e) => setEditingItem(prev => (prev ? { ...prev, pack_size: e.target.value } : null))}
                        className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-xs text-white focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4 border-t border-white/5 pt-4">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">MRP Price (₹)</label>
                      <input 
                        type="number" 
                        step="0.01" 
                        value={editingItem.mrp}
                        onChange={(e) => setEditingItem(prev => (prev ? { ...prev, mrp: parseFloat(e.target.value) } : null))}
                        className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Purchase Cost (₹)</label>
                      <input 
                        type="number" 
                        step="0.01" 
                        value={editingItem.purchase_price}
                        onChange={(e) => setEditingItem(prev => (prev ? { ...prev, purchase_price: parseFloat(e.target.value) } : null))}
                        className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Minimum Alert Level</label>
                      <input 
                        type="number" 
                        value={editingItem.min_stock}
                        onChange={(e) => setEditingItem(prev => (prev ? { ...prev, min_stock: parseInt(e.target.value, 10) } : null))}
                        className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-xs text-white"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
                    <button 
                      type="button" 
                      onClick={() => setEditingItem(null)}
                      className="px-4 py-2 bg-white/5 hover:bg-white/10 text-slate-300 rounded-lg text-xs font-bold transition-colors"
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit" 
                      className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold transition-colors shadow-lg"
                    >
                      Save Configuration
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}


      {/* =======================================================
          2. STOCK INQUIRY MODULE
         ======================================================= */}
      {activeSubView === 'Stock Inquiry' && (
        <div className="space-y-6 flex-1 flex flex-col">
          {/* Main Inquiry Search layout */}
          <div className="bg-gradient-to-r from-teal-950/40 via-slate-900 to-black/30 p-6 rounded-2xl border border-white/10 space-y-4">
            <h3 className="text-sm font-bold text-teal-400 font-mono tracking-widest uppercase mb-1">Interactive Stock Inquiry Engine</h3>
            
            <div className="flex flex-col md:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
                <input 
                  type="text" 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Type anything (e.g., 'Paracetamol', 'Cipla', 'Shelf B-4', 'ITM-003')..."
                  className="w-full bg-black/50 border border-white/10 pl-10 pr-4 py-3 rounded-xl text-xs placeholder-slate-500 text-white font-mono uppercase focus:outline-none focus:border-teal-400"
                />
              </div>
              <button 
                onClick={() => setSearchQuery('')}
                className="px-4 py-3 bg-white/5 hover:bg-white/10 rounded-xl text-xs font-bold transition-colors text-slate-300"
              >
                Clear Search
              </button>
            </div>
          </div>

          {/* Custom Bento Layout showing matching results */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredItems.map(item => {
              // Group batches belonging to this medicine item
              const medBatches = batches.filter(b => b.item_code === item.item_code);
              const totalStock = medBatches.reduce((sum, b) => sum + b.qty, 0);

              return (
                <div key={item.item_code} className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden hover:border-teal-500/30 transition-all flex flex-col justify-between">
                  <div className="p-5 border-b border-white/5 space-y-3.5">
                    <div className="flex justify-between items-start gap-1">
                      <div className="bg-teal-500/10 border border-teal-500/20 text-teal-400 font-mono px-2 py-0.5 rounded text-[10px] font-bold">{item.item_code}</div>
                      <div className="text-right">
                        <span className="text-[10px] text-slate-500 font-mono">LOCATION</span>
                        <p className="text-xs font-bold text-white uppercase">{item.shelf}</p>
                      </div>
                    </div>

                    <div>
                      <h4 className="text-base font-black text-white leading-tight">{item.item_name}</h4>
                      <p className="text-[11px] font-mono text-teal-300 italic truncate mt-0.5">{item.salt}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-4 text-xs font-medium border-t border-dashed border-white/5 pt-3">
                      <div>
                        <span className="text-[10px] text-slate-500 uppercase font-mono block">Manufacturer</span>
                        <span className="text-slate-300">{item.manufacturer}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 uppercase font-mono block">Category Group</span>
                        <span className="text-slate-300">{item.category}</span>
                      </div>
                    </div>
                  </div>

                  {/* Stock Level Slider */}
                  <div className="px-5 py-3 bg-black/20 flex justify-between items-center text-xs font-mono border-b border-white/5">
                    <span className="text-slate-400">STOCK PROFILE:</span>
                    <span className={`font-bold ${totalStock <= item.min_stock ? 'text-amber-400' : 'text-emerald-400'}`}>
                      {totalStock} / {item.min_stock} Min
                    </span>
                  </div>

                  {/* Batch breakdown */}
                  <div className="p-5 flex-1 bg-black/40 space-y-2.5">
                    <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block font-mono">Batch Allocation ({medBatches.length})</span>
                    {medBatches.map(batch => {
                      const isExpired = new Date(batch.expiry_date) < new Date();
                      return (
                        <div key={batch.batch_no} className="flex justify-between items-center text-xs bg-white/5 p-2 rounded border border-white/5">
                          <div className="font-mono">
                            <p className="font-semibold text-slate-200">{batch.batch_no}</p>
                            <p className="text-[10px] text-slate-500">Exp: <span className={isExpired ? 'text-rose-400 font-bold' : 'text-slate-400'}>{batch.expiry_date}</span></p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-white font-mono">{batch.qty} Qty</p>
                            <p className="text-[10px] text-teal-400 italic">{batch.location}</p>
                          </div>
                        </div>
                      );
                    })}
                    {medBatches.length === 0 && (
                      <p className="text-center text-[11px] text-rose-400/80 italic py-4">No batch registered. Stock levels critical (0 Units)!</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}


      {/* =======================================================
          3. BATCH WISE STOCK MODULE
         ======================================================= */}
      {activeSubView === 'Batch Wise Stock' && (
        <div className="space-y-6 flex-1 flex flex-col">
          {/* Quick Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white/5 border border-white/10 p-4 rounded-xl">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Total Registered Batches</span>
              <p className="text-2xl font-black text-white mt-1">{batches.length}</p>
            </div>
            <div className="bg-white/5 border border-white/10 p-4 rounded-xl">
              <span className="text-[10px] text-blue-400 font-bold uppercase tracking-wider block">Average Batch Size</span>
              <p className="text-2xl font-black text-white mt-1">
                {Math.round(batches.reduce((sum, b) => sum + b.qty, 0) / batches.length)} Units
              </p>
            </div>
            <div className="bg-white/5 border border-white/10 p-4 rounded-xl">
              <span className="text-[10px] text-teal-400 font-bold uppercase tracking-wider block">Dispersed Warehouses</span>
              <p className="text-2xl font-black text-white mt-1">4 Stores</p>
            </div>
            <div className="bg-white/5 border border-white/10 p-4 rounded-xl">
              <span className="text-[10px] text-rose-400 font-bold uppercase tracking-wider block">Zero Stock Batches</span>
              <p className="text-2xl font-black text-rose-400 mt-1">
                {batches.filter(b => b.qty === 0).length} Batches
              </p>
            </div>
          </div>

          {/* Table list */}
          <div className="bg-white/5 border border-white/10 rounded-xl overflow-hidden flex-1">
            <table className="w-full text-left text-xs whitespace-nowrap">
              <thead className="bg-black/30 border-b border-white/5 text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-3.5">Batch Number</th>
                  <th className="px-6 py-3.5">Medicine Brand Name</th>
                  <th className="px-6 py-3.5">MFG Date</th>
                  <th className="px-6 py-3.5">Expiry Date</th>
                  <th className="px-6 py-3.5 text-center">Batch Location</th>
                  <th className="px-6 py-3.5 text-right">Batch MRP (₹)</th>
                  <th className="px-6 py-3.5 text-right">Purchase Rate (₹)</th>
                  <th className="px-6 py-3.5">Direct Supplier</th>
                  <th className="px-6 py-3.5 text-right">Audited Qty</th>
                  <th className="px-6 py-3.5 text-center">Traceability</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-slate-300">
                {batches.map(batch => {
                  const parentItem = items.find(i => i.item_code === batch.item_code);
                  return (
                    <tr 
                      key={batch.batch_no + '-' + batch.location} 
                      onClick={() => openBatchTraceability(batch.batch_no)}
                      className="hover:bg-teal-500/5 transition-colors cursor-pointer group"
                      title="Click row to inspect batch and vendor traceability"
                    >
                      <td className="px-6 py-3 font-mono font-black text-teal-400 text-[11px] group-hover:text-cyan-300">{batch.batch_no}</td>
                      <td className="px-6 py-3">
                        <div>
                          <p className="font-bold text-white text-sm">{parentItem?.item_name || 'Generic Product'}</p>
                          <p className="text-[10px] text-slate-500 font-mono">{batch.item_code}</p>
                        </div>
                      </td>
                      <td className="px-6 py-3 font-mono text-zinc-400 text-[11px]">{batch.mfg_date}</td>
                      <td className="px-6 py-3 font-mono text-zinc-400 text-[11px]">{batch.expiry_date}</td>
                      <td className="px-6 py-3 text-center">
                        <span className="bg-teal-500/10 border border-teal-500/25 px-2.5 py-0.5 rounded text-[10px] uppercase font-bold text-teal-400 font-mono">
                          {batch.location}
                        </span>
                      </td>
                      <td className="px-6 py-3 text-right font-mono font-semibold text-white">₹{batch.mrp.toFixed(2)}</td>
                      <td className="px-6 py-3 text-right font-mono font-semibold text-emerald-400">₹{batch.purchase_price.toFixed(2)}</td>
                      <td className="px-6 py-3 font-medium text-slate-300">{batch.supplier}</td>
                      <td className="px-6 py-3 text-right font-mono">
                        <span className={`font-bold ${batch.qty === 0 ? 'text-rose-500' : 'text-white'}`}>{batch.qty} Qty</span>
                      </td>
                      <td className="px-6 py-3 text-center" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => openBatchTraceability(batch.batch_no)}
                          className="px-2.5 py-1 bg-cyan-500/10 hover:bg-cyan-500 text-cyan-300 hover:text-black border border-cyan-500/30 rounded-lg text-[10px] font-mono font-bold transition-all flex items-center gap-1 mx-auto shadow-sm"
                        >
                          <PackageSearch className="w-3 h-3" /> Track
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* CREATE brand-new batch modal dialog */}
          {showAddBatch && (
            <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-slate-900 border border-white/10 rounded-2xl max-w-lg w-full flex flex-col overflow-hidden shadow-2xl animate-fade-in">
                <div className="p-5 border-b border-white/10 bg-black/40 flex justify-between items-center text-white">
                  <h3 className="font-bold flex items-center gap-2 text-base">
                    <Layers className="w-5 h-5 text-blue-400" /> Spawn New Production Batch
                  </h3>
                  <button 
                    onClick={() => setShowAddBatch(false)}
                    className="text-slate-400 hover:text-white p-1 rounded"
                  >
                    ✕ Close
                  </button>
                </div>
                <form onSubmit={handleAddBatch} className="p-6 space-y-4">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Select Medicine Item brand</label>
                    <select 
                      value={newBatchData.item_code}
                      onChange={(e) => {
                        const target = items.find(i => i.item_code === e.target.value);
                        setNewBatchData(prev => ({ 
                          ...prev, 
                          item_code: e.target.value,
                          mrp: target?.mrp,
                          purchase_price: target?.purchase_price
                        }));
                      }}
                      className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-xs text-slate-300 font-semibold focus:outline-none focus:border-blue-500"
                    >
                      {items.map(item => (
                        <option key={item.item_code} value={item.item_code}>
                          [{item.item_code}] {item.item_name} (Shelf: {item.shelf})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Batch Number *</label>
                      <input 
                        type="text" 
                        required
                        placeholder="e.g. BAT-X001" 
                        value={newBatchData.batch_no}
                        onChange={(e) => setNewBatchData(prev => ({ ...prev, batch_no: e.target.value }))}
                        className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-xs font-mono text-blue-300 uppercase focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Lot Quantity</label>
                      <input 
                        type="number" 
                        required
                        value={newBatchData.qty}
                        onChange={(e) => setNewBatchData(prev => ({ ...prev, qty: parseInt(e.target.value, 10) }))}
                        className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-xs text-white focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">MFG Date</label>
                      <input 
                        type="date" 
                        value={newBatchData.mfg_date}
                        onChange={(e) => setNewBatchData(prev => ({ ...prev, mfg_date: e.target.value }))}
                        className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-xs text-white font-mono focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">EXP Date *</label>
                      <input 
                        type="date" 
                        required
                        value={newBatchData.expiry_date}
                        onChange={(e) => setNewBatchData(prev => ({ ...prev, expiry_date: e.target.value }))}
                        className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-xs text-white font-mono focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Batch Location Slot</label>
                      <select 
                        value={newBatchData.location}
                        onChange={(e) => setNewBatchData(prev => ({ ...prev, location: e.target.value }))}
                        className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-slate-300 text-xs focus:outline-none"
                      >
                        <option value="Main Store">Main Store Shelf</option>
                        <option value="Godown A">Godown A Warehouse</option>
                        <option value="Godown B">Godown B Warehouse</option>
                        <option value="Counter #1">Retail Front Counter #1</option>
                        <option value="Counter #2">Retail Front Counter #2</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Direct Supplier Vendor</label>
                      <input 
                        type="text" 
                        value={newBatchData.supplier}
                        onChange={(e) => setNewBatchData(prev => ({ ...prev, supplier: e.target.value }))}
                        className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-xs text-white placeholder-slate-600 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-3 pt-4 border-t border-white/10 font-mono">
                    <button 
                      type="button" 
                      onClick={() => setShowAddBatch(false)}
                      className="px-4 py-2 bg-white/5 hover:bg-white/10 text-slate-300 rounded-lg text-xs"
                    >
                      Dismiss
                    </button>
                    <button 
                      type="submit" 
                      className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold transition-colors shadow-lg"
                    >
                      Register Batch Lot
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}


      {/* =======================================================
          4. EXPIRY TRACKING MODULE
         ======================================================= */}
      {activeSubView === 'Expiry Tracking' && (
        <div className="space-y-6 flex-1 flex flex-col">
          {/* Expiry Tracking Header Strip */}
          <div className="bg-red-950/20 border border-rose-500/20 px-4 py-2.5 rounded-xl flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              <h3 className="text-sm font-bold text-white tracking-tight">
                Expiry Alert & Quarantine Register
              </h3>
            </div>
            <span 
              className="text-[11px] text-teal-400 font-mono cursor-help"
              title="Click on any item to view batch formulation, supplier history, and return options"
            >
              Click item to inspect dossier
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* Expired List */}
            <div className="bg-white/5 border border-white/10 rounded-xl flex flex-col overflow-hidden">
              <div className="bg-black/30 border-b border-white/10 px-4 py-2.5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono uppercase bg-rose-500/20 text-rose-400 font-bold px-2 py-0.5 rounded border border-rose-500/20">EXPIRED</span>
                  <h4 className="text-sm font-bold text-white">Quarantined Stock (Billing Disabled)</h4>
                </div>
              </div>
              <div className="p-4 divide-y divide-white/5 space-y-4 max-h-[420px] overflow-y-auto">
                {expiryAlarmItems.filter(b => b.isExpired).map(batch => (
                  <div 
                    key={batch.batch_no} 
                    onClick={() => openBatchTraceability(batch.batch_no)}
                    className="pt-4 first:pt-0 flex justify-between items-start gap-3 p-2.5 rounded-xl hover:bg-white/5 border border-transparent hover:border-teal-500/30 transition-all cursor-pointer group"
                    title="Click to track down to batch and vendor details"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold text-white uppercase group-hover:text-cyan-300 transition-colors">{batch.drug_name}</p>
                        <span className="text-[9px] bg-white/5 text-slate-300 px-1.5 py-0.5 rounded font-mono border border-white/10">
                          {batch.batch_no}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400 font-mono">Composition: {batch.salt}</p>
                      <div className="flex flex-wrap gap-3 text-[10px] text-slate-500 font-mono mt-0.5">
                        <span>Vendor: <span className="text-cyan-400 font-bold">{batch.supplier || 'Pharma Supplier'}</span></span>
                        <span>Exp: <span className="text-rose-400 font-bold">{batch.expiry_date}</span></span>
                      </div>
                    </div>
                    <div className="text-right flex flex-col gap-2 shrink-0">
                      <div className="text-xs font-mono">
                        <span className="font-black text-rose-400 block">{batch.qty} Units</span>
                        <span className="text-slate-500">Val: ₹{batch.qty * batch.purchase_price}</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5 justify-end" onClick={(e) => e.stopPropagation()}>
                        <button 
                          onClick={() => openBatchTraceability(batch.batch_no)}
                          className="px-2 py-1 bg-teal-500/15 text-teal-300 hover:bg-teal-500 hover:text-black font-mono font-bold rounded-lg text-[9px] uppercase transition-all flex items-center gap-1 border border-teal-500/30 shadow-sm"
                          title="Track down to batch formulation and vendor details"
                        >
                          <PackageSearch className="w-3 h-3" /> Track
                        </button>
                        <button 
                          onClick={() => handleActionExpiry(batch.batch_no, 'RTC')}
                          className="px-2 py-1 bg-amber-500/10 text-amber-400 hover:bg-amber-500 hover:text-black font-mono font-bold rounded-lg text-[9px] uppercase transition-all"
                        >
                          RTC Return
                        </button>
                        <button 
                          onClick={() => handleActionExpiry(batch.batch_no, 'WriteOff')}
                          className="px-2 py-1 bg-rose-500/10 text-rose-400 hover:bg-rose-500 hover:text-white font-mono font-bold rounded-lg text-[9px] uppercase transition-all"
                        >
                          Write-Off
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
                {expiryAlarmItems.filter(b => b.isExpired).length === 0 && (
                  <p className="text-center py-12 text-xs text-slate-500 italic">No expired stock currently detected inside shelves.</p>
                )}
              </div>
            </div>

            {/* Near Expiry List */}
            <div className="bg-white/5 border border-white/10 rounded-xl flex flex-col overflow-hidden">
              <div className="bg-black/30 border-b border-white/10 px-4 py-2.5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono uppercase bg-amber-500/20 text-amber-400 font-bold px-2 py-0.5 rounded border border-amber-500/20">NEAR EXPIRY (&lt; 90D)</span>
                  <h4 className="text-sm font-bold text-white">Return To Vendor Monitor</h4>
                </div>
              </div>
              <div className="p-4 divide-y divide-white/5 space-y-4 max-h-[420px] overflow-y-auto">
                {expiryAlarmItems.filter(b => b.isCritical).map(batch => (
                  <div 
                    key={batch.batch_no} 
                    onClick={() => openBatchTraceability(batch.batch_no)}
                    className="pt-4 first:pt-0 flex justify-between items-start gap-4 p-2.5 rounded-xl hover:bg-white/5 border border-transparent hover:border-teal-500/30 transition-all cursor-pointer group"
                    title="Click to track down to batch and vendor details"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold text-white uppercase group-hover:text-cyan-300 transition-colors">{batch.drug_name}</p>
                        <span className="text-[9px] bg-white/5 text-slate-300 px-1.5 py-0.5 rounded font-mono border border-white/10">
                          {batch.batch_no}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400 font-mono">Location Shelf: {batch.location}</p>
                      <div className="flex flex-wrap gap-3 text-[10px] text-slate-500 font-mono mt-0.5">
                        <span>Vendor: <span className="text-cyan-400 font-bold">{batch.supplier || 'Pharma Supplier'}</span></span>
                        <span>Exp Date: <span className="text-amber-400 font-bold">{batch.expiry_date}</span></span>
                        <span className="text-amber-500 font-bold">[{batch.daysRemaining} days left]</span>
                      </div>
                    </div>
                    <div className="text-right flex flex-col gap-2 shrink-0">
                      <div className="text-xs font-mono">
                        <span className="font-bold text-white block">{batch.qty} Units</span>
                        <span className="text-slate-500">Val: ₹{batch.qty * batch.purchase_price}</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5 justify-end" onClick={(e) => e.stopPropagation()}>
                        <button 
                          onClick={() => openBatchTraceability(batch.batch_no)}
                          className="px-2 py-1 bg-teal-500/15 text-teal-300 hover:bg-teal-500 hover:text-black font-mono font-bold rounded-lg text-[9px] uppercase transition-all flex items-center gap-1 border border-teal-500/30 shadow-sm"
                          title="Track down to batch formulation and vendor details"
                        >
                          <PackageSearch className="w-3 h-3" /> Track
                        </button>
                        <button 
                          onClick={() => handleActionExpiry(batch.batch_no, 'RTC')}
                          className="px-2 py-1 bg-amber-500/10 text-amber-500 hover:bg-amber-500 hover:text-black font-mono font-bold rounded-lg text-[9px] uppercase transition-all"
                        >
                          RTC DebitNote
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
                {expiryAlarmItems.filter(b => b.isCritical).length === 0 && (
                  <p className="text-center py-12 text-xs text-slate-500 italic">No batches expiring within the 90 days threshold.</p>
                )}
              </div>
            </div>

          </div>
        </div>
      )}


      {/* =======================================================
          5. REORDER LEVELS MODULE
         ======================================================= */}
      {activeSubView === 'Reorder Levels' && (
        <div className="space-y-6 flex-1 flex flex-col">
          {/* Mini KPI */}
          <div className="bg-white/5 border border-white/10 rounded-xl p-5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h3 className="text-base font-bold text-white">Minimum stock thresholds configuration</h3>
            </div>
            <span className="text-xs font-mono bg-amber-500/15 border border-amber-500/25 text-amber-400 p-2 rounded-lg">
              Below Safety Limit: <span className="font-bold">{syncedItems.filter(item => item.stock <= item.min_stock).length} Items</span>
            </span>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-xl overflow-hidden flex-1">
            <table className="w-full text-left text-xs whitespace-nowrap">
              <thead className="bg-black/30 border-b border-white/5 text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-3.5">Drug Code</th>
                  <th className="px-6 py-3.5">Medicine Product Name</th>
                  <th className="px-6 py-3.5">Category</th>
                  <th className="px-6 py-3.5 text-right">Current Stock</th>
                  <th className="px-6 py-3.5 text-right">Min Threshold</th>
                  <th className="px-6 py-3.5 text-center">Status Badge</th>
                  <th className="px-6 py-3.5 text-right">Purchase Suggestion</th>
                  <th className="px-6 py-3.5 text-right">ERP Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-slate-300">
                {syncedItems.map(item => {
                  const isLow = item.stock <= item.min_stock;
                  const deficit = isLow ? (item.min_stock * 2) - item.stock : 0;
                  return (
                    <tr key={item.item_code} className="hover:bg-white/5 transition-colors">
                      <td className="px-6 py-3.5 font-mono text-zinc-500 font-bold">{item.item_code}</td>
                      <td className="px-6 py-3.5 font-bold text-white">{item.item_name}</td>
                      <td className="px-6 py-3.5 text-slate-400 font-medium">{item.category}</td>
                      <td className="px-6 py-3.5 text-right font-mono font-bold text-white">{item.stock} Units</td>
                      <td className="px-6 py-3.5 text-right font-mono text-slate-400">{item.min_stock} Units</td>
                      <td className="px-6 py-3.5 text-center">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          item.stock === 0 
                            ? 'bg-rose-500/20 text-rose-400' 
                            : isLow 
                            ? 'bg-amber-500/25 text-amber-400' 
                            : 'bg-emerald-500/15 text-emerald-400'
                        }`}>
                          {item.stock === 0 ? 'Out of Stock' : isLow ? 'Low Stock Alert' : 'Optimal'}
                        </span>
                      </td>
                      <td className="px-6 py-3.5 text-right font-mono italic text-slate-400">
                        {deficit > 0 ? `Reorder +${deficit} Units` : 'N/A'}
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        {isLow ? (
                          <button 
                            onClick={() => handleAutoOrder(item.item_code, deficit)}
                            className="px-3 py-1 bg-teal-500 text-black hover:bg-teal-400 font-bold rounded text-[10px] transition-all uppercase"
                          >
                            Spawn PO Receipt
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-600 font-mono italic">Level Safe</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}


      {/* =======================================================
          6. STOCK ADJUSTMENT MODULE
         ======================================================= */}
      {activeSubView === 'Stock Adjustment' && (
        <div className="space-y-6 flex-1 flex flex-col">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            
            {/* Form */}
            <div className="lg:col-span-4 bg-white/5 border border-white/10 rounded-2xl p-5 space-y-4">
              <h3 className="text-sm font-bold text-white tracking-wide uppercase flex items-center gap-2">
                <Sliders className="w-4 h-4 text-teal-400" /> post Adjustment Voucher
              </h3>
              <p className="text-xs text-slate-400">Use this terminal to adjust physical quantity issues (e.g. damaged strips, broken vials, unrecorded supplier bonuses) without generating sales bills.</p>

              <form onSubmit={handleAdjustStock} className="space-y-3.5">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 font-mono">Select target medicine</label>
                  <select 
                    value={newAdjustment.item_code}
                    onChange={(e) => {
                      const itemBatches = batches.filter(b => b.item_code === e.target.value);
                      setNewAdjustment(prev => ({ 
                        ...prev, 
                        item_code: e.target.value,
                        batch_no: itemBatches.length > 0 ? itemBatches[0].batch_no : ''
                      }));
                    }}
                    className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-xs text-slate-300 font-semibold focus:outline-none"
                  >
                    {items.map(item => (
                      <option key={item.item_code} value={item.item_code}>[{item.item_code}] {item.item_name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 font-mono">Select specific Batch</label>
                  <select 
                    value={newAdjustment.batch_no}
                    onChange={(e) => setNewAdjustment(prev => ({ ...prev, batch_no: e.target.value }))}
                    className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-xs text-slate-300 font-semibold focus:outline-none"
                  >
                    {batches.filter(b => b.item_code === newAdjustment.item_code).map(b => (
                      <option key={b.batch_no} value={b.batch_no}>{b.batch_no} (Stock: {b.qty} at {b.location})</option>
                    ))}
                    {batches.filter(b => b.item_code === newAdjustment.item_code).length === 0 && (
                      <option value="">No Active Batches Registered</option>
                    )}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 font-mono">Adj Type</label>
                    <select 
                      value={newAdjustment.type}
                      onChange={(e) => setNewAdjustment(prev => ({ ...prev, type: e.target.value as 'Add' | 'Deduct' }))}
                      className="w-full bg-black/40 border border-white/10 rounded-lg p-1.5 text-xs text-slate-300 focus:outline-none"
                    >
                      <option value="Deduct">Deduct (-) Bad Stock</option>
                      <option value="Add">Add (+) Stock Bonus</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 font-mono">Quantity</label>
                    <input 
                      type="number" 
                      required 
                      value={newAdjustment.qty}
                      onChange={(e) => setNewAdjustment(prev => ({ ...prev, qty: Math.max(1, parseInt(e.target.value, 10)) }))}
                      className="w-full bg-black/40 border border-white/10 rounded-lg p-1.5 text-xs text-white focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 font-mono">Reason Code (Required)</label>
                  <select 
                    value={newAdjustment.reason}
                    onChange={(e) => setNewAdjustment(prev => ({ ...prev, reason: e.target.value }))}
                    className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-xs text-slate-300 focus:outline-none"
                  >
                    <option value="Damaged Stock">Damaged / Broken strip during retailing</option>
                    <option value="Spillage / Seal damage">Liquid bottle seal leakage / Spillage</option>
                    <option value="Annual Auditing Match">Physical Stock Match correction</option>
                    <option value="Vendor Compensation Free Sample">Bonus samples gifted by Medical Rep</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 font-mono">Signatory Operator</label>
                  <input 
                    type="text" 
                    value={newAdjustment.operator}
                    onChange={(e) => setNewAdjustment(prev => ({ ...prev, operator: e.target.value }))}
                    className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-xs text-white focus:outline-none"
                  />
                </div>

                <button 
                  type="submit" 
                  className="w-full py-2.5 bg-teal-600 hover:bg-teal-500 rounded-lg text-xs font-bold text-white transition-all shadow-md mt-2"
                >
                  Authorize Ledger Adjustments
                </button>
              </form>
            </div>

            {/* Audit Logs */}
            <div className="lg:col-span-8 bg-white/5 border border-white/10 rounded-2xl p-5 flex flex-col">
              <h3 className="text-sm font-bold text-slate-300 mb-4 font-mono tracking-wider">Adjustment Ledger Audit Trails (Active Logs: {adjustmentLogs.length})</h3>
              
              <div className="space-y-3 flex-1 overflow-y-auto max-h-[480px]">
                {adjustmentLogs.map(log => (
                  <div key={log.id} className="bg-black/30 p-4 border border-white/5 rounded-xl flex justify-between items-start text-xs">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-slate-500 font-bold">{log.id}</span>
                        <span className={`px-2 py-0.2 rounded font-black text-[9px] uppercase ${
                          log.type === 'Add' 
                            ? 'bg-emerald-500/10 text-emerald-400' 
                            : 'bg-rose-500/10 text-rose-400'
                        }`}>
                          {log.type === 'Add' ? '+' : '-'} {Math.abs(log.adjusted_qty - log.original_qty)} Units
                        </span>
                      </div>
                      <p className="text-sm font-bold text-white">{log.item_name}</p>
                      <p className="text-[10px] text-slate-400 font-mono">Batch: <span className="text-teal-300 font-bold">{log.batch_no}</span> | Reason: <span className="text-orange-400 italic font-sans">{log.reason}</span></p>
                    </div>

                    <div className="text-right font-mono text-[10px] text-slate-500 space-y-1">
                      <p className="text-slate-300">Audited By: {log.operator}</p>
                      <p>{log.date}</p>
                      <p className="text-slate-400">Total Stock Restyled: {log.original_qty} → {log.adjusted_qty}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>
      )}


      {/* =======================================================
          7. STOCK TRANSFER MODULE
         ======================================================= */}
      {activeSubView === 'Stock Transfer' && (
        <div className="space-y-6 flex-1 flex flex-col">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            
            {/* Transfer setup Form */}
            <div className="lg:col-span-4 bg-white/5 border border-white/10 rounded-2xl p-5 space-y-4">
              <h3 className="text-sm font-bold text-white tracking-wide uppercase flex items-center gap-2">
                <ArrowLeftRight className="w-4 h-4 text-teal-400" /> Inter-Location Allocation
              </h3>

              <form onSubmit={handleTransferStock} className="space-y-3.5">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 font-mono">Medicine Brand</label>
                  <select 
                    value={newTransfer.item_code}
                    onChange={(e) => {
                      const itemBatches = batches.filter(b => b.item_code === e.target.value);
                      setNewTransfer(prev => ({ 
                        ...prev, 
                        item_code: e.target.value,
                        batch_no: itemBatches.length > 0 ? itemBatches[0].batch_no : '',
                        from_location: itemBatches.length > 0 ? itemBatches[0].location : 'Godown A'
                      }));
                    }}
                    className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-xs text-slate-300 font-semibold focus:outline-none"
                  >
                    {items.map(item => (
                      <option key={item.item_code} value={item.item_code}>[{item.item_code}] {item.item_name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 font-mono">Target Batch ID</label>
                  <select 
                    value={newTransfer.batch_no}
                    onChange={(e) => {
                      const selBatch = batches.find(b => b.batch_no === e.target.value);
                      setNewTransfer(prev => ({ 
                        ...prev, 
                        batch_no: e.target.value,
                        from_location: selBatch ? selBatch.location : 'Godown A'
                      }));
                    }}
                    className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-xs text-slate-300 font-semibold focus:outline-none"
                  >
                    {batches.filter(b => b.item_code === newTransfer.item_code).map(b => (
                      <option key={b.batch_no + '-' + b.location} value={b.batch_no}>{b.batch_no} (Stock: {b.qty} at {b.location})</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 font-mono">From (Source)</label>
                    <input 
                      type="text" 
                      disabled 
                      value={newTransfer.from_location} 
                      className="w-full bg-black/20 border border-white/5 text-slate-500 rounded-lg p-2 text-xs font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 font-mono">To (Destination)</label>
                    <select 
                      value={newTransfer.to_location}
                      onChange={(e) => setNewTransfer(prev => ({ ...prev, to_location: e.target.value }))}
                      className="w-full bg-black/40 border border-white/10 rounded-lg p-1.5 text-xs text-slate-300 focus:outline-none"
                    >
                      <option value="Main Store">Main Store Shelf</option>
                      <option value="Godown A">Godown A Warehouse</option>
                      <option value="Godown B">Godown B Warehouse</option>
                      <option value="Counter #1">Retail Front Counter #1</option>
                      <option value="Counter #2">Retail Front Counter #2</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 font-mono">Challan Ref No</label>
                    <input 
                      type="text" 
                      disabled 
                      value={newTransfer.reference_no}
                      className="w-full bg-black/20 border border-white/5 text-slate-500 rounded-lg p-2 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 font-mono">Move Quantity</label>
                    <input 
                      type="number" 
                      required 
                      value={newTransfer.qty}
                      onChange={(e) => setNewTransfer(prev => ({ ...prev, qty: Math.max(1, parseInt(e.target.value, 10)) }))}
                      className="w-full bg-black/40 border border-white/10 rounded-lg p-1.5 text-xs text-white focus:outline-none"
                    />
                  </div>
                </div>

                <button 
                  type="submit" 
                  className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 font-bold rounded-lg text-xs text-white transition-all shadow-md mt-2"
                >
                  Generate Move Receipt
                </button>
              </form>
            </div>

            {/* List of active transfer vouchers / challans */}
            <div className="lg:col-span-8 bg-white/5 border border-white/10 rounded-2xl p-5 flex flex-col">
              <h3 className="text-sm font-bold text-slate-300 mb-4 font-mono tracking-wider">Active Logistic Challans</h3>
              
              <div className="overflow-x-auto text-xs whitespace-nowrap">
                <table className="w-full text-left">
                  <thead className="bg-black/20 text-[10px] text-slate-400 font-bold uppercase border-b border-white/5">
                    <tr>
                      <th className="px-4 py-3">id</th>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Medicine</th>
                      <th className="px-4 py-3">Batch</th>
                      <th className="px-4 py-3">Qty</th>
                      <th className="px-4 py-3">Journey Route</th>
                      <th className="px-4 py-3 text-center">Status</th>
                      <th className="px-4 py-3 text-right">Verification action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 text-slate-300">
                    {transferChallans.map(t => (
                      <tr key={t.id} className="hover:bg-white/5 transition-colors">
                        <td className="px-4 py-3 font-mono font-bold text-slate-500">{t.id}</td>
                        <td className="px-4 py-3 opacity-70 font-mono text-[10.5px]">{t.date}</td>
                        <td className="px-4 py-3 font-bold text-white">{t.item_name}</td>
                        <td className="px-4 py-3 font-mono text-zinc-300">{t.batch_no}</td>
                        <td className="px-4 py-3 font-bold text-teal-400 font-mono">{t.qty} Units</td>
                        <td className="px-4 py-3 text-slate-400 font-medium">
                          {t.from_location} <span className="text-teal-400 font-bold">&rarr;</span> {t.to_location}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-mono tracking-tight ${
                            t.status === 'In Transit' 
                              ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20 animate-pulse' 
                              : t.status === 'Received' 
                              ? 'bg-blue-500/15 text-blue-400 border border-blue-500/20' 
                              : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/10'
                          }`}>
                            {t.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex justify-end gap-1.5 font-mono">
                            {t.status === 'In Transit' && (
                              <button 
                                onClick={() => handleReceiveChallan(t.id)}
                                className="px-2 py-0.5 bg-blue-500/20 hover:bg-blue-500 text-blue-400 hover:text-white rounded text-[9px] font-bold uppercase transition-all"
                              >
                                Mark Received
                              </button>
                            )}
                            {t.status === 'Received' && (
                              <button 
                                onClick={() => handleVerifyChallanSign(t.id)}
                                className="px-2 py-0.5 bg-emerald-500/10 hover:bg-emerald-500 text-emerald-400 hover:text-black rounded text-[9px] font-bold uppercase transition-all border border-emerald-500/20"
                              >
                                Confirm Audit Signature
                              </button>
                            )}
                            {t.status === 'Verified' && (
                              <span className="text-[10px] text-zinc-600 italic">Audit Secure</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        </div>
      )}


      {/* =======================================================
          8. PHYSICAL STOCK VERIFICATION MODULE
         ======================================================= */}
      {activeSubView === 'Physical Stock Verification' && (
        <div className="space-y-6 flex-1 flex flex-col">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            
            {/* Sheet verification template */}
            <div className="lg:col-span-8 bg-white/5 border border-white/10 rounded-2xl p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 border-b border-white/5 pb-3">
                <div>
                  <h3 className="text-base font-bold text-white tracking-tight">Active Audit stock count Sheet</h3>
                </div>
                
                {/* Select category to audit */}
                <select 
                  value={selectedAuditCategory}
                  onChange={(e) => {
                    setSelectedAuditCategory(e.target.value);
                    setPhysicalCounts({});
                  }}
                  className="bg-black/50 border border-white/10 text-xs text-slate-300 rounded-lg p-2 focus:outline-none"
                >
                  <option value="Analgesic">Category: Analgesic (Pain Relief)</option>
                  <option value="Antibiotic">Category: Antibiotic</option>
                  <option value="Antihistamine">Category: Antihistamine</option>
                  <option value="Antacid">Category: Antacid</option>
                  <option value="Antihypertensive">Category: Antihypertensive</option>
                </select>
              </div>

              {/* Counts Sheet Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs whitespace-nowrap">
                  <thead className="bg-black/30 text-[10px] text-slate-400 font-bold uppercase border-b border-white/5">
                    <tr>
                      <th className="px-4 py-3">Code</th>
                      <th className="px-4 py-3">Medicine brand Name</th>
                      <th className="px-4 py-3">Expected System Stock</th>
                      <th className="px-4 py-3 text-center">Physical Count (Enter)</th>
                      <th className="px-4 py-3 text-right">Variance</th>
                      <th className="px-4 py-3 text-right">Est. Loss/Gain (Purchase Val)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 text-slate-300">
                    {auditCategoryItems.map(item => {
                      const countEntered = physicalCounts[item.item_code] !== undefined ? physicalCounts[item.item_code] : item.stock;
                      const variance = countEntered - item.stock;
                      const varianceCost = variance * item.purchase_price;

                      return (
                        <tr key={item.item_code} className="hover:bg-white/5 transition-colors">
                          <td className="px-4 py-3.5 font-mono text-zinc-500 font-bold">{item.item_code}</td>
                          <td className="px-4 py-3.5">
                            <div>
                              <p className="font-bold text-white">{item.item_name}</p>
                              <p className="text-[10px] text-slate-500 font-mono">Avg Cost: ₹{item.purchase_price}</p>
                            </div>
                          </td>
                          <td className="px-4 py-3.5 font-mono font-bold text-white">{item.stock} Units</td>
                          <td className="px-4 py-3.5 text-center">
                            <input 
                              type="number" 
                              value={physicalCounts[item.item_code] !== undefined ? physicalCounts[item.item_code] : ''}
                              onChange={(e) => handlePhysicalCountChange(item.item_code, e.target.value)}
                              placeholder={item.stock.toString()}
                              className="w-24 bg-black border border-white/10 rounded px-2.5 py-1 text-center font-mono text-xs font-bold text-white focus:outline-none focus:border-teal-400"
                            />
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono">
                            {variance === 0 ? (
                              <span className="text-slate-500">Matched</span>
                            ) : variance > 0 ? (
                              <span className="text-emerald-400 font-bold">+{variance}</span>
                            ) : (
                              <span className="text-rose-400 font-bold">{variance}</span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono text-xs">
                            {variance === 0 ? (
                              <span className="text-slate-500">₹0.00</span>
                            ) : variance > 0 ? (
                              <span className="text-emerald-400 font-bold">+₹{varianceCost.toFixed(2)}</span>
                            ) : (
                              <span className="text-rose-400 font-bold">-₹{Math.abs(varianceCost).toFixed(2)}</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                    {auditCategoryItems.length === 0 && (
                      <tr>
                        <td colSpan={6} className="px-4 py-12 text-center text-slate-500 italic">No items found under this group.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Submission panel */}
              {auditCategoryItems.length > 0 && (
                <div className="border-t border-white/5 pt-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-black/40 p-4 rounded-xl">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase block font-mono">Auditor Name</span>
                      <input 
                        type="text" 
                        value={auditorName} 
                        onChange={(e) => setAuditorName(e.target.value)}
                        className="bg-black/50 border border-white/10 rounded p-1 text-xs text-white"
                      />
                    </div>
                  </div>
                  <button 
                    onClick={handlePostVerification}
                    className="px-5 py-2.5 bg-teal-500 text-black hover:bg-teal-400 font-bold text-xs rounded-xl shadow-lg transition-colors font-mono"
                  >
                    Submit Audit Sheet & Adjust Variance
                  </button>
                </div>
              )}
            </div>

            {/* Historic audit logs */}
            <div className="lg:col-span-4 bg-white/5 border border-white/10 rounded-2xl p-5 space-y-4">
              <h3 className="text-sm font-bold text-slate-300 font-mono tracking-wider uppercase">Audit verification logs</h3>
              
              <div className="space-y-3.5">
                {verificationLogs.map(v => (
                  <div key={v.id} className="bg-black/30 p-4 border border-white/5 rounded-xl space-y-2 text-xs">
                    <div className="flex justify-between items-center text-[10.5px]">
                      <span className="font-mono text-slate-500 font-bold">{v.id}</span>
                      <span className="text-slate-400 font-mono">{v.date}</span>
                    </div>
                    <div>
                      <span className="bg-teal-500/10 px-2 py-0.5 rounded text-[10px] text-teal-400 font-bold">{v.category} Division</span>
                      <p className="text-slate-300 mt-2">Auditor: <span className="font-bold text-white">{v.verified_by}</span></p>
                    </div>
                    <div className="flex justify-between text-[11px] font-mono border-t border-dashed border-white/5 pt-2">
                      <span className="text-slate-400">Audited: {v.items_audited} items</span>
                      <span className={v.variances_found > 0 ? 'text-rose-400 font-bold' : 'text-slate-500'}>
                        Discrepancies: {v.variances_found} (₹{v.total_value_impact})
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
