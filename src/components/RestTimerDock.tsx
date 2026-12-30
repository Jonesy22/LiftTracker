import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Pause, Play, RotateCcw, Timer, X } from 'lucide-react';
import { formatDuration } from '../lib/sound';

const PRESETS = [30, 60, 90, 120, 180] as const;

interface RestTimerDockProps {
  remainingSeconds: number;
  totalSeconds: number;
  isRunning: boolean;
  isOpen: boolean;
  hasFinished: boolean;
  onToggleOpen: () => void;
  onStartPreset: (seconds: number) => void;
  onAdjust: (deltaSeconds: number) => void;
  onTogglePause: () => void;
  onReset: () => void;
  onDismiss: () => void;
}

export const RestTimerDock: React.FC<RestTimerDockProps> = ({
  remainingSeconds,
  totalSeconds,
  isRunning,
  isOpen,
  hasFinished,
  onToggleOpen,
  onStartPreset,
  onAdjust,
  onTogglePause,
  onReset,
  onDismiss,
}) => {
  const [expanded, setExpanded] = useState(false);

  if (!isOpen) return null;

  const progress =
    totalSeconds > 0
      ? Math.max(0, Math.min(1, remainingSeconds / totalSeconds))
      : 0;

  return (
    <div className="fixed bottom-20 lg:bottom-6 right-4 left-4 lg:left-auto lg:w-[340px] z-30">
      <div
        className={`rounded-2xl border transition-colors shadow-2xl shadow-black/60 overflow-hidden ${
          hasFinished
            ? 'bg-[#C8F135] border-[#C8F135] text-[#0A0B0D]'
            : 'bg-[#131519]/95 backdrop-blur-md border-white/15 text-[#F4F5F7]'
        }`}
      >
        {/* Top progress bar */}
        {!hasFinished && (
          <div className="h-1 w-full bg-white/10">
            <div
              className="h-full bg-[#C8F135] transition-all duration-300"
              style={{ width: `${progress * 100}%` }}
            />
          </div>
        )}

        <div className="flex items-center justify-between gap-2 px-3.5 py-2">
          <button
            type="button"
            onClick={() => {
              setExpanded((prev) => !prev);
              onToggleOpen();
            }}
            className="flex items-center gap-2.5 min-h-[40px] flex-1 text-left cursor-pointer"
          >
            <Timer className="w-4 h-4 shrink-0" />
            <span className="font-mono-num text-xl font-semibold tracking-tight">
              {hasFinished ? '00:00' : formatDuration(remainingSeconds)}
            </span>
            <span
              className={`text-xs font-medium ${
                hasFinished ? 'text-[#0A0B0D]/80' : 'text-[#939AA8]'
              }`}
            >
              {hasFinished ? 'Rest complete' : isRunning ? 'Resting' : 'Paused'}
            </span>
            {expanded ? (
              <ChevronDown className="w-4 h-4 ml-auto opacity-70" />
            ) : (
              <ChevronUp className="w-4 h-4 ml-auto opacity-70" />
            )}
          </button>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onTogglePause}
              aria-label={isRunning ? 'Pause timer' : 'Resume timer'}
              className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl transition-colors cursor-pointer ${
                hasFinished
                  ? 'hover:bg-black/10'
                  : 'hover:bg-white/10 text-[#F4F5F7]'
              }`}
            >
              {isRunning ? (
                <Pause className="w-4 h-4" />
              ) : (
                <Play className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss timer"
              className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl transition-colors cursor-pointer ${
                hasFinished
                  ? 'hover:bg-black/10'
                  : 'hover:bg-white/10 text-[#939AA8]'
              }`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {expanded && (
          <div
            className={`px-3.5 pb-3.5 pt-1 space-y-2.5 border-t ${
              hasFinished ? 'border-black/10' : 'border-white/10'
            }`}
          >
            <div className="grid grid-cols-5 gap-1.5">
              {PRESETS.map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => onStartPreset(sec)}
                  className={`min-h-[38px] rounded-lg text-xs font-mono-num font-medium transition-colors cursor-pointer ${
                    hasFinished
                      ? 'bg-black/10 hover:bg-black/20 text-[#0A0B0D]'
                      : totalSeconds === sec
                      ? 'bg-[#C8F135] text-[#0A0B0D]'
                      : 'bg-white/5 hover:bg-white/12 text-[#F4F5F7]'
                  }`}
                >
                  {sec}s
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onAdjust(-15)}
                className={`flex-1 min-h-[38px] rounded-lg text-xs font-mono-num font-medium transition-colors cursor-pointer ${
                  hasFinished
                    ? 'bg-black/10 hover:bg-black/20'
                    : 'bg-white/5 hover:bg-white/12'
                }`}
              >
                -15s
              </button>
              <button
                type="button"
                onClick={() => onAdjust(15)}
                className={`flex-1 min-h-[38px] rounded-lg text-xs font-mono-num font-medium transition-colors cursor-pointer ${
                  hasFinished
                    ? 'bg-black/10 hover:bg-black/20'
                    : 'bg-white/5 hover:bg-white/12'
                }`}
              >
                +15s
              </button>
              <button
                type="button"
                onClick={onReset}
                aria-label="Reset timer"
                className={`min-h-[38px] min-w-[44px] flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
                  hasFinished
                    ? 'bg-black/10 hover:bg-black/20'
                    : 'bg-white/5 hover:bg-white/12'
                }`}
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
