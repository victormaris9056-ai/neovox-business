import React from 'react';
import { Mail, X } from 'lucide-react';
import {
  SALES_EMAIL,
  buildGmailComposeUrl,
  buildSalesMailtoUrl,
} from '../lib/emailLinks';

export type LegalDialogType = 'terms' | 'privacy' | 'contact' | null;

interface LegalContactModalProps {
  activeDialog: LegalDialogType;
  onClose: () => void;
}

export const LegalContactModal: React.FC<LegalContactModalProps> = ({ activeDialog, onClose }) => {
  if (!activeDialog) return null;

  const defaultMailto = buildSalesMailtoUrl({ plan: 'enterprise' });
  const defaultGmailUrl = buildGmailComposeUrl({ plan: 'enterprise' });

  return (
    <div className="fixed inset-0 z-50 bg-[#020617]/85 flex items-center justify-center p-4">
      <div className="mercury-card rounded-xl max-w-lg w-full p-6 sm:p-7 relative max-h-[85vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-4 right-4 p-2 text-[#94A3B8] hover:text-[#00E5FF] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {activeDialog === 'terms' && (
          <div className="space-y-3 text-sm text-[#94A3B8]">
            <h3 className="font-display text-xl font-bold text-[#E8E8ED]">Terms of Service</h3>
            <p>
              Neovox Business provides cloud business management software for small businesses and multi-branch companies worldwide.
            </p>
            <p>
              Every paid subscription starts with a 7-day trial where applicable. Account owners retain full ownership of all sales, customer, staff, and inventory records stored in their workspace.
            </p>
            <p>
              Branch Manager and Staff roles are strictly scoped by workspace permissions configured by the company owner. Support inquiries can be sent to {SALES_EMAIL}.
            </p>
          </div>
        )}

        {activeDialog === 'privacy' && (
          <div className="space-y-3 text-sm text-[#94A3B8]">
            <h3 className="font-display text-xl font-bold text-[#E8E8ED]">Privacy Policy</h3>
            <p>
              We respect the privacy of your business, staff, and customers Worldwide, anywhere in the world.
            </p>
            <p>
              Authentication is secured through verified user accounts. Customer contact details, sales totals, and branch records are isolated per company workspace and are never shared with or sold to third parties.
            </p>
            <p>
              To request data export or deletion, email {SALES_EMAIL}.
            </p>
          </div>
        )}

        {activeDialog === 'contact' && (
          <div className="space-y-4 text-sm text-[#94A3B8]">
            <h3 className="font-display text-xl font-bold text-[#E8E8ED]">Contact Neovox Business</h3>
            <p>
              Our global support and corporate onboarding team assists companies Worldwide, anywhere in the world.
            </p>
            <div className="p-4 bg-[#020617] border border-[#C0C0C8]/15 rounded-lg space-y-3">
              <div>
                <div className="text-xs font-medium text-[#94A3B8]">Official Email</div>
                <a
                  href={defaultMailto}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-base font-semibold text-[#00E5FF] hover:underline"
                >
                  {SALES_EMAIL}
                </a>
              </div>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <a
                  href={defaultMailto}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 py-2.5 px-4 rounded-lg text-xs font-bold mercury-btn inline-flex items-center justify-center gap-2"
                >
                  <Mail className="w-4 h-4 shrink-0" />
                  <span>Email Us</span>
                  <span className="btn-arrow" aria-hidden="true">→</span>
                </a>
                <a
                  href={defaultGmailUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2.5 px-4 rounded-lg text-xs font-semibold mercury-outline-btn inline-flex items-center justify-center gap-2"
                >
                  <span>Open in Gmail Web</span>
                </a>
              </div>
            </div>
            <p className="text-xs text-[#94A3B8]">
              Trusted by businesses Worldwide · Payments supported via Stripe and Paystack.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
