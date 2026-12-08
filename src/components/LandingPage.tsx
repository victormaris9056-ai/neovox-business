import React from 'react';
import {
  Building2,
  CheckCircle2,
  ShieldCheck,
  Smartphone,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { PricingSection } from './PricingSection';
import { LegalContactModal, type LegalDialogType } from './LegalContactModals';
import { SALES_EMAIL, buildSalesMailtoUrl } from '../lib/emailLinks';
import type { PlanTier } from '../types';

interface LandingPageProps {
  onOpenDashboardPreview: (initialMode: 'smb' | 'enterprise') => void;
  onOpenAuth: () => void;
  onPlanActivated?: (plan: PlanTier) => void;
  userEmail?: string | null;
}

const UNSPLASH_IMAGES = {
  office:
    'https://images.unsplash.com/photo-1497366216548-37526070297c?w=800&q=80&auto=format&fit=crop',
  studio:
    'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=800&q=80&auto=format&fit=crop',
  venue:
    'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800&q=80&auto=format&fit=crop',
};

const MARQUEE_PHRASES = [
  'Worldwide',
  'Global Business',
  'Anywhere in the World',
  'Built for CEOs',
];

export const LandingPage: React.FC<LandingPageProps> = ({
  onOpenDashboardPreview,
  onOpenAuth,
  onPlanActivated,
  userEmail,
}) => {
  const [legalDialog, setLegalDialog] = React.useState<LegalDialogType>(null);

  return (
    <div id="top" className="bg-[#020617] text-[#E8E8ED]">
      {/* Hero Section */}
      <section className="pt-10 pb-14 sm:pt-16 sm:pb-20 border-b border-[#C0C0C8]/15 bg-[#020617]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-semibold text-[#00E5FF]">
                Business Manager for Companies Worldwide
              </p>
              <h1 className="mt-3 font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-[#E8E8ED] leading-[1.1] text-balance">
                Run Your Entire Business From One Dashboard — Anywhere in the World.
              </h1>
              <p className="mt-4 text-base sm:text-lg text-[#94A3B8] leading-relaxed max-w-xl">
                Track Sales, Staff, Customers, and Stock. Know what&apos;s happening in your business in 5 minutes, from your phone.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onOpenDashboardPreview('smb')}
                  className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-bold rounded-lg mercury-btn whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Open Business Dashboard
                  <span className="btn-arrow" aria-hidden="true">→</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="inline-flex items-center gap-2 px-5 py-3.5 text-sm font-semibold rounded-lg mercury-outline-btn whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Sign In with Email
                  <span className="btn-arrow" aria-hidden="true">→</span>
                </button>
              </div>

              <div className="mt-7 pt-5 border-t border-[#C0C0C8]/15 text-xs text-[#94A3B8]">
                <span className="font-semibold text-[#E8E8ED]">Trusted by businesses Worldwide</span>{' '}
                · Global · Anywhere in the World · Built for CEOs
              </div>
            </div>

            {/* Hero Visual Card with direct HTTPS Unsplash Office photo + #020617 image backdrop + Mercury border + flat Neon line */}
            <div className="lg:col-span-6">
              <div className="animate-float-light rounded-xl overflow-hidden mercury-card">
                <div className="w-full aspect-[8/5] mercury-image-backdrop overflow-hidden">
                  <img
                    src={UNSPLASH_IMAGES.office}
                    width={800}
                    height={500}
                    alt="Modern international corporate office workspace"
                    decoding="async"
                    className="w-full h-full object-cover block"
                  />
                </div>
                <div className="neon-line" aria-hidden="true" />
                <div className="p-4 sm:p-5 bg-[#0F172A] flex items-center justify-between gap-4">
                  <div>
                    <div className="text-xs font-semibold text-[#00E5FF]">
                      Worldwide Command Center
                    </div>
                    <div className="mt-0.5 text-sm font-bold text-[#E8E8ED]">
                      Today&apos;s Sales, Staff &amp; Branches in 8 Currencies
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenDashboardPreview('smb')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg mercury-btn whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Live Preview
                    <span className="btn-arrow" aria-hidden="true">→</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* 4-column metric strip directly below hero split */}
          <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-5 pt-7 border-t border-[#C0C0C8]/15">
            <div>
              <div className="font-mono-num text-xl sm:text-3xl font-bold text-[#E8E8ED]">8 Currencies</div>
              <p className="mt-1 text-xs sm:text-sm text-[#94A3B8]">USD $, GBP £, EUR €, NGN ₦, KES, GHS, ZAR, AED</p>
            </div>
            <div>
              <div className="font-mono-num text-xl sm:text-3xl font-bold text-[#E8E8ED]">10 Seconds</div>
              <p className="mt-1 text-xs sm:text-sm text-[#94A3B8]">To log a sale across Cash, Card, Transfer, PayPal, or Stripe</p>
            </div>
            <div>
              <div className="font-mono-num text-xl sm:text-3xl font-bold text-[#E8E8ED]">1–100 Branches</div>
              <p className="mt-1 text-xs sm:text-sm text-[#94A3B8]">Separate views for CEO, Branch Managers, and Staff</p>
            </div>
            <div>
              <div className="font-mono-num text-xl sm:text-3xl font-bold text-[#E8E8ED]">5 Minutes</div>
              <p className="mt-1 text-xs sm:text-sm text-[#94A3B8]">Daily summary and 3 tomorrow actions from AI Advisor</p>
            </div>
          </div>
        </div>
      </section>

      {/* Worldwide Moving Marquee with flat Cyan dot (no glow, no shadow) */}
      <div className="bg-[#020617] border-b border-[#C0C0C8]/15 py-3 overflow-hidden">
        <div className="animate-marquee-worldwide text-xs sm:text-sm font-semibold tracking-wider text-[#E8E8ED] uppercase">
          {[0, 1, 2, 3].map((repeatIdx) => (
            <div
              key={repeatIdx}
              aria-hidden={repeatIdx > 0}
              className="flex items-center shrink-0"
            >
              {MARQUEE_PHRASES.map((phrase) => (
                <span key={`${repeatIdx}-${phrase}`} className="inline-flex items-center whitespace-nowrap">
                  <span className="px-4">{phrase}</span>
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-[#00E5FF]"
                    aria-hidden="true"
                  />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Core Business Capabilities Section */}
      <section id="features" className="py-16 sm:py-20 bg-[#020617]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <p className="text-sm font-semibold text-[#00E5FF]">Built For Every Real-World Business</p>
            <h2 className="mt-2 font-display text-2xl sm:text-4xl font-bold tracking-tight text-[#E8E8ED] text-balance">
              Everything owners need every morning, without complexity
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#94A3B8]">
              Manage Sales, Customers, Owing &amp; Debts, Stamped PDF Receipts, AI Sales Summaries, and Meeting Notes — whether you operate one storefront or global branches.
            </p>
          </div>

          {/* Asymmetric Editorial Grid with direct HTTPS Unsplash images + Mercury border + flat Neon line */}
          <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 mercury-card mercury-card-hover rounded-xl overflow-hidden flex flex-col justify-between">
              <div className="p-6 sm:p-8 space-y-5">
                <div>
                  <span className="text-xs font-semibold text-[#00E5FF]">01 · Daily Sales, Staff &amp; Stock</span>
                  <h3 className="mt-2 font-display text-xl sm:text-2xl font-bold text-[#E8E8ED]">
                    See today&apos;s money, attendance, owing customers, and low stock at a glance
                  </h3>
                  <p className="mt-2 text-sm text-[#94A3B8] leading-relaxed">
                    Switch currencies instantly with live conversion. Record any sale in 10 seconds from your counter or mobile phone, track who arrived on time across timezones, and get alerted before best-selling stock runs out.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3 rounded-lg bg-[#020617] border border-[#C0C0C8]/15">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#00E5FF]">
                      <Zap className="w-3.5 h-3.5" />
                      10s Quick Sale
                    </div>
                    <p className="mt-1 text-xs text-[#94A3B8]">Cash, Card, Transfer, PayPal, Stripe</p>
                  </div>
                  <div className="p-3 rounded-lg bg-[#020617] border border-[#C0C0C8]/15">
                    <div className="text-xs font-semibold text-[#E8E8ED]">Staff Timezones</div>
                    <p className="mt-1 text-xs text-[#94A3B8]">Working, late &amp; absent status live</p>
                  </div>
                  <div className="p-3 rounded-lg bg-[#020617] border border-[#C0C0C8]/15">
                    <div className="text-xs font-semibold text-[#E8E8ED]">Stock Alerts</div>
                    <p className="mt-1 text-xs text-[#94A3B8]">Instant warnings before items run out</p>
                  </div>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => onOpenDashboardPreview('smb')}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg mercury-btn cursor-pointer"
                  >
                    Explore Small &amp; Medium Business Mode
                    <span className="btn-arrow" aria-hidden="true">→</span>
                  </button>
                </div>
              </div>

              <div>
                <div className="w-full aspect-[8/5] border-t border-[#C0C0C8]/15 mercury-image-backdrop overflow-hidden">
                  <img
                    src={UNSPLASH_IMAGES.studio}
                    width={800}
                    height={500}
                    alt="Modern business studio managing staff, stamped receipts, and daily sales"
                    decoding="async"
                    className="w-full h-full object-cover block"
                  />
                </div>
                <div className="neon-line" aria-hidden="true" />
              </div>
            </div>

            <div className="lg:col-span-5 flex flex-col gap-6">
              <div className="mercury-card mercury-card-hover rounded-xl overflow-hidden flex-1 flex flex-col justify-between">
                <div className="p-6">
                  <span className="text-xs font-semibold text-[#00E5FF]">02 · Debt Receipts, AI Summary &amp; Meetings</span>
                  <h3 className="mt-2 font-display text-xl font-bold text-[#E8E8ED]">
                    Stamped PDF owing receipts, daily AI summary &amp; meeting notes
                  </h3>
                  <p className="mt-2 text-sm text-[#94A3B8]">
                    Stop losing money to forgotten customer balances. Download stamped PDF owing receipts, share them on WhatsApp, summarize today&apos;s sales with AI, and turn meeting notes into clear actions.
                  </p>
                </div>
                <div>
                  <div className="w-full aspect-[8/5] border-t border-[#C0C0C8]/15 mercury-image-backdrop overflow-hidden">
                    <img
                      src={UNSPLASH_IMAGES.venue}
                      width={800}
                      height={500}
                      alt="Business operations team tracking daily sales and customer balances"
                      decoding="async"
                      className="w-full h-full object-cover block"
                    />
                  </div>
                  <div className="neon-line" aria-hidden="true" />
                </div>
              </div>

              <div className="mercury-card rounded-xl p-6">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#00E5FF]">
                  <Smartphone className="w-4 h-4" />
                  Fast on Every Phone &amp; Laptop
                </div>
                <p className="mt-2 text-sm text-[#94A3B8] leading-relaxed">
                  Built lightweight for mobile networks worldwide. Check branch totals, manage $3k / $10k / $100k+ spend approvals, and issue stamped PDF receipts anywhere.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Enterprise & Corporate Mode Section */}
      <section id="enterprise-mode" className="py-16 sm:py-20 bg-[#020617] border-t border-[#C0C0C8]/15 text-[#E8E8ED]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center">
              <p className="text-sm font-semibold text-[#00E5FF]">Enterprise &amp; Corporate Command</p>
              <h2 className="mt-2 font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-[#E8E8ED] text-balance">
                From 1 Shop to 100 Branches — One Dashboard for Your Whole Company.
              </h2>
              <p className="mt-4 text-sm sm:text-base text-[#94A3B8] leading-relaxed">
                Compare all your Worldwide branches in one executive view. Enforce tiered corporate approvals, restrict each manager to their assigned branch, run bulk operations, and download stamped CEO Weekly Reports in one click.
              </p>

              <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="p-4 rounded-lg mercury-card">
                  <div className="flex items-center gap-2 font-semibold text-[#E8E8ED]">
                    <Building2 className="w-4 h-4 text-[#00E5FF]" />
                    Branch Isolation &amp; Roles
                  </div>
                  <p className="mt-1 text-xs text-[#94A3B8]">
                    Managers see only their branch. Staff see only their tasks—never company money.
                  </p>
                </div>
                <div className="p-4 rounded-lg mercury-card">
                  <div className="flex items-center gap-2 font-semibold text-[#E8E8ED]">
                    <ShieldCheck className="w-4 h-4 text-[#00E5FF]" />
                    Tiered Spend Approvals
                  </div>
                  <p className="mt-1 text-xs text-[#94A3B8]">
                    Approval required above $3,000 · Manager above $10,000 · CEO / Board above $100,000+.
                  </p>
                </div>
                <div className="p-4 rounded-lg mercury-card">
                  <div className="flex items-center gap-2 font-semibold text-[#E8E8ED]">
                    <TrendingUp className="w-4 h-4 text-[#00E5FF]" />
                    Advanced Analytics &amp; P&amp;L
                  </div>
                  <p className="mt-1 text-xs text-[#94A3B8]">
                    Track department margins, channel mix, and multi-branch growth clearly.
                  </p>
                </div>
                <div className="p-4 rounded-lg mercury-card">
                  <div className="flex items-center gap-2 font-semibold text-[#E8E8ED]">
                    <CheckCircle2 className="w-4 h-4 text-[#00E5FF]" />
                    Stamped CEO Weekly PDF
                  </div>
                  <p className="mt-1 text-xs text-[#94A3B8]">
                    Priority AI compiles board-ready PDFs carrying your automatic round company stamp.
                  </p>
                </div>
              </div>

              <div className="mt-7">
                <button
                  type="button"
                  onClick={() => onOpenDashboardPreview('enterprise')}
                  className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-bold rounded-lg mercury-btn cursor-pointer"
                >
                  Open CEO Multi-Branch Dashboard
                  <span className="btn-arrow" aria-hidden="true">→</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 flex">
              <div className="w-full rounded-xl mercury-card p-6 flex flex-col justify-between gap-4">
                <div className="border-b border-[#C0C0C8]/15 pb-3">
                  <span className="text-xs font-semibold text-[#00E5FF]">Executive Branch Summary</span>
                  <h3 className="mt-1 font-display text-lg font-bold text-[#E8E8ED]">Global Branch Comparison</h3>
                </div>
                <div className="space-y-3 text-xs">
                  <div className="p-3 rounded-lg bg-[#020617] border border-[#C0C0C8]/15 flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-[#E8E8ED]">Branch 1 - Worldwide</div>
                      <div className="text-[#94A3B8]">Manager: Sarah Mitchell</div>
                    </div>
                    <span className="font-mono-num font-bold text-[#00E5FF]">+26%</span>
                  </div>
                  <div className="p-3 rounded-lg bg-[#020617] border border-[#C0C0C8]/15 flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-[#E8E8ED]">Branch 3 - Worldwide</div>
                      <div className="text-[#94A3B8]">Manager: Tariq Al-Mansoor</div>
                    </div>
                    <span className="font-mono-num font-bold text-[#00E5FF]">+15%</span>
                  </div>
                  <div className="p-3 rounded-lg bg-[#020617] border border-red-500/35 flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-[#E8E8ED]">Branch 2 - Worldwide</div>
                      <div className="text-[#94A3B8]">Manager: John Bennett</div>
                    </div>
                    <span className="font-mono-num font-bold text-red-400">-25%</span>
                  </div>
                  <div className="p-3 rounded-lg bg-[#020617] border border-[#C0C0C8]/15 flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-[#E8E8ED]">Branch 4 - Worldwide</div>
                      <div className="text-[#94A3B8]">Manager: Claire Morales</div>
                    </div>
                    <span className="font-mono-num font-bold text-[#00E5FF]">+8%</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <PricingSection onPlanActivated={onPlanActivated} userEmail={userEmail} />

      {/* Quiet Footer */}
      <footer id="footer-contact" className="bg-[#020617] border-t border-[#C0C0C8]/15 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <div className="font-display text-base font-extrabold text-[#E8E8ED]">
              Neovox <span className="text-[#00E5FF]">Business</span>
            </div>
            <p className="mt-1 text-xs text-[#94A3B8]">
              Trusted by businesses Worldwide · Global Business Management Anywhere in the World
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-[#94A3B8]">
            <button
              type="button"
              onClick={() => setLegalDialog('terms')}
              className="hover:text-[#00E5FF] cursor-pointer"
            >
              Terms
            </button>
            <button
              type="button"
              onClick={() => setLegalDialog('privacy')}
              className="hover:text-[#00E5FF] cursor-pointer"
            >
              Privacy
            </button>
            <button
              type="button"
              onClick={() => setLegalDialog('contact')}
              className="hover:text-[#00E5FF] cursor-pointer"
            >
              Contact
            </button>
            <a
              href={buildSalesMailtoUrl({ plan: 'enterprise' })}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#00E5FF] font-semibold hover:underline"
            >
              Email Us · {SALES_EMAIL}
            </a>
          </div>
        </div>
      </footer>

      <LegalContactModal activeDialog={legalDialog} onClose={() => setLegalDialog(null)} />
    </div>
  );
};
