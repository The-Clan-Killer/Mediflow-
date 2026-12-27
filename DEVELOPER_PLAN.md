# MediFlow ERP: Core Architecture & Strategic Development Plan

Welcome to the **MediFlow ERP Developer Plan**. This document serves as the absolute single source of truth for the application's layout, state synchronizations, data workflows, and relative double-entry relational integrations.

---

## 📅 Architectural Overview
MediFlow ERP is a highly robust, secure, desktop-first pharmacy ERP and financial accounting engine built on **React 18**, **Tailwind CSS**, and **Lucide Icons**, incorporating complex client-side transactions backed by persistent local state storage (`localStorage`).

The core development philosophy focuses on **Architectural Honesty and Data Relational Integrity**: every operational action (sales checkout, purchase stock-in, damage adjustment, or stock return) triggers a sequence of counter-balancing modifications across active inventory batches, supplier/customer ledgers, and standard double-entry accounting journals.

---

## 🗂️ Core ERP Modules & Workflow Pathways

### 1. Dashboard & Telemetry Module
*   **Purpose**: Central operational hub providing an executive macro-lens into immediate company metrics.
*   **Key Workflows**:
    *   **Telemetry Grid**: Aggregates live data (Gross Sales, Outstanding Debtors, Inventory Value, and Low Stock Alerts) directly from sub-modules.
    *   **Recent Bills Terminal**: Automatically lists newly committed invoices directly from the Sales Ledger.
    *   **Fast-Moving Drugs Chart**: Renders visual bars detailing products with high sales frequency and quantity velocity.
    *   **Safety Stock Indicators**: Identifies critical stockout-risk pharmaceuticals whose total batch quantities fall beneath their preset minimum thresholds.

---

### 2. Inventory Logistics Module (`InventoryView.tsx`)
*   **Purpose**: Full-lifecycle control over pharmaceutical items, physical store configurations, shelf allocations, and auditing.
*   **Inner Workflows**:
    *   **Item Master Register**:
        *   *State Managed*: `items` array representing specific drug licenses, salts (ingredients composition), categorization, standard taxation (CGST/SGST), and safety reorder points.
        *   *Deductions Relation*: Triggers reorder logic when stock levels plummet.
    *   **Batch Wise Stock Ledger**:
        *   *State Managed*: `batches` array. Tracks exact chemical lots under precise locations (`Counter 1`, `Main Store`, `Godown A`) with corresponding manufacturer expiry dates.
    *   **Double-Entry Stock Adjustments**:
        *   *Workflow*: Operator logs any damaged stock, spillage, or manual lot corrections.
        *   *Relational Impact*: Directly increments or decrements target physical batch quantities and posts a detailed entry to the sequential `AdjustmentLog`.
    *   **Transit Cargo Transfers**:
        *   *Workflow*: Moves a batch from a warehouse (`Godown A`) to point-of-sale racks (`Counter 1`).
        *   *Relational Impact*: Items are deducted from the source lot and marked as "In Transit" inside a newly generated `TransferChallan`. Upon arrival, clicking **Confirm Receipt** posts the balance into the target shelf lot.
    *   **Expiry Alarm & Write-off System**:
        *   *Workflow*: Automates real-time evaluation of expiry dates against local system time.
        *   *Action Flow*: If a drug expires, clicking **Dispatch RTC** issues a Debit Note automatically to the sourcing supplier and wipes the expired batch quantities to `0` to keep shelves sterile.
    *   **Physical Verification Audits**:
        *   *Workflow*: Store manager takes a digital clipboard on tablet to count shelf inventory manually for a category (e.g., `Analgesic`).
        *   *Relational Integration*: Submitting the audit computes variances, rewrites active batch levels to reflect physical truth, and logs the financial asset value impact within the `VerificationLogs`.

---

### 3. POS Billing & Debtors Module (`SalesView.tsx`, `sales/*`)
*   **Purpose**: Accelerated client retail/wholesale checkouts, customer card credit tracking, and invoice management.
*   **Inner Workflows**:
    *   **POS Billing Workspace (`BillingWorkspace.tsx`)**:
        *   *Checkout Flow*: Auto-calculates tax splits, applies compound discounts, and retrieves specific batch lot prices.
        *   *Credit Limits Evaluation*: If billing-type is set to `Credit` on a corporate customer (e.g., `Apollo Pharmacy`), the system verifies if the invoice value breaches their `Credit Limit`.
        *   *Inventory Transaction*: On checkout, quantities are automatically deducted from selected active batches.
        *   *Ledger Transaction*: Immediately increments Customer outstanding payables, raises `Sundry Debtors` inside double-entry accounts, and registers the sales transaction under `Sales Bills`.
    *   **Invoice Registry Ledger**:
        *   *Workflow*: Lists all historical receipts and allows operators to void mistake sales.
        *   *Reversal Action*: Voiding a bill sets its status to `CANCELLED`, reverses corresponding inventory reductions to restore batch quantities, and issues an account counterbalancing entry.
    *   **Sales Returns & Credit Notes (`SalesReturnView.tsx`)**:
        *   *Workflow*: Customer returns a drug.
        *   *Relational Impact*: Quantities are returned back into active inventory batches, customer outstanding balance is offset, and a legal `Credit Note` ledger document is issued.
    *   **Quotations & Delivery Challans (`QuotationChallanView.tsx`)**:
        *   *Workflow*: Drafts initial rate estimates (Quotes) or dispatched cargo notes (Challans).
        *   *Direct Pos Integration*: Clicking **Convert to POS Invoice** imports items directly into the active Billing Workspace with client details populated, avoiding manual re-keying errors.

---

### 4. Sourcing & Creditor Payables Module (`PurchaseView.tsx`)
*   **Purpose**: Manages vendor relationships, wholesale purchase invoicing, goods receipts, and sourcing write-offs.
*   **Inner Workflows**:
    *   **Purchase Sourcing Worksheet**:
        *   *Workflow*: Operator generates official Purchase Orders (`PO`) and dispatches them to wholesale vendors.
    *   **Warehouse GRN Receipts (Goods Received Notes)**:
        *   *Workflow*: Sourced items arrive at receiving docks. Warehouse manager logs received quantities, sets product batch numbers, and documents any short-shipment damages.
    *   **Supplier Invoice Billing (Stock-in Logs)**:
        *   *Workflow*: Reconciles incoming commercial vendor bills against original GRN receipts.
        *   *Inventory Integration*: On posting, creates dynamic new batch entries across designated shelf racks, updates main medicine listings, and aggregates supplier accounts payable balances in the general ledger.
    *   **Supplier Returns & Debit Notes**:
        *   *Workflow*: Returns defective packages onto supplier return vouchers.
        *   *Relational Integration*: Immediately issues a standard accounting `Debit Note` which offsets the vendor's outstanding payables balance on our charts automatically.

---

### 5. Double-Entry General Ledger & Reports Module (`ReportsView.tsx`)
*   **Purpose**: Central ledger mapping of all corporate revenue streams, liquidity indicators, and tax obligations.
*   **Inner Workflows**:
    *   **Dynamic Trial Balance**: Lays out live double-entry trial structures, keeping active Debit and Credit accounts perfectly balanced.
    *   **Trading Margin Ledger**: Calculates gross profit margins by comparing opening stock, cost-of-goods-sold, purchases, returns, and total sales.
    *   **Profit & Loss Account**: Compiles dynamic operating revenues against core expenses (Rent, transport, utilities, stock write-offs).
    *   **Dynamic Balance Sheet**: Computes active asset columns (Cash-in-hand, HDFC bank balances, Sundry Debtors, physical inventory value assets) against credit liability columns (Sundry Creditors outstanding payables, bank reserves).

---

## 🛠️ Developer Implementation Guidelines

To expand or build upon this codebase systematically:

### Phase 1: Context Checks
Always ensure `localStorage` keys match exactly across modules. The system currently shares and synchronizes state using:
*   `mediflow_inventory_items` -> Medicine specifications array
*   `mediflow_inventory_batches` -> Batch wise stocks
*   `mediflow_customers` -> Corporate and retail client ledger balances
*   `mediflow_suppliers` -> Wholesale seller payables
*   `mediflow_sales_bills` -> Invoices registry records
*   `mediflow_supplier_invoices` -> Sourcing orders bills
*   `mediflow_accounts` -> General accounting ledger columns

### Phase 2: State Flow Verification
Prior to executing a state-writing modification, ensure that standard double-entry balancing mechanics are maintained.

```
       [SALES CHECKOUT TRANSACTION]
                   │
         ┌─────────┴─────────┐
         ▼                   ▼
[CUSTOMER OUTSTANDING]    [INVENTORY BATCH]
(Increase Debt)           (Decrease Qty)
         │                   │
         └─────────┬─────────┘
                   ▼
       [FINANCIAL LEDGERS]
  (Cr. Sales A/c | Dr. Cash/Bank)
```

---

## 🚀 Recommended Step-By-Step Interactive Feature Checklist

When expanding under user instructions, prioritize features in these clear stages:

1.  **Stage 1: Multi-Location Warehousing Refinements**
    *   Enhance stock transfers with transit barcode printing mocks.
    *   Implement multi-location shelf optimization tips.
2.  **Stage 2: GST Taxes & Accounting Sync**
    *   Integrate full HSN code mapping fields inside the Item Master.
    *   Autogenerate monthly GST Return GSTR-1, GSTR-3B filings within the Reports View.
3.  **Stage 3: Patient Prescriptions Integration**
    *   E-Prescription scans and doctor reference matching within the POS Sales Workspace.
    *   Generic drug substitutions recommendation engine based on Chemical Salt Composition mapping.
