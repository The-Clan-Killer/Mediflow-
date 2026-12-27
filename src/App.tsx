/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from "react";
import Dashboard from "./components/Dashboard";
import Sidebar from "./components/Sidebar";
import Topbar from "./components/Topbar";
import { CompanySelection } from "./components/CompanySelection";
import { 
  InventoryView, 
  SalesView, 
  CustomersView, 
  SuppliersView, 
  PurchaseView, 
  AccountsView,
  SettingsView,
  ReconciliationWorkspace,
  DoctorsView
} from "./components/views/ModuleViews";
import { ReportsView } from "./components/views/ReportsView";
import { MasterView } from "./components/views/MasterView";
import { GstCenterView } from "./components/views/GstCenterView";
import { VoucherModule } from "./components/vouchers/VoucherModule";
import { initSystemData, exportBackup } from "./lib/dataStore";
import QuickActionsModals from "./components/QuickActionsModals";
import { ExportUtility } from "./components/ExportUtility";
import { ThemeProvider } from "./context/ThemeContext";
import { useIdleTimer } from "./hooks/useIdleTimer";
import { IdleTimeoutModal } from "./components/IdleTimeoutModal";
import { BatchVendorTraceabilityModal } from "./components/BatchVendorTraceabilityModal";
import { DesktopTitlebar } from "./components/DesktopTitlebar";
import { DesktopFooterStatus } from "./components/DesktopFooterStatus";

function App() {
  const [currentCompanyId, setCurrentCompanyId] = useState<string | null>(localStorage.getItem("CURRENT_COMPANY_ID"));
  const [activeView, setActiveView] = useState("Dashboard");
  const [activeSubView, setActiveSubView] = useState("Today's Summary");
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [traceabilityBatchNo, setTraceabilityBatchNo] = useState<string | null>(null);
  const [isTraceabilityOpen, setIsTraceabilityOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(() => {
    const saved = localStorage.getItem('MEDIFLOW_SIDEBAR_VISIBLE');
    return saved !== null ? saved === 'true' : false;
  });

  useEffect(() => {
    localStorage.setItem('MEDIFLOW_SIDEBAR_VISIBLE', String(isSidebarOpen));
  }, [isSidebarOpen]);

  useEffect(() => {
    const handleToggleNavKey = (e: KeyboardEvent) => {
      if ((e.altKey && (e.key === 'm' || e.key === 'M')) || (e.ctrlKey && (e.key === 'b' || e.key === 'B'))) {
        e.preventDefault();
        setIsSidebarOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleToggleNavKey);
    return () => window.removeEventListener('keydown', handleToggleNavKey);
  }, []);

  useEffect(() => {
    const handleInspectBatch = (e: any) => {
      if (e.detail?.batchNo) {
        setTraceabilityBatchNo(e.detail.batchNo);
        setIsTraceabilityOpen(true);
      }
    };
    window.addEventListener('inspect-batch-traceability', handleInspectBatch);
    return () => window.removeEventListener('inspect-batch-traceability', handleInspectBatch);
  }, []);

  useEffect(() => {
    if (currentCompanyId) {
      try {
        const storedCompanies = JSON.parse(localStorage.getItem('COMPANIES') || '[]');
        const isValid = storedCompanies.some((c: any) => c.id === currentCompanyId);
        if (!isValid && currentCompanyId === 'COMP-DEMO123') {
          localStorage.removeItem("CURRENT_COMPANY_ID");
          setCurrentCompanyId(null);
          return;
        }
      } catch (e) {
        // ignore
      }
      initSystemData();
    }
  }, [currentCompanyId]);

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (currentCompanyId) {
        exportBackup();
      }
      return undefined;
    };
    window.addEventListener('beforeunload', handleBeforeUnload);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (activeSubView !== "Today's Summary") {
          setActiveSubView("Today's Summary");
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    const handleNavigateView = (e: any) => {
      if (e.detail?.view) {
        setActiveView(e.detail.view);
        if (e.detail.subView) {
          setActiveSubView(e.detail.subView);
        }
      }
    };
    window.addEventListener('mediflow-navigate-view', handleNavigateView);

    const handleToggleSidebar = () => {
      setIsSidebarOpen(prev => !prev);
    };
    window.addEventListener('mediflow-toggle-sidebar', handleToggleSidebar);

    const interval = setInterval(() => {
      if (!currentCompanyId) return;
      const autoBackup = localStorage.getItem('AUTO_BACKUP_ENABLED') === 'true';
      const scheduleTime = localStorage.getItem('BACKUP_SCHEDULE_TIME');
      
      if (autoBackup && scheduleTime) {
        const now = new Date();
        const currentHours = String(now.getHours()).padStart(2, '0');
        const currentMinutes = String(now.getMinutes()).padStart(2, '0');
        const currentTime = `${currentHours}:${currentMinutes}`;
        
        const lastBackupDate = localStorage.getItem('LAST_SCHEDULED_BACKUP');
        const todayDate = now.toISOString().split('T')[0];

        if (currentTime === scheduleTime && lastBackupDate !== todayDate) {
          exportBackup();
          localStorage.setItem('LAST_SCHEDULED_BACKUP', todayDate);
        }
      }
    }, 30000);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('mediflow-navigate-view', handleNavigateView);
      window.removeEventListener('mediflow-toggle-sidebar', handleToggleSidebar);
      clearInterval(interval);
    };
  }, [currentCompanyId, activeSubView]);

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(prev => prev === msg ? null : prev);
    }, 4500);
  };

  const handleSelectCompany = (id: string | null) => {
    if (id) {
      localStorage.setItem("CURRENT_COMPANY_ID", id);
    } else {
      localStorage.removeItem("CURRENT_COMPANY_ID");
    }
    setCurrentCompanyId(id);
  };

  // Idle Timer Setup (15-minute security compliance timeout)
  const idleTimeoutMinutes = parseInt(localStorage.getItem('IDLE_TIMEOUT_MINUTES') || '15', 10);

  const handleIdleTimeout = () => {
    localStorage.setItem(
      'IDLE_LOGOUT_REASON',
      `You were automatically logged out due to ${idleTimeoutMinutes} minutes of inactivity for security compliance.`
    );
    handleSelectCompany(null);
  };

  const { isWarningOpen, secondsRemaining, resetTimer } = useIdleTimer({
    timeoutMinutes: idleTimeoutMinutes,
    warningSeconds: 60,
    enabled: !!currentCompanyId,
    onTimeout: handleIdleTimeout,
  });

  if (!currentCompanyId) {
    return <CompanySelection onSelectCompany={handleSelectCompany} />;
  }

  return (
    <ThemeProvider>
      <div 
        id="mediflow-desktop-container" 
        className="flex flex-col h-screen overflow-hidden font-sans text-slate-100 relative bg-[#070b14] select-none"
      >
        {/* Native Desktop Window Chrome & Titlebar */}
        <DesktopTitlebar 
          onSwitchCompany={() => handleSelectCompany(null)} 
          activeView={activeView} 
        />

        {/* Desktop Viewport Workstation */}
        <div className="flex flex-1 min-h-0 overflow-hidden relative">
          
          {/* Idle Security Timeout Warning Modal */}
          <IdleTimeoutModal 
            isOpen={isWarningOpen}
            secondsRemaining={secondsRemaining}
            onStayLoggedIn={resetTimer}
            onLogoutNow={handleIdleTimeout}
            timeoutMinutes={idleTimeoutMinutes}
          />
          
          {/* Toast Feedback Banner */}
          {toastMessage && (
            <div className="fixed top-12 right-4 z-[100] max-w-sm bg-teal-950/95 border border-teal-500/40 text-slate-100 text-xs px-3.5 py-2.5 rounded-lg shadow-2xl flex items-center gap-2 animate-bounce">
              <span className="w-2 h-2 bg-teal-400 rounded-full animate-ping shrink-0" />
              <span>{toastMessage}</span>
            </div>
          )}

          {/* Global Keyboard Shortcut Action Workspace */}
          <QuickActionsModals onNotify={triggerToast} />

          {/* Global Export & PDF/Excel Statement Utility Hub */}
          <ExportUtility />

          {/* Global Batch & Vendor Expiry Traceability Audit Dossier Modal */}
          <BatchVendorTraceabilityModal 
            isOpen={isTraceabilityOpen}
            onClose={() => setIsTraceabilityOpen(false)}
            batchNo={traceabilityBatchNo}
            onTriggerToast={triggerToast}
          />

          {isSidebarOpen && (
            <Sidebar 
              activeItem={activeView} 
              setActiveItem={setActiveView} 
              activeSubView={activeSubView} 
              setActiveSubView={setActiveSubView} 
              onSwitchCompany={() => handleSelectCompany(null)}
              onClose={() => setIsSidebarOpen(false)}
            />
          )}

          <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-slate-950">
            <Topbar 
              activeView={activeView}
              activeSubView={activeSubView}
              setActiveView={setActiveView} 
              setActiveSubView={setActiveSubView} 
              isSidebarOpen={isSidebarOpen}
              setIsSidebarOpen={setIsSidebarOpen}
            />
            <main className="flex-1 overflow-x-hidden overflow-y-auto select-text">
               {activeView === "Dashboard" ? (
                 <Dashboard activeSubView={activeSubView} />
               ) : (activeView === "Inventory" || activeView === "Batch & Expiry") ? (
                 <InventoryView 
                   activeSubView={
                     activeSubView === 'Batch Management' ? 'Batch Wise Stock' :
                     (activeSubView === 'Near Expiry Report' || activeSubView === 'Expired Stock Report') ? 'Expiry Tracking' :
                     activeSubView
                   } 
                 />
               ) : activeView === "Sales" ? (
                 <SalesView activeSubView={activeSubView} />
               ) : activeView === "Customers" ? (
                 <CustomersView activeSubView={activeSubView} />
               ) : activeView === "Suppliers" ? (
                 <SuppliersView activeSubView={activeSubView} />
               ) : activeView === "Purchase" ? (
                 <PurchaseView activeSubView={activeSubView} />
               ) : activeView === "Vouchers" ? (
                 <VoucherModule activeSubView={activeSubView} />
               ) : activeView === "Accounts" ? (
                 <AccountsView activeSubView={activeSubView} />
               ) : activeView === "DataFlow" ? (
                 <ReconciliationWorkspace activeSubView={activeSubView} />
               ) : activeView === "Master" ? (
                 <MasterView activeSubView={activeSubView} />
               ) : (activeView === "Financial Dashboard" || activeView === "Operational Report") ? (
                 <ReportsView moduleType={activeView} activeSubView={activeSubView} setActiveSubView={setActiveSubView} setActiveView={setActiveView} />
               ) : activeView === "GST Center" ? (
                 <GstCenterView activeSubView={activeSubView} />
               ) : activeView === "Doctors" ? (
                 <DoctorsView activeSubView={activeSubView} />
               ) : activeView === "Settings" ? (
                 <SettingsView activeSubView={activeSubView} />
               ) : (
                 <div className="p-6 h-full flex flex-col">
                    <h1 className="text-xl font-bold text-white tracking-tight shrink-0">{activeView}</h1>
                    <div className="flex-1 mt-6 bg-white/5 border border-white/10 rounded-xl p-8 flex flex-col items-center justify-center min-h-0">
                       <div className="w-16 h-16 bg-teal-500/10 text-teal-400 rounded-full flex items-center justify-center mb-4 border border-teal-500/20">
                          <span className="text-3xl font-bold">{activeView.charAt(0)}</span>
                       </div>
                       <h2 className="text-xl font-semibold text-white mb-4">{activeView} Module Active</h2>
                       <button className="px-5 py-2 bg-teal-600 hover:bg-teal-500 text-white rounded font-medium transition-colors shadow">
                         Initialize {activeView} Workspace
                       </button>
                    </div>
                 </div>
               )}
            </main>
          </div>
        </div>

        {/* Bottom Desktop Shortcut & Status Ribbon Footer */}
        <DesktopFooterStatus 
          onNavigateView={(view, subView) => {
            setActiveView(view);
            if (subView) setActiveSubView(subView);
          }}
          onToggleSidebar={() => setIsSidebarOpen(prev => !prev)}
          isSidebarOpen={isSidebarOpen}
        />
      </div>
    </ThemeProvider>
  );
}

export default App;
