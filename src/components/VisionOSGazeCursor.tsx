import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { VisionTheme } from '../types/theme';
import { haptics } from '../utils/haptics';

interface VisionOSGazeCursorProps {
  theme: VisionTheme;
  enabled: boolean;
  isDark: boolean;
}

const INTERACTIVE_SELECTOR =
  'button, a, select, input[type="range"], input[type="color"], input[type="email"], [data-gaze-snap="true"]';

export const VisionOSGazeCursor: React.FC<VisionOSGazeCursorProps> = ({
  theme,
  enabled,
  isDark,
}) => {
  const outerRingRef = useRef<HTMLDivElement>(null);
  const innerDotRef = useRef<HTMLDivElement>(null);
  const rippleRef = useRef<HTMLDivElement>(null);
  const labelBadgeRef = useRef<HTMLDivElement>(null);

  const [isSnapped, setIsSnapped] = useState<boolean>(false);
  const [snappedLabel, setSnappedLabel] = useState<string>('');
  const [isTouchDevice, setIsTouchDevice] = useState<boolean>(false);

  const snappedElementRef = useRef<HTMLElement | null>(null);
  const lastMousePos = useRef<{ x: number; y: number }>({ x: -100, y: -100 });
  const velocityRef = useRef<{ vx: number; vy: number }>({ vx: 0, vy: 0 });

  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches) {
      setIsTouchDevice(true);
    }
  }, []);

  useEffect(() => {
    if (!enabled || isTouchDevice) return;

    const outer = outerRingRef.current;
    const inner = innerDotRef.current;
    const ripple = rippleRef.current;
    const badge = labelBadgeRef.current;
    if (!outer || !inner || !ripple || !badge) return;

    // Initialize GSAP 3D perspective on the cursor elements
    gsap.set(outer, {
      xPercent: -50,
      yPercent: -50,
      transformPerspective: 600,
      width: 28,
      height: 28,
      borderRadius: '999px',
    });
    gsap.set(inner, {
      xPercent: -50,
      yPercent: -50,
      width: 6,
      height: 6,
    });
    gsap.set(ripple, {
      xPercent: -50,
      yPercent: -50,
      scale: 0.5,
      opacity: 0,
    });
    gsap.set(badge, {
      xPercent: -50,
      opacity: 0,
    });

    // High-frequency GSAP quickTo setters for 60/120fps eye-tracking feel
    const xOuterTo = gsap.quickTo(outer, 'x', { duration: 0.16, ease: 'power3.out' });
    const yOuterTo = gsap.quickTo(outer, 'y', { duration: 0.16, ease: 'power3.out' });
    const wOuterTo = gsap.quickTo(outer, 'width', { duration: 0.22, ease: 'expo.out' });
    const hOuterTo = gsap.quickTo(outer, 'height', { duration: 0.22, ease: 'expo.out' });
    const rotXTo = gsap.quickTo(outer, 'rotationX', { duration: 0.2, ease: 'power2.out' });
    const rotYTo = gsap.quickTo(outer, 'rotationY', { duration: 0.2, ease: 'power2.out' });

    const xInnerTo = gsap.quickTo(inner, 'x', { duration: 0.06, ease: 'power2.out' });
    const yInnerTo = gsap.quickTo(inner, 'y', { duration: 0.06, ease: 'power2.out' });

    const xBadgeTo = gsap.quickTo(badge, 'x', { duration: 0.12, ease: 'power3.out' });
    const yBadgeTo = gsap.quickTo(badge, 'y', { duration: 0.12, ease: 'power3.out' });

    const handlePointerMove = (e: PointerEvent) => {
      // Touch/pen on hybrid laptops would drag the ring around and leave it stranded
      if (e.pointerType !== 'mouse') return;
      const mx = e.clientX;
      const my = e.clientY;

      // Calculate instantaneous pointer velocity for 3D eye-saccade tilt
      const vx = mx - lastMousePos.current.x;
      const vy = my - lastMousePos.current.y;
      lastMousePos.current = { x: mx, y: my };
      velocityRef.current = {
        vx: Math.max(-24, Math.min(24, vx)),
        vy: Math.max(-24, Math.min(24, vy)),
      };

      // Always move inner foveal dot directly to gaze point
      xInnerTo(mx);
      yInnerTo(my);

      // Detect if hovering over an interactive UI element
      const targetEl = (e.target as HTMLElement | null)?.closest?.(
        INTERACTIVE_SELECTOR
      ) as HTMLElement | null;

      if (targetEl) {
        const rect = targetEl.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;

        // Magnetic pull: blend between element center (82%) and pointer offset (18%)
        const pullX = centerX + (mx - centerX) * 0.18;
        const pullY = centerY + (my - centerY) * 0.18;

        // 3D parallax tilt relative to button center (visionOS specular card tilt)
        const relX = (mx - centerX) / Math.max(rect.width / 2, 1);
        const relY = (my - centerY) / Math.max(rect.height / 2, 1);
        rotYTo(relX * 14);
        rotXTo(-relY * 14);

        const pad = 8;
        const snapW = Math.min(rect.width + pad, 360);
        const snapH = Math.min(rect.height + pad, 96);

        xOuterTo(pullX);
        yOuterTo(pullY);
        wOuterTo(snapW);
        hOuterTo(snapH);

        xBadgeTo(pullX);
        yBadgeTo(rect.top - 22);

        // Trigger Haptic Pulse + Specular Ripple on initial snap to a new element
        if (snappedElementRef.current !== targetEl) {
          snappedElementRef.current = targetEl;
          setIsSnapped(true);

          const computedStyle = window.getComputedStyle(targetEl);
          const br = computedStyle.borderRadius || '12px';
          gsap.to(outer, {
            borderRadius: br === '0px' ? '12px' : br,
            duration: 0.18,
            ease: 'power2.out',
          });

          // Extract readable label for telemetry & subtle HUD
          const rawLabel =
            targetEl.getAttribute('aria-label') ||
            targetEl.getAttribute('title') ||
            targetEl.textContent?.trim().slice(0, 26) ||
            targetEl.tagName.toLowerCase();
          setSnappedLabel(rawLabel);

          // Subtle haptic pulse synced with magnetic snap
          haptics.trigger('crown', `Gaze Lock · ${rawLabel}`);

          // Specular lock-on ripple animation
          gsap.fromTo(
            ripple,
            {
              x: pullX,
              y: pullY,
              width: snapW * 0.85,
              height: snapH * 0.85,
              borderRadius: br === '0px' ? '12px' : br,
              scale: 0.9,
              opacity: 0.75,
            },
            {
              scale: 1.22,
              opacity: 0,
              duration: 0.38,
              ease: 'power2.out',
            }
          );

          gsap.to(inner, {
            scale: 0.45,
            opacity: 0.4,
            duration: 0.15,
          });
          gsap.to(badge, {
            opacity: 1,
            duration: 0.16,
          });
        }
      } else {
        // Free-floating 3D Gaze Orb Mode
        if (snappedElementRef.current !== null) {
          snappedElementRef.current = null;
          setIsSnapped(false);
          setSnappedLabel('');

          gsap.to(outer, {
            borderRadius: '999px',
            duration: 0.2,
            ease: 'power2.out',
          });
          gsap.to(inner, {
            scale: 1,
            opacity: 0.9,
            duration: 0.18,
          });
          gsap.to(badge, {
            opacity: 0,
            duration: 0.12,
          });
        }

        xOuterTo(mx);
        yOuterTo(my);
        wOuterTo(28);
        hOuterTo(28);
        // Saccade velocity 3D tilt in free space
        rotYTo(velocityRef.current.vx * 1.1);
        rotXTo(-velocityRef.current.vy * 1.1);
      }
    };

    const handlePointerDown = () => {
      // Simulate visionOS finger-pinch compression
      gsap.to(outer, {
        scale: 0.91,
        duration: 0.1,
        ease: 'power2.out',
      });
      gsap.to(inner, {
        scale: 1.6,
        duration: 0.1,
        ease: 'power2.out',
      });
    };

    const handlePointerUp = () => {
      gsap.to(outer, {
        scale: 1,
        duration: 0.22,
        ease: 'elastic.out(1.2, 0.5)',
      });
      gsap.to(inner, {
        scale: snappedElementRef.current ? 0.45 : 1,
        duration: 0.2,
      });
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('pointerup', handlePointerUp, { passive: true });

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [enabled, isTouchDevice]);

  if (!enabled || isTouchDevice) return null;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-[9999] overflow-hidden"
      aria-hidden="true"
    >
      {/* Haptic Snap Specular Ripple Wave */}
      <div
        ref={rippleRef}
        className="fixed top-0 left-0 pointer-events-none border"
        style={{
          borderColor: theme.accent,
          boxShadow: `0 0 18px ${theme.accentSoft}`,
        }}
      />

      {/* Outer 3D Perspective Gaze Focus Frame / Orb */}
      <div
        ref={outerRingRef}
        className="fixed top-0 left-0 pointer-events-none transition-colors duration-150"
        style={{
          border: isSnapped
            ? `1.5px solid ${theme.accent}`
            : isDark
            ? '1.5px solid rgba(255, 255, 255, 0.42)'
            : '1.5px solid rgba(24, 24, 27, 0.38)',
          background: isSnapped
            ? `radial-gradient(circle at 50% 30%, ${theme.accentSoft}, rgba(255,255,255,0.04))`
            : isDark
            ? 'radial-gradient(circle, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0.02) 100%)'
            : 'radial-gradient(circle, rgba(0,0,0,0.06) 0%, rgba(0,0,0,0.01) 100%)',
          boxShadow: isSnapped
            ? `0 8px 28px -4px ${theme.accentSoft}, inset 0 1px 1px rgba(255,255,255,0.35)`
            : 'inset 0 1px 1px rgba(255,255,255,0.25)',
          willChange: 'transform, width, height, border-radius',
        }}
      />

      {/* Inner Foveal Gaze Point */}
      <div
        ref={innerDotRef}
        className="fixed top-0 left-0 rounded-full pointer-events-none"
        style={{
          backgroundColor: theme.accent,
          boxShadow: `0 0 10px ${theme.accent}`,
          willChange: 'transform',
        }}
      />

      {/* Subtle Unboxed Gaze Lock Telemetry Label */}
      <div
        ref={labelBadgeRef}
        className="fixed top-0 left-0 pointer-events-none text-[10px] font-mono-tabular tracking-tight whitespace-nowrap"
        style={{
          color: theme.accent,
          textShadow: isDark ? '0 1px 4px rgba(0,0,0,0.9)' : '0 1px 4px rgba(255,255,255,0.9)',
          willChange: 'transform, opacity',
        }}
      >
        {snappedLabel ? `Gaze Focus · ${snappedLabel}` : ''}
      </div>
    </div>
  );
};
