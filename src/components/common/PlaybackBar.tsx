import { useEffect } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
} from 'lucide-react';

interface PlaybackBarProps {
  stepIndex: number;
  totalSteps: number;
  isPlaying: boolean;
  speedMs: number;
  /** Pure setter for the current step index (must NOT pause playback). */
  onStepChange: (nextIndex: number) => void;
  /** Pure setter for play/pause state. */
  onPlayingChange: (playing: boolean) => void;
  onReset: () => void;
  onSpeedChange: (ms: number) => void;
  extraRight?: React.ReactNode;
}

const SPEED_PRESETS = [
  { label: '0.5×', ms: 1600 },
  { label: '1×', ms: 900 },
  { label: '2×', ms: 420 },
  { label: '4×', ms: 180 },
];

export function PlaybackBar({
  stepIndex,
  totalSteps,
  isPlaying,
  speedMs,
  onStepChange,
  onPlayingChange,
  onReset,
  onSpeedChange,
  extraRight,
}: PlaybackBarProps) {
  const maxIndex = Math.max(0, totalSteps - 1);

  useEffect(() => {
    if (!isPlaying) return;
    if (stepIndex >= maxIndex) {
      onPlayingChange(false);
      return;
    }
    const timer = window.setTimeout(() => {
      const next = Math.min(maxIndex, stepIndex + 1);
      onStepChange(next);
      if (next >= maxIndex) {
        onPlayingChange(false);
      }
    }, speedMs);
    return () => window.clearTimeout(timer);
  }, [isPlaying, stepIndex, maxIndex, speedMs, onStepChange, onPlayingChange]);

  const handleManualStep = (next: number) => {
    onPlayingChange(false);
    onStepChange(next);
  };

  const handlePlayToggle = () => {
    if (isPlaying) {
      onPlayingChange(false);
    } else {
      if (stepIndex >= maxIndex) {
        onStepChange(0);
      }
      onPlayingChange(true);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-3.5 rounded-xl border border-blue-200/80 bg-[var(--surface-subtle)] px-4.5 py-3.5">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            onPlayingChange(false);
            onReset();
          }}
          title="回到起点"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-soft)] bg-white text-[var(--ink-secondary)] hover:border-blue-400 hover:text-blue-700 transition"
        >
          <RotateCcw className="h-4.5 w-4.5" />
        </button>
        <button
          type="button"
          onClick={() => handleManualStep(Math.max(0, stepIndex - 1))}
          disabled={stepIndex <= 0}
          title="上一步"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-soft)] bg-white text-[var(--ink-secondary)] hover:border-blue-400 hover:text-blue-700 disabled:opacity-40 transition"
        >
          <SkipBack className="h-4.5 w-4.5" />
        </button>
        <button
          type="button"
          onClick={handlePlayToggle}
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-blue-700 px-4.5 text-sm font-semibold text-white shadow-xs hover:bg-blue-800 transition"
        >
          {isPlaying ? <Pause className="h-4.5 w-4.5" /> : <Play className="h-4.5 w-4.5" />}
          <span>{isPlaying ? '暂停' : stepIndex >= maxIndex ? '重播' : '播放'}</span>
        </button>
        <button
          type="button"
          onClick={() => handleManualStep(Math.min(maxIndex, stepIndex + 1))}
          disabled={stepIndex >= maxIndex}
          title="下一步"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-soft)] bg-white text-[var(--ink-secondary)] hover:border-blue-400 hover:text-blue-700 disabled:opacity-40 transition"
        >
          <SkipForward className="h-4.5 w-4.5" />
        </button>
      </div>

      {/* Scrubber */}
      <div className="flex flex-1 min-w-[170px] items-center gap-3.5">
        <input
          type="range"
          min={0}
          max={maxIndex}
          value={stepIndex}
          onChange={(e) => handleManualStep(Number(e.target.value))}
          className="h-2.5 w-full cursor-pointer accent-blue-700"
          aria-label="步骤进度条"
        />
        <span className="shrink-0 font-mono text-sm font-semibold text-[var(--ink-secondary)] tabular-nums">
          {stepIndex + 1} / {Math.max(1, totalSteps)}
        </span>
      </div>

      {/* Speed controls */}
      <div className="flex items-center gap-1 rounded-lg border border-[var(--border-soft)] bg-white p-1">
        {SPEED_PRESETS.map((preset) => {
          const active = speedMs === preset.ms;
          return (
            <button
              key={preset.label}
              type="button"
              onClick={() => onSpeedChange(preset.ms)}
              className={`rounded-md px-2.5 py-1 font-mono text-xs transition ${
                active
                  ? 'bg-blue-700 text-white font-semibold'
                  : 'text-[var(--ink-muted)] hover:text-blue-700'
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      {extraRight}
    </div>
  );
}
