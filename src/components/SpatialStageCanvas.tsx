import React, { useEffect, useRef } from 'react';
import { VisionTheme } from '../types/theme';

export type StageMode =
  | 'hero'
  | 'spatial-computing'
  | 'digital-canvas'
  | 'visionos-apps'
  | 'glass-top'
  | 'glass-side'
  | 'glass-forming'
  | 'light-seal'
  | 'spatial-audio';

interface SpatialStageCanvasProps {
  mode: StageMode;
  theme: VisionTheme;
  isDark?: boolean;
  paused?: boolean;
  className?: string;
}

export const SpatialStageCanvas: React.FC<SpatialStageCanvasProps> = ({
  mode,
  theme,
  isDark = true,
  paused = false,
  className = 'w-full h-full',
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let t = 0;

    const render = () => {
      if (!paused) {
        t += 0.022;
      }
      const dpr = window.devicePixelRatio || 1;
      const w = canvas.clientWidth || 800;
      const h = canvas.clientHeight || 500;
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

      const cx = w / 2;
      const cy = h / 2;

      // Base background
      ctx.fillStyle = isDark ? '#060609' : '#121217';
      ctx.fillRect(0, 0, w, h);

      // Ambient radial theme field
      const amb = ctx.createRadialGradient(cx, cy, 20, cx, cy, Math.max(w, h) * 0.65);
      amb.addColorStop(0, theme.accentSoft);
      amb.addColorStop(0.5, 'rgba(59, 130, 246, 0.07)');
      amb.addColorStop(1, 'transparent');
      ctx.fillStyle = amb;
      ctx.fillRect(0, 0, w, h);

      if (mode === 'hero' || mode === 'spatial-computing') {
        // 3D Perspective Spatial Grid Horizon + Floating Vision Pro Visor Silhouette
        ctx.strokeStyle = 'rgba(255,255,255,0.07)';
        ctx.lineWidth = 1;
        const horizonY = cy + 60;
        for (let i = -10; i <= 10; i++) {
          ctx.beginPath();
          ctx.moveTo(cx + i * 28, horizonY);
          ctx.lineTo(cx + i * 160, h);
          ctx.stroke();
        }
        for (let r = 1; r <= 7; r++) {
          const yRow = horizonY + Math.pow(r / 7, 1.8) * (h - horizonY);
          ctx.beginPath();
          ctx.moveTo(0, yRow);
          ctx.lineTo(w, yRow);
          ctx.stroke();
        }

        // Animated 3D Curved Visor Contour with EyeSight Lenticular Waves
        const visorRx = Math.min(w * 0.3, 250);
        const visorRy = Math.min(h * 0.2, 115);
        const floatY = cy - 20 + Math.sin(t * 1.4) * 8;

        ctx.save();
        ctx.beginPath();
        ctx.roundRect(cx - visorRx, floatY - visorRy, visorRx * 2, visorRy * 2, visorRy * 0.92);
        const visorGrad = ctx.createLinearGradient(cx - visorRx, floatY - visorRy, cx + visorRx, floatY + visorRy);
        visorGrad.addColorStop(0, '#27272a');
        visorGrad.addColorStop(0.45, '#09090b');
        visorGrad.addColorStop(1, '#18181b');
        ctx.fillStyle = visorGrad;
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = theme.accent;
        ctx.stroke();

        // EyeSight inner wave aura
        for (let wave = 0; wave < 3; wave++) {
          ctx.beginPath();
          const rScale = 0.55 + wave * 0.14 + Math.sin(t * 2 + wave) * 0.04;
          ctx.ellipse(cx, floatY, visorRx * rScale, visorRy * (rScale * 0.65), 0, 0, Math.PI * 2);
          ctx.strokeStyle = wave === 0 ? theme.accent : 'rgba(56, 189, 248, 0.35)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
        ctx.restore();
      } else if (mode === 'digital-canvas' || mode === 'visionos-apps') {
        // 3D Curved Floating Spatial Windows in Physical Space
        const cards = [
          { xOff: -240, yOff: -15, scale: 0.86, rot: 0.14, title: 'Safari · Spatial Web' },
          { xOff: 0, yOff: -35, scale: 1.0, rot: 0, title: 'Apple TV · 100ft Screen' },
          { xOff: 240, yOff: -15, scale: 0.86, rot: -0.14, title: 'Photos · Spatial Panorama' },
        ];

        cards.forEach((c, idx) => {
          const cw = Math.min(w * 0.26, 210) * c.scale;
          const ch = cw * 0.64;
          const x = cx + c.xOff * (w < 700 ? 0.55 : 1);
          const y = cy + c.yOff + Math.sin(t * 1.6 + idx) * 6;

          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(c.rot * 0.25);

          ctx.beginPath();
          ctx.roundRect(-cw / 2, -ch / 2, cw, ch, 16);
          ctx.fillStyle = 'rgba(24, 24, 32, 0.82)';
          ctx.fill();
          ctx.lineWidth = idx === 1 ? 2 : 1;
          ctx.strokeStyle = idx === 1 ? theme.accent : 'rgba(255,255,255,0.22)';
          ctx.stroke();

          // Window header bar
          ctx.fillStyle = 'rgba(255,255,255,0.75)';
          ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(c.title, 0, -ch / 2 + 22);

          // Window content preview lines
          ctx.fillStyle = idx === 1 ? theme.accentSoft : 'rgba(255,255,255,0.07)';
          ctx.beginPath();
          ctx.roundRect(-cw * 0.4, -ch * 0.1, cw * 0.8, ch * 0.42, 8);
          ctx.fill();

          // visionOS bottom grab bar
          ctx.fillStyle = 'rgba(255,255,255,0.45)';
          ctx.beginPath();
          ctx.roundRect(-26, ch / 2 + 8, 52, 4, 2);
          ctx.fill();

          ctx.restore();
        });
      } else if (mode === 'glass-top' || mode === 'glass-side' || mode === 'glass-forming') {
        // 3D Laminated Glass & Machined Aluminum Curvature Contour Lines
        const numCurves = 14;
        for (let i = 0; i < numCurves; i++) {
          const p = i / (numCurves - 1);
          ctx.beginPath();
          const spread = (p - 0.5) * Math.min(h * 0.55, 220);
          ctx.moveTo(cx - w * 0.36, cy + spread * 0.4);
          ctx.bezierCurveTo(
            cx - w * 0.15,
            cy - 110 + spread + Math.sin(t + i * 0.3) * 12,
            cx + w * 0.15,
            cy - 110 + spread + Math.cos(t + i * 0.3) * 12,
            cx + w * 0.36,
            cy + spread * 0.4
          );
          ctx.strokeStyle = i === 7 ? theme.accent : `rgba(255,255,255,${0.08 + (1 - Math.abs(p - 0.5)) * 0.25})`;
          ctx.lineWidth = i === 7 ? 2.5 : 1.2;
          ctx.stroke();
        }
      } else if (mode === 'light-seal') {
        // 3D Knitted Textile Mesh & Magnetic Attachment Ring
        const ringR = Math.min(w, h) * 0.32;
        for (let a = 0; a < 36; a++) {
          const ang = (a / 36) * Math.PI * 2 + t * 0.15;
          const x1 = cx + Math.cos(ang) * (ringR * 0.62);
          const y1 = cy + Math.sin(ang) * (ringR * 0.42);
          const x2 = cx + Math.cos(ang + 0.35) * (ringR * 1.05);
          const y2 = cy + Math.sin(ang + 0.35) * (ringR * 0.68);

          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.strokeStyle = a % 3 === 0 ? theme.accent : 'rgba(255,255,255,0.18)';
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
      } else if (mode === 'spatial-audio') {
        // Acoustic Raytracing Wavefronts & Room Reflection Vectors
        for (let wIdx = 0; wIdx < 6; wIdx++) {
          const r = ((t * 45 + wIdx * 42) % (Math.min(w, h) * 0.48));
          const alpha = 1 - r / (Math.min(w, h) * 0.48);
          ctx.beginPath();
          ctx.arc(cx - 110, cy, r, -Math.PI * 0.65, Math.PI * 0.65);
          ctx.strokeStyle = wIdx % 2 === 0 ? theme.accent : `rgba(56, 189, 248, ${alpha})`;
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(cx + 110, cy, r, Math.PI * 0.35, Math.PI * 1.65);
          ctx.strokeStyle = wIdx % 2 === 0 ? theme.accent : `rgba(56, 189, 248, ${alpha})`;
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }

      ctx.restore();
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [mode, theme.accent, theme.accentSoft, isDark, paused]);

  return <canvas ref={canvasRef} className={className} />;
};
