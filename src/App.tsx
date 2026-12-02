/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { VISION_THEMES, ThemeId, VisionTheme } from './types/theme';
import { haptics } from './utils/haptics';
import { VisionPro3DScene } from './components/VisionPro3DScene';
import { OpticalStackCanvas } from './components/OpticalStackCanvas';
import { InteractiveTechVisualizers } from './components/InteractiveTechVisualizers';
import { SpatialStageCanvas } from './components/SpatialStageCanvas';
import { ControlCenterPanel } from './components/ControlCenterPanel';
import { GitHubExportModal } from './components/GitHubExportModal';
import { InteractiveCloserLookModal, ModalTopic } from './components/InteractiveCloserLookModal';
import { VisionOSGazeCursor } from './components/VisionOSGazeCursor';
import { SectionErrorBoundary } from './components/SectionErrorBoundary';
import {
  Play,
  Pause,
  Sun,
  Moon,
  Vibrate,
  Github,
  Eye,
} from 'lucide-react';

export default function App() {
  const [isDark, setIsDark] = useState<boolean>(true);
  const [activeThemeId, setActiveThemeId] = useState<ThemeId>('solaris');
  const [customAccent, setCustomAccent] = useState<string | null>(null);
  const [immersionLevel, setImmersionLevel] = useState<number>(35);
  const [gazeCursorEnabled, setGazeCursorEnabled] = useState<boolean>(true);
  const [controlCenterOpen, setControlCenterOpen] = useState<boolean>(false);
  const [githubModalOpen, setGithubModalOpen] = useState<boolean>(false);
  const [detailModalTopic, setDetailModalTopic] = useState<ModalTopic>(null);

  const [heroPlaying, setHeroPlaying] = useState<boolean>(true);
  const [activeSpatialApp, setActiveSpatialApp] = useState<'safari' | 'notes' | 'messages'>('safari');
  const [lastHapticToast, setLastHapticToast] = useState<string>('GSAP 3D Gaze Cursor & Haptic Engine Ready');

  const baseTheme = VISION_THEMES[activeThemeId];
  const currentTheme: VisionTheme = customAccent
    ? {
        ...baseTheme,
        accent: customAccent,
        accentSoft: `${customAccent}26`,
      }
    : baseTheme;

  // Sync Dark Mode class on <html> and CSS custom variables
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', isDark);
    root.style.setProperty('--theme-accent', currentTheme.accent);
    root.style.setProperty('--theme-accent-soft', currentTheme.accentSoft);
  }, [isDark, currentTheme.accent, currentTheme.accentSoft]);

  // Subscribe to haptic events for status feedback
  useEffect(() => {
    return haptics.subscribe((ev) => {
      setLastHapticToast(`${ev.label} (${ev.frequencyHz}Hz · ${ev.durationMs}ms)`);
    });
  }, []);

  return (
    <div className="min-h-screen w-full bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 transition-colors duration-300">
      {/* Global GSAP 3D visionOS Eye-Tracking Cursor Overlay */}
      <VisionOSGazeCursor
        theme={currentTheme}
        enabled={gazeCursorEnabled}
        isDark={isDark}
      />

      {/* Strict 3-Zone Top Bar Contract */}
      <header className="fixed top-0 inset-x-0 z-40 flex items-center justify-between gap-8 px-6 py-3.5 border-b border-zinc-200/80 dark:border-zinc-800/80 bg-white/90 dark:bg-zinc-950/90">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#page"
          onClick={() => haptics.trigger('light', 'Scrolled to Top')}
          className="text-lg font-bold tracking-tight text-zinc-900 dark:text-white whitespace-nowrap shrink-0"
        >
          Vision Pro
        </a>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-600 dark:text-zinc-300">
          <a
            href="#page7"
            onClick={() => haptics.trigger('light', 'Navigated to 3D Studio')}
            className="hover:text-zinc-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            3D Studio
          </a>
          <a
            href="#page4"
            onClick={() => haptics.trigger('light', 'Navigated to Apps')}
            className="hover:text-zinc-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Apps
          </a>
          <a
            href="#page14"
            onClick={() => haptics.trigger('light', 'Navigated to Design')}
            className="hover:text-zinc-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Design
          </a>
          <a
            href="#page18"
            onClick={() => haptics.trigger('light', 'Navigated to Technology')}
            className="hover:text-zinc-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Technology
          </a>
          <button
            type="button"
            onClick={() => {
              haptics.trigger('selection', 'Opened GitHub Exporter');
              setGithubModalOpen(true);
            }}
            className="hover:text-zinc-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            GitHub Export
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              haptics.trigger('medium', 'Opened VisionOS Control Center');
              setControlCenterOpen(true);
            }}
            className="px-4 py-2 text-xs font-semibold text-white rounded-lg transition-opacity hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
            style={{ backgroundColor: currentTheme.accent }}
          >
            Customize Theme &amp; Haptics
          </button>
        </div>
      </header>

      {/* Main Content Container */}
      <main id="main" className="relative w-full overflow-x-hidden pt-14">
        {/* Interactive Spatial Theme, Dark Mode, Gaze Cursor & Haptic Quick-Control Ribbon */}
        <div
          className="w-full border-b border-zinc-200 dark:border-zinc-800/80 transition-colors"
          style={{
            background: isDark ? currentTheme.ambientGradientDark : currentTheme.ambientGradientLight,
          }}
        >
          <div className="max-w-7xl mx-auto px-6 py-3 flex flex-wrap items-center justify-between gap-4">
            {/* Unboxed Metadata Status */}
            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400 font-mono-tabular">
              <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                {currentTheme.name}
              </span>
              <span aria-hidden="true">·</span>
              <span>{currentTheme.environmentName}</span>
              <span aria-hidden="true">·</span>
              <span>Gaze Cursor {gazeCursorEnabled ? 'Active' : 'Off'}</span>
              <span aria-hidden="true">·</span>
              <span className="truncate max-w-xs" style={{ color: currentTheme.accent }}>
                {lastHapticToast}
              </span>
            </div>

            {/* Interactive Segmented Controls */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 p-1 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => {
                    setIsDark(false);
                    haptics.trigger('selection', 'Daylight Mode Activated');
                  }}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    !isDark
                      ? 'bg-white text-zinc-900 shadow-xs'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" />
                  <span>Light</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsDark(true);
                    haptics.trigger('selection', 'Dark Mode Activated');
                  }}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isDark
                      ? 'bg-zinc-800 text-white shadow-xs'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" />
                  <span>Dark</span>
                </button>
              </div>

              {/* Theme Preset Swatches */}
              <div className="flex items-center gap-1 p-1 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800">
                {(Object.values(VISION_THEMES) as VisionTheme[]).map((t) => {
                  const active = activeThemeId === t.id && !customAccent;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setCustomAccent(null);
                        setActiveThemeId(t.id);
                        haptics.trigger('selection', `Theme: ${t.name}`);
                      }}
                      title={t.name}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-xs'
                          : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: t.accent }}
                      />
                      <span className="hidden lg:inline">{t.name.split(' ')[0]}</span>
                    </button>
                  );
                })}
              </div>

              {/* GSAP 3D Gaze Cursor Toggle */}
              <button
                type="button"
                onClick={() => {
                  const next = !gazeCursorEnabled;
                  setGazeCursorEnabled(next);
                  haptics.trigger('selection', next ? 'GSAP 3D Gaze Cursor Enabled' : 'Gaze Cursor Disabled');
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  gazeCursorEnabled
                    ? 'border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-900 text-zinc-900 dark:text-white'
                    : 'border-zinc-200 dark:border-zinc-800 text-zinc-500'
                }`}
              >
                <Eye className="w-3.5 h-3.5" style={{ color: gazeCursorEnabled ? currentTheme.accent : undefined }} />
                <span>3D Gaze Cursor: {gazeCursorEnabled ? 'ON' : 'OFF'}</span>
              </button>

              <button
                type="button"
                onClick={() => haptics.trigger('heavy', 'Manual Spatial Thud Test')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-100/80 dark:bg-zinc-900 hover:border-zinc-400 dark:hover:border-zinc-700 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Vibrate className="w-3.5 h-3.5" style={{ color: currentTheme.accent }} />
                <span>Test Haptic</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  haptics.trigger('medium', 'Opened GitHub Push Studio');
                  setGithubModalOpen(true);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Github className="w-3.5 h-3.5" />
                <span className="sm:hidden">Push to GitHub</span>
                <span className="hidden sm:inline">Push to Adityaraj811/Apple-Vision-ui-Web-application</span>
              </button>
            </div>
          </div>
        </div>

        {/* #page — Hero Section with Live 3D WebGL Apple Vision Pro Showcase */}
        <section
          id="page"
          className="relative w-full border-b border-zinc-200 dark:border-zinc-800"
        >
          <div className="max-w-7xl mx-auto px-6 pt-12 pb-6 text-center space-y-4">
            <div className="flex items-center justify-center gap-2 text-xs font-mono-tabular text-zinc-500 dark:text-zinc-400">
              <span style={{ color: currentTheme.accent }} className="font-semibold">
                Apple Vision Pro
              </span>
              <span aria-hidden="true">·</span>
              <span>Interactive 3D WebGL Hardware &amp; GSAP Eye-Tracking Focus Studio</span>
            </div>
            <h1
              className="text-4xl sm:text-6xl font-bold tracking-tight text-zinc-900 dark:text-white max-w-4xl mx-auto leading-tight"
              style={{ textWrap: 'balance' }}
            >
              Welcome to the era of spatial computing.
            </h1>
            <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 max-w-2xl mx-auto">
              Move your cursor over any button or control to experience the GSAP 3D Eye-Tracking Focus Lock with synchronized Taptic Haptic pulses, or drag to orbit the real-time 3D Apple Vision Pro model below.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  haptics.trigger('medium', 'Opened Closer Look Inspector');
                  setDetailModalTopic('hardware');
                }}
                className="px-5 py-2.5 rounded-xl text-xs font-semibold text-white transition-opacity hover:opacity-90 cursor-pointer whitespace-nowrap shrink-0"
                style={{ backgroundColor: currentTheme.accent }}
              >
                + Take a closer look at Vision Pro
              </button>
              <button
                type="button"
                onClick={() => {
                  haptics.trigger('medium', 'Opened Demo Reservation');
                  setDetailModalTopic('notify');
                }}
                className="px-5 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 text-xs font-semibold text-zinc-900 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Book Personal Spatial Demo
              </button>
            </div>
          </div>

          {/* Interactive Three.js 3D WebGL Viewport (#page7–#page13 integrated + zero 404s) */}
          <div id="page7">
            <SectionErrorBoundary label="3D Vision Pro viewer">
              <VisionPro3DScene theme={currentTheme} isDark={isDark} />
            </SectionErrorBoundary>
          </div>
        </section>

        {/* #page1 & #page2 — Spatial Computing & Digital Canvas 3D Projected Stages */}
        <section id="page1" className="py-20 px-6 bg-zinc-950 text-white border-b border-zinc-900">
          <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 space-y-4">
              <div className="text-xs font-mono-tabular" style={{ color: currentTheme.accent }}>
                01. Spatial Foundation · EyeSight &amp; Passthrough
              </div>
              <h2
                className="text-3xl sm:text-5xl font-bold tracking-tight leading-tight"
                style={{ textWrap: 'balance' }}
              >
                Seamlessly blends digital content with your physical space.
              </h2>
              <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
                Navigate simply by using your eyes, hands, and voice. Hover across interactive controls to feel the GSAP 3D eye-tracking focus frame magnetically snap and pulse with subtle haptics.
              </p>
              <div className="pt-2 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setHeroPlaying(!heroPlaying);
                    haptics.trigger('light', heroPlaying ? 'Paused Stage Animation' : 'Resumed Stage Animation');
                  }}
                  className="px-4 py-2 rounded-xl border border-zinc-800 bg-zinc-900 text-xs font-semibold flex items-center gap-2 cursor-pointer"
                >
                  {heroPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{heroPlaying ? 'Pause 3D Wave' : 'Play 3D Wave'}</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 h-[400px] rounded-3xl overflow-hidden border border-zinc-800 relative">
              <SpatialStageCanvas
                mode="spatial-computing"
                theme={currentTheme}
                isDark={true}
                paused={!heroPlaying}
              />
            </div>
          </div>
        </section>

        {/* #page4 & #page5 — visionOS Spatial Apps & Infinite 3D Canvas */}
        <section
          id="page4"
          className="py-24 px-6 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 transition-colors duration-300 border-b border-zinc-200 dark:border-zinc-900"
        >
          <div className="max-w-7xl mx-auto space-y-12">
            <div className="h-[380px] w-full rounded-3xl overflow-hidden border border-zinc-200 dark:border-zinc-800 relative">
              <SpatialStageCanvas mode="visionos-apps" theme={currentTheme} isDark={isDark} />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 p-6 bg-gradient-to-t from-black/85 via-black/40 to-transparent text-white">
                <div className="text-xs font-mono-tabular" style={{ color: currentTheme.accent }}>
                  02. visionOS Infinite 3D Workspace
                </div>
                <h2 className="text-2xl sm:text-4xl font-bold tracking-tight">
                  Free your desktop. And your apps will follow.
                </h2>
              </div>
            </div>

            <div id="page5" className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
              <div className="lg:col-span-5 space-y-4">
                <div className="text-xs font-mono-tabular text-zinc-500 dark:text-zinc-400">
                  Infinite 3D Canvas · Eye &amp; Hand Pinch Control
                </div>
                <h3
                  className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight"
                  style={{ textWrap: 'balance' }}
                >
                  Your apps live in your space.
                </h3>
                <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-300 leading-relaxed">
                  With Vision Pro, you have an infinite canvas that transforms how you use the apps you love. Arrange apps anywhere and scale them to the perfect size, making the workspace of your dreams a reality.
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      haptics.trigger('medium', 'Opened Spatial Apps Architecture');
                      setDetailModalTopic('apps');
                    }}
                    className="px-6 py-3 rounded-full text-white text-sm font-semibold transition-opacity hover:opacity-90 cursor-pointer whitespace-nowrap shrink-0"
                    style={{ backgroundColor: currentTheme.accent }}
                  >
                    + Learn more about apps
                  </button>
                </div>
              </div>

              {/* Interactive Spatial Window Switcher */}
              <div className="lg:col-span-7 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 dark:border-zinc-800 pb-4">
                  <div className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Interactive Spatial Window Simulator (Gaze Snap Target)
                  </div>
                  <div className="flex items-center gap-1 p-1 rounded-lg bg-zinc-200/70 dark:bg-zinc-800">
                    {(['safari', 'notes', 'messages'] as const).map((appKey) => (
                      <button
                        key={appKey}
                        type="button"
                        onClick={() => {
                          setActiveSpatialApp(appKey);
                          haptics.trigger('selection', `Focused ${appKey.toUpperCase()} Window`);
                        }}
                        className={`px-3 py-1 rounded-md text-xs font-semibold capitalize transition-colors cursor-pointer ${
                          activeSpatialApp === appKey
                            ? 'bg-white dark:bg-zinc-950 text-zinc-900 dark:text-white shadow-xs'
                            : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                        }`}
                      >
                        {appKey}
                      </button>
                    ))}
                  </div>
                </div>

                <div
                  data-gaze-snap="true"
                  title="Spatial App Window Surface"
                  className="p-6 rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-950 min-h-[190px] flex flex-col justify-between"
                >
                  {activeSpatialApp === 'safari' && (
                    <div>
                      <div className="flex items-center justify-between text-xs text-zinc-500 font-mono-tabular mb-3">
                        <span>Safari · Spatial Web Browser</span>
                        <span>120Hz Eye-Tracked Scroll</span>
                      </div>
                      <h4 className="text-lg font-bold mb-1">Multi-Window 3D Web</h4>
                      <p className="text-sm text-zinc-600 dark:text-zinc-400">
                        Place multiple 4K Safari windows in mid-air and inspect interactive WebGL 3D objects right in your physical room.
                      </p>
                    </div>
                  )}
                  {activeSpatialApp === 'notes' && (
                    <div>
                      <div className="flex items-center justify-between text-xs text-zinc-500 font-mono-tabular mb-3">
                        <span>Notes · Spatial Architecture Canvas</span>
                        <span>Voice &amp; Pinch Input</span>
                      </div>
                      <h4 className="text-lg font-bold mb-1">GitHub Upgrade Verification</h4>
                      <p className="text-sm text-zinc-600 dark:text-zinc-400">
                        All broken external URLs replaced with real-time Three.js 3D WebGL, GSAP 3D Eye-Tracking Cursor, Dark Mode &amp; Taptic Haptics.
                      </p>
                    </div>
                  )}
                  {activeSpatialApp === 'messages' && (
                    <div>
                      <div className="flex items-center justify-between text-xs text-zinc-500 font-mono-tabular mb-3">
                        <span>Messages · Spatial Personas</span>
                        <span>Raytraced Spatial Audio</span>
                      </div>
                      <h4 className="text-lg font-bold mb-1">True-to-Life Spatial Collaboration</h4>
                      <p className="text-sm text-zinc-600 dark:text-zinc-400">
                        Collaborate on shared 3D prototypes with FaceTime Spatial Personas positioned naturally around your workspace.
                      </p>
                    </div>
                  )}
                  <div className="flex items-center justify-center pt-4">
                    <div className="w-28 h-1.5 rounded-full bg-zinc-300 dark:bg-zinc-700" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* #page14, #page15, #page16 — Laminated Glass & Light Seal 3D Contour Showcase */}
        <section
          id="page14"
          className="py-24 px-6 bg-[#f5f5f7] dark:bg-zinc-900/50 text-zinc-900 dark:text-zinc-100 transition-colors duration-300"
        >
          <div className="max-w-7xl mx-auto space-y-12">
            <div className="max-w-3xl mx-auto text-center space-y-4">
              <span
                className="text-sm font-semibold tracking-wide"
                style={{ color: currentTheme.accent }}
              >
                03. Three-Dimensional Laminated Glass &amp; Light Seal
              </span>
              <h2
                className="text-3xl sm:text-5xl font-bold tracking-tight"
                style={{ textWrap: 'balance' }}
              >
                Designed by Apple. Formed with optical precision.
              </h2>
              <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-300 leading-relaxed">
                A singular piece of three-dimensionally formed laminated glass acts as an optical surface for the cameras and sensors that view the world. It flows seamlessly into a custom 7000-series aluminum alloy frame.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
              <div className="relative overflow-hidden rounded-3xl border border-zinc-200 dark:border-zinc-800 h-[360px]">
                <SpatialStageCanvas mode="glass-top" theme={currentTheme} isDark={true} />
                <div className="absolute inset-x-0 bottom-0 p-6 bg-gradient-to-t from-black/85 via-black/30 to-transparent text-white">
                  <div className="text-xs font-mono-tabular text-zinc-300">Optical Surface Geometry</div>
                  <div className="text-lg font-semibold">3D Laminated Glass Curvature</div>
                </div>
              </div>

              <div className="relative overflow-hidden rounded-3xl border border-zinc-200 dark:border-zinc-800 h-[360px]">
                <SpatialStageCanvas mode="light-seal" theme={currentTheme} isDark={true} />
                <div className="absolute inset-x-0 bottom-0 p-6 bg-gradient-to-t from-black/85 via-black/30 to-transparent text-white">
                  <div className="text-xs font-mono-tabular text-zinc-300">Modular Textile Engineering</div>
                  <div className="text-lg font-semibold">3D-Knitted Light Seal &amp; Solo Band</div>
                </div>
              </div>
            </div>

            <div className="text-center">
              <button
                type="button"
                onClick={() => {
                  haptics.trigger('medium', 'Opened Design Materials Deep-Dive');
                  setDetailModalTopic('design');
                }}
                className="px-7 py-3.5 rounded-full text-white text-sm font-semibold transition-opacity hover:opacity-90 cursor-pointer whitespace-nowrap shrink-0"
                style={{ backgroundColor: currentTheme.accent }}
              >
                + Learn more about design
              </button>
            </div>
          </div>
        </section>

        {/* #page18 & #page19 — Interactive 25-Step Exploded Optical Stack Canvas */}
        <SectionErrorBoundary label="Optical stack visualizer">
          <OpticalStackCanvas theme={currentTheme} isDark={isDark} />
        </SectionErrorBoundary>

        {/* #page20 — Spatial Audio Acoustic Raytracing Stage */}
        <section id="page20" className="relative py-24 px-6 bg-black text-white border-t border-zinc-900">
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 space-y-4">
              <div className="text-xs font-mono-tabular" style={{ color: currentTheme.accent }}>
                Dual-Driver Audio Pods · Acoustic Raytracing
              </div>
              <h3 className="text-3xl sm:text-4xl font-bold tracking-tight">
                Our most advanced Spatial Audio system ever.
              </h3>
              <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
                Dual-driver audio pods positioned next to each ear deliver personalized sound while letting you hear what’s around you. With audio raytracing, Vision Pro analyzes your room’s acoustic properties to match sound to your space.
              </p>
            </div>
            <div className="lg:col-span-7 h-[340px] rounded-3xl overflow-hidden border border-zinc-800">
              <SpatialStageCanvas mode="spatial-audio" theme={currentTheme} isDark={true} />
            </div>
          </div>
        </section>

        {/* #page21, #page22, #page23 — Zero-404 Interactive Eye Tracking, 12-Camera Sensor Array, and M2+R1 Silicon Visualizers */}
        <SectionErrorBoundary label="Technology visualizers">
          <InteractiveTechVisualizers theme={currentTheme} />
        </SectionErrorBoundary>

        {/* Quiet Footer with GitHub Export Action */}
        <footer className="py-12 px-6 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-600 dark:text-zinc-400 text-xs">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <span className="font-bold text-zinc-900 dark:text-white">VisionOS Spatial UI Studio</span>
              <span aria-hidden="true">·</span>
              <span>GSAP 3D Gaze Cursor · Three.js 3D WebGL · Taptic Haptics</span>
            </div>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => {
                  haptics.trigger('medium', 'Opened Control Center from Footer');
                  setControlCenterOpen(true);
                }}
                className="hover:text-zinc-900 dark:hover:text-white underline underline-offset-4 cursor-pointer"
              >
                Theme &amp; Haptic Settings
              </button>
              <button
                type="button"
                onClick={() => {
                  haptics.trigger('success', 'Opened GitHub Exporter from Footer');
                  setGithubModalOpen(true);
                }}
                className="font-semibold hover:underline underline-offset-4 cursor-pointer"
                style={{ color: currentTheme.accent }}
              >
                Export Files for GitHub Push
              </button>
            </div>
          </div>
        </footer>
      </main>

      {/* Modals & Control Drawers */}
      <ControlCenterPanel
        isOpen={controlCenterOpen}
        onClose={() => setControlCenterOpen(false)}
        isDark={isDark}
        onToggleDark={setIsDark}
        activeThemeId={activeThemeId}
        onSelectTheme={setActiveThemeId}
        customAccent={customAccent}
        onCustomAccentChange={setCustomAccent}
        immersionLevel={immersionLevel}
        onImmersionChange={setImmersionLevel}
        currentTheme={currentTheme}
        onOpenGitHubExport={() => setGithubModalOpen(true)}
      />

      <GitHubExportModal
        isOpen={githubModalOpen}
        onClose={() => setGithubModalOpen(false)}
        theme={currentTheme}
      />

      <InteractiveCloserLookModal
        key={detailModalTopic ?? 'closed'}
        topic={detailModalTopic}
        onClose={() => setDetailModalTopic(null)}
        theme={currentTheme}
      />
    </div>
  );
}
