import React, { useEffect, useState } from 'react';
import { useDialog } from '../utils/useDialog';
import { VISION_THEMES, ThemeId, VisionTheme } from '../types/theme';
import { haptics, HapticEventLog, HapticPattern } from '../utils/haptics';
import {
  Sun,
  Moon,
  Vibrate,
  Volume2,
  VolumeX,
  Palette,
  Sliders,
  X,
  Github,
  Sparkles,
} from 'lucide-react';

interface ControlCenterPanelProps {
  isOpen: boolean;
  onClose: () => void;
  isDark: boolean;
  onToggleDark: (dark: boolean) => void;
  activeThemeId: ThemeId;
  onSelectTheme: (id: ThemeId) => void;
  customAccent: string | null;
  onCustomAccentChange: (hex: string | null) => void;
  immersionLevel: number;
  onImmersionChange: (val: number) => void;
  currentTheme: VisionTheme;
  onOpenGitHubExport: () => void;
}

export const ControlCenterPanel: React.FC<ControlCenterPanelProps> = ({
  isOpen,
  onClose,
  isDark,
  onToggleDark,
  activeThemeId,
  onSelectTheme,
  customAccent,
  onCustomAccentChange,
  immersionLevel,
  onImmersionChange,
  currentTheme,
  onOpenGitHubExport,
}) => {
  const [hapticsEnabled, setHapticsEnabled] = useState<boolean>(haptics.isEnabled());
  const [hapticIntensity, setHapticIntensity] = useState<number>(Math.round(haptics.getIntensity() * 100));
  const [recentEvents, setRecentEvents] = useState<HapticEventLog[]>([]);
  const [activeWave, setActiveWave] = useState<boolean>(false);

  // Only listen while the panel is visible — otherwise every hover haptic re-renders it.
  useEffect(() => {
    if (!isOpen) return;
    let waveTimer: ReturnType<typeof setTimeout> | undefined;
    const unsub = haptics.subscribe((ev) => {
      setRecentEvents((prev) => [ev, ...prev.slice(0, 4)]);
      setActiveWave(true);
      clearTimeout(waveTimer);
      waveTimer = setTimeout(() => setActiveWave(false), 180);
    });
    return () => {
      unsub();
      clearTimeout(waveTimer);
    };
  }, [isOpen]);

  useDialog(isOpen, onClose);

  if (!isOpen) return null;

  const patternButtons: Array<{ pattern: HapticPattern; label: string; hz: string }> = [
    { pattern: 'light', label: 'Light Tap', hz: '185 Hz · 14ms' },
    { pattern: 'medium', label: 'Medium Click', hz: '145 Hz · 22ms' },
    { pattern: 'heavy', label: 'Deep Thud', hz: '98 Hz · 36ms' },
    { pattern: 'crown', label: 'Crown Detent', hz: '280 Hz · 8ms' },
    { pattern: 'selection', label: 'Mode Switch', hz: '210 Hz · Dual' },
    { pattern: 'success', label: 'Confirm Pulse', hz: '240 Hz · Chord' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs transition-opacity"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="VisionOS Theme & Haptic Control Center"
        className="relative w-full max-w-md h-full overflow-y-auto bg-white/95 dark:bg-zinc-950/95 border-l border-zinc-200 dark:border-zinc-800 p-6 text-zinc-900 dark:text-zinc-100 shadow-2xl flex flex-col justify-between gap-6"
      >
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-4">
            <div>
              <h2 className="text-lg font-bold tracking-tight">VisionOS Control Center</h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Dark Mode · Taptic Haptics · Custom Spatial Themes
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                haptics.trigger('light', 'Closed Control Center');
                onClose();
              }}
              className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:text-zinc-900 dark:hover:text-white transition-colors cursor-pointer"
              aria-label="Close panel"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* 1. Appearance Mode (Light / Dark) */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              <span>01. Appearance Mode</span>
              <span className="font-mono-tabular text-zinc-500">
                {isDark ? 'Obsidian Dark' : 'Daylight Alabaster'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => {
                  onToggleDark(false);
                  haptics.trigger('selection', 'Switched to Light Mode');
                }}
                className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  !isDark
                    ? 'bg-white text-zinc-900 shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                <span>Light Mode</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onToggleDark(true);
                  haptics.trigger('selection', 'Switched to Dark Mode');
                }}
                className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  isDark
                    ? 'bg-zinc-800 text-white shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                <span>Dark Mode</span>
              </button>
            </div>
          </div>

          {/* 2. Custom Themes & Environment Presets */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              <span className="flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5" style={{ color: currentTheme.accent }} />
                <span>02. VisionOS Spatial Theme</span>
              </span>
              <span className="font-mono-tabular text-zinc-500">{currentTheme.colorTempK}K</span>
            </div>

            <div className="grid grid-cols-1 gap-2">
              {(Object.values(VISION_THEMES) as VisionTheme[]).map((t) => {
                const isSelected = activeThemeId === t.id && !customAccent;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      onCustomAccentChange(null);
                      onSelectTheme(t.id);
                      haptics.trigger('selection', `Theme: ${t.name}`);
                    }}
                    className={`flex items-center justify-between p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-zinc-100/90 dark:bg-zinc-900 border-zinc-400 dark:border-zinc-600'
                        : 'bg-transparent border-zinc-200 dark:border-zinc-800/80 hover:border-zinc-300 dark:hover:border-zinc-700'
                    }`}
                    style={isSelected ? { borderColor: t.accent } : undefined}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-4 h-4 rounded-full shrink-0 border border-black/10 dark:border-white/20"
                        style={{ backgroundColor: t.accent }}
                      />
                      <div className="truncate">
                        <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                          {t.name}
                        </div>
                        <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                          {t.environmentName} · {t.subtitle}
                        </div>
                      </div>
                    </div>
                    <span className="text-[11px] font-mono-tabular text-zinc-400 shrink-0 ml-2">
                      {t.accent}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Custom Hex Accent Override */}
            <div className="flex items-center justify-between p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/50">
              <div className="text-xs">
                <div className="font-semibold text-zinc-800 dark:text-zinc-200">Custom Accent Override</div>
                <div className="text-zinc-500 text-[11px]">Pick any custom brand hex color</div>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={customAccent || currentTheme.accent}
                  aria-label="Custom accent hex color"
                  onChange={(e) => {
                    onCustomAccentChange(e.target.value);
                    haptics.trigger('crown', `Custom Accent ${e.target.value}`);
                  }}
                  className="w-8 h-8 rounded-lg cursor-pointer border border-zinc-300 dark:border-zinc-700 bg-transparent"
                />
                {customAccent && (
                  <button
                    type="button"
                    onClick={() => {
                      onCustomAccentChange(null);
                      haptics.trigger('light', 'Reset Custom Accent');
                    }}
                    className="text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-white underline cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* 3. Digital Crown Immersion Dial */}
          <div className="space-y-2 p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5" style={{ color: currentTheme.accent }} />
                <span>03. Digital Crown Immersion</span>
              </span>
              <span className="font-mono-tabular font-semibold" style={{ color: currentTheme.accent }}>
                {immersionLevel}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={immersionLevel}
              aria-label="Digital Crown Environment Immersion"
              onChange={(e) => {
                const val = parseInt(e.target.value, 10);
                onImmersionChange(val);
                haptics.trigger('crown', `Crown Immersion ${val}%`);
              }}
              className="w-full cursor-pointer h-1.5 bg-zinc-200 dark:bg-zinc-800 rounded-lg"
              style={{ accentColor: currentTheme.accent }}
            />
            <div className="flex justify-between text-[11px] text-zinc-500">
              <span>Passthrough (0%)</span>
              <span>Spatial Blend (50%)</span>
              <span>Full Environment (100%)</span>
            </div>
          </div>

          {/* 4. Haptic Feedback Engine & Acoustic Synthesizer */}
          <div className="space-y-3 p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Vibrate
                  className={`w-4 h-4 transition-transform ${activeWave ? 'scale-125' : 'scale-100'}`}
                  style={{ color: currentTheme.accent }}
                />
                <span className="text-xs font-semibold">04. Taptic & Acoustic Haptics</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  const next = !hapticsEnabled;
                  setHapticsEnabled(next);
                  haptics.setEnabled(next);
                }}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  hapticsEnabled
                    ? 'text-white'
                    : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400'
                }`}
                style={hapticsEnabled ? { backgroundColor: currentTheme.accent } : undefined}
              >
                {hapticsEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                <span>{hapticsEnabled ? 'Active' : 'Muted'}</span>
              </button>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-zinc-500">
                <span>Actuator Gain & Intensity</span>
                <span className="font-mono-tabular">{hapticIntensity}%</span>
              </div>
              <input
                type="range"
                min={10}
                max={100}
                value={hapticIntensity}
                aria-label="Haptic feedback intensity"
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  setHapticIntensity(val);
                  haptics.setIntensity(val / 100);
                  haptics.trigger('crown', `Haptic Gain ${val}%`);
                }}
                className="w-full cursor-pointer h-1.5 bg-zinc-200 dark:bg-zinc-800 rounded-lg"
                style={{ accentColor: currentTheme.accent }}
              />
            </div>

            {/* Test Buttons */}
            <div className="grid grid-cols-2 gap-1.5 pt-1">
              {patternButtons.map((btn) => (
                <button
                  key={btn.pattern}
                  type="button"
                  onClick={() => haptics.trigger(btn.pattern, `Tested ${btn.label}`)}
                  className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-zinc-400 dark:hover:border-zinc-700 text-left transition-colors cursor-pointer"
                >
                  <div className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                    {btn.label}
                  </div>
                  <div className="text-[10px] font-mono-tabular text-zinc-500">{btn.hz}</div>
                </button>
              ))}
            </div>

            {/* Live Haptic Telemetry Feed */}
            {recentEvents.length > 0 && (
              <div className="pt-2 border-t border-zinc-200/80 dark:border-zinc-800/80 space-y-1">
                <div className="text-[10px] font-medium text-zinc-500">Recent Haptic Impulses</div>
                {recentEvents.slice(0, 3).map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-center justify-between text-[11px] font-mono-tabular text-zinc-600 dark:text-zinc-400"
                  >
                    <span className="truncate max-w-[180px]">{ev.label}</span>
                    <span>
                      {ev.frequencyHz}Hz · {ev.durationMs}ms
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer CTA: Export for GitHub */}
        <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800">
          <button
            type="button"
            onClick={() => {
              haptics.trigger('success', 'Opened GitHub Repository Exporter');
              onClose();
              onOpenGitHubExport();
            }}
            className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold text-white flex items-center justify-center gap-2 shadow-sm transition-opacity hover:opacity-95 cursor-pointer"
            style={{ backgroundColor: currentTheme.accent }}
          >
            <Github className="w-4 h-4" />
            <span>Export Upgraded Files for GitHub Push</span>
          </button>
        </div>
      </aside>
    </div>
  );
};
