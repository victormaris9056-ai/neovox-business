import React from 'react';

interface LuxuryIntroProps {
  onComplete: () => void;
}

export const LuxuryIntro: React.FC<LuxuryIntroProps> = ({ onComplete }) => {
  const [exiting, setExiting] = React.useState(false);
  const onCompleteRef = React.useRef(onComplete);
  const settledRef = React.useRef(false);

  onCompleteRef.current = onComplete;

  const dismiss = React.useCallback(() => {
    if (settledRef.current) return;
    settledRef.current = true;
    onCompleteRef.current();
  }, []);

  React.useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      const quickTimer = window.setTimeout(dismiss, 250);
      return () => window.clearTimeout(quickTimer);
    }

    const exitTimer = window.setTimeout(() => {
      setExiting(true);
    }, 1700);

    const doneTimer = window.setTimeout(() => {
      dismiss();
    }, 2000);

    const failsafeTimer = window.setTimeout(() => {
      dismiss();
    }, 2150);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
      window.clearTimeout(failsafeTimer);
    };
  }, [dismiss]);

  return (
    <div
      role="dialog"
      aria-label="Neovox Business Intro"
      className={`fixed inset-0 z-50 bg-[#020617] flex flex-col items-center justify-center px-6 select-none ${
        exiting ? 'animate-intro-exit pointer-events-none' : ''
      }`}
    >
      <div className="flex flex-col items-center text-center">
        {/* Clean Mercury "N" Logo on #0F172A card (No glow, no shadow) */}
        <div className="animate-intro-logo w-20 h-20 rounded-2xl bg-[#0F172A] border border-[#C0C0C8]/15 flex items-center justify-center">
          <svg
            viewBox="0 0 64 64"
            className="w-11 h-11"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M15 50V14H22.5L41.5 39.2V14H49V50H41.5L22.5 24.8V50H15Z"
              fill="#E8E8ED"
            />
          </svg>
        </div>

        <div className="animate-intro-brand mt-6 font-display text-2xl sm:text-3xl font-extrabold tracking-[0.2em] text-[#E8E8ED]">
          NEOVOX <span className="text-[#00E5FF]">BUSINESS</span>
        </div>

        <p className="animate-intro-tagline mt-2.5 text-sm font-medium text-[#94A3B8]">
          Run Your Business Faster
        </p>
      </div>

      <button
        type="button"
        onClick={dismiss}
        className="absolute bottom-8 right-6 px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-[#C0C0C8]/15 bg-[#0F172A] text-[#E8E8ED] hover:border-[#00E5FF] hover:text-[#00E5FF] cursor-pointer"
      >
        Skip Intro
      </button>
    </div>
  );
};
