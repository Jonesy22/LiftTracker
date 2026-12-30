import React, { useState } from 'react';
import { ArrowRight, Dumbbell } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

interface SignInViewProps {
  onSignIn: () => Promise<void>;
  errorMessage: string | null;
}

export const SignInView: React.FC<SignInViewProps> = ({
  onSignIn,
  errorMessage,
}) => {
  const [signingIn, setSigningIn] = useState(false);

  const handleClick = async () => {
    setSigningIn(true);
    try {
      await onSignIn();
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0B0D] text-[#F4F5F7] grid lg:grid-cols-12">
      {/* Left: Brand & Sign-In */}
      <div className="lg:col-span-5 flex flex-col justify-between p-6 sm:p-10 lg:p-14 min-h-screen lg:min-h-0">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl overflow-hidden bg-[#131519] shrink-0">
              <img
                src="/src/assets/images/lifttracker_icon_1798590626090.jpg"
                alt="LiftTracker logo"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <span className="font-display text-2xl font-bold tracking-tight text-[#F4F5F7] whitespace-nowrap">
              LiftTracker
            </span>
          </div>
          <div className="lg:hidden">
            <PWAInstallButton compact />
          </div>
        </div>

        <div className="my-12 lg:my-0 space-y-6 max-w-md">
          <h1 className="font-display text-5xl sm:text-6xl font-bold leading-[0.98] tracking-tight text-balance">
            Log every set. Skip the clutter.
          </h1>
          <p className="text-base text-[#939AA8] leading-relaxed">
            Build unlimited named workouts, pull from 800+ gym exercises, log
            sets and reps in seconds, and sync your history across your PC and
            iPhone.
          </p>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#939AA8]">
            <span>Unlimited routines</span>
            <span aria-hidden="true">·</span>
            <span>800+ exercises</span>
            <span aria-hidden="true">·</span>
            <span>Built-in rest timer</span>
            <span aria-hidden="true">·</span>
            <span>Cloud sync</span>
          </div>

          {errorMessage && (
            <p className="text-sm text-rose-400 bg-rose-500/10 border border-rose-500/25 rounded-xl px-4 py-3">
              {errorMessage}
            </p>
          )}

          <div className="space-y-3 pt-2">
            <button
              type="button"
              disabled={signingIn}
              onClick={() => void handleClick()}
              className="w-full min-h-[52px] px-6 py-3.5 rounded-xl bg-[#C8F135] text-[#0A0B0D] text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#D4F755] active:scale-[0.99] transition disabled:opacity-60 cursor-pointer"
            >
              {signingIn ? (
                'Connecting...'
              ) : (
                <>
                  Continue with Google
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
            <div className="hidden lg:block">
              <PWAInstallButton />
            </div>
          </div>
        </div>

        <p className="text-xs text-[#6B7280]">
          Sign in to sync routines and training logs across devices.
        </p>
      </div>

      {/* Right: Atmospheric Gym Visual */}
      <div className="hidden lg:block lg:col-span-7 relative overflow-hidden bg-[#131519]">
        <img
          src="/src/assets/images/gym_hero_dark_1798590633184.jpg"
          alt="Olympic barbell loaded with matte black cast-iron weight plates"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0A0B0D] via-[#0A0B0D]/30 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0A0B0D]/80 via-transparent to-[#0A0B0D]/20" />
        <div className="absolute bottom-10 right-10 max-w-sm text-right space-y-1.5">
          <p className="inline-flex items-center gap-2 text-xs font-medium text-[#C8F135]">
            <Dumbbell className="w-3.5 h-3.5" />
            Ready for the gym floor
          </p>
          <p className="font-display text-3xl font-bold text-[#F4F5F7] tracking-tight">
            Sets, reps, weight, rest — all in one thumb zone.
          </p>
        </div>
      </div>
    </div>
  );
};
