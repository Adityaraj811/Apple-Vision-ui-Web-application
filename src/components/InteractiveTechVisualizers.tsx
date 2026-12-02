import React, { useEffect, useRef, useState } from 'react';
import { VisionTheme } from '../types/theme';
import { haptics } from '../utils/haptics';
import { Eye, Compass, Cpu, Hand } from 'lucide-react';

interface TechVisualizersProps {
  theme: VisionTheme;
}

export const InteractiveTechVisualizers: React.FC<TechVisualizersProps> = ({ theme }) => {
  // #page21 Eye Tracking State
  const eyeCanvasRef = useRef<HTMLCanvasElement>(null);
  const [eyeXray, setEyeXray] = useState<number>(85);
  const gazePosRef = useRef<{ x: number; y: number }>({ x: 0.5, y: 0.5 });

  // #page22 Sensor Array State
  const sensorCanvasRef = useRef<HTMLCanvasElement>(null);
  const [sensorXray, setSensorXray] = useState<number>(85);
  const [activeSensorFilter, setActiveSensorFilter] = useState<'all' | 'lidar' | 'hand' | 'slam'>('all');

  // #page23 Dual-Chip M2 + R1 State
  const chipCanvasRef = useRef<HTMLCanvasElement>(null);
  const [chipBoost, setChipBoost] = useState<boolean>(false);

  // 1. #page21 Eye Tracking Canvas Animation Loop
  useEffect(() => {
    const canvas = eyeCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let t = 0;

    const renderEyeTracking = () => {
      t += 0.025;
      const dpr = window.devicePixelRatio || 1;
      const w = canvas.clientWidth || 800;
      const h = canvas.clientHeight || 460;
      // canvas.width is an integer; compare rounded sizes or fractional DPRs
      // (1.25, 1.5, 2.625…) reallocate the backing store every frame.
      const backingW = Math.round(w * dpr);
      const backingH = Math.round(h * dpr);
      if (canvas.width !== backingW || canvas.height !== backingH) {
        canvas.width = backingW;
        canvas.height = backingH;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      // Deep studio obsidian background
      ctx.fillStyle = '#070709';
      ctx.fillRect(0, 0, w, h);

      const cx = w / 2;
      const cy = h / 2;
      const eyeSpacing = Math.min(w * 0.21, 165);
      const lensRadius = Math.min(w * 0.14, 110);
      const xrayAlpha = eyeXray / 100;

      // Subtle headset bridge silhouette
      ctx.beginPath();
      ctx.roundRect(cx - eyeSpacing - lensRadius * 1.35, cy - lensRadius * 1.25, (eyeSpacing + lensRadius * 1.35) * 2, lensRadius * 2.5, lensRadius * 1.15);
      ctx.fillStyle = '#111116';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.stroke();

      // Render Left and Right Ocular Assemblies
      [-1, 1].forEach((side) => {
        const ex = cx + side * eyeSpacing;
        const ey = cy;

        // Catadioptric 3-element lens depth rings
        [1.0, 0.82, 0.64].forEach((scale, idx) => {
          ctx.beginPath();
          ctx.arc(ex, ey, lensRadius * scale, 0, Math.PI * 2);
          ctx.fillStyle = idx === 0 ? '#0c0c12' : idx === 1 ? '#131420' : '#090a10';
          ctx.fill();
          ctx.lineWidth = 1.2;
          ctx.strokeStyle = `rgba(255,255,255,${0.08 + idx * 0.05})`;
          ctx.stroke();
        });

        // Gaze-reactive iris / foveated target
        const gx = ex + (gazePosRef.current.x - 0.5) * lensRadius * 0.55;
        const gy = ey + (gazePosRef.current.y - 0.5) * lensRadius * 0.55;

        const irisGrad = ctx.createRadialGradient(gx, gy, 4, gx, gy, lensRadius * 0.45);
        irisGrad.addColorStop(0, theme.accent);
        irisGrad.addColorStop(0.5, 'rgba(59, 130, 246, 0.35)');
        irisGrad.addColorStop(1, 'transparent');
        ctx.fillStyle = irisGrad;
        ctx.beginPath();
        ctx.arc(gx, gy, lensRadius * 0.45, 0, Math.PI * 2);
        ctx.fill();

        // Foveated reticle
        ctx.beginPath();
        ctx.arc(gx, gy, 14, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255,255,255,0.65)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // X-Ray Layer: 16 Invisible Infrared LEDs + 2 IR Cameras per eye
        if (xrayAlpha > 0.02) {
          ctx.save();
          ctx.globalAlpha = xrayAlpha;

          const numLeds = 16;
          for (let i = 0; i < numLeds; i++) {
            const angle = (i / numLeds) * Math.PI * 2 + t * 0.2;
            const lx = ex + Math.cos(angle) * (lensRadius * 0.92);
            const ly = ey + Math.sin(angle) * (lensRadius * 0.92);

            // Ray from LED to corneal reflection on gaze target
            ctx.beginPath();
            ctx.moveTo(lx, ly);
            ctx.lineTo(gx + Math.cos(angle) * 8, gy + Math.sin(angle) * 8);
            ctx.strokeStyle = theme.accentSoft;
            ctx.lineWidth = 1;
            ctx.stroke();

            // LED emitter node
            ctx.beginPath();
            ctx.arc(lx, ly, 3.8, 0, Math.PI * 2);
            ctx.fillStyle = theme.accent;
            ctx.fill();
          }

          // 2 High-Speed IR Eye-Tracking Cameras at bottom corners of each ocular
          [-0.65, 0.65].forEach((camAng) => {
            const camX = ex + Math.sin(camAng) * (lensRadius * 1.06);
            const camY = ey + Math.cos(camAng) * (lensRadius * 1.06);
            ctx.beginPath();
            ctx.arc(camX, camY, 7, 0, Math.PI * 2);
            ctx.fillStyle = '#38bdf8';
            ctx.fill();
            ctx.lineWidth = 2;
            ctx.strokeStyle = '#ffffff';
            ctx.stroke();
          });

          ctx.restore();
        }
      });

      // Telemetry caption inside canvas
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.font = '500 12px "JetBrains Mono", monospace';
      ctx.fillText(
        `IR ILLUMINATOR RING: ${eyeXray}% · GAZE VECTOR (${(gazePosRef.current.x * 2 - 1).toFixed(2)}, ${(gazePosRef.current.y * 2 - 1).toFixed(2)})`,
        24,
        h - 20
      );

      ctx.restore();
      animId = requestAnimationFrame(renderEyeTracking);
    };

    animId = requestAnimationFrame(renderEyeTracking);
    return () => cancelAnimationFrame(animId);
  }, [eyeXray, theme.accent, theme.accentSoft]);

  // 2. #page22 12-Camera & 5-Sensor Array X-Ray Animation Loop
  useEffect(() => {
    const canvas = sensorCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let t = 0;

    const SENSORS = [
      { id: 'main-l', name: 'Main High-Res Left', group: 'lidar', x: -0.36, y: 0.04, r: 14, color: '#38bdf8' },
      { id: 'main-r', name: 'Main High-Res Right', group: 'lidar', x: 0.36, y: 0.04, r: 14, color: '#38bdf8' },
      { id: 'lidar', name: 'LiDAR Scanner', group: 'lidar', x: 0.0, y: 0.02, r: 17, color: theme.accent },
      { id: 'truedepth', name: 'TrueDepth Camera', group: 'lidar', x: 0.0, y: -0.22, r: 12, color: theme.accent },
      { id: 'slam-tl', name: 'World Tracking TL', group: 'slam', x: -0.68, y: -0.18, r: 10, color: '#10b981' },
      { id: 'slam-tr', name: 'World Tracking TR', group: 'slam', x: 0.68, y: -0.18, r: 10, color: '#10b981' },
      { id: 'slam-sl', name: 'Side SLAM Left', group: 'slam', x: -0.82, y: 0.08, r: 11, color: '#10b981' },
      { id: 'slam-sr', name: 'Side SLAM Right', group: 'slam', x: 0.82, y: 0.08, r: 11, color: '#10b981' },
      { id: 'hand-l', name: 'Downward Hand Cam L', group: 'hand', x: -0.52, y: 0.36, r: 11, color: '#f59e0b' },
      { id: 'hand-r', name: 'Downward Hand Cam R', group: 'hand', x: 0.52, y: 0.36, r: 11, color: '#f59e0b' },
    ];

    const renderSensorArray = () => {
      t += 0.03;
      const dpr = window.devicePixelRatio || 1;
      const w = canvas.clientWidth || 800;
      const h = canvas.clientHeight || 460;
      // canvas.width is an integer; compare rounded sizes or fractional DPRs
      // (1.25, 1.5, 2.625…) reallocate the backing store every frame.
      const backingW = Math.round(w * dpr);
      const backingH = Math.round(h * dpr);
      if (canvas.width !== backingW || canvas.height !== backingH) {
        canvas.width = backingW;
        canvas.height = backingH;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      ctx.fillStyle = '#070709';
      ctx.fillRect(0, 0, w, h);

      const cx = w / 2;
      const cy = h / 2;
      const visorW = Math.min(w * 0.72, 580);
      const visorH = Math.min(h * 0.54, 240);
      const xrayAlpha = sensorXray / 100;

      // Ambient glow behind headset
      const glow = ctx.createRadialGradient(cx, cy, 20, cx, cy, visorW * 0.75);
      glow.addColorStop(0, theme.accentSoft);
      glow.addColorStop(1, 'transparent');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      // Aluminum Alloy Outer Frame
      ctx.beginPath();
      ctx.roundRect(cx - visorW / 2 - 8, cy - visorH / 2 - 8, visorW + 16, visorH + 16, visorH * 0.48);
      const frameGrad = ctx.createLinearGradient(cx - visorW / 2, cy - visorH / 2, cx + visorW / 2, cy + visorH / 2);
      frameGrad.addColorStop(0, '#52525b');
      frameGrad.addColorStop(0.5, '#d4d4d8');
      frameGrad.addColorStop(1, '#3f3f46');
      ctx.fillStyle = frameGrad;
      ctx.fill();

      // Laminated Front Glass Visor
      ctx.beginPath();
      ctx.roundRect(cx - visorW / 2, cy - visorH / 2, visorW, visorH, visorH * 0.46);
      const glassGrad = ctx.createLinearGradient(cx, cy - visorH / 2, cx, cy + visorH / 2);
      glassGrad.addColorStop(0, '#18181f');
      glassGrad.addColorStop(0.5, '#09090d');
      glassGrad.addColorStop(1, '#14141b');
      ctx.fillStyle = glassGrad;
      ctx.fill();

      // Nose bridge indent at bottom center
      ctx.beginPath();
      ctx.arc(cx, cy + visorH / 2 + 18, 46, Math.PI * 1.15, Math.PI * 1.85);
      ctx.fillStyle = '#070709';
      ctx.fill();

      // Draw X-Ray Sensor Array & Field-of-View Cones
      if (xrayAlpha > 0.02) {
        ctx.save();
        ctx.globalAlpha = xrayAlpha;

        // Internal copper & carbon optical chassis lines
        ctx.strokeStyle = 'rgba(255,255,255,0.12)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx - visorW * 0.42, cy);
        ctx.lineTo(cx + visorW * 0.42, cy);
        ctx.stroke();

        SENSORS.forEach((s, idx) => {
          const isMatched = activeSensorFilter === 'all' || activeSensorFilter === s.group;
          const sx = cx + s.x * (visorW * 0.5);
          const sy = cy + s.y * (visorH * 0.5);

          ctx.save();
          ctx.globalAlpha = xrayAlpha * (isMatched ? 1 : 0.2);

          // Expanding LiDAR / Camera Field-of-View Cone
          const pulseR = s.r + ((t * 18 + idx * 9) % 34);
          ctx.beginPath();
          ctx.arc(sx, sy, pulseR, 0, Math.PI * 2);
          ctx.strokeStyle = s.color;
          ctx.lineWidth = 1.2;
          ctx.stroke();

          // Sensor Optical Barrel
          ctx.beginPath();
          ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
          ctx.fillStyle = '#09090b';
          ctx.fill();
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = s.color;
          ctx.stroke();

          // Inner glass aperture glint
          ctx.beginPath();
          ctx.arc(sx, sy, s.r * 0.45, 0, Math.PI * 2);
          ctx.fillStyle = s.color;
          ctx.fill();

          if (isMatched && w >= 600) {
            ctx.fillStyle = '#f4f4f5';
            ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(s.name, sx, sy + s.r + 14);
          }

          ctx.restore();
        });

        ctx.restore();
      }

      // Specular glass highlight reflection across visor
      ctx.beginPath();
      ctx.ellipse(cx, cy - visorH * 0.28, visorW * 0.38, visorH * 0.12, 0, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,255,255,${0.08 * (1 - xrayAlpha * 0.5)})`;
      ctx.fill();

      ctx.restore();
      animId = requestAnimationFrame(renderSensorArray);
    };

    animId = requestAnimationFrame(renderSensorArray);
    return () => cancelAnimationFrame(animId);
  }, [sensorXray, activeSensorFilter, theme.accent, theme.accentSoft]);

  // 3. #page23 Dual-Chip M2 + R1 Silicon Engine Animation Loop
  useEffect(() => {
    const canvas = chipCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let t = 0;

    const renderDualChip = () => {
      t += chipBoost ? 0.065 : 0.028;
      const dpr = window.devicePixelRatio || 1;
      const w = canvas.clientWidth || 800;
      const h = canvas.clientHeight || 400;
      // canvas.width is an integer; compare rounded sizes or fractional DPRs
      // (1.25, 1.5, 2.625…) reallocate the backing store every frame.
      const backingW = Math.round(w * dpr);
      const backingH = Math.round(h * dpr);
      if (canvas.width !== backingW || canvas.height !== backingH) {
        canvas.width = backingW;
        canvas.height = backingH;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      ctx.fillStyle = '#070709';
      ctx.fillRect(0, 0, w, h);

      const cx = w / 2;
      const cy = h / 2;
      const chipSize = Math.min(w * 0.22, 165);
      const m2X = cx - chipSize * 0.85;
      const r1X = cx + chipSize * 0.85;

      // High-speed 12ms Photon-to-Photon Interconnect Data Bus Lines
      for (let i = -4; i <= 4; i++) {
        const yOff = cy + i * 12;
        ctx.beginPath();
        ctx.moveTo(m2X + chipSize / 2, yOff);
        ctx.lineTo(r1X - chipSize / 2, yOff);
        ctx.strokeStyle = 'rgba(255,255,255,0.12)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Streaming telemetry packet along bus
        const packetProgress = ((t * 0.9 + (i + 4) * 0.13) % 1);
        const px = (r1X - chipSize / 2) - packetProgress * (r1X - m2X - chipSize);
        ctx.beginPath();
        ctx.arc(px, yOff, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = i % 2 === 0 ? theme.accent : '#38bdf8';
        ctx.fill();
      }

      // Draw M2 & R1 Silicon Packages
      [
        { x: m2X, title: 'M2', sub: '10-Core GPU · 16-Core Neural', accent: '#38bdf8' },
        { x: r1X, title: 'R1', sub: '12ms Sensor Stream Processor', accent: theme.accent },
      ].forEach((chip) => {
        // Outer metallic substrate
        ctx.beginPath();
        ctx.roundRect(chip.x - chipSize / 2, cy - chipSize / 2, chipSize, chipSize, 18);
        ctx.fillStyle = '#141418';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = chip.accent;
        ctx.stroke();

        // Internal silicon die grid
        const inner = chipSize * 0.76;
        ctx.strokeStyle = 'rgba(255,255,255,0.08)';
        ctx.lineWidth = 1;
        for (let g = -inner / 2; g <= inner / 2; g += 16) {
          ctx.beginPath();
          ctx.moveTo(chip.x + g, cy - inner / 2);
          ctx.lineTo(chip.x + g, cy + inner / 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(chip.x - inner / 2, cy + g);
          ctx.lineTo(chip.x + inner / 2, cy + g);
          ctx.stroke();
        }

        // Silicon Typography
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(chip.title, chip.x, cy + 6);

        ctx.fillStyle = '#a1a1aa';
        ctx.font = '500 11px "JetBrains Mono", monospace';
        ctx.fillText(chip.sub, chip.x, cy + chipSize / 2 + 24);
      });

      ctx.restore();
      animId = requestAnimationFrame(renderDualChip);
    };

    animId = requestAnimationFrame(renderDualChip);
    return () => cancelAnimationFrame(animId);
  }, [chipBoost, theme.accent]);

  return (
    <>
      {/* #page21 — Interactive Eye Tracking IR Array Visualizer */}
      <section id="page21" className="py-24 px-6 bg-black text-white border-t border-zinc-900">
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="text-xs font-mono-tabular mb-2" style={{ color: theme.accent }}>
                04. Responsive, Precision Eye Tracking
              </div>
              <h3 className="text-2xl sm:text-4xl font-bold tracking-tight">
                High-performance LEDs &amp; infrared cameras.
              </h3>
              <p className="text-sm text-zinc-400 mt-1">
                Move your cursor across the optical lenses below to simulate real-time gaze tracking and adjust the IR X-Ray slider.
              </p>
            </div>

            <div className="flex items-center gap-3 bg-zinc-900 px-4 py-2.5 rounded-xl border border-zinc-800">
              <Eye className="w-4 h-4" style={{ color: theme.accent }} />
              <span className="text-xs text-zinc-300">IR Illuminator X-Ray</span>
              <input
                type="range"
                min={0}
                max={100}
                value={eyeXray}
                aria-label="Toggle Eye Tracking IR array reveal"
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  setEyeXray(val);
                  haptics.trigger('crown', `Eye Tracking X-Ray ${val}%`);
                }}
                className="w-28 cursor-pointer h-1.5 bg-zinc-700 rounded-lg"
                style={{ accentColor: theme.accent }}
              />
              <span className="text-xs font-mono-tabular text-zinc-400 w-9 text-right">
                {eyeXray}%
              </span>
            </div>
          </div>

          <div
            onPointerMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              gazePosRef.current = {
                x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
                y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
              };
            }}
            className="relative w-full h-[460px] rounded-3xl overflow-hidden border border-zinc-800 bg-zinc-950 cursor-crosshair"
          >
            <canvas ref={eyeCanvasRef} className="w-full h-full block" />
          </div>
        </div>
      </section>

      {/* #page22 — Interactive 12-Camera & 5-Sensor Array X-Ray Visualizer */}
      <section id="page22" className="py-24 px-6 bg-black text-white border-t border-zinc-900">
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="text-xs font-mono-tabular mb-2" style={{ color: theme.accent }}>
                05. A Sophisticated Sensor Array
              </div>
              <h3 className="text-2xl sm:text-4xl font-bold tracking-tight">
                12 cameras. 5 sensors. 6 microphones.
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Filter Tabs for Sensor Subsystems */}
              <div className="flex items-center gap-1 p-1 rounded-xl bg-zinc-900 border border-zinc-800">
                {[
                  { id: 'all', label: 'All Sensors' },
                  { id: 'lidar', label: 'LiDAR + Main' },
                  { id: 'slam', label: 'World SLAM' },
                  { id: 'hand', label: 'Hand Tracking' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setActiveSensorFilter(tab.id as typeof activeSensorFilter);
                      if (sensorXray < 40) setSensorXray(90);
                      haptics.trigger('selection', `Sensor Group: ${tab.label}`);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      activeSensorFilter === tab.id
                        ? 'bg-zinc-800 text-white'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-3 bg-zinc-900 px-4 py-2 rounded-xl border border-zinc-800">
                <Compass className="w-4 h-4" style={{ color: theme.accent }} />
                <span className="text-xs text-zinc-300">Sensor Array X-Ray</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={sensorXray}
                  aria-label="Toggle Sensor Array reveal"
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    setSensorXray(val);
                    haptics.trigger('crown', `Sensor Array X-Ray ${val}%`);
                  }}
                  className="w-28 cursor-pointer h-1.5 bg-zinc-700 rounded-lg"
                  style={{ accentColor: theme.accent }}
                />
                <span className="text-xs font-mono-tabular text-zinc-400 w-9 text-right">
                  {sensorXray}%
                </span>
              </div>
            </div>
          </div>

          <div className="relative w-full h-[460px] rounded-3xl overflow-hidden border border-zinc-800 bg-zinc-950">
            <canvas ref={sensorCanvasRef} className="w-full h-full block" />
          </div>
        </div>
      </section>

      {/* #page23 — Revolutionary Dual-Chip Performance (M2 + R1) */}
      <section id="page23" className="py-24 px-6 bg-black text-white border-t border-zinc-900">
        <div className="max-w-6xl mx-auto space-y-10 text-center">
          <div className="max-w-2xl mx-auto space-y-3">
            <div className="text-xs font-mono-tabular" style={{ color: theme.accent }}>
              06. Apple Silicon Dual-Chip Architecture
            </div>
            <h2 className="text-3xl sm:text-5xl font-bold tracking-tight">
              Revolutionary dual‑chip performance.
            </h2>
            <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
              A unique dual‑chip design enables the spatial experiences on Apple Vision Pro. The powerful M2 chip simultaneously runs visionOS, executes advanced computer vision algorithms, and delivers stunning graphics, while the brand-new R1 chip processes input from the cameras, sensors, and microphones, streaming images to the displays within 12 milliseconds.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  setChipBoost(!chipBoost);
                  haptics.trigger('heavy', chipBoost ? 'Standard Bus Clock' : '12ms Real-Time Sensor Overdrive');
                }}
                className="px-4 py-2 rounded-xl border border-zinc-700 bg-zinc-900 hover:border-zinc-500 text-xs font-semibold text-white cursor-pointer"
              >
                {chipBoost ? 'Bus Simulation: Overdrive (256 GB/s)' : 'Simulate High-Bandwidth R1 Stream'}
              </button>
            </div>
          </div>

          <div className="relative w-full h-[380px] rounded-3xl overflow-hidden border border-zinc-800 bg-zinc-950">
            <canvas ref={chipCanvasRef} className="w-full h-full block" />
          </div>

          {/* Quantitative Silicon Proof Row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-left pt-2">
            <div className="p-5 rounded-2xl border border-zinc-800 bg-zinc-900/50">
              <div className="text-2xl font-bold font-mono-tabular text-white">12 ms</div>
              <div className="text-xs text-zinc-400 mt-1">
                Photon-to-photon R1 sensor latency (8x faster than a blink)
              </div>
            </div>
            <div className="p-5 rounded-2xl border border-zinc-800 bg-zinc-900/50">
              <div className="text-2xl font-bold font-mono-tabular text-white">23M</div>
              <div className="text-xs text-zinc-400 mt-1">
                Micro-OLED pixels across two postage-stamp displays
              </div>
            </div>
            <div className="p-5 rounded-2xl border border-zinc-800 bg-zinc-900/50">
              <div className="text-2xl font-bold font-mono-tabular text-white">256 GB/s</div>
              <div className="text-xs text-zinc-400 mt-1">
                Unified memory bandwidth for real-time 3D raytracing
              </div>
            </div>
            <div className="p-5 rounded-2xl border border-zinc-800 bg-zinc-900/50">
              <div className="text-2xl font-bold font-mono-tabular text-white">90–100 Hz</div>
              <div className="text-xs text-zinc-400 mt-1">
                Adaptive micro-OLED refresh rate with 24fps judder-free cinema
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};
