export type ThemeId = 'solaris' | 'cupertino' | 'mounthood' | 'haleakala' | 'nebula';

export interface VisionTheme {
  id: ThemeId;
  name: string;
  subtitle: string;
  accent: string;
  accentSoft: string;
  secondaryAccent: string;
  ambientGradientDark: string;
  ambientGradientLight: string;
  glassTintDark: string;
  glassTintLight: string;
  environmentName: string;
  colorTempK: number;
}

export const VISION_THEMES: Record<ThemeId, VisionTheme> = {
  solaris: {
    id: 'solaris',
    name: 'Solaris Orange',
    subtitle: 'Original Launch Edition',
    accent: '#ff823d',
    accentSoft: 'rgba(255, 130, 61, 0.16)',
    secondaryAccent: '#fb923c',
    ambientGradientDark: 'radial-gradient(circle at 50% 0%, rgba(255, 130, 61, 0.18) 0%, rgba(9, 9, 11, 0) 70%)',
    ambientGradientLight: 'radial-gradient(circle at 50% 0%, rgba(255, 130, 61, 0.12) 0%, rgba(245, 245, 247, 0) 70%)',
    glassTintDark: 'rgba(28, 22, 18, 0.72)',
    glassTintLight: 'rgba(255, 250, 246, 0.78)',
    environmentName: 'Joshua Tree Sunset',
    colorTempK: 3800,
  },
  cupertino: {
    id: 'cupertino',
    name: 'Cupertino Cobalt',
    subtitle: 'VisionOS System Standard',
    accent: '#0071e3',
    accentSoft: 'rgba(0, 113, 227, 0.16)',
    secondaryAccent: '#38bdf8',
    ambientGradientDark: 'radial-gradient(circle at 50% 0%, rgba(0, 113, 227, 0.22) 0%, rgba(9, 9, 11, 0) 70%)',
    ambientGradientLight: 'radial-gradient(circle at 50% 0%, rgba(0, 113, 227, 0.12) 0%, rgba(245, 245, 247, 0) 70%)',
    glassTintDark: 'rgba(16, 22, 32, 0.72)',
    glassTintLight: 'rgba(246, 250, 255, 0.78)',
    environmentName: 'Apple Park Daylight',
    colorTempK: 5600,
  },
  mounthood: {
    id: 'mounthood',
    name: 'Mount Hood Emerald',
    subtitle: 'Alpine Spatial Environment',
    accent: '#10b981',
    accentSoft: 'rgba(16, 185, 129, 0.16)',
    secondaryAccent: '#34d399',
    ambientGradientDark: 'radial-gradient(circle at 50% 0%, rgba(16, 185, 129, 0.19) 0%, rgba(9, 9, 11, 0) 70%)',
    ambientGradientLight: 'radial-gradient(circle at 50% 0%, rgba(16, 185, 129, 0.12) 0%, rgba(245, 245, 247, 0) 70%)',
    glassTintDark: 'rgba(14, 26, 22, 0.72)',
    glassTintLight: 'rgba(244, 253, 249, 0.78)',
    environmentName: 'Mount Hood Mirror Lake',
    colorTempK: 5200,
  },
  haleakala: {
    id: 'haleakala',
    name: 'Haleakala Titanium',
    subtitle: 'Natural Titanium & Amber',
    accent: '#f59e0b',
    accentSoft: 'rgba(245, 158, 11, 0.16)',
    secondaryAccent: '#fbbf24',
    ambientGradientDark: 'radial-gradient(circle at 50% 0%, rgba(245, 158, 11, 0.18) 0%, rgba(9, 9, 11, 0) 70%)',
    ambientGradientLight: 'radial-gradient(circle at 50% 0%, rgba(245, 158, 11, 0.12) 0%, rgba(245, 245, 247, 0) 70%)',
    glassTintDark: 'rgba(28, 25, 18, 0.72)',
    glassTintLight: 'rgba(254, 251, 243, 0.78)',
    environmentName: 'Haleakala Crater Dawn',
    colorTempK: 3400,
  },
  nebula: {
    id: 'nebula',
    name: 'Deep Space Indigo',
    subtitle: 'Micro-OLED Cinema Mode',
    accent: '#6366f1',
    accentSoft: 'rgba(99, 102, 241, 0.16)',
    secondaryAccent: '#818cf8',
    ambientGradientDark: 'radial-gradient(circle at 50% 0%, rgba(99, 102, 241, 0.22) 0%, rgba(9, 9, 11, 0) 70%)',
    ambientGradientLight: 'radial-gradient(circle at 50% 0%, rgba(99, 102, 241, 0.12) 0%, rgba(245, 245, 247, 0) 70%)',
    glassTintDark: 'rgba(19, 18, 32, 0.72)',
    glassTintLight: 'rgba(247, 247, 255, 0.78)',
    environmentName: 'Lunar Surface Night',
    colorTempK: 6500,
  },
};

export interface HardwareCallout {
  id: string;
  pageId: string;
  number: string;
  title: string;
  description: string;
  alignment: 'left' | 'right';
  targetFrame: number;
  specMetric: string;
}

export const HARDWARE_CALLOUTS: HardwareCallout[] = [
  {
    id: 'enclosure',
    pageId: 'page8',
    number: '01',
    title: 'Enclosure.',
    description: 'A singular piece of three-dimensionally formed laminated glass flows into an aluminum alloy frame that curves to wrap around your face.',
    alignment: 'left',
    targetFrame: 18,
    specMetric: 'Custom 7000-series aluminum · Optical grade glass',
  },
  {
    id: 'light-seal',
    pageId: 'page9',
    number: '02',
    title: 'Light Seal.',
    description: 'The Light Seal gently flexes to conform to your face, delivering a precise fit while blocking out stray light.',
    alignment: 'right',
    targetFrame: 52,
    specMetric: 'Magnetic attachment · 28 modular cushion sizes',
  },
  {
    id: 'head-band',
    pageId: 'page10',
    number: '03',
    title: 'Head Band.',
    description: 'The Head Band provides cushioning, breathability, and stretch. The Fit Dial lets you adjust Vision Pro precisely to your head.',
    alignment: 'left',
    targetFrame: 88,
    specMetric: '3D-knitted rib structure · Micro-step Fit Dial',
  },
  {
    id: 'power',
    pageId: 'page11',
    number: '04',
    title: 'Power.',
    description: 'The external battery supports up to 2 hours of general use, 2.5 hours of 2D video playback, and all-day use when plugged in.',
    alignment: 'right',
    targetFrame: 122,
    specMetric: 'Woven power cable · Twist-lock magnetic connector',
  },
  {
    id: 'sound',
    pageId: 'page12',
    number: '05',
    title: 'Sound.',
    description: 'Speakers positioned close to your ears deliver rich Spatial Audio while keeping you aware of your surroundings.',
    alignment: 'left',
    targetFrame: 156,
    specMetric: 'Dual-driver audio pods · Ambient acoustic raytracing',
  },
  {
    id: 'eyesight',
    pageId: 'page13',
    number: '06',
    title: 'EyeSight.',
    description: 'An outward display reveals your eyes while wearing Vision Pro, letting others know when you are using apps or fully immersed.',
    alignment: 'right',
    targetFrame: 188,
    specMetric: 'Lenticular OLED front panel · Dynamic immersion cue',
  },
];
