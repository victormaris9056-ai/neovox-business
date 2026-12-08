import React from 'react';
import { Menu, X } from 'lucide-react';

interface NavbarProps {
  onNavigateSection: (sectionId: string) => void;
  onOpenAuth: () => void;
  onEnterWorkspace: () => void;
  isAuthenticated: boolean;
  userEmail?: string | null;
}

export const Navbar: React.FC<NavbarProps> = ({
  onNavigateSection,
  onOpenAuth,
  onEnterWorkspace,
  isAuthenticated,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  const handleLink = (id: string) => {
    setMobileMenuOpen(false);
    onNavigateSection(id);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#020617] border-b border-[#C0C0C8]/15">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            handleLink('top');
          }}
          className="font-display text-lg font-extrabold tracking-tight text-[#E8E8ED] whitespace-nowrap shrink-0"
        >
          Neovox <span className="text-[#00E5FF]">Business</span>
        </a>

        {/* Zone 2: 3 concise single-line nav links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#94A3B8]">
          <button
            type="button"
            onClick={() => handleLink('features')}
            className="hover:text-[#00E5FF] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Features
          </button>
          <button
            type="button"
            onClick={() => handleLink('pricing')}
            className="hover:text-[#00E5FF] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Pricing
          </button>
          <button
            type="button"
            onClick={() => handleLink('footer-contact')}
            className="hover:text-[#00E5FF] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Contact
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={isAuthenticated ? onEnterWorkspace : onOpenAuth}
            className="hidden sm:inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-bold rounded-lg mercury-btn whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{isAuthenticated ? 'Open Dashboard' : 'Sign In'}</span>
            <span className="btn-arrow" aria-hidden="true">→</span>
          </button>
          <button
            type="button"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden p-2 text-[#E8E8ED] hover:text-[#00E5FF] rounded-lg border border-[#C0C0C8]/15 bg-[#0F172A]"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#C0C0C8]/15 bg-[#020617] px-4 py-4 space-y-3">
          <button
            type="button"
            onClick={() => handleLink('features')}
            className="block w-full text-left py-2 text-sm font-medium text-[#E8E8ED] hover:text-[#00E5FF]"
          >
            Features
          </button>
          <button
            type="button"
            onClick={() => handleLink('pricing')}
            className="block w-full text-left py-2 text-sm font-medium text-[#E8E8ED] hover:text-[#00E5FF]"
          >
            Pricing
          </button>
          <button
            type="button"
            onClick={() => handleLink('footer-contact')}
            className="block w-full text-left py-2 text-sm font-medium text-[#E8E8ED] hover:text-[#00E5FF]"
          >
            Contact
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              if (isAuthenticated) {
                onEnterWorkspace();
              } else {
                onOpenAuth();
              }
            }}
            className="w-full py-2.5 px-4 text-sm font-bold rounded-lg mercury-btn inline-flex items-center justify-center gap-1.5"
          >
            <span>{isAuthenticated ? 'Open Dashboard' : 'Sign In'}</span>
            <span className="btn-arrow" aria-hidden="true">→</span>
          </button>
        </div>
      )}
    </header>
  );
};
