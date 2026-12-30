import React from 'react';
import { LogOut } from 'lucide-react';
import type { UserProfile, WeightUnit } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  profile: UserProfile;
  onUpdateSettings: (
    patch: Partial<
      Pick<
        UserProfile,
        | 'weightUnit'
        | 'defaultRestSeconds'
        | 'autoStartRestTimer'
        | 'showWeightColumn'
      >
    >
  ) => Promise<void>;
  onSignOut: () => Promise<void>;
}

const REST_PRESETS = [30, 60, 90, 120, 180] as const;

export const SettingsView: React.FC<SettingsViewProps> = ({
  profile,
  onUpdateSettings,
  onSignOut,
}) => {
  const handleUnit = (unit: WeightUnit) => {
    if (unit !== profile.weightUnit) {
      void onUpdateSettings({ weightUnit: unit });
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="font-display text-4xl font-bold tracking-tight leading-none text-[#F4F5F7]">
          Settings
        </h1>
        <p className="text-sm text-[#939AA8] mt-1.5">
          Preferences sync automatically across all your signed-in devices.
        </p>
      </div>

      {/* Preferences */}
      <section className="rounded-2xl bg-[#131519] border border-white/8 divide-y divide-white/8">
        {/* Weight unit */}
        <div className="p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-[#F4F5F7]">Weight unit</h2>
            <p className="text-xs text-[#939AA8] mt-0.5">
              Used for logging, volume totals, and charts.
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0A0B0D] border border-white/8">
            {(['lbs', 'kg'] as const).map((unit) => (
              <button
                key={unit}
                type="button"
                onClick={() => handleUnit(unit)}
                className={`min-h-[38px] px-4 rounded-lg text-xs font-mono-num font-semibold uppercase transition-colors cursor-pointer ${
                  profile.weightUnit === unit
                    ? 'bg-[#C8F135] text-[#0A0B0D]'
                    : 'text-[#939AA8] hover:text-[#F4F5F7]'
                }`}
              >
                {unit}
              </button>
            ))}
          </div>
        </div>

        {/* Default rest duration */}
        <div className="p-5 space-y-3">
          <div>
            <h2 className="text-sm font-semibold text-[#F4F5F7]">
              Default rest timer
            </h2>
            <p className="text-xs text-[#939AA8] mt-0.5">
              Applied to newly added exercises in a workout.
            </p>
          </div>
          <div className="grid grid-cols-5 gap-2">
            {REST_PRESETS.map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => void onUpdateSettings({ defaultRestSeconds: sec })}
                className={`min-h-[42px] rounded-xl text-xs font-mono-num font-semibold transition-colors cursor-pointer ${
                  profile.defaultRestSeconds === sec
                    ? 'bg-[#C8F135] text-[#0A0B0D]'
                    : 'bg-[#0A0B0D] border border-white/10 text-[#F4F5F7] hover:bg-white/6'
                }`}
              >
                {sec}s
              </button>
            ))}
          </div>
        </div>

        {/* Auto-start timer */}
        <div className="p-5 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-[#F4F5F7]">
              Auto-start rest timer
            </h2>
            <p className="text-xs text-[#939AA8] mt-0.5">
              Starts counting down as soon as you check off a set.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={profile.autoStartRestTimer}
            onClick={() =>
              void onUpdateSettings({
                autoStartRestTimer: !profile.autoStartRestTimer,
              })
            }
            className={`w-12 h-7 rounded-full transition-colors p-0.5 shrink-0 cursor-pointer ${
              profile.autoStartRestTimer ? 'bg-[#C8F135]' : 'bg-white/15'
            }`}
          >
            <span
              className={`block w-6 h-6 rounded-full bg-[#0A0B0D] transition-transform ${
                profile.autoStartRestTimer ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Show weight column */}
        <div className="p-5 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-[#F4F5F7]">
              Show weight column by default
            </h2>
            <p className="text-xs text-[#939AA8] mt-0.5">
              Turn off for minimal reps-only logging. You can also toggle mid-workout.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={profile.showWeightColumn}
            onClick={() =>
              void onUpdateSettings({
                showWeightColumn: !profile.showWeightColumn,
              })
            }
            className={`w-12 h-7 rounded-full transition-colors p-0.5 shrink-0 cursor-pointer ${
              profile.showWeightColumn ? 'bg-[#C8F135]' : 'bg-white/15'
            }`}
          >
            <span
              className={`block w-6 h-6 rounded-full bg-[#0A0B0D] transition-transform ${
                profile.showWeightColumn ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </section>

      {/* Install section */}
      <section className="rounded-2xl bg-[#131519] border border-white/8 p-5 space-y-3">
        <div>
          <h2 className="text-sm font-semibold text-[#F4F5F7]">
            Install LiftTracker
          </h2>
          <p className="text-xs text-[#939AA8] mt-0.5 leading-relaxed">
            On iPhone, open this link in Safari, tap Share, then select Add to
            Home Screen to launch full-screen like a native app.
          </p>
        </div>
        <PWAInstallButton />
      </section>

      {/* Account */}
      <section className="rounded-2xl bg-[#131519] border border-white/8 p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[#F4F5F7] truncate">
            {profile.displayName || 'Signed in'}
          </p>
          <p className="text-xs text-[#939AA8] truncate">{profile.email}</p>
        </div>
        <button
          type="button"
          onClick={() => void onSignOut()}
          className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl border border-white/12 text-sm font-medium text-[#F4F5F7] hover:bg-white/6 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          Sign out
        </button>
      </section>
    </div>
  );
};
