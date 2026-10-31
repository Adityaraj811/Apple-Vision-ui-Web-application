import React, { useEffect, useRef, useState, useCallback } from 'react';
import { HARDWARE_CALLOUTS, VisionTheme } from '../types/theme';
import { haptics } from '../utils/haptics';
import { Rotate3d, Hand, Sparkles } from 'lucide-react';

interface Canvas360SectionProps {
  theme: VisionTheme;
  isDark: boolean;
}

const TOTAL_FRAMES = 198;

function getApple360FrameUrl(index: number): string {
  const padded = String(Math.max(0, Math.min(199, index))).padStart(4, '0');
  // Frame 0152 is skipped in Apple's original sequence (as seen in user's script.js)
  const safePad = padded === '0152' ? '0153' : padded;
  return `https://www.apple.com/105/media/us/apple-vision-pro/2023/7e268c13-eb22-493d-a860-f0637bacb569/anim/360/large/${safePad}.jpg`;
}

export const Canvas360Section: React.FC<Canvas360SectionProps> = ({ theme, isDark }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imagesRef = useRef<Map<number, HTMLImageElement>>(new Map());
  const [currentFrame, setCurrentFrame] = useState<number>(18);
  const [loadedCount, setLoadedCount] = useState<number>(0);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [manualOverride, setManualOverride] = useState<boolean>(false);
  const dragStartXRef = useRef<number>(0);
  const dragStartFrameRef = useRef<number>(0);
  const lastHapticFrameRef = useRef<number>(18);

  // Draw fallback procedural spatial headset if image is still loading
  const drawFallbackHeadset = useCallback(
    (ctx: CanvasRenderingContext2D, width: number, height: number, frame: number) => {
      ctx.save();
      ctx.fillStyle = isDark ? '#09090b' : '#f5f5f7';
      ctx.fillRect(0, 0, width, height);

      const cx = width / 2;
      const cy = height / 2;
      const angle = (frame / TOTAL_FRAMES) * Math.PI * 2;
      const rx = Math.min(width * 0.28, 280);
      const ry = Math.min(height * 0.16, 130);

      // Ambient glow
      const grad = ctx.createRadialGradient(cx, cy, 20, cx, cy, rx * 1.4);
      grad.addColorStop(0, theme.accentSoft);
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Outer laminated glass visor curve
      ctx.translate(cx, cy);
      const perspectiveX = Math.sin(angle) * 45;
      ctx.beginPath();
      ctx.ellipse(perspectiveX * 0.3, 0, rx * (0.75 + 0.25 * Math.abs(Math.cos(angle))), ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = isDark ? '#18181b' : '#e4e4e7';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = theme.accent;
      ctx.stroke();

      // Inner optical contours
      ctx.beginPath();
      ctx.ellipse(perspectiveX * 0.45, 4, rx * 0.62, ry * 0.72, 0, 0, Math.PI * 2);
      ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.2)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.restore();
    },
    [isDark, theme.accent, theme.accentSoft]
  );

  const renderFrame = useCallback(
    (frameIdx: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = window.devicePixelRatio || 1;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      // Find exact or nearest loaded frame
      let img = imagesRef.current.get(frameIdx);
      if (!img || !img.complete || img.naturalWidth === 0) {
        for (let offset = 1; offset < 25; offset++) {
          const prev = imagesRef.current.get(frameIdx - offset);
          if (prev && prev.complete && prev.naturalWidth > 0) {
            img = prev;
            break;
          }
          const next = imagesRef.current.get(frameIdx + offset);
          if (next && next.complete && next.naturalWidth > 0) {
            img = next;
            break;
          }
        }
      }

      if (img && img.complete && img.naturalWidth > 0) {
        ctx.fillStyle = isDark ? '#09090b' : '#f5f5f7';
        ctx.fillRect(0, 0, width, height);

        const hRatio = width / img.naturalWidth;
        const vRatio = height / img.naturalHeight;
        const ratio = Math.min(hRatio, vRatio) * 0.92;
        const centerShiftX = (width - img.naturalWidth * ratio) / 2;
        const centerShiftY = (height - img.naturalHeight * ratio) / 2;

        if (isDark) {
          // Apple's 360 frames have a #f5f5f7 light background; in Dark Mode we blend or frame cleanly
          ctx.save();
          // Create a soft studio spotlight container in dark mode so the #f5f5f7 studio frame looks intentional and high-contrast
          const radius = Math.min(width, height) * 0.44;
          const spot = ctx.createRadialGradient(width / 2, height / 2, radius * 0.4, width / 2, height / 2, radius * 1.15);
          spot.addColorStop(0, '#f5f5f7');
          spot.addColorStop(0.78, '#f5f5f7');
          spot.addColorStop(1, '#09090b');
          ctx.fillStyle = spot;
          ctx.fillRect(0, 0, width, height);
          ctx.restore();
        }

        ctx.drawImage(
          img,
          0,
          0,
          img.naturalWidth,
          img.naturalHeight,
          centerShiftX,
          centerShiftY,
          img.naturalWidth * ratio,
          img.naturalHeight * ratio
        );
      } else {
        drawFallbackHeadset(ctx, width, height, frameIdx);
      }

      ctx.restore();
    },
    [drawFallbackHeadset, isDark]
  );

  // Preload key frames first (every 4th frame, then fill in the rest) for instant responsiveness
  useEffect(() => {
    let isMounted = true;
    const priorityIndices: number[] = [];
    for (let i = 0; i < TOTAL_FRAMES; i += 4) priorityIndices.push(i);
    for (let i = 0; i < TOTAL_FRAMES; i++) {
      if (i % 4 !== 0) priorityIndices.push(i);
    }

    let loaded = 0;
    priorityIndices.forEach((idx) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.referrerPolicy = 'no-referrer';
      img.src = getApple360FrameUrl(idx);
      img.onload = () => {
        if (!isMounted) return;
        loaded++;
        setLoadedCount(loaded);
        if (idx === 18 || loaded <= 5) {
          renderFrame(currentFrame);
        }
      };
      imagesRef.current.set(idx, img);
    });

    return () => {
      isMounted = false;
    };
  }, []);

  // Re-render whenever currentFrame, theme, or dark mode changes
  useEffect(() => {
    renderFrame(currentFrame);
  }, [currentFrame, isDark, theme, renderFrame]);

  // Scroll-linked scrubbing across the container when not manually dragging
  useEffect(() => {
    const handleScroll = () => {
      if (isDragging || manualOverride) return;
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const totalScrollable = rect.height - window.innerHeight;
      if (totalScrollable <= 0) return;

      const scrolled = -rect.top;
      if (scrolled >= -200 && scrolled <= totalScrollable + 200) {
        const progress = Math.max(0, Math.min(1, scrolled / totalScrollable));
        const nextFrame = Math.min(TOTAL_FRAMES - 1, Math.floor(progress * (TOTAL_FRAMES - 1)));
        setCurrentFrame(nextFrame);
        if (Math.abs(nextFrame - lastHapticFrameRef.current) >= 12) {
          lastHapticFrameRef.current = nextFrame;
          haptics.trigger('crown', `360° Scroll Frame ${nextFrame}`);
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isDragging, manualOverride]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    setIsDragging(true);
    setManualOverride(true);
    dragStartXRef.current = e.clientX;
    dragStartFrameRef.current = currentFrame;
    e.currentTarget.setPointerCapture(e.pointerId);
    haptics.trigger('light', 'Grabbed 360° Hardware Model');
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDragging) return;
    const deltaX = e.clientX - dragStartXRef.current;
    const frameDelta = Math.round(deltaX * 0.35);
    const nextFrame = (dragStartFrameRef.current + frameDelta + TOTAL_FRAMES * 10) % TOTAL_FRAMES;
    if (nextFrame !== currentFrame) {
      setCurrentFrame(nextFrame);
      if (Math.abs(nextFrame - lastHapticFrameRef.current) >= 4) {
        lastHapticFrameRef.current = nextFrame;
        haptics.trigger('crown', `Digital Crown Rotation · ${(nextFrame * 1.81).toFixed(0)}°`);
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDragging) return;
    setIsDragging(false);
    e.currentTarget.releasePointerCapture(e.pointerId);
  };

  const jumpToCallout = (callout: typeof HARDWARE_CALLOUTS[0]) => {
    setManualOverride(true);
    setCurrentFrame(callout.targetFrame);
    haptics.trigger('medium', `Inspecting ${callout.title}`);
  };

  const activeCallout = HARDWARE_CALLOUTS.reduce((prev, curr) =>
    Math.abs(curr.targetFrame - currentFrame) < Math.abs(prev.targetFrame - currentFrame) ? curr : prev
  );

  const rotationDegrees = Math.round((currentFrame / (TOTAL_FRAMES - 1)) * 360);

  return (
    <section
      id="page7"
      ref={containerRef}
      className="relative w-full bg-[#f5f5f7] dark:bg-zinc-950 transition-colors duration-300"
    >
      {/* Sticky 360° Interactive Canvas Viewport */}
      <div className="sticky top-0 h-screen w-full overflow-hidden flex flex-col justify-between">
        {/* Top Interactive Telemetry & Mode Bar inside Sticky Viewport */}
        <div className="relative z-20 max-w-7xl w-full mx-auto px-6 pt-20 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-xs text-zinc-600 dark:text-zinc-400 font-mono-tabular">
            <span className="font-semibold text-zinc-900 dark:text-zinc-100">360° Hardware Inspector</span>
            <span aria-hidden="true">·</span>
            <span>Frame {String(currentFrame).padStart(3, '0')} / {TOTAL_FRAMES - 1}</span>
            <span aria-hidden="true">·</span>
            <span>Angle {rotationDegrees}°</span>
            <span aria-hidden="true">·</span>
            <span>{Math.min(100, Math.round((loadedCount / TOTAL_FRAMES) * 100))}% Streamed</span>
          </div>

          <div className="flex items-center gap-2">
            {manualOverride && (
              <button
                type="button"
                onClick={() => {
                  setManualOverride(false);
                  haptics.trigger('selection', 'Resumed Scroll-Sync Mode');
                }}
                className="px-3 py-1.5 text-xs font-medium rounded-lg border border-zinc-300 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/80 text-zinc-800 dark:text-zinc-200 hover:border-zinc-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Resume Scroll Sync
              </button>
            )}
            <div className="hidden sm:flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
              <Hand className="w-3.5 h-3.5" style={{ color: theme.accent }} />
              <span>Drag headset or scroll to rotate with haptic detents</span>
            </div>
          </div>
        </div>

        {/* Center 360 Canvas */}
        <div className="relative flex-1 w-full flex items-center justify-center">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            className={`w-full h-full max-w-6xl max-h-[75vh] touch-pan-y ${
              isDragging ? 'cursor-grabbing' : 'cursor-grab'
            }`}
          />

          {/* Floating Active Callout Card for Immediate Clarity */}
          <div className="pointer-events-none absolute inset-x-0 bottom-24 z-20 max-w-7xl mx-auto px-6 flex justify-between items-end">
            <div
              className={`pointer-events-auto max-w-md p-6 rounded-2xl border backdrop-blur-xl transition-all duration-200 border-zinc-200/80 dark:border-zinc-800/80 bg-white/85 dark:bg-zinc-900/85 shadow-sm ${
                activeCallout.alignment === 'right' ? 'ml-auto' : 'mr-auto'
              }`}
            >
              <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400 mb-2 font-mono-tabular">
                <span style={{ color: theme.accent }} className="font-semibold">
                  {activeCallout.number}
                </span>
                <span aria-hidden="true">·</span>
                <span>{activeCallout.specMetric}</span>
              </div>
              <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-1.5">
                {activeCallout.title}
              </h3>
              <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
                {activeCallout.description}
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Digital Crown Scrubber & Quick Callout Jumpers */}
        <div className="relative z-20 max-w-5xl w-full mx-auto px-6 pb-6">
          <div className="p-3 rounded-2xl border border-zinc-200/90 dark:border-zinc-800/90 bg-white/85 dark:bg-zinc-900/85 backdrop-blur-md flex flex-col gap-3">
            <div className="flex items-center gap-4">
              <Rotate3d className="w-4 h-4 shrink-0" style={{ color: theme.accent }} />
              <input
                type="range"
                min={0}
                max={TOTAL_FRAMES - 1}
                value={currentFrame}
                aria-label="Scrub 360 degree hardware view"
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  setManualOverride(true);
                  setCurrentFrame(val);
                  if (Math.abs(val - lastHapticFrameRef.current) >= 3) {
                    lastHapticFrameRef.current = val;
                    haptics.trigger('crown', `Digital Crown Scrub · Frame ${val}`);
                  }
                }}
                className="w-full accent-orange-500 cursor-pointer h-1.5 bg-zinc-200 dark:bg-zinc-800 rounded-lg"
                style={{ accentColor: theme.accent }}
              />
              <span className="text-xs font-mono-tabular text-zinc-600 dark:text-zinc-400 w-12 text-right shrink-0">
                {rotationDegrees}°
              </span>
            </div>

            <div className="flex items-center justify-between gap-1 overflow-x-auto pb-0.5">
              {HARDWARE_CALLOUTS.map((callout) => {
                const isActive = activeCallout.id === callout.id;
                return (
                  <button
                    key={callout.id}
                    type="button"
                    onClick={() => jumpToCallout(callout)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'text-white shadow-xs'
                        : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800/60'
                    }`}
                    style={isActive ? { backgroundColor: theme.accent } : undefined}
                  >
                    {callout.number}. {callout.title.replace('.', '')}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Scroll-Triggered Callout Anchors (#page8 through #page13 from original repo) */}
      <div className="relative z-10 pointer-events-none">
        {HARDWARE_CALLOUTS.map((callout) => (
          <div
            key={callout.pageId}
            id={callout.pageId}
            className="h-[65vh] w-full max-w-7xl mx-auto px-6 flex items-center"
          >
            <div className="sr-only">
              <h2>{callout.title}</h2>
              <p>{callout.description}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
