import React from 'react';
import {
  ArrowLeft,
  BookOpen,
  ChevronDown,
  ChevronUp,
  CreditCard,
  FileCheck2,
  Layers,
  Package,
  Search,
  Shield,
  TrendingUp,
  Users,
  Video,
  X,
} from 'lucide-react';

export type TutorialFilter =
  | 'All'
  | 'SME Mode'
  | 'Enterprise Mode'
  | 'CEO'
  | 'Manager'
  | 'Staff';

interface TutorialItem {
  id: string;
  title: string;
  description: string;
  tags: Exclude<TutorialFilter, 'All'>[];
  icon: React.ReactNode;
  steps: string[];
}

const FILTER_OPTIONS: TutorialFilter[] = [
  'All',
  'SME Mode',
  'Enterprise Mode',
  'CEO',
  'Manager',
  'Staff',
];

const TUTORIALS: TutorialItem[] = [
  {
    id: 'sme-vs-enterprise',
    title: 'SME Mode vs Enterprise Mode',
    description:
      'How to switch modes and choose SME Mode for a single small business or Enterprise Mode for multi-branch teams.',
    tags: ['SME Mode', 'Enterprise Mode', 'CEO'],
    icon: <Layers className="w-5 h-5 text-[#00E5FF]" />,
    steps: [
      'Look at the top bar of your dashboard and find the two buttons: "SME Mode" and "Enterprise Mode".',
      'Pick "SME Mode" if you run one shop, salon, restaurant, or small business and want quick daily tracking.',
      'Pick "Enterprise Mode" if you manage multiple branches or staff teams and need branch comparisons and spending approvals.',
      'Click your chosen mode — the left menu updates automatically to show only the tools built for that setup.',
      'You can switch between SME Mode and Enterprise Mode anytime without losing any sales, customers, or receipts.',
    ],
  },
  {
    id: 'sales-ai-summary',
    title: 'Sales & AI Summary',
    description:
      'How to check daily sales, review monthly revenue, and read your plain-English AI summary.',
    tags: ['SME Mode', 'Enterprise Mode', 'CEO', 'Manager'],
    icon: <TrendingUp className="w-5 h-5 text-[#00E5FF]" />,
    steps: [
      'Click "Sales & AI Summary" (or "Daily Sales & AI") in the left sidebar menu.',
      'Check the top cards to see Today\'s Sales, Monthly Revenue, and how much money customers still owe you.',
      'Click "+ Record Sale" whenever a customer buys something — type the item, price, customer name, and payment method.',
      'Click "AI Summarize Sales of Today" to get a simple summary of what sold best and one clear action for today.',
      'Scroll down anytime to see your recent sales history and compare daily and monthly growth.',
    ],
  },
  {
    id: 'customers-and-owing',
    title: 'Customers & Owing',
    description:
      'How to add a customer, record a sale on credit, see who is owing, and collect payment.',
    tags: ['SME Mode', 'Enterprise Mode', 'CEO', 'Manager'],
    icon: <Users className="w-5 h-5 text-[#00E5FF]" />,
    steps: [
      'Open "Customers & Owing" (or "Receivables & Owing") from the left sidebar menu.',
      'Click "+ Add Customer" to save their name, phone number, and any unpaid balance they owe your business.',
      'Click the "Owing Only" filter tab at the top to immediately see every customer with an open balance.',
      'Use "Download PDF" or "Send WhatsApp" next to any owing customer to send a polite, stamped payment reminder.',
      'Once they pay you, click "Mark Paid" to clear their owing balance and keep your totals accurate.',
    ],
  },
  {
    id: 'stamped-receipts',
    title: 'Stamped Receipts',
    description:
      'How to generate, preview, and download an official PDF receipt stamped with your company name.',
    tags: ['SME Mode', 'Enterprise Mode', 'CEO', 'Manager'],
    icon: <FileCheck2 className="w-5 h-5 text-[#00E5FF]" />,
    steps: [
      'Click "Stamped Receipts" in the left sidebar — every new sale automatically appears here with a company stamp.',
      'To create one manually, click "+ Create Receipt", choose Sale or Owing Receipt, and fill in the customer and items.',
      'Check the bottom of the left sidebar anytime to update your Registered Company Name — your round stamp updates automatically.',
      'Click any receipt in the list to preview the date, items bought, total amount, balance owing, and official stamp.',
      'Click "Download Stamped PDF" to save, print, or share the finished receipt with your customer.',
    ],
  },
  {
    id: 'stock-and-products',
    title: 'Stock / Products',
    description:
      'How to add a product, update stock counts after sales or deliveries, and check low stock alerts.',
    tags: ['SME Mode', 'Enterprise Mode', 'CEO', 'Manager'],
    icon: <Package className="w-5 h-5 text-[#00E5FF]" />,
    steps: [
      'Click "Stock / Products" (or "Branch Inventory") in the left sidebar menu.',
      'Click "+ Add Product" and enter the item name, selling price, current quantity, and a low-stock warning level.',
      'When new deliveries arrive or stock is used, tap the "+" or "-" buttons beside any item to update its count.',
      'Watch for orange "Low Stock" alerts so you know what to reorder before your shelves run empty.',
    ],
  },
  {
    id: 'meetings-workforce-tasks',
    title: 'Meetings AI + Workforce & Tasks',
    description:
      'How to create a meeting summary with AI, assign tasks to staff, and check completed work.',
    tags: ['SME Mode', 'Enterprise Mode', 'CEO', 'Manager', 'Staff'],
    icon: <Video className="w-5 h-5 text-[#00E5FF]" />,
    steps: [
      'Open "Meetings AI" in the left sidebar, type or paste your meeting notes, and click "Analyze & Save Meeting".',
      'The AI organizes your notes into a clear agenda, a short summary, and next actions with owners and deadlines.',
      'Switch to "Workforce & Tasks" (available in Enterprise Mode) to see which team members are working, late, or absent.',
      'Click "+ Assign Task" to give any staff member a clear task with a priority level and due time.',
      'As staff finish their jobs, they mark tasks as "Done" so you can check completed work in seconds.',
    ],
  },
  {
    id: 'roles-ceo-manager-staff',
    title: 'Roles - CEO / Manager / Staff',
    description:
      'What the CEO, Manager, and Staff roles can see and do, and which sensitive numbers stay restricted.',
    tags: ['Enterprise Mode', 'CEO', 'Manager', 'Staff'],
    icon: <Shield className="w-5 h-5 text-[#00E5FF]" />,
    steps: [
      'Switch to "Enterprise Mode" at the top bar to see the CEO, Manager, and Staff role buttons.',
      'CEO View shows the full picture: every branch, total company sales, customer debts, receipts, and $100,000+ spend approvals.',
      'Manager View focuses on a single branch — managers only see their own branch sales, stock, customers, and staff.',
      'Staff View keeps things simple — staff only see their own assigned tasks, attendance check-in, and meeting notes.',
      'Sensitive CEO revenue figures, company profits, and other branches\' customer data stay hidden from Staff automatically.',
    ],
  },
  {
    id: 'plans-and-billing',
    title: 'Plans & Billing',
    description:
      'How to view your current plan, compare team limits, upgrade, and pay securely.',
    tags: ['SME Mode', 'Enterprise Mode', 'CEO'],
    icon: <CreditCard className="w-5 h-5 text-[#00E5FF]" />,
    steps: [
      'Click "Plans & Billing" (or "Corporate Plans") in the left sidebar menu to view all five plans.',
      'Compare user and branch limits: Starter ($7/mo), Growth ($39/mo), Business ($99/mo), Enterprise ($299/mo), and Corporate ($499/mo).',
      'Click the button on the plan that fits your business size to open the secure Flutterwave checkout page in a new tab.',
      'Complete your payment by card or local payment method, then return to your dashboard to keep working.',
    ],
  },
];

interface TutorialsViewProps {
  onBackToDashboard: () => void;
}

export const TutorialsView: React.FC<TutorialsViewProps> = ({ onBackToDashboard }) => {
  const [searchQuery, setSearchQuery] = React.useState('');
  const [activeFilter, setActiveFilter] = React.useState<TutorialFilter>('All');
  const [expandedId, setExpandedId] = React.useState<string | null>(TUTORIALS[0].id);

  const filteredTutorials = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return TUTORIALS.filter((item) => {
      const matchesFilter = activeFilter === 'All' || item.tags.includes(activeFilter);
      if (!matchesFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.steps.some((step) => step.toLowerCase().includes(q)) ||
        item.tags.some((tag) => tag.toLowerCase().includes(q))
      );
    });
  }, [searchQuery, activeFilter]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-[#C0C0C8]/15">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#0F172A] border border-[#00E5FF]/40 flex items-center justify-center shrink-0">
            <BookOpen className="w-5 h-5 text-[#00E5FF]" />
          </div>
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#E8E8ED]">
              How Neovox Business Works - Tutorials
            </h1>
            <p className="mt-1 text-sm sm:text-base text-[#94A3B8]">
              Learn how to run your business in minutes
            </p>
          </div>
        </div>
      </div>

      {/* Search Bar & Filter Buttons */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#00E5FF] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search tutorials (e.g. receipts, owing, roles, stock, meetings)..."
            aria-label="Search tutorials"
            className="w-full pl-10 pr-10 py-2.5 text-sm bg-[#0F172A] text-[#E8E8ED] placeholder:text-[#94A3B8]/70 border border-[#C0C0C8]/15 rounded-xl focus:outline-none focus:border-[#00E5FF]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#94A3B8] hover:text-[#00E5FF] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter tutorials">
          {FILTER_OPTIONS.map((filter) => {
            const isActive = activeFilter === filter;
            return (
              <button
                key={filter}
                type="button"
                onClick={() => setActiveFilter(filter)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-[#00E5FF] text-[#020617] font-bold'
                    : 'bg-[#0F172A] text-[#94A3B8] border border-[#C0C0C8]/15 hover:border-[#00E5FF]/50 hover:text-[#E8E8ED]'
                }`}
              >
                {filter}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tutorial Cards Grid */}
      {filteredTutorials.length === 0 ? (
        <div className="mercury-card rounded-xl p-8 text-center space-y-3">
          <p className="text-sm font-medium text-[#E8E8ED]">
            No tutorials matched "{searchQuery}".
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setActiveFilter('All');
            }}
            className="px-4 py-2 text-xs font-bold rounded-lg mercury-outline-btn cursor-pointer"
          >
            Show All Tutorials
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
          {filteredTutorials.map((tutorial) => {
            const isOpen = expandedId === tutorial.id;
            return (
              <div
                key={tutorial.id}
                className={`rounded-xl bg-[#0F172A] border transition-colors ${
                  isOpen
                    ? 'border-[#00E5FF] md:col-span-2'
                    : 'border-[#C0C0C8]/15 hover:border-[#00E5FF]/50'
                }`}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setExpandedId(isOpen ? null : tutorial.id)}
                  className="w-full text-left p-5 flex items-start justify-between gap-4 cursor-pointer"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-[#020617] border border-[#C0C0C8]/15 flex items-center justify-center shrink-0 mt-0.5">
                      {tutorial.icon}
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-display text-base sm:text-lg font-bold text-[#E8E8ED]">
                        {tutorial.title}
                      </h2>
                      <p className="mt-1 text-xs sm:text-sm text-[#94A3B8] line-clamp-2 leading-relaxed">
                        {tutorial.description}
                      </p>
                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                        {tutorial.tags.map((tag) => (
                          <span
                            key={tag}
                            className="px-2 py-0.5 rounded bg-[#020617] border border-[#C0C0C8]/15 text-[11px] font-medium text-[#00E5FF]"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <span className="shrink-0 mt-1 p-1.5 rounded-lg bg-[#020617] border border-[#C0C0C8]/15 text-[#00E5FF]">
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </span>
                </button>

                {isOpen && (
                  <div className="px-5 pb-5 pt-3 border-t border-[#C0C0C8]/15">
                    <div className="text-xs font-semibold uppercase tracking-wider text-[#00E5FF] mb-3">
                      Step-by-Step Guide ({tutorial.steps.length} Simple Steps)
                    </div>
                    <ol className="space-y-2.5">
                      {tutorial.steps.map((step, idx) => (
                        <li
                          key={step}
                          className="flex items-start gap-3 p-3 rounded-lg bg-[#020617] border border-[#C0C0C8]/10"
                        >
                          <span className="w-6 h-6 rounded-md bg-[#2E5BFF]/20 border border-[#00E5FF]/40 text-[#00E5FF] font-mono-num text-xs font-bold flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <span className="text-xs sm:text-sm text-[#E8E8ED] leading-relaxed">
                            {step}
                          </span>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Bottom Back to Dashboard Button */}
      <div className="pt-4 border-t border-[#C0C0C8]/15 flex justify-start">
        <button
          type="button"
          onClick={onBackToDashboard}
          className="px-5 py-2.5 rounded-lg text-sm font-bold mercury-btn inline-flex items-center gap-2 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Dashboard</span>
        </button>
      </div>
    </div>
  );
};
