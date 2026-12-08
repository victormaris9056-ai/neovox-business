export type CurrencyCode = 'USD' | 'GBP' | 'EUR' | 'NGN' | 'KES' | 'GHS' | 'ZAR' | 'AED';

export type WorkspaceMode = 'smb' | 'enterprise';

export type UserRoleView = 'ceo' | 'manager' | 'staff';

export type DepartmentName =
  | 'Sales'
  | 'Marketing'
  | 'Finance'
  | 'Operations'
  | 'Customer Service';

export type PaymentMethod = 'Cash' | 'Card' | 'Transfer' | 'PayPal' | 'Stripe';

export type PlanTier = 'starter' | 'growth' | 'business' | 'enterprise' | 'corporate';

export type BusinessType = 'General Business' | string;

export interface Workspace {
  id: string;
  ownerId: string;
  name: string;
  businessType: BusinessType;
  mode: WorkspaceMode;
  baseCurrency: CurrencyCode;
  plan: PlanTier;
  country: string;
}

export interface Branch {
  id: string;
  ownerId: string;
  managerUid?: string;
  managerEmail?: string;
  managerName: string;
  name: string;
  city: string;
  country: string;
  timezone: string;
  todaySalesUsd: number;
  monthlySalesUsd: number;
  previousMonthSalesUsd: number;
  staffWorkingCount: number;
  owingTotalUsd: number;
}

export interface Sale {
  id: string;
  ownerId: string;
  managerUid?: string;
  branchId: string;
  productName: string;
  amountUsd: number;
  customerName: string;
  paymentMethod: PaymentMethod;
  recordedByUid: string;
  createdAtIso: string;
}

export interface StaffMember {
  id: string;
  ownerId: string;
  managerUid?: string;
  staffUid?: string;
  branchId: string;
  name: string;
  email: string;
  role: string;
  department: DepartmentName;
  country: string;
  timezone: string;
  status: 'working' | 'late' | 'absent';
  checkInTime?: string;
  monthlySalesUsd: number;
  tasksCompleted: number;
}

export interface StaffTask {
  id: string;
  ownerId: string;
  managerUid?: string;
  assigneeUid?: string;
  staffId: string;
  staffName: string;
  branchId: string;
  title: string;
  priority: 'normal' | 'high';
  status: 'pending' | 'done';
  dueDate: string;
}

export interface Customer {
  id: string;
  ownerId: string;
  managerUid?: string;
  branchId: string;
  name: string;
  email?: string;
  phone?: string;
  totalSpentUsd: number;
  amountOwingUsd: number;
  lastVisitDaysAgo: number;
  purchaseCount: number;
  lastOrderSummary?: string;
}

export interface InventoryItem {
  id: string;
  ownerId: string;
  managerUid?: string;
  branchId: string;
  name: string;
  category: string;
  quantity: number;
  reorderLevel: number;
  unitPriceUsd: number;
}

export interface SpendApproval {
  id: string;
  ownerId: string;
  managerUid?: string;
  requesterUid: string;
  requesterName: string;
  branchId: string;
  branchName: string;
  department: DepartmentName;
  description: string;
  amountUsd: number;
  requiresCeo: boolean;
  status: 'pending_manager' | 'pending_ceo' | 'approved' | 'declined';
  managerNote?: string;
  createdAtIso: string;
}

export interface ReceiptRecord {
  id: string;
  ownerId: string;
  receiptNumber: string;
  receiptType: 'sale' | 'debt';
  customerId?: string;
  customerName: string;
  customerPhone?: string;
  itemsSummary: string;
  totalUsd: number;
  amountOwingUsd: number;
  paymentMethod: PaymentMethod | 'Owing / Credit';
  companyName: string;
  dateIso: string;
}

export interface MeetingActionItem {
  task: string;
  owner: string;
  deadline: string;
}

export interface MeetingRecord {
  id: string;
  ownerId: string;
  title: string;
  rawNotes: string;
  agenda: string[];
  summary: string;
  nextActions: MeetingActionItem[];
  createdAtIso: string;
}

export interface DepartmentSummary {
  department: DepartmentName;
  staffCount: number;
  revenueUsd: number;
  expensesUsd: number;
}

export interface UserProfileRecord {
  uid: string;
  email: string;
  displayName: string;
  activeWorkspaceId?: string;
}
