import React from 'react';
import {
  ArrowLeft,
  BookOpen,
  Building2,
  CalendarCheck2,
  CreditCard,
  FileCheck2,
  LayoutDashboard,
  LogOut,
  MailWarning,
  Menu,
  Package,
  ShieldCheck,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import type {
  Branch,
  CurrencyCode,
  Customer,
  InventoryItem,
  MeetingRecord,
  PaymentMethod,
  PlanTier,
  ReceiptRecord,
  Sale,
  SpendApproval,
  StaffMember,
  StaffTask,
  UserRoleView,
  Workspace,
  WorkspaceMode,
} from '../types';
import { CURRENCIES } from '../lib/currencies';
import { CompanyStamp } from './CompanyStamp';
import { FOUNDER_EMAIL } from './FounderAdminView';
import { SmbDashboard } from './SmbDashboard';
import { QuickSaleModal } from './QuickSaleModal';

const StaffTasksView = React.lazy(() =>
  import('./StaffTasksView').then((m) => ({ default: m.StaffTasksView }))
);
const CustomersDebtsView = React.lazy(() =>
  import('./CustomersDebtsView').then((m) => ({ default: m.CustomersDebtsView }))
);
const InventoryView = React.lazy(() =>
  import('./InventoryView').then((m) => ({ default: m.InventoryView }))
);
const EnterpriseView = React.lazy(() =>
  import('./EnterpriseView').then((m) => ({ default: m.EnterpriseView }))
);
const ReceiptsView = React.lazy(() =>
  import('./ReceiptsView').then((m) => ({ default: m.ReceiptsView }))
);
const MeetingsView = React.lazy(() =>
  import('./MeetingsView').then((m) => ({ default: m.MeetingsView }))
);
const FounderAdminView = React.lazy(() =>
  import('./FounderAdminView').then((m) => ({ default: m.FounderAdminView }))
);
const PricingSection = React.lazy(() =>
  import('./PricingSection').then((m) => ({ default: m.PricingSection }))
);
const TutorialsView = React.lazy(() =>
  import('./TutorialsView').then((m) => ({ default: m.TutorialsView }))
);

export type WorkspaceTab =
  | 'dashboard'
  | 'enterprise'
  | 'receipts'
  | 'meetings'
  | 'customers'
  | 'staff'
  | 'inventory'
  | 'pricing'
  | 'founder_admin'
  | 'tutorials';

interface WorkspaceShellProps {
  workspace: Workspace;
  branches: Branch[];
  sales: Sale[];
  staff: StaffMember[];
  tasks: StaffTask[];
  customers: Customer[];
  inventory: InventoryItem[];
  approvals: SpendApproval[];
  receipts: ReceiptRecord[];
  meetings: MeetingRecord[];
  isAuthenticated: boolean;
  emailVerified: boolean;
  userEmail?: string | null;
  onResendVerification: () => Promise<void>;
  onRefreshVerification: () => Promise<void>;
  onOpenAuth: () => void;
  onSignOut: () => Promise<void>;
  onBackToHome: () => void;
  onUpdateWorkspace: (patch: Partial<Workspace>) => Promise<void>;
  onAddSale: (data: {
    productName: string;
    amountUsd: number;
    customerName: string;
    paymentMethod: PaymentMethod;
    branchId: string;
  }) => Promise<void>;
  onAddStaff: (member: Omit<StaffMember, 'id' | 'ownerId'>) => Promise<void>;
  onUpdateStaffStatus: (staffId: string, status: StaffMember['status']) => Promise<void>;
  onAddTask: (task: Omit<StaffTask, 'id' | 'ownerId'>) => Promise<void>;
  onToggleTask: (taskId: string, nextStatus: 'pending' | 'done') => Promise<void>;
  onAddCustomer: (c: Omit<Customer, 'id' | 'ownerId'>) => Promise<void>;
  onMarkCustomerPaid: (customerId: string) => Promise<void>;
  onAddInventory: (item: Omit<InventoryItem, 'id' | 'ownerId'>) => Promise<void>;
  onUpdateInventoryQty: (itemId: string, nextQty: number) => Promise<void>;
  onDeleteInventory: (itemId: string) => Promise<void>;
  onAddBranch: (b: Omit<Branch, 'id' | 'ownerId'>) => Promise<void>;
  onAssignManager: (branchId: string, managerName: string, managerEmail: string) => Promise<void>;
  onCreateApproval: (a: Omit<SpendApproval, 'id' | 'ownerId' | 'createdAtIso' | 'requesterUid'>) => Promise<void>;
  onUpdateApproval: (approvalId: string, status: SpendApproval['status'], note?: string) => Promise<void>;
  onAddReceipt: (r: Omit<ReceiptRecord, 'id' | 'ownerId'>) => Promise<void>;
  onAddMeeting: (m: Omit<MeetingRecord, 'id' | 'ownerId' | 'createdAtIso'>) => Promise<void>;
  onSelectWorkspace?: (workspaceId: string) => void;
  initialMode?: WorkspaceMode;
  initialTab?: WorkspaceTab;
  onTabChange?: (tab: WorkspaceTab) => void;
}

export const WorkspaceShell: React.FC<WorkspaceShellProps> = ({
  workspace,
  branches,
  sales,
  staff,
  tasks,
  customers,
  inventory,
  approvals,
  receipts,
  meetings,
  isAuthenticated,
  emailVerified,
  userEmail,
  onResendVerification,
  onRefreshVerification,
  onOpenAuth,
  onSignOut,
  onBackToHome,
  onUpdateWorkspace,
  onAddSale,
  onAddStaff,
  onUpdateStaffStatus,
  onAddTask,
  onToggleTask,
  onAddCustomer,
  onMarkCustomerPaid,
  onAddInventory,
  onUpdateInventoryQty,
  onDeleteInventory,
  onAddBranch,
  onAssignManager,
  onCreateApproval,
  onUpdateApproval,
  onAddReceipt,
  onAddMeeting,
  onSelectWorkspace,
  initialMode,
  initialTab,
  onTabChange,
}) => {
  const [tierMode, setTierMode] = React.useState<WorkspaceMode>(initialMode || workspace.mode || 'smb');
  const [activeTab, setActiveTab] = React.useState<WorkspaceTab>(
    initialTab || ((initialMode || workspace.mode) === 'enterprise' ? 'enterprise' : 'dashboard')
  );
  const [roleView, setRoleView] = React.useState<UserRoleView>('ceo');
  const [managedBranchId, setManagedBranchId] = React.useState<string>(branches[0]?.id || 'branch-1');
  const [quickSaleOpen, setQuickSaleOpen] = React.useState(false);
  const [mobileNavOpen, setMobileNavOpen] = React.useState(false);
  const [companyNameInput, setCompanyNameInput] = React.useState(workspace.name);

  const isFounder = (userEmail || '').toLowerCase() === FOUNDER_EMAIL;
  const prevInitialModeRef = React.useRef<WorkspaceMode | undefined>(initialMode);

  const selectTab = React.useCallback(
    (nextTab: WorkspaceTab) => {
      setActiveTab(nextTab);
      onTabChange?.(nextTab);
    },
    [onTabChange]
  );

  React.useEffect(() => {
    setCompanyNameInput(workspace.name);
  }, [workspace.name]);

  React.useEffect(() => {
    if (branches.length > 0 && !branches.some((b) => b.id === managedBranchId)) {
      setManagedBranchId(branches[0].id);
    }
  }, [branches, managedBranchId]);

  React.useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    } else {
      setActiveTab((prev) =>
        prev === 'tutorials'
          ? tierMode === 'enterprise'
            ? 'enterprise'
            : 'dashboard'
          : prev
      );
    }
  }, [initialTab, tierMode]);

  React.useEffect(() => {
    if (initialMode && initialMode !== prevInitialModeRef.current) {
      prevInitialModeRef.current = initialMode;
      setTierMode(initialMode);
      selectTab(initialMode === 'enterprise' ? 'enterprise' : 'dashboard');
    }
  }, [initialMode, selectTab]);

  React.useEffect(() => {
    if (roleView === 'staff' && (activeTab === 'dashboard' || activeTab === 'customers')) {
      selectTab('staff');
    }
  }, [roleView, activeTab, selectTab]);

  const handleSwitchTierMode = (nextMode: WorkspaceMode) => {
    setTierMode(nextMode);
    void onUpdateWorkspace({ mode: nextMode });
    if (nextMode === 'enterprise') {
      selectTab('enterprise');
    } else {
      selectTab('dashboard');
    }
  };

  const handleSaveCompanyName = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = companyNameInput.trim();
    if (!cleaned || cleaned === workspace.name) return;
    void onUpdateWorkspace({ name: cleaned });
  };

  const scopedStaff =
    roleView === 'manager' ? staff.filter((s) => s.branchId === managedBranchId) : staff;
  const scopedTasks =
    roleView === 'manager' ? tasks.filter((t) => t.branchId === managedBranchId) : tasks;
  const scopedCustomers =
    roleView === 'manager' ? customers.filter((c) => c.branchId === managedBranchId) : customers;
  const scopedInventory =
    roleView === 'manager' ? inventory.filter((i) => i.branchId === managedBranchId) : inventory;
  const scopedSales =
    roleView === 'manager' ? sales.filter((s) => s.branchId === managedBranchId) : sales;
  const scopedBranches =
    roleView === 'manager' ? branches.filter((b) => b.id === managedBranchId) : branches;

  // Clearly distinct navigation for SME Mode vs Enterprise Mode
  const smeNavItems: { id: WorkspaceTab; label: string; icon: React.ReactNode; hiddenForStaff?: boolean }[] = [
    { id: 'dashboard', label: 'Sales & AI Summary', icon: <LayoutDashboard className="w-4 h-4" />, hiddenForStaff: true },
    { id: 'customers', label: 'Customers & Owing', icon: <Users className="w-4 h-4" />, hiddenForStaff: true },
    { id: 'receipts', label: 'Stamped Receipts', icon: <FileCheck2 className="w-4 h-4" />, hiddenForStaff: true },
    { id: 'meetings', label: 'Meetings AI', icon: <CalendarCheck2 className="w-4 h-4" /> },
    { id: 'inventory', label: 'Stock / Products', icon: <Package className="w-4 h-4" />, hiddenForStaff: true },
    { id: 'pricing', label: 'Plans & Billing', icon: <CreditCard className="w-4 h-4" />, hiddenForStaff: true },
  ];

  const enterpriseNavItems: { id: WorkspaceTab; label: string; icon: React.ReactNode; hiddenForStaff?: boolean }[] = [
    { id: 'enterprise', label: 'Executive Command', icon: <Building2 className="w-4 h-4" /> },
    { id: 'dashboard', label: 'Daily Sales & AI', icon: <LayoutDashboard className="w-4 h-4" />, hiddenForStaff: true },
    { id: 'customers', label: 'Receivables & Owing', icon: <Users className="w-4 h-4" />, hiddenForStaff: true },
    { id: 'receipts', label: 'Stamped Receipts', icon: <FileCheck2 className="w-4 h-4" />, hiddenForStaff: true },
    { id: 'meetings', label: 'Executive Meetings', icon: <CalendarCheck2 className="w-4 h-4" /> },
    { id: 'staff', label: 'Workforce & Tasks', icon: <UserCheck className="w-4 h-4" /> },
    { id: 'inventory', label: 'Branch Inventory', icon: <Package className="w-4 h-4" />, hiddenForStaff: true },
    { id: 'pricing', label: 'Corporate Plans', icon: <CreditCard className="w-4 h-4" />, hiddenForStaff: true },
  ];

  type NavItem = { id: WorkspaceTab; label: string; icon: React.ReactNode; hiddenForStaff?: boolean };
  const baseNavItems: NavItem[] = tierMode === 'enterprise' ? enterpriseNavItems : smeNavItems;
  const tutorialsNavItem: NavItem = {
    id: 'tutorials',
    label: 'Tutorials',
    icon: <BookOpen className="w-4 h-4 text-[#00E5FF]" />,
  };
  const fullNavItems: NavItem[] = isFounder
    ? [
        ...baseNavItems,
        {
          id: 'founder_admin',
          label: 'Founder Admin',
          icon: <ShieldCheck className="w-4 h-4 text-[#00E5FF]" />,
          hiddenForStaff: true,
        },
        tutorialsNavItem,
      ]
    : [...baseNavItems, tutorialsNavItem];

  const visibleNavItems = fullNavItems.filter((item) => !(roleView === 'staff' && item.hiddenForStaff));

  return (
    <div className="min-h-screen bg-[#020617] text-[#E8E8ED] flex flex-col lg:flex-row">
      {/* Sidebar (Desktop) */}
      <aside className="hidden lg:flex lg:w-68 lg:flex-col bg-[#020617] text-[#E8E8ED] shrink-0 border-r border-[#C0C0C8]/15">
        <div className="p-5 border-b border-[#C0C0C8]/15">
          <button
            type="button"
            onClick={onBackToHome}
            className="text-left font-display text-lg font-extrabold tracking-tight text-[#E8E8ED] hover:text-[#00E5FF] transition-colors cursor-pointer"
          >
            Neovox <span className="text-[#00E5FF]">Business</span>
          </button>
          <div className="mt-1 text-xs font-semibold text-[#00E5FF]">
            {tierMode === 'enterprise' ? 'Enterprise Command Suite' : 'SME Simple Workspace'}
          </div>
          <div className="mt-0.5 text-xs text-[#94A3B8] truncate">{workspace.name}</div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {visibleNavItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => selectTab(item.id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all whitespace-nowrap cursor-pointer ${
                activeTab === item.id
                  ? 'mercury-btn font-bold'
                  : 'text-[#94A3B8] hover:bg-[#0F172A] hover:text-[#00E5FF]'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        {/* Registered Company Name + Automatic Round Company Stamp */}
        <div className="p-4 border-t border-[#C0C0C8]/15 space-y-3">
          <div className="p-3 rounded-xl bg-[#0F172A] border border-[#C0C0C8]/15 flex flex-col items-center gap-2.5">
            <CompanyStamp companyName={workspace.name} size="md" />
            <form onSubmit={handleSaveCompanyName} className="w-full space-y-1.5">
              <label className="block text-[11px] font-medium text-[#94A3B8]">
                Registered Company Name
              </label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={companyNameInput}
                  onChange={(e) => setCompanyNameInput(e.target.value)}
                  placeholder="Your Company Name"
                  className="w-full min-w-0 px-2.5 py-1.5 text-xs bg-[#020617] border border-[#C0C0C8]/15 rounded-lg text-[#E8E8ED] focus:outline-none focus:border-[#00E5FF]"
                />
                <button
                  type="submit"
                  className="px-2.5 py-1.5 text-[11px] font-bold rounded-lg mercury-outline-btn shrink-0 cursor-pointer"
                >
                  Save
                </button>
              </div>
            </form>
          </div>

          <button
            type="button"
            onClick={onBackToHome}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#94A3B8] hover:text-[#00E5FF] rounded-lg hover:bg-[#0F172A] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Public Website
          </button>

          {isAuthenticated ? (
            <button
              type="button"
              onClick={onSignOut}
              className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#94A3B8] hover:text-[#00E5FF] rounded-lg hover:bg-[#0F172A] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out ({userEmail?.split('@')[0]})
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="w-full py-2 px-3 text-xs font-bold rounded-lg mercury-outline-btn cursor-pointer"
            >
              Sign In to Save Data
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 bg-[#020617]">
        {/* Top Context Bar */}
        <header className="sticky top-0 z-30 bg-[#020617] border-b border-[#C0C0C8]/15 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setMobileNavOpen((v) => !v)}
              className="lg:hidden p-2 border border-[#C0C0C8]/15 bg-[#0F172A] rounded-lg text-[#E8E8ED]"
            >
              {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            {/* SME Mode vs Enterprise Mode Switcher */}
            <div className="flex items-center gap-1 p-1 bg-[#0F172A] border border-[#C0C0C8]/15 rounded-lg">
              <button
                type="button"
                onClick={() => handleSwitchTierMode('smb')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  tierMode === 'smb'
                    ? 'bg-[#00E5FF] text-[#020617]'
                    : 'text-[#94A3B8] hover:text-[#E8E8ED]'
                }`}
              >
                SME Mode
              </button>
              <button
                type="button"
                onClick={() => handleSwitchTierMode('enterprise')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  tierMode === 'enterprise'
                    ? 'bg-[#00E5FF] text-[#020617]'
                    : 'text-[#94A3B8] hover:text-[#E8E8ED]'
                }`}
              >
                Enterprise Mode
              </button>
            </div>

            {/* Role Switcher (Shown in Enterprise Mode) */}
            {tierMode === 'enterprise' && (
              <div className="hidden md:flex items-center gap-1 p-1 bg-[#0F172A] border border-[#C0C0C8]/15 rounded-lg">
                {(['ceo', 'manager', 'staff'] as UserRoleView[]).map((rv) => (
                  <button
                    key={rv}
                    type="button"
                    onClick={() => setRoleView(rv)}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      roleView === rv
                        ? 'bg-[#E8E8ED] text-[#020617]'
                        : 'text-[#94A3B8] hover:text-[#E8E8ED]'
                    }`}
                  >
                    {rv === 'ceo' ? 'CEO' : rv === 'manager' ? 'Manager' : 'Staff'}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {isFounder && (
              <button
                type="button"
                onClick={() => selectTab('founder_admin')}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg border border-[#00E5FF]/50 bg-[#0F172A] text-[#00E5FF] cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Founder Admin</span>
              </button>
            )}

            {roleView !== 'staff' && (
              <div className="flex items-center gap-2">
                <span className="hidden xl:inline text-xs font-semibold text-[#00E5FF] whitespace-nowrap">
                  Worldwide Currencies
                </span>
                <select
                  aria-label="Worldwide Currencies"
                  value={workspace.baseCurrency}
                  onChange={(e) => onUpdateWorkspace({ baseCurrency: e.target.value as CurrencyCode })}
                  className="px-3 py-1.5 text-xs font-semibold bg-[#0F172A] border border-[#C0C0C8]/15 rounded-lg text-[#E8E8ED] cursor-pointer focus:outline-none focus:border-[#00E5FF]"
                >
                  {CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.flag} {c.code} ({c.symbol.trim()})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {!isAuthenticated && (
              <button
                type="button"
                onClick={onOpenAuth}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-lg mercury-btn whitespace-nowrap cursor-pointer"
              >
                <span>Sign In</span>
                <span className="btn-arrow" aria-hidden="true">→</span>
              </button>
            )}
          </div>
        </header>

        {/* Mobile Nav Drawer */}
        {mobileNavOpen && (
          <div className="lg:hidden bg-[#020617] text-[#E8E8ED] px-4 py-3 space-y-1 border-b border-[#C0C0C8]/15">
            {visibleNavItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  selectTab(item.id);
                  setMobileNavOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium ${
                  activeTab === item.id ? 'mercury-btn font-bold' : 'text-[#94A3B8]'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
            <button
              type="button"
              onClick={onBackToHome}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-[#94A3B8]"
            >
              <ArrowLeft className="w-4 h-4" />
              Public Website
            </button>
          </div>
        )}

        {/* Email Verification Gate Banner for Email/Password signups */}
        {isAuthenticated && !emailVerified && (
          <div className="bg-[#0F172A] border-b border-[#C0C0C8]/15 px-4 sm:px-6 lg:px-8 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="flex items-center gap-2 text-xs text-[#E8E8ED]">
              <MailWarning className="w-4 h-4 text-[#00E5FF] shrink-0" />
              <span>
                Please verify your email ({userEmail}) to enable cloud saving in Firestore.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onResendVerification}
                className="px-3 py-1 text-xs font-semibold mercury-outline-btn rounded cursor-pointer"
              >
                Resend Email
              </button>
              <button
                type="button"
                onClick={onRefreshVerification}
                className="px-3 py-1 text-xs font-bold mercury-btn rounded cursor-pointer"
              >
                I Verified — Refresh
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {activeTab === 'dashboard' && roleView !== 'staff' && (
            <SmbDashboard
              workspace={workspace}
              currency={workspace.baseCurrency}
              sales={scopedSales}
              staff={scopedStaff}
              customers={scopedCustomers}
              inventory={scopedInventory}
              onOpenQuickSale={() => setQuickSaleOpen(true)}
              onNavigateTab={(t) => selectTab(t as WorkspaceTab)}
              onRestockItem={onUpdateInventoryQty}
            />
          )}

          <React.Suspense
            fallback={
              <div className="py-12 text-center text-sm text-[#00E5FF]">Loading view...</div>
            }
          >
            {activeTab === 'enterprise' && (
              <EnterpriseView
                workspace={workspace}
                currency={workspace.baseCurrency}
                branches={branches}
                sales={sales}
                staff={staff}
                approvals={approvals}
                roleView={roleView}
                managedBranchId={managedBranchId}
                onSelectManagedBranch={setManagedBranchId}
                onChangeRoleView={setRoleView}
                onAddBranch={onAddBranch}
                onAssignManager={onAssignManager}
                onCreateApproval={onCreateApproval}
                onUpdateApproval={onUpdateApproval}
              />
            )}

            {activeTab === 'receipts' && roleView !== 'staff' && (
              <ReceiptsView
                workspace={workspace}
                receipts={receipts}
                sales={scopedSales}
                currency={workspace.baseCurrency}
                onAddReceipt={onAddReceipt}
              />
            )}

            {activeTab === 'meetings' && (
              <MeetingsView
                workspace={workspace}
                meetings={meetings}
                onAddMeeting={onAddMeeting}
              />
            )}

            {activeTab === 'staff' && (
              <StaffTasksView
                staff={scopedStaff}
                tasks={scopedTasks}
                branches={scopedBranches}
                currency={workspace.baseCurrency}
                roleView={roleView}
                onAddStaff={onAddStaff}
                onAddTask={onAddTask}
                onToggleTask={onToggleTask}
                onUpdateStaffStatus={onUpdateStaffStatus}
              />
            )}

            {activeTab === 'customers' && roleView !== 'staff' && (
              <CustomersDebtsView
                customers={scopedCustomers}
                branches={scopedBranches}
                workspace={workspace}
                currency={workspace.baseCurrency}
                onAddCustomer={onAddCustomer}
                onMarkPaid={onMarkCustomerPaid}
                onSaveReceipt={onAddReceipt}
              />
            )}

            {activeTab === 'inventory' && roleView !== 'staff' && (
              <InventoryView
                inventory={scopedInventory}
                branches={scopedBranches}
                currency={workspace.baseCurrency}
                onAddItem={onAddInventory}
                onUpdateQuantity={onUpdateInventoryQty}
                onDeleteItem={onDeleteInventory}
              />
            )}

            {activeTab === 'pricing' && roleView !== 'staff' && (
              <div className="-mx-4 sm:-mx-6 lg:-mx-8">
                <PricingSection
                  userEmail={userEmail}
                  onPlanActivated={(plan: PlanTier) => {
                    void onUpdateWorkspace({ plan });
                  }}
                />
              </div>
            )}

            {activeTab === 'founder_admin' && (
              <FounderAdminView
                userEmail={userEmail}
                currency={workspace.baseCurrency}
                onSelectWorkspace={onSelectWorkspace}
              />
            )}

            {activeTab === 'tutorials' && (
              <TutorialsView
                onBackToDashboard={() =>
                  selectTab(
                    roleView === 'staff'
                      ? 'staff'
                      : tierMode === 'enterprise'
                        ? 'enterprise'
                        : 'dashboard'
                  )
                }
              />
            )}
          </React.Suspense>
        </main>
      </div>

      <QuickSaleModal
        isOpen={quickSaleOpen}
        onClose={() => setQuickSaleOpen(false)}
        currency={workspace.baseCurrency}
        branches={scopedBranches}
        activeBranchId={roleView === 'manager' ? managedBranchId : branches[0]?.id || 'branch-1'}
        inventory={scopedInventory}
        onSubmitSale={onAddSale}
      />
    </div>
  );
};
