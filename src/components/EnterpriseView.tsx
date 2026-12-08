import React from 'react';
import {
  AlertCircle,
  BarChart3,
  Bell,
  Building2,
  Check,
  Download,
  Layers,
  Lock,
  Plus,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  Branch,
  CurrencyCode,
  DepartmentName,
  DepartmentSummary,
  Sale,
  SpendApproval,
  StaffMember,
  UserRoleView,
  Workspace,
} from '../types';
import { formatMoneyFromUsd, getCurrencyConfig, toUsdFromCurrency, WORLDWIDE_TIMEZONES } from '../lib/currencies';
import { drawCompanyStampOnPdf, formatPdfMoney } from '../lib/pdfStamp';
import { CompanyStamp } from './CompanyStamp';
import { SalesChart } from './SalesChart';

interface EnterpriseViewProps {
  workspace: Workspace;
  currency: CurrencyCode;
  branches: Branch[];
  sales: Sale[];
  staff: StaffMember[];
  approvals: SpendApproval[];
  roleView: UserRoleView;
  managedBranchId: string;
  onSelectManagedBranch: (branchId: string) => void;
  onChangeRoleView: (role: UserRoleView) => void;
  onAddBranch: (b: Omit<Branch, 'id' | 'ownerId'>) => Promise<void>;
  onAssignManager: (branchId: string, managerName: string, managerEmail: string) => Promise<void>;
  onCreateApproval: (a: Omit<SpendApproval, 'id' | 'ownerId' | 'createdAtIso' | 'requesterUid'>) => Promise<void>;
  onUpdateApproval: (approvalId: string, status: SpendApproval['status'], note?: string) => Promise<void>;
}

const DEPARTMENTS: DepartmentName[] = [
  'Sales',
  'Marketing',
  'Finance',
  'Operations',
  'Customer Service',
];

function getSpendTierInfo(amountUsd: number): {
  label: string;
  tier: 'standard' | 'approval_required' | 'manager' | 'ceo_board';
} {
  if (amountUsd > 100000) {
    return { label: 'CEO / Board Approval ($100,000+)', tier: 'ceo_board' };
  }
  if (amountUsd > 10000) {
    return { label: 'Manager Approval ($10,000+)', tier: 'manager' };
  }
  if (amountUsd > 3000) {
    return { label: 'Approval Required ($3,000+)', tier: 'approval_required' };
  }
  return { label: 'Standard Branch Operational (<$3,000)', tier: 'standard' };
}

export const EnterpriseView: React.FC<EnterpriseViewProps> = ({
  workspace,
  currency,
  branches,
  sales,
  staff,
  approvals,
  roleView,
  managedBranchId,
  onSelectManagedBranch,
  onChangeRoleView,
  onAddBranch,
  onAssignManager,
  onCreateApproval,
  onUpdateApproval,
}) => {
  const [activeSubTab, setActiveSubTab] = React.useState<
    'overview' | 'analytics' | 'roles' | 'approvals' | 'bulk' | 'priority_ai'
  >('overview');

  const [insightLoading, setInsightLoading] = React.useState(false);
  const [insightError, setInsightError] = React.useState('');
  const [branchInsight, setBranchInsight] = React.useState<{
    headlineAlert: string;
    topPerformingBranch: string;
    recommendations: string[];
  } | null>(null);

  const [reportLoading, setReportLoading] = React.useState(false);
  const [reportError, setReportError] = React.useState('');
  const [ceoReport, setCeoReport] = React.useState<{
    executiveSummary: string;
    bestBranch: string;
    worstBranch: string;
    top5Staff: string[];
    staffNeedingTraining: string[];
    actionsForNextWeek: string[];
  } | null>(null);

  const [priorityQuestion, setPriorityQuestion] = React.useState('');
  const [priorityLoading, setPriorityLoading] = React.useState(false);
  const [priorityError, setPriorityError] = React.useState('');
  const [priorityAnswer, setPriorityAnswer] = React.useState<{
    answer: string;
    riskLevel: string;
    actionPlan: string[];
  } | null>(null);

  const [selectedBulkApprovals, setSelectedBulkApprovals] = React.useState<Record<string, boolean>>({});
  const [bulkStatusMsg, setBulkStatusMsg] = React.useState('');

  const [showAddBranch, setShowAddBranch] = React.useState(false);
  const [newBranchName, setNewBranchName] = React.useState('');
  const [newBranchCity, setNewBranchCity] = React.useState('Worldwide');
  const [newBranchTimezone, setNewBranchTimezone] = React.useState(WORLDWIDE_TIMEZONES[0].timezone);
  const [newManagerName, setNewManagerName] = React.useState('');
  const [newManagerEmail, setNewManagerEmail] = React.useState('');

  const [showApprovalForm, setShowApprovalForm] = React.useState(false);
  const [reqDesc, setReqDesc] = React.useState('');
  const [reqAmountLocal, setReqAmountLocal] = React.useState('');
  const [reqDept, setReqDept] = React.useState<DepartmentName>('Operations');
  const [reqBranchId, setReqBranchId] = React.useState(branches[0]?.id || '');

  const [editingBranchId, setEditingBranchId] = React.useState<string | null>(null);
  const [editMgrName, setEditMgrName] = React.useState('');
  const [editMgrEmail, setEditMgrEmail] = React.useState('');
  const [visibleBranchLimit, setVisibleBranchLimit] = React.useState(2);
  const [chartsReady, setChartsReady] = React.useState(false);

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      setChartsReady(true);
    }, 60);
    return () => window.clearTimeout(timer);
  }, []);

  const visibleBranches =
    roleView === 'manager'
      ? branches.filter((b) => b.id === managedBranchId)
      : roleView === 'staff'
      ? []
      : branches;

  const renderedBranches = visibleBranches.slice(0, visibleBranchLimit);
  const hasMoreBranches = visibleBranches.length > renderedBranches.length;

  const visibleApprovals =
    roleView === 'manager'
      ? approvals.filter((a) => a.branchId === managedBranchId)
      : approvals;

  const ceoBoardAlertsCount = approvals.filter(
    (a) => (a.amountUsd > 100000 || a.requiresCeo) && a.status === 'pending_ceo'
  ).length;
  const managerPendingCount = approvals.filter((a) => a.status === 'pending_manager').length;

  const totalTodayUsd = visibleBranches.reduce((s, b) => s + b.todaySalesUsd, 0);
  const totalMonthUsd = visibleBranches.reduce((s, b) => s + b.monthlySalesUsd, 0);
  const totalPrevMonthUsd = visibleBranches.reduce((s, b) => s + b.previousMonthSalesUsd, 0);
  const totalStaffWorking = visibleBranches.reduce((s, b) => s + b.staffWorkingCount, 0);
  const totalOwingUsd = visibleBranches.reduce((s, b) => s + b.owingTotalUsd, 0);

  const departmentSummaries: DepartmentSummary[] = React.useMemo(() => {
    const baseRev: Record<DepartmentName, number> = {
      Sales: 98000,
      Marketing: 38500,
      Finance: 21000,
      Operations: 54000,
      'Customer Service': 26400,
    };
    const baseExp: Record<DepartmentName, number> = {
      Sales: 24400,
      Marketing: 14800,
      Finance: 9100,
      Operations: 31000,
      'Customer Service': 11300,
    };
    return DEPARTMENTS.map((dept) => {
      const deptStaff = staff.filter((s) => s.department === dept);
      const staffSales = deptStaff.reduce((sum, s) => sum + s.monthlySalesUsd, 0);
      return {
        department: dept,
        staffCount: deptStaff.length,
        revenueUsd: Math.max(baseRev[dept], staffSales),
        expensesUsd: baseExp[dept],
      };
    });
  }, [staff]);

  const paymentMix = React.useMemo(() => {
    const map = new Map<string, number>();
    for (const s of sales) {
      map.set(s.paymentMethod, (map.get(s.paymentMethod) || 0) + s.amountUsd);
    }
    return Array.from(map.entries());
  }, [sales]);

  const runBranchInsight = async () => {
    setInsightLoading(true);
    setInsightError('');
    try {
      const res = await fetch('/api/ai/ceo-branch-insight', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName: workspace.name,
          currencyCode: currency,
          branches: branches.map((b) => ({
            name: b.name,
            city: b.city,
            managerName: b.managerName,
            todaySalesFormatted: formatMoneyFromUsd(b.todaySalesUsd, currency),
            monthlySalesFormatted: formatMoneyFromUsd(b.monthlySalesUsd, currency),
            prevMonthSalesFormatted: formatMoneyFromUsd(b.previousMonthSalesUsd, currency),
            staffWorkingCount: b.staffWorkingCount,
            owingFormatted: formatMoneyFromUsd(b.owingTotalUsd, currency),
          })),
        }),
      });
      const rawText = await res.text();
      let data: Record<string, unknown>;
      try {
        data = JSON.parse(rawText);
      } catch {
        throw new Error('Unable to summarize, try again');
      }
      if (!res.ok || typeof data?.headlineAlert !== 'string') {
        throw new Error('Unable to summarize, try again');
      }
      setBranchInsight(
        data as {
          headlineAlert: string;
          topPerformingBranch: string;
          recommendations: string[];
        }
      );
    } catch {
      setInsightError('Unable to summarize, try again');
    } finally {
      setInsightLoading(false);
    }
  };

  const generateAndDownloadPdf = async () => {
    setReportLoading(true);
    setReportError('');
    try {
      const res = await fetch('/api/ai/ceo-weekly-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName: workspace.name,
          totalSalesFormatted: formatMoneyFromUsd(totalMonthUsd, currency),
          branches: branches.map((b) => ({
            name: b.name,
            city: b.city,
            manager: b.managerName,
            monthlySales: formatMoneyFromUsd(b.monthlySalesUsd, currency),
            previousMonthSales: formatMoneyFromUsd(b.previousMonthSalesUsd, currency),
          })),
          staffList: staff.map((s) => ({
            name: s.name,
            role: s.role,
            department: s.department,
            monthlySales: formatMoneyFromUsd(s.monthlySalesUsd, currency),
            tasksCompleted: s.tasksCompleted,
            status: s.status,
          })),
          departments: departmentSummaries.map((d) => ({
            department: d.department,
            revenue: formatMoneyFromUsd(d.revenueUsd, currency),
            expenses: formatMoneyFromUsd(d.expensesUsd, currency),
          })),
        }),
      });
      const rawText = await res.text();
      let data: Record<string, unknown>;
      try {
        data = JSON.parse(rawText);
      } catch {
        throw new Error('Unable to summarize, try again');
      }
      if (!res.ok || typeof data?.executiveSummary !== 'string') {
        throw new Error('Unable to summarize, try again');
      }
      const typedData = data as {
        executiveSummary: string;
        bestBranch: string;
        worstBranch: string;
        top5Staff: string[];
        staffNeedingTraining: string[];
        actionsForNextWeek: string[];
      };
      setCeoReport(typedData);

      const { jsPDF } = await import('jspdf');
      const doc = new jsPDF({ unit: 'mm', format: 'a4' });
      doc.setFillColor(2, 6, 23);
      doc.rect(0, 0, 210, 32, 'F');
      doc.setTextColor(0, 229, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(15);
      doc.text(`${workspace.name} — CEO Weekly Report`, 14, 15);
      doc.setTextColor(232, 232, 237);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.text(`Generated ${new Date().toLocaleDateString()} · Currency: ${currency}`, 14, 24);

      let y = 44;
      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text(`Total Monthly Sales: ${formatPdfMoney(totalMonthUsd, currency)}`, 14, y);
      y += 8;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      const summaryLines = doc.splitTextToSize(typedData.executiveSummary, 140);
      doc.text(summaryLines, 14, y);
      y += summaryLines.length * 5 + 8;

      doc.setFont('helvetica', 'bold');
      doc.text(`Best Branch: ${typedData.bestBranch}`, 14, y);
      y += 6;
      doc.text(`Needs Attention: ${typedData.worstBranch}`, 14, y);
      y += 10;

      doc.setFontSize(10.5);
      doc.text('Top 5 Staff Performers', 14, y);
      y += 6;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      for (const s of (typedData.top5Staff || []).slice(0, 5)) {
        const lines = doc.splitTextToSize(`• ${s}`, 175);
        doc.text(lines, 16, y);
        y += lines.length * 4.5 + 1.5;
      }

      y += 4;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.text('Staff Recommended for Training', 14, y);
      y += 6;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      for (const s of (typedData.staffNeedingTraining || []).slice(0, 4)) {
        const lines = doc.splitTextToSize(`• ${s}`, 175);
        doc.text(lines, 16, y);
        y += lines.length * 4.5 + 1.5;
      }

      y += 4;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.text('3 Priority Actions for Next Week', 14, y);
      y += 6;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      for (const a of (typedData.actionsForNextWeek || []).slice(0, 3)) {
        const lines = doc.splitTextToSize(`• ${a}`, 175);
        doc.text(lines, 16, y);
        y += lines.length * 4.5 + 1.5;
      }

      // Automatic Round Company Stamp on CEO Report PDF
      drawCompanyStampOnPdf(doc, workspace.name, 178, 56, new Date().toLocaleDateString('en-US'));
      doc.save(`Neovox-CEO-Weekly-Report.pdf`);
    } catch {
      setReportError('Unable to summarize, try again');
    } finally {
      setReportLoading(false);
    }
  };

  const runPriorityAssistant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!priorityQuestion.trim()) return;
    setPriorityLoading(true);
    setPriorityError('');
    try {
      const contextSummary = `Monthly revenue: ${formatMoneyFromUsd(totalMonthUsd, currency)}; Branches: ${branches
        .map((b) => `${b.name}=${formatMoneyFromUsd(b.monthlySalesUsd, currency)}`)
        .join(', ')}; Pending approvals: ${approvals.filter((a) => a.status.startsWith('pending')).length}`;

      const res = await fetch('/api/ai/enterprise-priority-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName: workspace.name,
          currencyCode: currency,
          question: priorityQuestion.trim(),
          contextSummary,
        }),
      });
      const rawText = await res.text();
      let data: Record<string, unknown>;
      try {
        data = JSON.parse(rawText);
      } catch {
        throw new Error('Unable to summarize, try again');
      }
      if (!res.ok || typeof data?.answer !== 'string') {
        throw new Error('Unable to summarize, try again');
      }
      setPriorityAnswer({
        answer: String(data.answer),
        riskLevel: String(data.riskLevel || 'Moderate'),
        actionPlan: Array.isArray(data.actionPlan) ? data.actionPlan.map(String) : [],
      });
    } catch {
      setPriorityError('Unable to summarize, try again');
    } finally {
      setPriorityLoading(false);
    }
  };

  const handleBulkApproveSelected = async () => {
    const ids = Object.entries(selectedBulkApprovals)
      .filter(([, checked]) => checked)
      .map(([id]) => id);
    if (ids.length === 0) return;

    for (const id of ids) {
      const target = approvals.find((a) => a.id === id);
      if (!target) continue;
      if (target.amountUsd > 100000 && roleView !== 'ceo') {
        await onUpdateApproval(id, 'pending_ceo', 'Bulk escalated to CEO / Board ($100,000+)');
      } else {
        await onUpdateApproval(id, 'approved', 'Bulk Approved via Enterprise Operations');
      }
    }
    setSelectedBulkApprovals({});
    setBulkStatusMsg(`Processed ${ids.length} approval item(s) successfully.`);
    window.setTimeout(() => setBulkStatusMsg(''), 3000);
  };

  const handleExportBranchesCsv = () => {
    const rows = [
      ['Branch', 'Manager', 'Today Sales (USD)', 'Monthly Sales (USD)', 'Prev Month (USD)', 'Staff', 'Owing (USD)'],
      ...branches.map((b) => [
        b.name,
        b.managerName,
        String(b.todaySalesUsd),
        String(b.monthlySalesUsd),
        String(b.previousMonthSalesUsd),
        String(b.staffWorkingCount),
        String(b.owingTotalUsd),
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${workspace.name.replace(/[^a-z0-9]/gi, '-').toLowerCase()}-branches-audit.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadConsolidatedAuditPdf = async () => {
    const { jsPDF } = await import('jspdf');
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    doc.setFillColor(2, 6, 23);
    doc.rect(0, 0, 210, 32, 'F');
    doc.setTextColor(232, 232, 237);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.text(`${workspace.name} — Enterprise Branch Audit`, 14, 15);
    doc.setTextColor(0, 229, 255);
    doc.setFontSize(9.5);
    doc.text(`Multi-Branch Financial & Spend Governance Audit  •  ${new Date().toLocaleDateString()}`, 14, 24);

    let y = 44;
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(11);
    doc.text(`Consolidated Monthly Revenue: ${formatPdfMoney(totalMonthUsd, currency)}`, 14, y);
    y += 10;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    for (const b of branches) {
      doc.text(
        `• ${b.name} (Manager: ${b.managerName}) — Today: ${formatPdfMoney(b.todaySalesUsd, currency)} | Month: ${formatPdfMoney(b.monthlySalesUsd, currency)}`,
        14,
        y
      );
      y += 7;
    }

    drawCompanyStampOnPdf(doc, workspace.name, 174, 248, new Date().toLocaleDateString('en-US'));
    doc.save(`enterprise-audit-${Date.now()}.pdf`);
  };

  const handleAddBranchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBranchName.trim() || !newManagerName.trim()) return;
    await onAddBranch({
      managerUid: `mgr-${Date.now().toString(36)}`,
      managerEmail: newManagerEmail.trim(),
      managerName: newManagerName.trim(),
      name: newBranchName.trim(),
      city: newBranchCity.trim() || 'Worldwide',
      country: 'Worldwide',
      timezone: newBranchTimezone,
      todaySalesUsd: 1200,
      monthlySalesUsd: 24000,
      previousMonthSalesUsd: 21000,
      staffWorkingCount: 6,
      owingTotalUsd: 350,
    });
    setNewBranchName('');
    setNewBranchCity('Worldwide');
    setNewManagerName('');
    setNewManagerEmail('');
    setShowAddBranch(false);
  };

  const handleApprovalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const localNum = Number(reqAmountLocal);
    if (!reqDesc.trim() || Number.isNaN(localNum) || localNum <= 0) return;
    const amountUsd = toUsdFromCurrency(localNum, currency);
    const branch = branches.find((b) => b.id === reqBranchId) || branches[0];
    const requiresCeo = amountUsd > 100000;
    const isAutoApproved = amountUsd <= 3000;
    await onCreateApproval({
      managerUid: branch?.managerUid || '',
      requesterName: roleView === 'manager' ? branch?.managerName || 'Branch Manager' : 'Operations Lead',
      branchId: branch?.id || 'branch-1',
      branchName: branch?.name || 'Branch 1 - Worldwide',
      department: reqDept,
      description: reqDesc.trim(),
      amountUsd,
      requiresCeo,
      status: isAutoApproved ? 'approved' : requiresCeo ? 'pending_ceo' : 'pending_manager',
      managerNote: getSpendTierInfo(amountUsd).label,
    });
    setReqDesc('');
    setReqAmountLocal('');
    setShowApprovalForm(false);
  };

  const currCfg = getCurrencyConfig(currency);

  if (roleView === 'staff') {
    return (
      <div className="space-y-6">
        <div className="mercury-card rounded-xl p-5 flex items-start gap-3">
          <Lock className="w-5 h-5 text-[#00E5FF] shrink-0 mt-0.5" />
          <div>
            <h3 className="font-display text-base font-bold text-[#E8E8ED]">
              Staff Role Active — Executive Revenue &amp; Multi-Branch Controls Restricted
            </h3>
            <p className="mt-1 text-sm text-[#94A3B8]">
              Employees only see assigned tasks and can submit tiered spend requests ($3,000+ approval, $10,000+ manager, $100,000+ CEO / Board).
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onChangeRoleView('ceo')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg mercury-btn cursor-pointer"
              >
                <span>Switch back to CEO View</span>
                <span className="btn-arrow" aria-hidden="true">→</span>
              </button>
              <button
                type="button"
                onClick={() => setShowApprovalForm(true)}
                className="px-3 py-1.5 text-xs font-semibold mercury-outline-btn rounded-lg cursor-pointer"
              >
                Submit Spend Request
              </button>
            </div>
          </div>
        </div>

        {showApprovalForm && (
          <form onSubmit={handleApprovalSubmit} className="mercury-card rounded-xl p-5 space-y-4">
            <h4 className="font-display text-base font-bold text-[#E8E8ED]">New Corporate Spend Request</h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#94A3B8] mb-1">Expense Reason</label>
                <input
                  type="text"
                  required
                  value={reqDesc}
                  onChange={(e) => setReqDesc(e.target.value)}
                  placeholder="e.g. Regional hub server hardware upgrade"
                  className="w-full px-3 py-2 text-sm bg-[#020617] text-[#E8E8ED] border border-[#C0C0C8]/15 rounded-lg focus:outline-none focus:border-[#00E5FF]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#94A3B8] mb-1">
                  Amount ({currCfg.code})
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  value={reqAmountLocal}
                  onChange={(e) => setReqAmountLocal(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono-num bg-[#020617] text-[#E8E8ED] border border-[#C0C0C8]/15 rounded-lg focus:outline-none focus:border-[#00E5FF]"
                />
              </div>
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg mercury-btn cursor-pointer"
            >
              <span>Submit for Approval</span>
              <span className="btn-arrow" aria-hidden="true">→</span>
            </button>
          </form>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Corporate Command Header */}
      <div className="mercury-card rounded-xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border border-[#00E5FF]/25">
        <div className="flex items-center gap-4">
          <CompanyStamp companyName={workspace.name} size="sm" />
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold text-[#00E5FF] uppercase tracking-wider">
              <ShieldCheck className="w-3.5 h-3.5" />
              Enterprise &amp; Corporate Command Suite ·{' '}
              {roleView === 'ceo' ? 'CEO / Board View' : 'Branch Manager Scope'}
            </div>
            <h2 className="mt-0.5 font-display text-2xl font-bold text-[#E8E8ED]">
              {roleView === 'ceo'
                ? `${workspace.name} (${branches.length} Global Branches)`
                : `${visibleBranches[0]?.name || 'Branch'} Executive Control`}
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {roleView === 'ceo' && (
            <button
              type="button"
              onClick={() => void generateAndDownloadPdf()}
              disabled={reportLoading}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg mercury-outline-btn whitespace-nowrap cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#00E5FF]" />
              <span>{reportLoading ? 'Building Report...' : 'Download Stamped CEO Report'}</span>
            </button>
          )}
          {roleView === 'ceo' && (
            <button
              type="button"
              onClick={() => setShowAddBranch((v) => !v)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-bold rounded-lg mercury-btn whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Branch</span>
              <span className="btn-arrow" aria-hidden="true">→</span>
            </button>
          )}
        </div>
      </div>

      {/* Tiered Governance Alert Banner */}
      {roleView === 'ceo' && (ceoBoardAlertsCount > 0 || managerPendingCount > 0) && (
        <div className="bg-[#0F172A] border border-[#00E5FF]/30 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm text-[#E8E8ED]">
            <Bell className="w-4 h-4 text-[#00E5FF] shrink-0" />
            <span>
              Governance Queue:{' '}
              <span className="font-bold text-[#00E5FF]">{ceoBoardAlertsCount} CEO / Board ($100,000+)</span>
              {' · '}
              <span className="font-semibold text-[#E8E8ED]">{managerPendingCount} Manager / Approval (&gt;$3,000 / &gt;$10,000)</span>
            </span>
          </div>
          <button
            type="button"
            onClick={() => setActiveSubTab('approvals')}
            className="text-xs font-semibold text-[#00E5FF] hover:underline whitespace-nowrap cursor-pointer"
          >
            Review Spend Approvals &rarr;
          </button>
        </div>
      )}

      {reportError && (
        <div className="p-3 rounded-lg bg-red-950/60 border border-red-500/40 text-xs text-red-200">
          {reportError}
        </div>
      )}

      {/* Enterprise Executive Modules Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#C0C0C8]/15 pb-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0F172A] border border-[#C0C0C8]/15 rounded-lg">
          {(
            [
              { id: 'overview', label: 'Multi-Branch View', ceoOnly: false },
              { id: 'analytics', label: 'Advanced Analytics', ceoOnly: true },
              { id: 'roles', label: 'Team Roles & Permissions', ceoOnly: true },
              {
                id: 'approvals',
                label: `Spend Approvals (${visibleApprovals.filter((a) => a.status.startsWith('pending')).length})`,
                ceoOnly: false,
              },
              { id: 'bulk', label: 'Bulk Operations', ceoOnly: true },
              { id: 'priority_ai', label: 'Priority AI Assistant', ceoOnly: true },
            ] as const
          )
            .filter((t) => !t.ceoOnly || roleView === 'ceo')
            .map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSubTab(tab.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  activeSubTab === tab.id ? 'bg-[#00E5FF] text-[#020617]' : 'text-[#94A3B8] hover:text-[#E8E8ED]'
                }`}
              >
                {tab.label}
              </button>
            ))}
        </div>

        {roleView === 'manager' && (
          <div className="flex items-center gap-2 text-xs">
            <span className="text-[#94A3B8] font-medium">Assigned Branch:</span>
            <select
              value={managedBranchId}
              onChange={(e) => onSelectManagedBranch(e.target.value)}
              className="px-2.5 py-1.5 border border-[#C0C0C8]/15 rounded-lg font-semibold text-[#E8E8ED] bg-[#0F172A]"
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {showAddBranch && roleView === 'ceo' && (
        <form
          onSubmit={handleAddBranchSubmit}
          className="mercury-card rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          <div>
            <label className="block text-xs font-medium text-[#94A3B8] mb-1">Branch Name</label>
            <input
              type="text"
              required
              value={newBranchName}
              onChange={(e) => setNewBranchName(e.target.value)}
              placeholder="e.g. Branch 5 - Worldwide"
              className="w-full px-3 py-2 text-sm bg-[#020617] text-[#E8E8ED] border border-[#C0C0C8]/15 rounded-lg focus:outline-none focus:border-[#00E5FF]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#94A3B8] mb-1">Region Label</label>
            <input
              type="text"
              required
              value={newBranchCity}
              onChange={(e) => setNewBranchCity(e.target.value)}
              placeholder="Worldwide"
              className="w-full px-3 py-2 text-sm bg-[#020617] text-[#E8E8ED] border border-[#C0C0C8]/15 rounded-lg focus:outline-none focus:border-[#00E5FF]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#94A3B8] mb-1">Timezone</label>
            <select
              value={newBranchTimezone}
              onChange={(e) => setNewBranchTimezone(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#020617] text-[#E8E8ED] border border-[#C0C0C8]/15 rounded-lg focus:outline-none focus:border-[#00E5FF]"
            >
              {WORLDWIDE_TIMEZONES.map((tz) => (
                <option key={tz.timezone} value={tz.timezone}>
                  {tz.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#94A3B8] mb-1">Branch Manager Name</label>
            <input
              type="text"
              required
              value={newManagerName}
              onChange={(e) => setNewManagerName(e.target.value)}
              placeholder="Elena Rostova"
              className="w-full px-3 py-2 text-sm bg-[#020617] text-[#E8E8ED] border border-[#C0C0C8]/15 rounded-lg focus:outline-none focus:border-[#00E5FF]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#94A3B8] mb-1">Manager Email</label>
            <input
              type="email"
              value={newManagerEmail}
              onChange={(e) => setNewManagerEmail(e.target.value)}
              placeholder="elena@company.com"
              className="w-full px-3 py-2 text-sm bg-[#020617] text-[#E8E8ED] border border-[#C0C0C8]/15 rounded-lg focus:outline-none focus:border-[#00E5FF]"
            />
          </div>
          <div className="flex items-end justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowAddBranch(false)}
              className="px-4 py-2 text-xs font-semibold text-[#94A3B8] hover:text-[#E8E8ED] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg mercury-btn cursor-pointer"
            >
              <span>Create Branch</span>
              <span className="btn-arrow" aria-hidden="true">→</span>
            </button>
          </div>
        </form>
      )}

      {/* SUB-TAB 1: MULTI-BRANCH VIEW */}
      {activeSubTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="mercury-card mercury-card-hover rounded-xl p-5">
              <div className="text-xs font-medium text-[#94A3B8]">Consolidated Sales Today</div>
              <div className="mt-2 font-mono-num text-2xl font-bold text-[#E8E8ED]">
                {formatMoneyFromUsd(totalTodayUsd, currency)}
              </div>
              <div className="mt-1 text-xs text-[#94A3B8]">
                Across {visibleBranches.length} branch(es)
              </div>
            </div>
            <div className="mercury-card mercury-card-hover rounded-xl p-5">
              <div className="text-xs font-medium text-[#94A3B8]">Monthly Group Revenue</div>
              <div className="mt-2 font-mono-num text-2xl font-bold text-[#00E5FF]">
                {formatMoneyFromUsd(totalMonthUsd, currency)}
              </div>
              <div className="mt-1 text-xs text-[#94A3B8]">Consolidated in {currency}</div>
            </div>
            <div className="mercury-card mercury-card-hover rounded-xl p-5">
              <div className="text-xs font-medium text-[#94A3B8]">Global Workforce Active</div>
              <div className="mt-2 font-mono-num text-2xl font-bold text-[#E8E8ED]">
                {totalStaffWorking}
              </div>
              <div className="mt-1 text-xs text-[#00E5FF] font-medium">Multi-branch shifts</div>
            </div>
            <div className="mercury-card mercury-card-hover rounded-xl p-5">
              <div className="text-xs font-medium text-[#94A3B8]">Group Receivables Owing</div>
              <div className="mt-2 font-mono-num text-2xl font-bold text-red-400">
                {formatMoneyFromUsd(totalOwingUsd, currency)}
              </div>
              <div className="mt-1 text-xs text-[#94A3B8]">Pending collection</div>
            </div>
          </div>

          {!chartsReady ? (
            <div className="mercury-card rounded-xl p-5 text-xs text-[#94A3B8]">
              Loading multi-branch comparison chart...
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 mercury-card rounded-xl p-5 sm:p-6">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#E8E8ED]">
                      Branch Revenue Growth vs. Prior Month
                    </h3>
                    <p className="text-xs text-[#94A3B8]">
                      Cyan = Current Month · Highlighted drops alert regional managers
                    </p>
                  </div>
                </div>
                <SalesChart
                  points={renderedBranches.map((b) => ({
                    label: b.name,
                    valueUsd: b.monthlySalesUsd,
                    secondaryUsd: b.previousMonthSalesUsd,
                  }))}
                  currency={currency}
                  primaryLabel="This Month"
                  secondaryLabel="Last Month"
                />
              </div>

              {roleView === 'ceo' && (
                <div className="lg:col-span-5 mercury-card rounded-xl p-5 sm:p-6 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#00E5FF]">
                        <Sparkles className="w-4 h-4" />
                        CEO Branch AI Analyst
                      </span>
                      <button
                        type="button"
                        onClick={runBranchInsight}
                        disabled={insightLoading}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold rounded-lg mercury-btn cursor-pointer"
                      >
                        <span>{insightLoading ? 'Analyzing...' : 'Analyze Branches'}</span>
                        <span className="btn-arrow" aria-hidden="true">→</span>
                      </button>
                    </div>

                    {insightError && (
                      <div className="mt-4 p-3 rounded-lg bg-red-950/60 border border-red-500/40 text-xs text-red-200">
                        {insightError}
                      </div>
                    )}

                    {branchInsight ? (
                      <div className="mt-4 space-y-3 text-sm">
                        <div className="p-3 rounded-lg bg-red-950/50 border border-red-500/40 text-red-200">
                          {branchInsight.headlineAlert}
                        </div>
                        <div className="p-3 rounded-lg bg-[#2E5BFF]/10 border border-[#00E5FF]/35 text-[#00E5FF] text-xs">
                          Top Branch: {branchInsight.topPerformingBranch}
                        </div>
                        <ul className="space-y-1.5 text-xs text-[#94A3B8]">
                          {branchInsight.recommendations.slice(0, 3).map((rec) => (
                            <li key={rec}>• {rec}</li>
                          ))}
                        </ul>
                      </div>
                    ) : (
                      <p className="mt-4 text-sm text-[#94A3B8] leading-relaxed">
                        Run instant multi-branch variance detection to pinpoint underperforming locations, branch manager coaching needs, and top growth hubs.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Progressive Branches Grid */}
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {renderedBranches.map((b) => {
                const deltaPct =
                  b.previousMonthSalesUsd > 0
                    ? Math.round(
                        ((b.monthlySalesUsd - b.previousMonthSalesUsd) / b.previousMonthSalesUsd) * 100
                      )
                    : 0;
                const isDropping = deltaPct < 0;

                return (
                  <div key={b.id} className="mercury-card mercury-card-hover rounded-xl p-5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5 text-xs font-medium text-[#94A3B8]">
                            <Building2 className="w-3.5 h-3.5 text-[#00E5FF]" />
                            {b.country}
                          </div>
                          <h4 className="mt-1 font-display text-base font-bold text-[#E8E8ED]">{b.name}</h4>
                        </div>
                        <span
                          className={`font-mono-num text-xs font-bold ${
                            isDropping ? 'text-red-400' : 'text-[#00E5FF]'
                          }`}
                        >
                          {deltaPct > 0 ? `+${deltaPct}%` : `${deltaPct}%`}
                        </span>
                      </div>

                      <div className="mt-4 pt-3 border-t border-[#C0C0C8]/15 space-y-2 text-xs">
                        <div className="flex justify-between">
                          <span className="text-[#94A3B8]">Total Sales Today</span>
                          <span className="font-mono-num font-bold text-[#E8E8ED]">
                            {formatMoneyFromUsd(b.todaySalesUsd, currency)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#94A3B8]">Staff Working</span>
                          <span className="font-mono-num font-semibold text-[#E8E8ED]">
                            {b.staffWorkingCount}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#94A3B8]">Customers Owing</span>
                          <span className="font-mono-num font-semibold text-red-400">
                            {formatMoneyFromUsd(b.owingTotalUsd, currency)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-[#C0C0C8]/15 text-xs text-[#94A3B8]">
                      Manager: <span className="font-semibold text-[#E8E8ED]">{b.managerName}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {hasMoreBranches && (
              <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl mercury-card">
                <span className="text-xs text-[#94A3B8]">
                  Showing {renderedBranches.length} of {visibleBranches.length} branches.
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setVisibleBranchLimit((prev) => prev + 1)}
                    className="px-3.5 py-1.5 text-xs font-semibold mercury-outline-btn rounded-lg cursor-pointer"
                  >
                    Load Next Branch
                  </button>
                  <button
                    type="button"
                    onClick={() => setVisibleBranchLimit(visibleBranches.length)}
                    className="inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-bold mercury-btn rounded-lg cursor-pointer"
                  >
                    <span>Load All ({visibleBranches.length - renderedBranches.length} more)</span>
                    <span className="btn-arrow" aria-hidden="true">→</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB 2: ADVANCED ANALYTICS */}
      {activeSubTab === 'analytics' && roleView === 'ceo' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="mercury-card rounded-xl p-5">
              <div className="flex items-center gap-2 text-xs text-[#94A3B8]">
                <BarChart3 className="w-4 h-4 text-[#00E5FF]" />
                <span>Month-over-Month Growth</span>
              </div>
              <div className="mt-2 font-mono-num text-2xl font-bold text-[#00E5FF]">
                {totalPrevMonthUsd > 0
                  ? `${Math.round(((totalMonthUsd - totalPrevMonthUsd) / totalPrevMonthUsd) * 100)}%`
                  : '+0%'}
              </div>
              <div className="mt-1 text-xs text-[#94A3B8]">
                Prior Month: {formatMoneyFromUsd(totalPrevMonthUsd, currency)}
              </div>
            </div>
            <div className="mercury-card rounded-xl p-5">
              <div className="text-xs text-[#94A3B8]">Operating Margin (All Departments)</div>
              <div className="mt-2 font-mono-num text-2xl font-bold text-[#E8E8ED]">
                {(() => {
                  const rev = departmentSummaries.reduce((s, d) => s + d.revenueUsd, 0);
                  const exp = departmentSummaries.reduce((s, d) => s + d.expensesUsd, 0);
                  return rev > 0 ? `${Math.round(((rev - exp) / rev) * 100)}%` : '0%';
                })()}
              </div>
              <div className="mt-1 text-xs text-[#94A3B8]">Consolidated corporate margin</div>
            </div>
            <div className="mercury-card rounded-xl p-5">
              <div className="text-xs text-[#94A3B8]">Active Payment Channels</div>
              <div className="mt-2 font-mono-num text-2xl font-bold text-[#E8E8ED]">
                {paymentMix.length} Channels
              </div>
              <div className="mt-1 text-xs text-[#00E5FF]">
                {paymentMix.map(([m]) => m).join(' · ') || 'Transfer · Card'}
              </div>
            </div>
          </div>

          <div className="mercury-card rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#C0C0C8]/15">
              <h3 className="font-display text-lg font-bold text-[#E8E8ED]">
                Department P&amp;L, Margin &amp; Expense Analytics
              </h3>
              <p className="text-xs text-[#94A3B8]">
                Monthly revenue vs. operational spending across all corporate departments.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#C0C0C8]/15 text-xs font-semibold text-[#94A3B8] bg-[#020617]/60">
                    <th className="py-3 px-4">Department</th>
                    <th className="py-3 px-4 text-right">Headcount</th>
                    <th className="py-3 px-4 text-right">Revenue</th>
                    <th className="py-3 px-4 text-right">Spend</th>
                    <th className="py-3 px-4 text-right">Net Margin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#C0C0C8]/10 text-sm">
                  {departmentSummaries.map((d) => {
                    const net = d.revenueUsd - d.expensesUsd;
                    const marginPct = d.revenueUsd > 0 ? Math.round((net / d.revenueUsd) * 100) : 0;
                    return (
                      <tr key={d.department} className="hover:bg-white/5">
                        <td className="py-3.5 px-4 font-semibold text-[#E8E8ED]">{d.department}</td>
                        <td className="py-3.5 px-4 text-right font-mono-num text-[#94A3B8]">{d.staffCount}</td>
                        <td className="py-3.5 px-4 text-right font-mono-num font-semibold text-[#00E5FF]">
                          {formatMoneyFromUsd(d.revenueUsd, currency)}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono-num text-[#94A3B8]">
                          {formatMoneyFromUsd(d.expensesUsd, currency)}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono-num font-bold text-[#E8E8ED]">
                          {formatMoneyFromUsd(net, currency)} ({marginPct}%)
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: TEAM ROLES & PERMISSIONS */}
      {activeSubTab === 'roles' && roleView === 'ceo' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="mercury-card rounded-xl p-5 border border-[#00E5FF]/30">
              <div className="text-xs font-bold text-[#00E5FF] uppercase">CEO / Board Role</div>
              <p className="mt-2 text-xs text-[#94A3B8]">
                Full access across all branches, P&amp;L analytics, bulk operations, and final sign-off on $100,000+ spend requests.
              </p>
            </div>
            <div className="mercury-card rounded-xl p-5">
              <div className="text-xs font-bold text-[#E8E8ED] uppercase">Branch Manager Role</div>
              <p className="mt-2 text-xs text-[#94A3B8]">
                Isolated strictly to their assigned branch. Approves $3,000+ and $10,000+ branch spend requests.
              </p>
            </div>
            <div className="mercury-card rounded-xl p-5">
              <div className="text-xs font-bold text-[#E8E8ED] uppercase">Operations Staff Role</div>
              <p className="mt-2 text-xs text-[#94A3B8]">
                Access restricted to assigned tasks and spend request submission. Group revenue &amp; margin data hidden.
              </p>
            </div>
          </div>

          <div className="mercury-card rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#C0C0C8]/15">
              <h3 className="font-display text-lg font-bold text-[#E8E8ED]">
                Branch Manager Accounts &amp; Role Isolation
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#C0C0C8]/15 text-xs font-semibold text-[#94A3B8] bg-[#020617]/60">
                    <th className="py-3 px-4">Branch</th>
                    <th className="py-3 px-4">Assigned Manager</th>
                    <th className="py-3 px-4">Permission Scope</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#C0C0C8]/10 text-sm">
                  {branches.map((b) => {
                    const isEditing = editingBranchId === b.id;
                    return (
                      <tr key={b.id} className="hover:bg-white/5">
                        <td className="py-3.5 px-4 font-semibold text-[#E8E8ED]">{b.name}</td>
                        <td className="py-3.5 px-4">
                          {isEditing ? (
                            <div className="flex flex-col sm:flex-row gap-2">
                              <input
                                type="text"
                                value={editMgrName}
                                onChange={(e) => setEditMgrName(e.target.value)}
                                placeholder="Manager Name"
                                className="px-2.5 py-1 text-xs bg-[#020617] text-[#E8E8ED] border border-[#C0C0C8]/15 rounded"
                              />
                              <input
                                type="email"
                                value={editMgrEmail}
                                onChange={(e) => setEditMgrEmail(e.target.value)}
                                placeholder="Manager Email"
                                className="px-2.5 py-1 text-xs bg-[#020617] text-[#E8E8ED] border border-[#C0C0C8]/15 rounded"
                              />
                            </div>
                          ) : (
                            <div>
                              <div className="font-medium text-[#E8E8ED]">{b.managerName}</div>
                              <div className="text-xs text-[#94A3B8]">{b.managerEmail || 'No email assigned'}</div>
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[#94A3B8]">
                          Assigned Branch Only · <span className="text-[#00E5FF]">$3k / $10k Approval Authority</span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          {isEditing ? (
                            <div className="inline-flex gap-2">
                              <button
                                type="button"
                                onClick={async () => {
                                  await onAssignManager(b.id, editMgrName, editMgrEmail);
                                  setEditingBranchId(null);
                                }}
                                className="px-3 py-1 text-xs font-bold mercury-btn rounded cursor-pointer"
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingBranchId(null)}
                                className="px-2 py-1 text-xs text-[#94A3B8] cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingBranchId(b.id);
                                  setEditMgrName(b.managerName);
                                  setEditMgrEmail(b.managerEmail || '');
                                }}
                                className="px-3 py-1.5 text-xs font-semibold border border-[#C0C0C8]/15 bg-[#020617] text-[#94A3B8] rounded-lg hover:border-[#00E5FF]/50 hover:text-[#E8E8ED] cursor-pointer"
                              >
                                Edit Manager
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  onSelectManagedBranch(b.id);
                                  onChangeRoleView('manager');
                                  setActiveSubTab('overview');
                                }}
                                className="px-3 py-1.5 text-xs font-semibold mercury-outline-btn rounded-lg cursor-pointer"
                              >
                                Preview View
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 4: TIERED SPEND APPROVALS ($3,000 / $10,000 / $100,000+) */}
      {activeSubTab === 'approvals' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-bold text-[#E8E8ED]">
                Tiered Corporate Spend Approvals
              </h3>
              <p className="text-xs text-[#94A3B8]">
                Approval required above <span className="text-[#E8E8ED] font-semibold">$3,000</span> · Manager approval above{' '}
                <span className="text-[#E8E8ED] font-semibold">$10,000</span> · CEO / Board approval above{' '}
                <span className="text-[#00E5FF] font-semibold">$100,000+</span>.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowApprovalForm((v) => !v)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg mercury-btn whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>New Spend Request</span>
              <span className="btn-arrow" aria-hidden="true">→</span>
            </button>
          </div>

          {showApprovalForm && (
            <form
              onSubmit={handleApprovalSubmit}
              className="mercury-card rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
            >
              <div className="lg:col-span-2">
                <label className="block text-xs font-medium text-[#94A3B8] mb-1">Description</label>
                <input
                  type="text"
                  required
                  value={reqDesc}
                  onChange={(e) => setReqDesc(e.target.value)}
                  placeholder="e.g. Regional server cluster & warehouse lease"
                  className="w-full px-3 py-2 text-sm bg-[#020617] text-[#E8E8ED] border border-[#C0C0C8]/15 rounded-lg focus:outline-none focus:border-[#00E5FF]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#94A3B8] mb-1">
                  Amount ({currCfg.code})
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  value={reqAmountLocal}
                  onChange={(e) => setReqAmountLocal(e.target.value)}
                  placeholder="15000"
                  className="w-full px-3 py-2 text-sm font-mono-num bg-[#020617] text-[#E8E8ED] border border-[#C0C0C8]/15 rounded-lg focus:outline-none focus:border-[#00E5FF]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#94A3B8] mb-1">Department &amp; Branch</label>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={reqDept}
                    onChange={(e) => setReqDept(e.target.value as DepartmentName)}
                    className="w-full px-2 py-2 text-xs bg-[#020617] text-[#E8E8ED] border border-[#C0C0C8]/15 rounded-lg"
                  >
                    {DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                  <select
                    value={reqBranchId || visibleBranches[0]?.id}
                    onChange={(e) => setReqBranchId(e.target.value)}
                    className="w-full px-2 py-2 text-xs bg-[#020617] text-[#E8E8ED] border border-[#C0C0C8]/15 rounded-lg"
                  >
                    {visibleBranches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="sm:col-span-2 lg:col-span-4 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowApprovalForm(false)}
                  className="px-4 py-2 text-xs font-semibold text-[#94A3B8] hover:text-[#E8E8ED] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg mercury-btn cursor-pointer"
                >
                  <span>Submit Request</span>
                  <span className="btn-arrow" aria-hidden="true">→</span>
                </button>
              </div>
            </form>
          )}

          <div className="mercury-card rounded-xl divide-y divide-[#C0C0C8]/10">
            {visibleApprovals.map((ap) => {
              const tierInfo = getSpendTierInfo(ap.amountUsd);
              const statusLabel =
                ap.status === 'pending_manager'
                  ? 'Pending Manager Sign-off'
                  : ap.status === 'pending_ceo'
                  ? 'Pending CEO / Board Sign-off ($100,000+)'
                  : ap.status === 'approved'
                  ? 'Approved'
                  : 'Declined';

              return (
                <div key={ap.id} className="p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8]">
                      <span className="font-semibold text-[#E8E8ED]">{ap.branchName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{ap.department}</span>
                      <span aria-hidden="true">·</span>
                      <span>Requested by {ap.requesterName}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`font-semibold ${
                          tierInfo.tier === 'ceo_board'
                            ? 'text-[#00E5FF]'
                            : tierInfo.tier === 'manager' || tierInfo.tier === 'approval_required'
                            ? 'text-[#E8E8ED]'
                            : 'text-[#94A3B8]'
                        }`}
                      >
                        {tierInfo.label}
                      </span>
                    </div>
                    <div className="mt-1 text-sm font-semibold text-[#E8E8ED]">{ap.description}</div>
                    <div className="mt-1 text-xs font-semibold text-[#94A3B8]">
                      Status:{' '}
                      <span
                        className={
                          ap.status === 'approved'
                            ? 'text-[#00E5FF]'
                            : ap.status === 'declined'
                            ? 'text-red-400'
                            : 'text-[#E8E8ED]'
                        }
                      >
                        {statusLabel}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="font-mono-num text-lg font-bold text-[#E8E8ED]">
                      {formatMoneyFromUsd(ap.amountUsd, currency)}
                    </div>

                    {ap.status === 'pending_manager' && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateApproval(
                              ap.id,
                              ap.amountUsd > 100000 && roleView === 'manager' ? 'pending_ceo' : 'approved',
                              ap.amountUsd > 100000 && roleView === 'manager'
                                ? 'Escalated to CEO / Board ($100,000+)'
                                : `Approved (${tierInfo.label})`
                            )
                          }
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold rounded-lg mercury-btn cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateApproval(ap.id, 'declined', 'Declined')}
                          className="px-3 py-1.5 text-xs font-semibold text-red-300 border border-red-500/40 hover:bg-red-950/40 rounded-lg cursor-pointer"
                        >
                          Decline
                        </button>
                      </>
                    )}

                    {ap.status === 'pending_ceo' && roleView === 'ceo' && (
                      <>
                        <button
                          type="button"
                          onClick={() => onUpdateApproval(ap.id, 'approved', 'CEO / Board Approved ($100,000+)')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold rounded-lg mercury-btn cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          CEO / Board Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateApproval(ap.id, 'declined', 'CEO / Board Declined')}
                          className="px-3 py-1.5 text-xs font-semibold text-red-300 border border-red-500/40 hover:bg-red-950/40 rounded-lg cursor-pointer"
                        >
                          Decline
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUB-TAB 5: BULK OPERATIONS */}
      {activeSubTab === 'bulk' && roleView === 'ceo' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="mercury-card rounded-xl p-5 flex flex-col justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#00E5FF]">
                  <Layers className="w-4 h-4" />
                  <span>Bulk Branch CSV Export</span>
                </div>
                <p className="mt-2 text-xs text-[#94A3B8]">
                  Export consolidated revenue, staff attendance, and receivable balances across all {branches.length} branches.
                </p>
              </div>
              <button
                type="button"
                onClick={handleExportBranchesCsv}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg mercury-btn cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download CSV Ledger</span>
              </button>
            </div>

            <div className="mercury-card rounded-xl p-5 flex flex-col justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#00E5FF]">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Stamped Audit PDF</span>
                </div>
                <p className="mt-2 text-xs text-[#94A3B8]">
                  Generate a single consolidated corporate PDF audit carrying {workspace.name}&apos;s round company stamp.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleDownloadConsolidatedAuditPdf()}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg mercury-outline-btn cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#00E5FF]" />
                <span>Download Audit PDF</span>
              </button>
            </div>

            <div className="mercury-card rounded-xl p-5 flex flex-col justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#00E5FF]">
                  <Check className="w-4 h-4" />
                  <span>Batch Spend Sign-Off</span>
                </div>
                <p className="mt-2 text-xs text-[#94A3B8]">
                  Select pending requests below and approve multiple corporate spend items in one step.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleBulkApproveSelected()}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg mercury-btn cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Approve Selected Requests</span>
              </button>
            </div>
          </div>

          {bulkStatusMsg && (
            <div className="p-3 rounded-lg bg-[#00E5FF]/10 border border-[#00E5FF]/40 text-xs text-[#00E5FF]">
              {bulkStatusMsg}
            </div>
          )}

          <div className="mercury-card rounded-xl divide-y divide-[#C0C0C8]/10">
            <div className="px-5 py-3.5 text-xs font-semibold text-[#94A3B8]">
              Pending Corporate Spend Queue — Select for Bulk Approval
            </div>
            {approvals
              .filter((a) => a.status.startsWith('pending'))
              .map((ap) => (
                <label
                  key={ap.id}
                  className="px-5 py-3.5 flex items-center justify-between gap-4 cursor-pointer hover:bg-white/5"
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={Boolean(selectedBulkApprovals[ap.id])}
                      onChange={(e) =>
                        setSelectedBulkApprovals((prev) => ({
                          ...prev,
                          [ap.id]: e.target.checked,
                        }))
                      }
                      className="rounded border-[#C0C0C8]/30 bg-[#020617]"
                    />
                    <div>
                      <div className="text-sm font-semibold text-[#E8E8ED]">{ap.description}</div>
                      <div className="text-xs text-[#94A3B8]">
                        {ap.branchName} · {getSpendTierInfo(ap.amountUsd).label}
                      </div>
                    </div>
                  </div>
                  <div className="font-mono-num text-sm font-bold text-[#00E5FF]">
                    {formatMoneyFromUsd(ap.amountUsd, currency)}
                  </div>
                </label>
              ))}
          </div>
        </div>
      )}

      {/* SUB-TAB 6: PRIORITY AI ASSISTANT */}
      {activeSubTab === 'priority_ai' && roleView === 'ceo' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={runPriorityAssistant}
            className="lg:col-span-6 mercury-card rounded-xl p-6 space-y-4"
          >
            <div className="inline-flex items-center gap-2 text-xs font-bold text-[#00E5FF] uppercase">
              <Sparkles className="w-4 h-4" />
              Enterprise Priority AI Strategy Desk
            </div>
            <h3 className="font-display text-xl font-bold text-[#E8E8ED]">
              Ask Executive Questions Across Branches &amp; Spend
            </h3>
            <textarea
              rows={5}
              value={priorityQuestion}
              onChange={(e) => setPriorityQuestion(e.target.value)}
              placeholder="e.g. Which branch needs immediate cashflow intervention and should we approve the $125,000 lease request?"
              className="w-full px-3.5 py-2.5 text-sm bg-[#020617] text-[#E8E8ED] border border-[#C0C0C8]/15 rounded-lg focus:outline-none focus:border-[#00E5FF]"
            />
            {priorityError && (
              <div className="p-3 rounded-lg bg-red-950/60 border border-red-500/40 text-xs text-red-200">
                {priorityError}
              </div>
            )}
            <button
              type="submit"
              disabled={priorityLoading}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold rounded-lg mercury-btn cursor-pointer disabled:opacity-60"
            >
              <Sparkles className="w-4 h-4" />
              <span>{priorityLoading ? 'Generating Executive Brief...' : 'Ask Priority AI'}</span>
              <span className="btn-arrow" aria-hidden="true">→</span>
            </button>
          </form>

          <div className="lg:col-span-6 mercury-card rounded-xl p-6 flex flex-col justify-between">
            {priorityAnswer ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#00E5FF] uppercase">Executive Briefing</span>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded bg-[#020617] border border-[#C0C0C8]/15 text-[#E8E8ED]">
                    Risk: {priorityAnswer.riskLevel}
                  </span>
                </div>
                <p className="text-sm text-[#E8E8ED] leading-relaxed">{priorityAnswer.answer}</p>
                <div className="space-y-2">
                  <div className="text-xs font-bold text-[#00E5FF]">Recommended Corporate Actions</div>
                  {priorityAnswer.actionPlan.map((step, i) => (
                    <div key={i} className="p-3 rounded-lg bg-[#020617] border border-[#C0C0C8]/15 text-xs text-[#94A3B8]">
                      <span className="font-bold text-[#00E5FF]">0{i + 1}. </span>
                      {step}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="py-12 text-center space-y-2">
                <Sparkles className="w-8 h-8 text-[#00E5FF] mx-auto" />
                <div className="font-display text-lg font-bold text-[#E8E8ED]">
                  Priority Corporate AI Ready
                </div>
                <p className="text-xs text-[#94A3B8] max-w-sm mx-auto">
                  Get board-level briefings on multi-branch variance, $100,000+ capital sign-offs, and department margins.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* CEO Weekly Report Preview Modal */}
      {ceoReport && (
        <div className="fixed inset-0 z-50 bg-[#020617]/85 flex items-center justify-center p-4">
          <div className="mercury-card rounded-xl max-w-2xl w-full p-6 sm:p-8 relative max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setCeoReport(null)}
              aria-label="Close report preview"
              className="absolute top-4 right-4 p-2 text-[#94A3B8] hover:text-[#00E5FF] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-[#00E5FF]">
                  <AlertCircle className="w-4 h-4" />
                  Stamped PDF Downloaded — Ready for Board / Investors
                </div>
                <h3 className="mt-1 font-display text-2xl font-bold text-[#E8E8ED]">
                  {workspace.name} — CEO Weekly Report
                </h3>
              </div>
              <CompanyStamp companyName={workspace.name} size="sm" />
            </div>

            <p className="mt-3 text-sm text-[#94A3B8] leading-relaxed">{ceoReport.executiveSummary}</p>

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-lg bg-[#2E5BFF]/10 border border-[#00E5FF]/35">
                <div className="text-xs font-semibold text-[#00E5FF]">Best Branch</div>
                <p className="mt-1 text-sm text-[#E8E8ED]">{ceoReport.bestBranch}</p>
              </div>
              <div className="p-4 rounded-lg bg-red-950/50 border border-red-500/40">
                <div className="text-xs font-semibold text-red-300">Needs Attention</div>
                <p className="mt-1 text-sm text-[#E8E8ED]">{ceoReport.worstBranch}</p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-5 text-sm">
              <div>
                <h4 className="font-bold text-[#00E5FF] mb-2">Top 5 Staff</h4>
                <ul className="space-y-1.5 text-xs text-[#94A3B8]">
                  {ceoReport.top5Staff.slice(0, 5).map((s) => (
                    <li key={s}>• {s}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="font-bold text-[#00E5FF] mb-2">Staff Needing Training</h4>
                <ul className="space-y-1.5 text-xs text-[#94A3B8]">
                  {ceoReport.staffNeedingTraining.map((s) => (
                    <li key={s}>• {s}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="mt-5 p-4 rounded-lg bg-[#020617] border border-[#C0C0C8]/15">
              <h4 className="font-bold text-sm text-[#00E5FF] mb-2">3 Actions for Next Week</h4>
              <ul className="space-y-1.5 text-xs text-[#94A3B8]">
                {ceoReport.actionsForNextWeek.slice(0, 3).map((a, idx) => (
                  <li key={a}>
                    0{idx + 1}. {a}
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6 flex flex-wrap justify-end gap-3">
              <a
                href={`mailto:?subject=${encodeURIComponent(
                  `${workspace.name} — CEO Weekly Report`
                )}&body=${encodeURIComponent(
                  `${ceoReport.executiveSummary}\n\nBest Branch: ${ceoReport.bestBranch}\nNeeds Attention: ${ceoReport.worstBranch}\n\nNext Week Actions:\n- ${ceoReport.actionsForNextWeek.join('\n- ')}`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg mercury-btn"
              >
                <span>Email to Board / Investors</span>
                <span className="btn-arrow" aria-hidden="true">→</span>
              </a>
              <button
                type="button"
                onClick={() => setCeoReport(null)}
                className="px-4 py-2 text-xs font-semibold mercury-outline-btn rounded-lg cursor-pointer"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
