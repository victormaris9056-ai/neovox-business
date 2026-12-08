import React from 'react';
import { Check, CreditCard, Globe, Mail, X, CheckCircle2 } from 'lucide-react';
import type { PlanTier } from '../types';
import {
  SALES_EMAIL,
  buildGmailComposeUrl,
  buildSalesMailtoUrl,
  triggerMailtoLink,
} from '../lib/emailLinks';

interface PricingPlan {
  id: PlanTier;
  name: string;
  audience: string;
  priceUsd: number;
  limits: string;
  features: string[];
  ctaLabel: 'Start 7-Day Free Trial' | 'Contact Sales' | 'Talk to Us';
  subtext: string;
  trialEligible: boolean;
  paymentUrl: string;
  featured?: boolean;
}

const PLANS: PricingPlan[] = [
  {
    id: 'starter',
    name: 'Starter',
    audience: 'Small businesses, 1 user',
    priceUsd: 7,
    limits: '1 user · 1 shop or branch',
    features: [
      '10-second sale recording',
      '8 worldwide currencies',
      'Daily sales & cash tracking',
      'Low stock alerts',
    ],
    ctaLabel: 'Start 7-Day Free Trial',
    subtext: '7 days free trial, then $7/month. Cancel anytime',
    trialEligible: true,
    paymentUrl: 'https://flutterwave.com/pay/kqgu737ucwmc',
  },
  {
    id: 'growth',
    name: 'Growth',
    audience: 'Growing businesses, 5 users',
    priceUsd: 39,
    limits: '5 users · Up to 3 branches',
    features: [
      'Weekly & monthly sales graphs',
      'Customer debt & payment reminders',
      'Staff attendance & task tracking',
      'AI Business Advisor (daily actions)',
    ],
    ctaLabel: 'Start 7-Day Free Trial',
    subtext: '7 days free trial, then $39/month. Cancel anytime',
    trialEligible: true,
    paymentUrl: 'https://flutterwave.com/pay/nzlqbfenwyxu',
    featured: true,
  },
  {
    id: 'business',
    name: 'Business',
    audience: 'Established businesses, 15 users',
    priceUsd: 99,
    limits: '15 users · Multi-branch control',
    features: [
      'Branch manager access permissions',
      'Staff task-only view',
      'Multi-currency consolidation',
      'Priority email & executive support templates',
    ],
    ctaLabel: 'Start 7-Day Free Trial',
    subtext: '7 days free trial, then $99/month. Cancel anytime',
    trialEligible: true,
    paymentUrl: 'https://flutterwave.com/pay/rhhwzokylazu',
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    audience: 'For large companies, unlimited users, dedicated support',
    priceUsd: 299,
    limits: 'Unlimited users · Dedicated support',
    features: [
      'CEO multi-branch command dashboard',
      '1-Page CEO Weekly PDF Report',
      'Tiered spend approvals ($3k / $10k / $100k+)',
      'Dedicated onboarding & account team',
    ],
    ctaLabel: 'Contact Sales',
    subtext: 'Custom setup. Talk to our team',
    trialEligible: false,
    paymentUrl: 'https://flutterwave.com/pay/jiozxqgw1ncv',
  },
  {
    id: 'corporate',
    name: 'Corporate',
    audience: 'For large corporations, institutions & enterprises, custom AI + priority support',
    priceUsd: 499,
    limits: 'Unlimited users · Custom AI & priority support',
    features: [
      'Custom AI workflows & executive reporting',
      'Built for global corporations & institutions',
      'Role-based multi-department controls',
      'Priority 24/7 SLA support',
    ],
    ctaLabel: 'Talk to Us',
    subtext: 'Custom setup. Talk to our team',
    trialEligible: false,
    paymentUrl: 'https://flutterwave.com/pay/c6ivl09e7gmr',
  },
];

interface PricingSectionProps {
  onPlanActivated?: (plan: PlanTier) => void;
  userEmail?: string | null;
}

export const PricingSection: React.FC<PricingSectionProps> = ({
  onPlanActivated,
  userEmail,
}) => {
  const [trialModalPlan, setTrialModalPlan] = React.useState<PricingPlan | null>(null);
  const [contactModalPlan, setContactModalPlan] = React.useState<PricingPlan | null>(null);

  const [paymentProvider, setPaymentProvider] = React.useState<'stripe' | 'paystack'>('stripe');
  const [checkoutEmail, setCheckoutEmail] = React.useState(userEmail || '');
  const [submitting, setSubmitting] = React.useState(false);
  const [resultMessage, setResultMessage] = React.useState('');
  const [errorMessage, setErrorMessage] = React.useState('');

  const [contactCompany, setContactCompany] = React.useState('');
  const [contactEmail, setContactEmail] = React.useState(userEmail || '');
  const [contactPhone, setContactPhone] = React.useState('');
  const [contactBranches, setContactBranches] = React.useState('10');
  const [submittedMailto, setSubmittedMailto] = React.useState('');
  const [submittedGmailUrl, setSubmittedGmailUrl] = React.useState('');

  React.useEffect(() => {
    if (userEmail) {
      setCheckoutEmail(userEmail);
      setContactEmail(userEmail);
    }
  }, [userEmail]);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trialModalPlan || !trialModalPlan.trialEligible) return;
    setSubmitting(true);
    setErrorMessage('');
    setResultMessage('');
    try {
      const res = await fetch('/api/payments/initiate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          plan: trialModalPlan.id,
          provider: paymentProvider,
          email: checkoutEmail.trim(),
          currency: paymentProvider === 'paystack' ? 'NGN' : 'USD',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not start trial.');
      setResultMessage(data.message);
      onPlanActivated?.(trialModalPlan.id);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to process trial activation.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactModalPlan) return;
    setSubmitting(true);
    setErrorMessage('');
    setResultMessage('');

    const mailParams = {
      plan: contactModalPlan.id,
      companyName: contactCompany.trim(),
      workEmail: contactEmail.trim(),
      phoneNumber: contactPhone.trim(),
      branchesCount: contactBranches,
      message: `Please contact us regarding the ${contactModalPlan.name} plan ($${contactModalPlan.priceUsd}/month).`,
    };
    const mailtoUrl = buildSalesMailtoUrl(mailParams);
    const gmailUrl = buildGmailComposeUrl(mailParams);
    setSubmittedMailto(mailtoUrl);
    setSubmittedGmailUrl(gmailUrl);

    // Trigger synchronously inside the submit gesture so the iframe/browser allows launching the email client
    triggerMailtoLink(mailtoUrl);

    try {
      await fetch('/api/demo-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName: contactCompany.trim(),
          workEmail: contactEmail.trim(),
          country: contactPhone.trim() ? `Phone: ${contactPhone.trim()}` : 'Worldwide',
          branchesCount: contactBranches,
          plan: contactModalPlan.id,
          timezone: 'UTC',
        }),
      });
    } catch {
      // Email draft has already been triggered for the user; proceed with confirmation state
    } finally {
      setResultMessage('Thank you! Our team will contact you within 24 hours.');
      setSubmitting(false);
    }
  };

  return (
    <section id="pricing" className="py-20 sm:py-24 bg-[#020617] border-t border-[#C0C0C8]/15">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-[#00E5FF]">International Pricing (USD)</p>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#E8E8ED] text-balance">
            Simple pricing from 1 user to global organizations
          </h2>
          <p className="mt-3 text-base text-[#94A3B8]">
            Pay Worldwide with Stripe or Paystack. Every plan includes encrypted cloud backup and mobile access.
          </p>
        </div>

        {/* Responsive Grid: 3 on top (lg:col-span-2), 2 below (lg:col-span-3), stacked on mobile */}
        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-5">
          {PLANS.map((plan, index) => {
            const spanClass = index < 3 ? 'lg:col-span-2' : 'lg:col-span-3';
            return (
              <div
                key={plan.id}
                className={`${spanClass} flex flex-col justify-between rounded-xl p-6 bg-[#0F172A] transition-colors ${
                  plan.featured
                    ? 'border border-[#00E5FF]'
                    : 'border border-[#C0C0C8]/15 hover:border-[#00E5FF]/50'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-lg font-bold text-[#E8E8ED]">{plan.name}</h3>
                    {plan.featured && (
                      <span className="px-2.5 py-0.5 rounded-md border border-[#00E5FF]/50 bg-[#2E5BFF]/15 text-[11px] font-bold text-[#00E5FF] whitespace-nowrap">
                        Most Popular
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-sm text-[#94A3B8] leading-snug">{plan.audience}</p>

                  <div className="mt-5 flex items-baseline gap-1.5">
                    <span className="font-mono-num text-3xl sm:text-4xl font-extrabold tracking-tight text-[#E8E8ED]">
                      ${plan.priceUsd}
                    </span>
                    <span className="text-sm font-medium text-[#94A3B8]">/month</span>
                  </div>

                  <p className="mt-2.5 text-xs font-semibold text-[#E8E8ED] pb-4 border-b border-[#C0C0C8]/15">
                    {plan.limits}
                  </p>

                  <ul className="mt-4 space-y-2.5 text-xs text-[#94A3B8]">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <Check className="w-4 h-4 text-[#00E5FF] shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6">
                  <a
                    href={plan.paymentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => onPlanActivated?.(plan.id)}
                    className="w-full py-2.5 px-4 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 mercury-btn whitespace-nowrap cursor-pointer"
                  >
                    <span>{plan.ctaLabel}</span>
                    <span className="btn-arrow" aria-hidden="true">→</span>
                  </a>
                  <p className="mt-2.5 text-center text-[11px] text-[#94A3B8] leading-snug">
                    {plan.subtext}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-8 pt-6 border-t border-[#C0C0C8]/15 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-xs text-[#94A3B8]">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#E8E8ED]">
              <CreditCard className="w-4 h-4 text-[#00E5FF]" />
              Stripe for International Cards
            </span>
            <span aria-hidden="true" className="text-[#94A3B8]/50">·</span>
            <span className="inline-flex items-center gap-1.5 font-medium text-[#E8E8ED]">
              <Globe className="w-4 h-4 text-[#00E5FF]" />
              Paystack Worldwide &amp; Local Currencies (NGN, KES, GHS, ZAR)
            </span>
          </div>
          <span>
            Enterprise &amp; Corporate inquiries:{' '}
            <a
              href={buildSalesMailtoUrl({ plan: 'enterprise' })}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#00E5FF] font-semibold hover:underline"
            >
              {SALES_EMAIL}
            </a>
          </span>
        </div>
      </div>

      {/* Trial Payment Modal (Starter, Growth, Business only) */}
      {trialModalPlan && (
        <div className="fixed inset-0 z-50 bg-[#020617]/85 flex items-center justify-center p-4">
          <div className="mercury-card rounded-xl max-w-md w-full p-6 relative">
            <button
              type="button"
              onClick={() => setTrialModalPlan(null)}
              aria-label="Close trial modal"
              className="absolute top-4 right-4 p-2 text-[#94A3B8] hover:text-[#00E5FF] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-display text-xl font-bold text-[#E8E8ED]">
              Start 7-Day Free Trial — {trialModalPlan.name}
            </h3>
            <p className="mt-1 text-sm text-[#94A3B8]">
              {trialModalPlan.subtext}
            </p>

            {resultMessage ? (
              <div className="mt-5 p-4 rounded-lg bg-[#2E5BFF]/10 border border-[#00E5FF]/40 text-sm text-[#E8E8ED] space-y-2">
                <div className="flex items-center gap-2 font-semibold text-[#00E5FF]">
                  <CheckCircle2 className="w-5 h-5" />
                  Trial Activated
                </div>
                <p className="text-[#94A3B8]">{resultMessage}</p>
                <button
                  type="button"
                  onClick={() => setTrialModalPlan(null)}
                  className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg mercury-btn cursor-pointer"
                >
                  Done
                  <span className="btn-arrow" aria-hidden="true">→</span>
                </button>
              </div>
            ) : (
              <form onSubmit={handleCheckout} className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#94A3B8] mb-2">
                    Select Payment Method
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPaymentProvider('stripe')}
                      className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                        paymentProvider === 'stripe'
                          ? 'border-[#00E5FF] bg-[#2E5BFF]/15 text-[#E8E8ED]'
                          : 'border-[#C0C0C8]/15 bg-[#020617] text-[#94A3B8] hover:border-[#00E5FF]/45'
                      }`}
                    >
                      <div className="text-xs font-bold text-[#00E5FF]">Stripe</div>
                      <div className="text-[11px] text-[#94A3B8] mt-0.5">International Cards</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentProvider('paystack')}
                      className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                        paymentProvider === 'paystack'
                          ? 'border-[#00E5FF] bg-[#2E5BFF]/15 text-[#E8E8ED]'
                          : 'border-[#C0C0C8]/15 bg-[#020617] text-[#94A3B8] hover:border-[#00E5FF]/45'
                      }`}
                    >
                      <div className="text-xs font-bold text-[#00E5FF]">Paystack</div>
                      <div className="text-[11px] text-[#94A3B8] mt-0.5">Worldwide Cards &amp; Bank</div>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#94A3B8] mb-1">
                    Billing Email
                  </label>
                  <input
                    type="email"
                    required
                    value={checkoutEmail}
                    onChange={(e) => setCheckoutEmail(e.target.value)}
                    placeholder="finance@company.com"
                    className="w-full px-3 py-2 text-sm bg-[#020617] text-[#E8E8ED] border border-[#C0C0C8]/15 rounded-lg focus:outline-none focus:border-[#00E5FF]"
                  />
                </div>

                {errorMessage && (
                  <p className="text-xs text-red-200 bg-red-950/60 border border-red-500/40 rounded-lg p-2.5">
                    {errorMessage}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 px-4 text-sm font-bold rounded-lg mercury-btn inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>
                    {submitting
                      ? 'Connecting...'
                      : `Start 7-Day Free Trial via ${paymentProvider === 'stripe' ? 'Stripe' : 'Paystack'}`}
                  </span>
                  <span className="btn-arrow" aria-hidden="true">→</span>
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Email & Contact Form Modal (Enterprise & Corporate — No free trial, no checkout) */}
      {contactModalPlan && (
        <div className="fixed inset-0 z-50 bg-[#020617]/85 flex items-center justify-center p-4">
          <div className="mercury-card rounded-xl max-w-md w-full p-6 relative">
            <button
              type="button"
              onClick={() => setContactModalPlan(null)}
              aria-label="Close contact modal"
              className="absolute top-4 right-4 p-2 text-[#94A3B8] hover:text-[#00E5FF] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-display text-xl font-bold text-[#E8E8ED]">
              {contactModalPlan.ctaLabel} — {contactModalPlan.name}
            </h3>
            <p className="mt-1 text-sm text-[#94A3B8]">
              Custom setup. Talk to our team · {contactModalPlan.audience}
            </p>

            {/* Direct Email Sales Team Action */}
            <div className="mt-4 space-y-2">
              <a
                href={buildSalesMailtoUrl({ plan: contactModalPlan.id })}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 px-4 rounded-lg border border-[#00E5FF]/50 bg-[#2E5BFF]/10 text-xs font-bold text-[#00E5FF] hover:bg-[#2E5BFF]/20 inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Mail className="w-4 h-4 shrink-0" />
                <span>Email Sales Team</span>
              </a>
              <div className="text-center">
                <a
                  href={buildGmailComposeUrl({ plan: contactModalPlan.id })}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] text-[#94A3B8] hover:text-[#00E5FF] underline"
                >
                  Open in Gmail Web ({SALES_EMAIL})
                </a>
              </div>
            </div>

            {resultMessage ? (
              <div className="mt-5 p-4 rounded-lg bg-[#2E5BFF]/10 border border-[#00E5FF]/40 text-sm text-[#E8E8ED] space-y-3">
                <div className="flex items-center gap-2 font-semibold text-[#00E5FF]">
                  <CheckCircle2 className="w-5 h-5" />
                  Inquiry Sent
                </div>
                <p className="text-[#E8E8ED]">{resultMessage}</p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {submittedMailto && (
                    <a
                      href={submittedMailto}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg border border-[#00E5FF]/50 text-[#00E5FF] hover:bg-[#2E5BFF]/15"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      <span>Open Email App</span>
                    </a>
                  )}
                  {submittedGmailUrl && (
                    <a
                      href={submittedGmailUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-[#C0C0C8]/20 text-[#E8E8ED] hover:border-[#00E5FF]/50"
                    >
                      <span>Open in Gmail Web</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setContactModalPlan(null)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg mercury-btn cursor-pointer"
                  >
                    Close
                    <span className="btn-arrow" aria-hidden="true">→</span>
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleContactSubmit} className="mt-5 pt-4 border-t border-[#C0C0C8]/15 space-y-3.5">
                <p className="text-xs font-medium text-[#94A3B8]">
                  Or complete the form below and our corporate onboarding team will email you:
                </p>
                <div>
                  <label className="block text-xs font-medium text-[#94A3B8] mb-1">
                    Company Name
                  </label>
                  <input
                    type="text"
                    required
                    value={contactCompany}
                    onChange={(e) => setContactCompany(e.target.value)}
                    placeholder="Apex Global Holdings"
                    className="w-full px-3 py-2 text-sm bg-[#020617] text-[#E8E8ED] border border-[#C0C0C8]/15 rounded-lg focus:outline-none focus:border-[#00E5FF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#94A3B8] mb-1">Work Email</label>
                  <input
                    type="email"
                    required
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="director@organization.com"
                    className="w-full px-3 py-2 text-sm bg-[#020617] text-[#E8E8ED] border border-[#C0C0C8]/15 rounded-lg focus:outline-none focus:border-[#00E5FF]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#94A3B8] mb-1">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      placeholder="+1 555 010 2000"
                      className="w-full px-3 py-2 text-sm bg-[#020617] text-[#E8E8ED] border border-[#C0C0C8]/15 rounded-lg focus:outline-none focus:border-[#00E5FF]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#94A3B8] mb-1">
                      Branches / Sites
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={1000}
                      value={contactBranches}
                      onChange={(e) => setContactBranches(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-[#020617] text-[#E8E8ED] border border-[#C0C0C8]/15 rounded-lg focus:outline-none focus:border-[#00E5FF]"
                    />
                  </div>
                </div>

                {errorMessage && (
                  <p className="text-xs text-red-200 bg-red-950/60 border border-red-500/40 rounded-lg p-2.5">
                    {errorMessage}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 px-4 text-sm font-bold rounded-lg mercury-btn inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>{submitting ? 'Sending...' : 'Contact Sales'}</span>
                  <span className="btn-arrow" aria-hidden="true">→</span>
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
