import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { isNativeApp } from '../lib/native';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled || isNativeApp()) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={
          compact
            ? 'inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 rounded-xl border border-white/12 bg-[#131519] text-sm font-medium text-[#F4F5F7] hover:bg-[#1A1D23] transition-colors whitespace-nowrap shrink-0 cursor-pointer'
            : 'inline-flex items-center justify-center gap-2 w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#C8F135] text-[#0A0B0D] text-sm font-semibold hover:bg-[#D4F755] transition-colors whitespace-nowrap shrink-0 cursor-pointer'
        }
      >
        <Download className="w-4 h-4 shrink-0" />
        Install App
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={
            compact
              ? 'inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 rounded-xl border border-white/12 bg-[#131519] text-sm font-medium text-[#F4F5F7] hover:bg-[#1A1D23] transition-colors whitespace-nowrap shrink-0 cursor-pointer'
              : 'inline-flex items-center justify-center gap-2 w-full min-h-[48px] px-5 py-3 rounded-xl border border-white/15 bg-[#131519] text-[#F4F5F7] text-sm font-semibold hover:bg-[#1A1D23] transition-colors whitespace-nowrap shrink-0 cursor-pointer'
          }
        >
          <Share className="w-4 h-4 shrink-0" />
          Add to iPhone
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-4">
            <div className="w-full max-w-sm rounded-3xl bg-[#131519] border border-white/12 p-6 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <h3 className="font-display text-2xl font-bold text-[#F4F5F7]">
                  Install on iPhone
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close"
                  className="min-h-[44px] min-w-[44px] -mr-2 -mt-2 flex items-center justify-center rounded-xl text-[#939AA8] hover:text-[#F4F5F7] hover:bg-white/5 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <ol className="space-y-3 text-sm text-[#C8CDD8] leading-relaxed">
                <li>
                  <span className="font-mono-num text-[#C8F135] mr-2">1.</span>
                  Open LiftTracker in <strong>Safari</strong> on your iPhone.
                </li>
                <li>
                  <span className="font-mono-num text-[#C8F135] mr-2">2.</span>
                  Tap the <strong>Share</strong> button in the bottom toolbar.
                </li>
                <li>
                  <span className="font-mono-num text-[#C8F135] mr-2">3.</span>
                  Scroll down and tap <strong>Add to Home Screen</strong>.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full min-h-[44px] rounded-xl bg-[#C8F135] text-[#0A0B0D] text-sm font-semibold hover:bg-[#D4F755] transition-colors cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
