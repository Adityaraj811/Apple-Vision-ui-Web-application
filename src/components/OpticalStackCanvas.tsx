import React, { useEffect, useRef, useState, useCallback } from 'react';
import { VisionTheme } from '../types/theme';
import { haptics } from '../utils/haptics';
import { Layers, SlidersHorizontal } from 'lucide-react';

interface OpticalStackCanvasProps {
  theme: VisionTheme;
  isDark: boolean;
}

const OPTICAL_LAYERS = [
  {
    name: '01. Laminated Optical Glass',
    spec: 'Polished atomically smooth · Optical surface for 12 cameras',
    offsetFactor: -1.4,
    radiusRx: 145,
    radiusRy: 78,
  },
  {
    name: '02. TrueDepth & IR Tracking Array',
    spec: 'LED illuminators · High-speed infrared eye tracking rings',
    offsetFactor: -0.7,
    radiusRx: 122,
    radiusRy: 66,
  },
  {
    name: '03. Three-Element Catadioptric Lens',
    spec: 'Edge-to-edge sharpness · Wide field of view focal geometry',
    offsetFactor: 0,
    radiusRx: 105,
    radiusRy: 58,
  },
  {
    name: '04. 23M-Pixel Micro-OLED Display',
    spec: '7.5-micron pixel pitch · 64 pixels per single iPhone pixel',
    offsetFactor: 0.75,
    radiusRx: 88,
    radiusRy: 48,
  },
  {
    name: '05. Dual-Chip M2 + R1 Silicon Engine',
    spec: '12ms photon-to-photon latency · 256GB/s memory bandwidth',
    offsetFactor: 1.45,
    radiusRx: 98,
    radiusRy: 54,
  },
];

export const OpticalStackCanvas: React.FC<OpticalStackCanvasProps> = ({ theme, isDark }) => {
  const sectionRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Frame 1 to 25 matching user's original script.js canvas1() 25-frame sequence
  const [frame, setFrame] = useState<number>(12);
  const [selectedLayerIdx, setSelectedLayerIdx] = useState<number | null>(null);
  const lastHapticFrameRef = useRef<number>(12);

  const drawOpticalStack = useCallback(
    (currentFrame: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = window.devicePixelRatio || 1;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      // canvas.width is an integer; compare rounded sizes or fractional DPRs
      // (1.25, 1.5, 2.625…) reallocate the backing store every frame.
      const backingW = Math.round(width * dpr);
      const backingH = Math.round(height * dpr);
      if (canvas.width !== backingW || canvas.height !== backingH) {
        canvas.width = backingW;
        canvas.height = backingH;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      // Background
      ctx.fillStyle = isDark ? '#050507' : '#111115';
      ctx.fillRect(0, 0, width, height);

      const cx = width / 2;
      const cy = height / 2;
      const expansion = (currentFrame - 1) / 24; // 0.0 to 1.0 across 25 frames
      const maxSpread = Math.min(width * 0.22, 210);

      // Ambient optical glow
      const glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.min(width, height) * 0.55);
      glow.addColorStop(0, theme.accentSoft);
      glow.addColorStop(0.5, 'rgba(99, 102, 241, 0.06)');
      glow.addColorStop(1, 'transparent');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

      // Draw optical ray-tracing axis lines connecting the dual eyes
      const eyeOffsets = [-55, 55];
      eyeOffsets.forEach((eyeY) => {
        ctx.beginPath();
        ctx.moveTo(cx - maxSpread * 1.6, cy + eyeY * 0.6);
        ctx.lineTo(cx + maxSpread * 1.6, cy + eyeY * 0.6);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
        ctx.setLineDash([4, 6]);
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.setLineDash([]);
      });

      // Draw each of the 5 optical architecture layers from back to front
      OPTICAL_LAYERS.slice()
        .reverse()
        .forEach((layer, revIdx) => {
          const originalIdx = OPTICAL_LAYERS.length - 1 - revIdx;
          const isHighlighted = selectedLayerIdx === null || selectedLayerIdx === originalIdx;
          const xPos = cx + layer.offsetFactor * maxSpread * (0.25 + expansion * 0.85);
          const alpha = isHighlighted ? 1 : 0.28;

          ctx.save();
          ctx.globalAlpha = alpha;

          // Isometric 3D Dual-Eye Optical Module Plate
          const rx = layer.radiusRx * (width < 640 ? 0.68 : 1);
          const ry = layer.radiusRy * (width < 640 ? 0.68 : 1);

          // Outer glow rim on layer
          ctx.beginPath();
          ctx.ellipse(xPos, cy, rx * 0.42, ry * 1.35, 0, 0, Math.PI * 2);
          const plateGrad = ctx.createLinearGradient(xPos - rx * 0.4, cy - ry, xPos + rx * 0.4, cy + ry);
          if (originalIdx === 3) {
            // Micro-OLED emissive layer
            plateGrad.addColorStop(0, theme.accent);
            plateGrad.addColorStop(0.5, 'rgba(99, 102, 241, 0.65)');
            plateGrad.addColorStop(1, theme.accentSoft);
          } else {
            plateGrad.addColorStop(0, 'rgba(255, 255, 255, 0.16)');
            plateGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.04)');
            plateGrad.addColorStop(1, 'rgba(255, 255, 255, 0.12)');
          }
          ctx.fillStyle = plateGrad;
          ctx.fill();
          ctx.lineWidth = selectedLayerIdx === originalIdx ? 2.2 : 1.2;
          ctx.strokeStyle =
            originalIdx === 3 || selectedLayerIdx === originalIdx
              ? theme.accent
              : 'rgba(255, 255, 255, 0.28)';
          ctx.stroke();

          // Micro-OLED pixel grid texture on Layer 04
          if (originalIdx === 3) {
            ctx.save();
            ctx.clip();
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
            ctx.lineWidth = 0.5;
            for (let gx = xPos - 50; gx <= xPos + 50; gx += 6) {
              ctx.beginPath();
              ctx.moveTo(gx, cy - 110);
              ctx.lineTo(gx, cy + 110);
              ctx.stroke();
            }
            for (let gy = cy - 110; gy <= cy + 110; gy += 6) {
              ctx.beginPath();
              ctx.moveTo(xPos - 50, gy);
              ctx.lineTo(xPos + 50, gy);
              ctx.stroke();
            }
            ctx.restore();
          }

          // Callout Leader Line & Label when expanded
          if (expansion > 0.25 && width >= 640) {
            const labelY = originalIdx % 2 === 0 ? cy - ry * 1.48 - 22 : cy + ry * 1.48 + 26;
            ctx.beginPath();
            ctx.moveTo(xPos, originalIdx % 2 === 0 ? cy - ry * 1.32 : cy + ry * 1.32);
            ctx.lineTo(xPos, labelY + (originalIdx % 2 === 0 ? 8 : -12));
            ctx.strokeStyle = selectedLayerIdx === originalIdx ? theme.accent : 'rgba(255,255,255,0.3)';
            ctx.lineWidth = 1;
            ctx.stroke();

            ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
            ctx.fillStyle = selectedLayerIdx === originalIdx ? theme.accent : '#f4f4f5';
            ctx.textAlign = 'center';
            ctx.fillText(layer.name, xPos, labelY);
          }

          ctx.restore();
        });

      ctx.restore();
    },
    [isDark, selectedLayerIdx, theme.accent, theme.accentSoft]
  );

  useEffect(() => {
    drawOpticalStack(frame);
  }, [frame, drawOpticalStack]);

  // Scroll-linked animation across #page18
  useEffect(() => {
    const onScroll = () => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const windowH = window.innerHeight;
      if (rect.top <= windowH && rect.bottom >= 0) {
        const progress = Math.max(0, Math.min(1, (windowH - rect.top) / (windowH + rect.height * 0.6)));
        const nextFrame = Math.max(1, Math.min(25, Math.round(1 + progress * 24)));
        setFrame(nextFrame);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div ref={sectionRef} className="w-full bg-zinc-950 text-zinc-100">
      {/* #page18 Interactive Exploded Optical Canvas */}
      <div id="page18" className="relative min-h-[88vh] w-full flex flex-col justify-between py-12 px-6 max-w-7xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800/80 pb-4">
          <div className="flex items-center gap-2 text-xs text-zinc-400 font-mono-tabular">
            <Layers className="w-4 h-4" style={{ color: theme.accent }} />
            <span className="text-zinc-200 font-semibold">Optical Stack Exploded View</span>
            <span aria-hidden="true">·</span>
            <span>Sequence Frame {String(frame).padStart(2, '0')} / 25</span>
            <span aria-hidden="true">·</span>
            <span>23 Million Pixels (Micro-OLED)</span>
          </div>

          <div className="flex items-center gap-3">
            <SlidersHorizontal className="w-3.5 h-3.5 text-zinc-400" />
            <span className="text-xs text-zinc-400">Explosion Factor</span>
            <input
              type="range"
              min={1}
              max={25}
              value={frame}
              aria-label="Adjust optical stack explosion factor"
              onChange={(e) => {
                const next = parseInt(e.target.value, 10);
                setFrame(next);
                if (Math.abs(next - lastHapticFrameRef.current) >= 1) {
                  lastHapticFrameRef.current = next;
                  haptics.trigger('crown', `Optical Stack Frame ${next}/25`);
                }
              }}
              className="w-36 cursor-pointer h-1.5 bg-zinc-800 rounded-lg"
              style={{ accentColor: theme.accent }}
            />
          </div>
        </div>

        {/* Interactive Canvas */}
        <div className="relative w-full h-[52vh] min-h-[360px] my-4">
          <canvas ref={canvasRef} className="w-full h-full rounded-2xl border border-zinc-900" />
        </div>

        {/* Interactive Optical Layer Selector Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {OPTICAL_LAYERS.map((layer, idx) => {
            const isSelected = selectedLayerIdx === idx;
            return (
              <button
                key={layer.name}
                type="button"
                onClick={() => {
                  const next = isSelected ? null : idx;
                  setSelectedLayerIdx(next);
                  if (frame < 15) setFrame(22);
                  haptics.trigger('selection', `Selected ${layer.name}`);
                }}
                className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-zinc-900 border-zinc-600'
                    : 'bg-zinc-900/40 border-zinc-800/80 hover:border-zinc-700'
                }`}
                style={isSelected ? { borderColor: theme.accent } : undefined}
              >
                <div className="text-xs font-semibold text-zinc-100 mb-1 truncate">{layer.name}</div>
                <div className="text-xs text-zinc-400 leading-snug">{layer.spec}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* #page19 from original repo */}
      <div
        id="page19"
        className="py-20 px-6 text-center max-w-3xl mx-auto flex flex-col items-center justify-center"
      >
        <h2
          className="text-3xl sm:text-4xl font-bold tracking-tight text-white mb-4"
          style={{ textWrap: 'balance' }}
        >
          More pixels than a 4K TV. For each eye.
        </h2>
        <p className="text-base sm:text-lg text-zinc-400 leading-relaxed">
          The custom micro‑OLED display system features 23 million pixels, delivering stunning resolution and colors. And a specially designed three‑element lens creates the feeling of a display that’s everywhere you look.
        </p>
      </div>
    </div>
  );
};
