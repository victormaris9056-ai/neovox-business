import React from 'react';
import { onAuthStateChanged, sendEmailVerification, signOut, type User } from 'firebase/auth';
import { auth } from './firebase';
import { createInitialDataset, type WorkspaceDataset } from './data/seedData';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LuxuryIntro } from './components/LuxuryIntro';
import { Navbar } from './components/Navbar';
import { LandingPage } from './components/LandingPage';
import type {
  Branch,
  Customer,
  InventoryItem,
  MeetingRecord,
  PaymentMethod,
  ReceiptRecord,
  Sale,
  SpendApproval,
  StaffMember,
  StaffTask,
  Workspace,
  WorkspaceMode,
} from './types';

import type { WorkspaceTab } from './components/WorkspaceShell';

const getIsTutorialsPath = (): boolean =>
  typeof window !== 'undefined' &&
  window.location.pathname.replace(/\/+$/, '') === '/tutorials';

const WorkspaceShell = React.lazy(() =>
  import('./components/WorkspaceShell').then((m) => ({ default: m.WorkspaceShell }))
);
const AuthModal = React.lazy(() =>
  import('./components/AuthModal').then((m) => ({ default: m.AuthModal }))
);

const getFirestoreSvc = () => import('./lib/firestoreService');

function AppContent() {
  const [showIntro, setShowIntro] = React.useState(true);
  const [user, setUser] = React.useState<User | null>(null);
  const [authModalOpen, setAuthModalOpen] = React.useState(false);
  const [viewMode, setViewMode] = React.useState<'landing' | 'workspace'>(() =>
    getIsTutorialsPath() ? 'workspace' : 'landing'
  );
  const [workspaceInitialMode, setWorkspaceInitialMode] = React.useState<WorkspaceMode>('smb');
  const [workspaceInitialTab, setWorkspaceInitialTab] = React.useState<WorkspaceTab | undefined>(() =>
    getIsTutorialsPath() ? 'tutorials' : undefined
  );

  const [dataset, setDataset] = React.useState<WorkspaceDataset>(() => createInitialDataset());
  const [activeWorkspaceId, setActiveWorkspaceId] = React.useState<string | null>(null);

  const handleDismissIntro = React.useCallback(() => {
    setShowIntro(false);
  }, []);

  React.useEffect(() => {
    const onPopState = () => {
      if (getIsTutorialsPath()) {
        setViewMode('workspace');
        setWorkspaceInitialTab('tutorials');
      } else {
        setWorkspaceInitialTab(undefined);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  React.useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);

      if (nextUser && nextUser.emailVerified) {
        try {
          let pendingCompany: string | undefined;
          try {
            pendingCompany = window.localStorage.getItem('nvx_pending_company_name') || undefined;
          } catch {
            pendingCompany = undefined;
          }
          const svc = await getFirestoreSvc();
          const wsId = await svc.ensureUserWorkspace({
            uid: nextUser.uid,
            email: nextUser.email || 'owner@neovox.business',
            displayName: nextUser.displayName || nextUser.email?.split('@')[0] || 'Business Owner',
            businessName: pendingCompany,
          });
          if (pendingCompany) {
            try {
              window.localStorage.removeItem('nvx_pending_company_name');
            } catch {
              // ignore storage error
            }
          }
          setActiveWorkspaceId(wsId);
        } catch (err) {
          console.error('Failed to initialize workspace:', err);
        }
      } else {
        setActiveWorkspaceId(null);
      }
    });

    return () => unsub();
  }, []);

  React.useEffect(() => {
    if (!user || !user.emailVerified || !activeWorkspaceId) return;
    let cancelled = false;
    let unsub: (() => void) | undefined;

    void getFirestoreSvc().then((svc) => {
      if (cancelled) return;
      unsub = svc.subscribeWorkspaceData(
        activeWorkspaceId,
        user.uid,
        (partial) => {
          setDataset((prev) => ({ ...prev, ...partial }));
        },
        (err) => {
          console.error('Workspace subscription error:', err);
        }
      );
    });

    return () => {
      cancelled = true;
      unsub?.();
    };
  }, [user, activeWorkspaceId]);

  const isCloudSynced = Boolean(user && user.emailVerified && activeWorkspaceId);

  const handleNavigateSection = (sectionId: string) => {
    if (viewMode !== 'landing') {
      setViewMode('landing');
      window.setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView();
      }, 60);
    } else {
      document.getElementById(sectionId)?.scrollIntoView();
    }
  };

  const handleOpenDashboard = (mode: WorkspaceMode) => {
    setWorkspaceInitialMode(mode);
    setWorkspaceInitialTab(mode === 'enterprise' ? 'enterprise' : 'dashboard');
    if (getIsTutorialsPath()) {
      window.history.pushState(null, '', '/');
    }
    setViewMode('workspace');
    window.scrollTo({ top: 0 });
  };

  const handleResendVerification = async () => {
    if (user && !user.emailVerified) {
      await sendEmailVerification(user);
    }
  };

  const handleRefreshVerification = async () => {
    if (user) {
      await user.reload();
      if (auth.currentUser?.emailVerified) {
        setUser(auth.currentUser);
        let pendingCompany: string | undefined;
        try {
          pendingCompany = window.localStorage.getItem('nvx_pending_company_name') || undefined;
        } catch {
          pendingCompany = undefined;
        }
        const svc = await getFirestoreSvc();
        const wsId = await svc.ensureUserWorkspace({
          uid: auth.currentUser.uid,
          email: auth.currentUser.email || 'owner@neovox.business',
          displayName: auth.currentUser.displayName || 'Business Owner',
          businessName: pendingCompany,
        });
        if (pendingCompany) {
          try {
            window.localStorage.removeItem('nvx_pending_company_name');
          } catch {
            // ignore storage error
          }
        }
        setActiveWorkspaceId(wsId);
      }
    }
  };

  const handleUpdateWorkspace = async (patch: Partial<Workspace>) => {
    setDataset((prev) => ({
      ...prev,
      workspace: { ...prev.workspace, ...patch },
    }));
    if (isCloudSynced && activeWorkspaceId) {
      const svc = await getFirestoreSvc();
      await svc.updateWorkspaceSettings(activeWorkspaceId, patch);
    }
  };

  const handleAddSale = async (data: {
    productName: string;
    amountUsd: number;
    customerName: string;
    paymentMethod: PaymentMethod;
    branchId: string;
  }) => {
    const branch = dataset.branches.find((b) => b.id === data.branchId);
    const localSale: Sale = {
      id: `sale-${Date.now().toString(36)}`,
      ownerId: user?.uid || 'preview-owner',
      managerUid: branch?.managerUid || '',
      branchId: data.branchId,
      productName: data.productName,
      amountUsd: data.amountUsd,
      customerName: data.customerName,
      paymentMethod: data.paymentMethod,
      recordedByUid: user?.uid || 'preview-owner',
      createdAtIso: new Date().toISOString(),
    };

    const nowIso = new Date().toISOString();
    const localReceipt: ReceiptRecord = {
      id: `rcpt-${Date.now().toString(36)}`,
      ownerId: user?.uid || 'preview-owner',
      receiptNumber: `NVX-SALE-${Date.now().toString().slice(-4)}`,
      receiptType: 'sale',
      customerName: data.customerName,
      itemsSummary: data.productName,
      totalUsd: data.amountUsd,
      amountOwingUsd: 0,
      paymentMethod: data.paymentMethod,
      companyName: dataset.workspace.name,
      dateIso: nowIso,
    };

    setDataset((prev) => ({
      ...prev,
      sales: [localSale, ...prev.sales],
      receipts: [localReceipt, ...prev.receipts],
      branches: prev.branches.map((b) =>
        b.id === data.branchId
          ? {
              ...b,
              todaySalesUsd: b.todaySalesUsd + data.amountUsd,
              monthlySalesUsd: b.monthlySalesUsd + data.amountUsd,
            }
          : b
      ),
    }));

    if (isCloudSynced && activeWorkspaceId && user) {
      const svc = await getFirestoreSvc();
      await svc.createSaleDoc(activeWorkspaceId, {
        ownerId: user.uid,
        managerUid: branch?.managerUid || '',
        branchId: data.branchId,
        productName: data.productName,
        amountUsd: data.amountUsd,
        customerName: data.customerName,
        paymentMethod: data.paymentMethod,
        recordedByUid: user.uid,
      });
      await svc.createReceiptDoc(activeWorkspaceId, {
        ...localReceipt,
        ownerId: user.uid,
      });
      if (branch) {
        await svc.updateBranchDoc(activeWorkspaceId, branch.id, {
          todaySalesUsd: branch.todaySalesUsd + data.amountUsd,
          monthlySalesUsd: branch.monthlySalesUsd + data.amountUsd,
        });
      }
    }
  };

  const handleAddReceipt = async (r: Omit<ReceiptRecord, 'id' | 'ownerId'>) => {
    const ownerId = user?.uid || 'preview-owner';
    const localItem: ReceiptRecord = {
      ...r,
      id: `rcpt-${Date.now().toString(36)}`,
      ownerId,
    };
    setDataset((prev) => ({
      ...prev,
      receipts: [localItem, ...prev.receipts],
    }));
    if (isCloudSynced && activeWorkspaceId && user) {
      const svc = await getFirestoreSvc();
      await svc.createReceiptDoc(activeWorkspaceId, {
        ...r,
        ownerId: user.uid,
      });
    }
  };

  const handleAddMeeting = async (m: Omit<MeetingRecord, 'id' | 'ownerId' | 'createdAtIso'>) => {
    const ownerId = user?.uid || 'preview-owner';
    const localItem: MeetingRecord = {
      ...m,
      id: `meet-${Date.now().toString(36)}`,
      ownerId,
      createdAtIso: new Date().toISOString(),
    };
    setDataset((prev) => ({
      ...prev,
      meetings: [localItem, ...prev.meetings],
    }));
    if (isCloudSynced && activeWorkspaceId && user) {
      const svc = await getFirestoreSvc();
      await svc.createMeetingDoc(activeWorkspaceId, {
        ...m,
        ownerId: user.uid,
      });
    }
  };

  const handleAddStaff = async (member: Omit<StaffMember, 'id' | 'ownerId'>) => {
    const ownerId = user?.uid || 'preview-owner';
    const localId = `staff-${Date.now().toString(36)}`;
    setDataset((prev) => ({
      ...prev,
      staff: [{ ...member, id: localId, ownerId }, ...prev.staff],
    }));
    if (isCloudSynced && activeWorkspaceId && user) {
      const svc = await getFirestoreSvc();
      await svc.createStaffDoc(activeWorkspaceId, { ...member, ownerId: user.uid });
    }
  };

  const handleUpdateStaffStatus = async (staffId: string, status: StaffMember['status']) => {
    setDataset((prev) => ({
      ...prev,
      staff: prev.staff.map((s) => (s.id === staffId ? { ...s, status } : s)),
    }));
    if (isCloudSynced && activeWorkspaceId) {
      const svc = await getFirestoreSvc();
      await svc.updateStaffDoc(activeWorkspaceId, staffId, { status });
    }
  };

  const handleAddTask = async (task: Omit<StaffTask, 'id' | 'ownerId'>) => {
    const ownerId = user?.uid || 'preview-owner';
    const localId = `task-${Date.now().toString(36)}`;
    setDataset((prev) => ({
      ...prev,
      tasks: [{ ...task, id: localId, ownerId }, ...prev.tasks],
    }));
    if (isCloudSynced && activeWorkspaceId && user) {
      const svc = await getFirestoreSvc();
      await svc.createTaskDoc(activeWorkspaceId, { ...task, ownerId: user.uid });
    }
  };

  const handleToggleTask = async (taskId: string, nextStatus: 'pending' | 'done') => {
    setDataset((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, status: nextStatus } : t)),
    }));
    if (isCloudSynced && activeWorkspaceId) {
      const svc = await getFirestoreSvc();
      await svc.updateTaskStatusDoc(activeWorkspaceId, taskId, nextStatus);
    }
  };

  const handleAddCustomer = async (c: Omit<Customer, 'id' | 'ownerId'>) => {
    const ownerId = user?.uid || 'preview-owner';
    const localId = `cust-${Date.now().toString(36)}`;
    setDataset((prev) => ({
      ...prev,
      customers: [{ ...c, id: localId, ownerId }, ...prev.customers],
    }));
    if (isCloudSynced && activeWorkspaceId && user) {
      const svc = await getFirestoreSvc();
      await svc.createCustomerDoc(activeWorkspaceId, { ...c, ownerId: user.uid });
    }
  };

  const handleMarkCustomerPaid = async (customerId: string) => {
    setDataset((prev) => ({
      ...prev,
      customers: prev.customers.map((c) =>
        c.id === customerId ? { ...c, amountOwingUsd: 0 } : c
      ),
    }));
    if (isCloudSynced && activeWorkspaceId) {
      const svc = await getFirestoreSvc();
      await svc.updateCustomerDoc(activeWorkspaceId, customerId, { amountOwingUsd: 0 });
    }
  };

  const handleAddInventory = async (item: Omit<InventoryItem, 'id' | 'ownerId'>) => {
    const ownerId = user?.uid || 'preview-owner';
    const localId = `inv-${Date.now().toString(36)}`;
    setDataset((prev) => ({
      ...prev,
      inventory: [{ ...item, id: localId, ownerId }, ...prev.inventory],
    }));
    if (isCloudSynced && activeWorkspaceId && user) {
      const svc = await getFirestoreSvc();
      await svc.createInventoryDoc(activeWorkspaceId, { ...item, ownerId: user.uid });
    }
  };

  const handleUpdateInventoryQty = async (itemId: string, nextQty: number) => {
    setDataset((prev) => ({
      ...prev,
      inventory: prev.inventory.map((i) => (i.id === itemId ? { ...i, quantity: nextQty } : i)),
    }));
    if (isCloudSynced && activeWorkspaceId) {
      const svc = await getFirestoreSvc();
      await svc.updateInventoryDoc(activeWorkspaceId, itemId, { quantity: nextQty });
    }
  };

  const handleDeleteInventory = async (itemId: string) => {
    setDataset((prev) => ({
      ...prev,
      inventory: prev.inventory.filter((i) => i.id !== itemId),
    }));
    if (isCloudSynced && activeWorkspaceId) {
      const svc = await getFirestoreSvc();
      await svc.deleteInventoryDoc(activeWorkspaceId, itemId);
    }
  };

  const handleAddBranch = async (b: Omit<Branch, 'id' | 'ownerId'>) => {
    const ownerId = user?.uid || 'preview-owner';
    const localId = `branch-${Date.now().toString(36)}`;
    setDataset((prev) => ({
      ...prev,
      branches: [...prev.branches, { ...b, id: localId, ownerId }],
    }));
    if (isCloudSynced && activeWorkspaceId && user) {
      const svc = await getFirestoreSvc();
      await svc.createBranchDoc(activeWorkspaceId, { ...b, ownerId: user.uid });
    }
  };

  const handleAssignManager = async (
    branchId: string,
    managerName: string,
    managerEmail: string
  ) => {
    setDataset((prev) => ({
      ...prev,
      branches: prev.branches.map((b) =>
        b.id === branchId ? { ...b, managerName, managerEmail } : b
      ),
    }));
    if (isCloudSynced && activeWorkspaceId) {
      const svc = await getFirestoreSvc();
      await svc.updateBranchDoc(activeWorkspaceId, branchId, { managerName, managerEmail });
    }
  };

  const handleCreateApproval = async (
    a: Omit<SpendApproval, 'id' | 'ownerId' | 'createdAtIso' | 'requesterUid'>
  ) => {
    const ownerId = user?.uid || 'preview-owner';
    const localItem: SpendApproval = {
      ...a,
      id: `appr-${Date.now().toString(36)}`,
      ownerId,
      requesterUid: ownerId,
      createdAtIso: new Date().toISOString(),
    };
    setDataset((prev) => ({
      ...prev,
      approvals: [localItem, ...prev.approvals],
    }));
    if (isCloudSynced && activeWorkspaceId && user) {
      const svc = await getFirestoreSvc();
      await svc.createApprovalDoc(activeWorkspaceId, {
        ...a,
        ownerId: user.uid,
        requesterUid: user.uid,
      });
    }
  };

  const handleUpdateApproval = async (
    approvalId: string,
    status: SpendApproval['status'],
    note?: string
  ) => {
    setDataset((prev) => ({
      ...prev,
      approvals: prev.approvals.map((ap) =>
        ap.id === approvalId ? { ...ap, status, managerNote: note ?? ap.managerNote } : ap
      ),
    }));
    if (isCloudSynced && activeWorkspaceId) {
      const svc = await getFirestoreSvc();
      await svc.updateApprovalDoc(activeWorkspaceId, approvalId, { status, managerNote: note });
    }
  };

  return (
    <>
      {showIntro && <LuxuryIntro onComplete={handleDismissIntro} />}

      {viewMode === 'landing' ? (
        <div className="min-h-screen flex flex-col bg-[#020617]">
          <Navbar
            onNavigateSection={handleNavigateSection}
            onOpenAuth={() => setAuthModalOpen(true)}
            onEnterWorkspace={() => handleOpenDashboard('smb')}
            isAuthenticated={Boolean(user)}
            userEmail={user?.email}
          />
          <LandingPage
            onOpenDashboardPreview={handleOpenDashboard}
            onOpenAuth={() => setAuthModalOpen(true)}
            onPlanActivated={(plan) => void handleUpdateWorkspace({ plan })}
            userEmail={user?.email}
          />
        </div>
      ) : (
        <React.Suspense
          fallback={
            <div className="min-h-screen bg-[#020617] flex items-center justify-center">
              <div className="text-sm font-medium text-[#00E5FF]">Loading Dashboard...</div>
            </div>
          }
        >
          <WorkspaceShell
            workspace={dataset.workspace}
            branches={dataset.branches}
            sales={dataset.sales}
            staff={dataset.staff}
            tasks={dataset.tasks}
            customers={dataset.customers}
            inventory={dataset.inventory}
            approvals={dataset.approvals}
            receipts={dataset.receipts}
            meetings={dataset.meetings}
            isAuthenticated={Boolean(user)}
            emailVerified={Boolean(user?.emailVerified)}
            userEmail={user?.email}
            onResendVerification={handleResendVerification}
            onRefreshVerification={handleRefreshVerification}
            onOpenAuth={() => setAuthModalOpen(true)}
            onSignOut={async () => {
              await signOut(auth);
              setDataset(createInitialDataset());
              setWorkspaceInitialTab(undefined);
              if (getIsTutorialsPath()) {
                window.history.pushState(null, '', '/');
              }
              setViewMode('landing');
            }}
            onBackToHome={() => {
              setWorkspaceInitialTab(undefined);
              if (getIsTutorialsPath()) {
                window.history.pushState(null, '', '/');
              }
              setViewMode('landing');
            }}
            onUpdateWorkspace={handleUpdateWorkspace}
            onAddSale={handleAddSale}
            onAddStaff={handleAddStaff}
            onUpdateStaffStatus={handleUpdateStaffStatus}
            onAddTask={handleAddTask}
            onToggleTask={handleToggleTask}
            onAddCustomer={handleAddCustomer}
            onMarkCustomerPaid={handleMarkCustomerPaid}
            onAddInventory={handleAddInventory}
            onUpdateInventoryQty={handleUpdateInventoryQty}
            onDeleteInventory={handleDeleteInventory}
            onAddBranch={handleAddBranch}
            onAssignManager={handleAssignManager}
            onCreateApproval={handleCreateApproval}
            onUpdateApproval={handleUpdateApproval}
            onAddReceipt={handleAddReceipt}
            onAddMeeting={handleAddMeeting}
            onSelectWorkspace={(wsId) => setActiveWorkspaceId(wsId)}
            initialMode={workspaceInitialMode}
            initialTab={workspaceInitialTab}
            onTabChange={(tab) => {
              if (tab === 'tutorials') {
                setWorkspaceInitialTab('tutorials');
                if (!getIsTutorialsPath()) {
                  window.history.pushState(null, '', '/tutorials');
                }
              } else {
                setWorkspaceInitialTab(tab);
                if (getIsTutorialsPath()) {
                  window.history.pushState(null, '', '/');
                }
              }
            }}
          />
        </React.Suspense>
      )}

      {authModalOpen && (
        <React.Suspense fallback={null}>
          <AuthModal
            isOpen={authModalOpen}
            onClose={() => setAuthModalOpen(false)}
            onSuccess={(registeredCompanyName) => {
              if (registeredCompanyName) {
                setDataset((prev) => ({
                  ...prev,
                  workspace: { ...prev.workspace, name: registeredCompanyName },
                }));
              }
              setAuthModalOpen(false);
              setViewMode('workspace');
            }}
            onTryPreview={() => handleOpenDashboard('smb')}
          />
        </React.Suspense>
      )}
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}
