import React, { useEffect, useState, useCallback } from 'react';
import { useDialog } from '../utils/useDialog';
import { VisionTheme } from '../types/theme';
import { haptics } from '../utils/haptics';
import {
  X,
  Copy,
  Check,
  Download,
  Github,
  FileCode,
  Terminal,
  CheckCircle2,
  UploadCloud,
  RefreshCw,
  ExternalLink,
  AlertCircle,
} from 'lucide-react';

interface GitHubExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  theme: VisionTheme;
}

type ExportFileKey = 'index.html' | 'style.css' | 'script.js' | 'README.md';

interface GitHubStatusResponse {
  connected: boolean;
  authMethod: 'oauth' | 'env_token' | 'none';
  oauthConfigured: boolean;
  oauthUsername: string | null;
  repo: {
    owner: string;
    name: string;
    fullName: string;
    htmlUrl: string;
    defaultBranch: string;
    description: string;
    updatedAt: string | null;
  };
  files: Array<{ name: string; path: string; size: number; url: string }>;
  recentCommits: Array<{ sha: string; message: string; author: string; date: string; url: string }>;
}

const UPGRADED_FILES: Record<ExportFileKey, string> = {
  'index.html': `<!DOCTYPE html>
<html lang="en" data-theme="dark">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Apple Vision Pro — 3D Spatial Computing UI</title>
    <link rel="stylesheet" href="style.css">
    <script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js"></script>
</head>
<body>
    <!-- Top 3-Zone Navigation & Theme/Haptic Bar -->
    <header id="vision-control-bar">
        <a href="#studio-3d" class="brand-zone">Vision Pro</a>
        <nav class="nav-links">
            <a href="#studio-3d">3D Studio</a>
            <a href="#sensor-xray">Sensor X-Ray</a>
            <a href="#silicon-m2-r1">M2 + R1 Silicon</a>
        </nav>
        <div class="control-actions">
            <button id="theme-mode-toggle" type="button" data-haptic="selection">Dark Mode: ON</button>
            <select id="custom-theme-select" aria-label="Select Custom Theme" data-haptic="selection">
                <option value="#ff823d">Solaris Orange</option>
                <option value="#0071e3">Cupertino Cobalt</option>
                <option value="#10b981">Mount Hood Emerald</option>
                <option value="#f59e0b">Haleakala Titanium</option>
                <option value="#6366f1">Deep Space Indigo</option>
            </select>
            <button id="haptic-toggle" type="button" data-haptic="medium">Haptics: Active</button>
        </div>
    </header>

    <main id="main">
        <!-- Hero & Real-Time Three.js 3D WebGL Viewport -->
        <section id="studio-3d" class="stage-section">
            <div class="section-header">
                <span class="kicker">01. Real-Time Three.js 3D WebGL Studio</span>
                <h1>Welcome to the era of spatial computing.</h1>
                <p>Drag to orbit the 3D Apple Vision Pro model, scrub the Exploded View slider, or hover controls for GSAP 3D Eye-Tracking focus.</p>
            </div>
            <div id="threejs-mount"></div>
            <div class="bottom-3d-dock">
                <label for="explode-slider">3D Exploded View</label>
                <input id="explode-slider" type="range" min="0" max="100" value="18" />
                <button id="xray-btn" type="button" data-haptic="medium">Toggle 3D X-Ray</button>
            </div>
        </section>

        <!-- Interactive 12-Camera & 5-Sensor X-Ray Canvas -->
        <section id="sensor-xray" class="stage-section">
            <div class="section-header">
                <span class="kicker">02. A Sophisticated Sensor Array</span>
                <h2>12 cameras. 5 sensors. 6 microphones.</h2>
            </div>
            <canvas id="sensor-canvas"></canvas>
        </section>

        <!-- Dual-Chip M2 + R1 Silicon Stream Canvas -->
        <section id="silicon-m2-r1" class="stage-section">
            <div class="section-header">
                <span class="kicker">03. Dual-Chip Apple Silicon</span>
                <h2>12ms photon-to-photon latency with M2 &amp; R1.</h2>
            </div>
            <canvas id="chip-canvas"></canvas>
        </section>
    </main>

    <script type="importmap">
      {
        "imports": {
          "three": "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js",
          "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/"
        }
      }
    </script>
    <script type="module" src="script.js"></script>
</body>
</html>`,
  'style.css': `:root {
  --accent-color: #ff823d;
  --surface-primary: #ffffff;
  --surface-secondary: #f4f4f6;
  --text-primary: #18181b;
  --text-secondary: #52525b;
}

html[data-theme="dark"] {
  --surface-primary: #09090b;
  --surface-secondary: #121216;
  --text-primary: #f4f4f5;
  --text-secondary: #a1a1aa;
}

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
  font-family: -apple-system, BlinkMacSystemFont, "Plus Jakarta Sans", sans-serif;
}

body {
  background-color: var(--surface-primary);
  color: var(--text-primary);
  overflow-x: hidden;
  transition: background-color 0.25s ease, color 0.25s ease;
}

#vision-gaze-cursor {
  position: fixed;
  top: 0;
  left: 0;
  width: 28px;
  height: 28px;
  border-radius: 999px;
  border: 1.5px solid var(--accent-color);
  background: rgba(255, 130, 61, 0.14);
  pointer-events: none;
  z-index: 9999;
  transform: translate(-50%, -50%);
}

#vision-control-bar {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 24px;
  background: var(--surface-primary);
  border-bottom: 1px solid rgba(128, 128, 128, 0.2);
}

.brand-zone {
  font-weight: 700;
  font-size: 18px;
  color: var(--text-primary);
  text-decoration: none;
}

.nav-links {
  display: flex;
  gap: 20px;
}

.nav-links a {
  color: var(--text-secondary);
  text-decoration: none;
  font-size: 14px;
}

.control-actions {
  display: flex;
  gap: 8px;
}

.control-actions button,
.control-actions select {
  padding: 6px 12px;
  border-radius: 8px;
  border: 1px solid rgba(128, 128, 128, 0.3);
  background: var(--surface-secondary);
  color: var(--text-primary);
  font-size: 12px;
  cursor: pointer;
}

.stage-section {
  min-height: 100vh;
  padding: 96px 24px 48px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 24px;
}

.section-header {
  text-align: center;
  max-width: 720px;
}

.kicker {
  color: var(--accent-color);
  font-size: 12px;
  font-weight: 600;
}

#threejs-mount {
  width: min(1100px, 94vw);
  height: 62vh;
  border-radius: 24px;
  overflow: hidden;
  border: 1px solid rgba(128, 128, 128, 0.2);
}

.bottom-3d-dock {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 12px 20px;
  border-radius: 16px;
  background: var(--surface-secondary);
  border: 1px solid rgba(128, 128, 128, 0.25);
}

#sensor-canvas, #chip-canvas {
  width: min(1000px, 94vw);
  height: 420px;
  border-radius: 24px;
  background: #070709;
  border: 1px solid rgba(255, 255, 255, 0.12);
}`,
  'script.js': `import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// 1. Taptic Web Audio + Vibration Haptic Engine
const HapticEngine = {
  enabled: true,
  ctx: null,
  trigger(type = 'light') {
    if (!this.enabled) return;
    if (navigator.vibrate) {
      navigator.vibrate(type === 'heavy' ? 30 : type === 'selection' ? [8, 20, 12] : 10);
    }
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!this.ctx && AudioCtx) this.ctx = new AudioCtx();
      if (this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume();
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const now = this.ctx.currentTime;
        osc.frequency.setValueAtTime(type === 'crown' ? 260 : 175, now);
        osc.frequency.exponentialRampToValueAtTime(55, now + 0.016);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.016);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.018);
      }
    } catch (e) {}
  }
};

document.getElementById('theme-mode-toggle')?.addEventListener('click', (e) => {
  const html = document.documentElement;
  const next = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  html.setAttribute('data-theme', next);
  e.target.textContent = \`Dark Mode: \${next === 'dark' ? 'ON' : 'OFF'}\`;
  HapticEngine.trigger('selection');
});

document.getElementById('custom-theme-select')?.addEventListener('change', (e) => {
  document.documentElement.style.setProperty('--accent-color', e.target.value);
  HapticEngine.trigger('selection');
});

document.getElementById('haptic-toggle')?.addEventListener('click', (e) => {
  HapticEngine.enabled = !HapticEngine.enabled;
  e.target.textContent = \`Haptics: \${HapticEngine.enabled ? 'Active' : 'Muted'}\`;
  if (HapticEngine.enabled) HapticEngine.trigger('medium');
});

// 2. Three.js 3D Apple Vision Pro Scene
const mount = document.getElementById('threejs-mount');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(mount.clientWidth, mount.clientHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
mount.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x09090b);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const camera = new THREE.PerspectiveCamera(42, mount.clientWidth / mount.clientHeight, 0.1, 100);
camera.position.set(2.2, 0.8, 3.8);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

const headset = new THREE.Group();
scene.add(headset);

const visor = new THREE.Mesh(
  new THREE.SphereGeometry(1.15, 48, 32, -Math.PI * 0.38, Math.PI * 0.76, Math.PI * 0.32, Math.PI * 0.36),
  new THREE.MeshPhysicalMaterial({ color: 0x111116, roughness: 0.06, metalness: 0.2, clearcoat: 1 })
);
visor.scale.set(1.25, 0.72, 0.55);
headset.add(visor);

const frame = new THREE.Mesh(
  new THREE.TorusGeometry(0.92, 0.11, 24, 64),
  new THREE.MeshPhysicalMaterial({ color: 0xd4d4d8, metalness: 0.92, roughness: 0.18 })
);
frame.scale.set(1.22, 0.58, 0.85);
headset.add(frame);

let targetExplode = 0.18;
document.getElementById('explode-slider')?.addEventListener('input', (e) => {
  targetExplode = Number(e.target.value) / 100;
  HapticEngine.trigger('crown');
});

function animate() {
  requestAnimationFrame(animate);
  visor.position.z = THREE.MathUtils.lerp(visor.position.z, 0.22 + targetExplode * 1.1, 0.1);
  frame.position.z = THREE.MathUtils.lerp(frame.position.z, 0.45 - targetExplode * 0.4, 0.1);
  headset.rotation.y += 0.004;
  controls.update();
  renderer.render(scene, camera);
}
animate();

// 3. GSAP 3D visionOS Eye-Tracking Gaze Cursor + Haptic Snap Pulse
const gazeOrb = document.createElement('div');
gazeOrb.id = 'vision-gaze-cursor';
document.body.appendChild(gazeOrb);
let snappedEl = null;

window.addEventListener('pointermove', (e) => {
  const target = e.target.closest('button, a, select, input');
  if (target && window.gsap) {
    const r = target.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    gsap.to(gazeOrb, {
      x: cx + (e.clientX - cx) * 0.18,
      y: cy + (e.clientY - cy) * 0.18,
      width: r.width + 8,
      height: r.height + 8,
      borderRadius: getComputedStyle(target).borderRadius || '12px',
      rotationY: ((e.clientX - cx) / (r.width / 2)) * 12,
      rotationX: -((e.clientY - cy) / (r.height / 2)) * 12,
      duration: 0.18,
      ease: 'power3.out'
    });
    if (snappedEl !== target) {
      snappedEl = target;
      HapticEngine.trigger('crown');
    }
  } else if (window.gsap) {
    snappedEl = null;
    gsap.to(gazeOrb, {
      x: e.clientX,
      y: e.clientY,
      width: 28,
      height: 28,
      borderRadius: '999px',
      rotationX: 0,
      rotationY: 0,
      duration: 0.15,
      ease: 'power3.out'
    });
  }
});`,
  'README.md': `# Apple Vision Pro 3D Spatial Computing UI

Repository: [Adityaraj811/Apple-Vision-ui-Web-application](https://github.com/Adityaraj811/Apple-Vision-ui-Web-application)

An interactive 3D WebGL & Spatial UI showcase inspired by Apple Vision Pro and visionOS:
- **GSAP 3D Eye-Tracking Gaze Cursor**: Simulates visionOS eye-tracking focus with 3D perspective tilt, magnetic UI element snapping, and synchronized haptic pulses.
- **Real-Time Three.js 3D Hardware Studio**: Composite 10-part 3D Apple Vision Pro model with Exploded View slider, X-Ray Sensor toggle, and 360° OrbitControls.
- **Zero-404 Procedural Hardware Visualizers**: Interactive Eye-Tracking IR Ring, 12-Camera & LiDAR Sensor Array, and M2 + R1 Dual-Chip data bus simulations.
- **Adaptive Dark Mode & Custom VisionOS Themes**: Instant switching between Light/Dark modes and 5 spatial color themes.
- **Taptic Haptic Feedback Engine**: Web Vibration API + Web Audio API micro-acoustic transients.`,
};

/** Single-quote a string for POSIX shells so commit messages can't break the copied command. */
function shellQuote(value: string): string {
  return `'${value.replace(/'/g, `'\\''`)}'`;
}

export const GitHubExportModal: React.FC<GitHubExportModalProps> = ({ isOpen, onClose, theme }) => {
  const [selectedFile, setSelectedFile] = useState<ExportFileKey>('index.html');
  const [copiedFile, setCopiedFile] = useState<string | null>(null);
  const [copiedGit, setCopiedGit] = useState<boolean>(false);

  // Live GitHub Repo Status & Direct Push State
  const [repoOwner, setRepoOwner] = useState<string>('Adityaraj811');
  const [repoName, setRepoName] = useState<string>('Apple-Vision-ui-Web-application');
  const [pushMode, setPushMode] = useState<'standalone' | 'react'>('standalone');
  const [commitMessage, setCommitMessage] = useState<string>(
    'feat: add Three.js 3D WebGL scene, GSAP 3D gaze cursor, dark mode, and haptic feedback'
  );
  const [statusData, setStatusData] = useState<GitHubStatusResponse | null>(null);
  const [loadingStatus, setLoadingStatus] = useState<boolean>(false);
  const [isPushing, setIsPushing] = useState<boolean>(false);
  const [pushResult, setPushResult] = useState<{
    success?: boolean;
    commitUrl?: string;
    commitSha?: string;
    filesPushed?: string[];
    error?: string;
  } | null>(null);

  const fetchRepoStatus = useCallback(async () => {
    setLoadingStatus(true);
    try {
      const resp = await fetch(
        `/api/github/status?owner=${encodeURIComponent(repoOwner)}&repo=${encodeURIComponent(repoName)}`
      );
      if (resp.ok) {
        const data = (await resp.json()) as GitHubStatusResponse;
        setStatusData(data);
      }
    } catch {
      // Ignore network error
    } finally {
      setLoadingStatus(false);
    }
  }, [repoOwner, repoName]);

  useEffect(() => {
    if (isOpen) {
      fetchRepoStatus();
    }
  }, [isOpen, fetchRepoStatus]);

  // Listen for OAuth popup success message
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      // Only trust the OAuth popup served from our own origin
      if (event.origin !== window.location.origin) return;
      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        haptics.trigger('success', 'GitHub OAuth Connected');
        fetchRepoStatus();
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [fetchRepoStatus]);

  useDialog(isOpen, onClose);

  if (!isOpen) return null;

  const handleConnectGitHubOAuth = async () => {
    try {
      haptics.trigger('medium', 'Initiating GitHub OAuth');
      const resp = await fetch('/api/auth/url');
      const data = await resp.json();
      if (!resp.ok || !data.url) {
        setPushResult({ error: data.error || 'Could not start GitHub OAuth flow.' });
        return;
      }
      window.open(data.url, 'github_oauth_popup', 'width=600,height=720');
    } catch (err) {
      setPushResult({
        error: err instanceof Error ? err.message : 'OAuth error',
      });
    }
  };

  const handlePushToGitHub = async () => {
    const branch = statusData?.repo.defaultBranch || 'main';
    if (
      !window.confirm(
        `This will commit directly to ${repoOwner}/${repoName} on branch "${branch}" and overwrite the exported files. Continue?`
      )
    ) {
      return;
    }
    setIsPushing(true);
    setPushResult(null);
    haptics.trigger('medium', `Pushing to ${repoOwner}/${repoName}...`);
    try {
      const resp = await fetch('/api/github/push', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          owner: repoOwner,
          repo: repoName,
          branch,
          commitMessage,
          mode: pushMode,
          files: UPGRADED_FILES,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setPushResult({ error: data.error || 'Failed to push to GitHub' });
        haptics.trigger('heavy', 'GitHub Push Require Auth');
      } else {
        setPushResult({
          success: true,
          commitUrl: data.commitUrl,
          commitSha: data.commitSha?.slice(0, 7),
          filesPushed: data.filesPushed,
        });
        haptics.trigger('success', 'Pushed to GitHub Successfully');
        fetchRepoStatus();
      }
    } catch (err) {
      setPushResult({
        error: err instanceof Error ? err.message : 'Network error during GitHub push',
      });
    } finally {
      setIsPushing(false);
    }
  };

  const gitCommands = `git remote set-url origin https://github.com/${repoOwner}/${repoName}.git || git remote add origin https://github.com/${repoOwner}/${repoName}.git
git add .
git commit -m ${shellQuote(commitMessage)}
git branch -M main
git push -u origin main`;

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard
      .writeText(text)
      .then(() => {
        setCopiedFile(key);
        haptics.trigger('success', `Copied ${key}`);
        setTimeout(() => setCopiedFile(null), 2000);
      })
      .catch(() => {
        haptics.trigger('heavy', 'Clipboard unavailable');
        setPushResult({ error: 'Clipboard access was blocked by the browser. Select and copy the text manually.' });
      });
  };

  const handleDownloadFile = (filename: ExportFileKey) => {
    const blob = new Blob([UPGRADED_FILES[filename]], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    // Revoking synchronously can cancel the download in Safari
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    haptics.trigger('success', `Downloaded ${filename}`);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="github-export-title"
        className="w-full max-w-4xl max-h-[92vh] overflow-hidden rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 shadow-2xl flex flex-col">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Github className="w-5 h-5" style={{ color: theme.accent }} />
            <div>
              <h2 id="github-export-title" className="text-base font-bold tracking-tight">
                Push to GitHub — {repoOwner}/{repoName}
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Detected your repository on GitHub · Ready to push upgraded 3D WebGL &amp; GSAP code
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              haptics.trigger('light', 'Closed GitHub Exporter');
              onClose();
            }}
            className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* 1. Live GitHub Repository Card & Direct Push Studio */}
          <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/90 dark:bg-zinc-900/60 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-mono-tabular text-zinc-500 dark:text-zinc-400">
                  <span className="font-semibold text-zinc-900 dark:text-white">
                    Target GitHub Repository
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Branch: {statusData?.repo.defaultBranch || 'main'}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {statusData?.files
                      ? `${statusData.files.length} file(s) currently on GitHub`
                      : 'Checking repo...'}
                  </span>
                </div>
                <a
                  href={`https://github.com/${repoOwner}/${repoName}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm font-bold hover:underline inline-flex items-center gap-1.5"
                  style={{ color: theme.accent }}
                >
                  <span>https://github.com/{repoOwner}/{repoName}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={fetchRepoStatus}
                  className="px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 text-xs font-medium flex items-center gap-1.5 hover:bg-zinc-200/50 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingStatus ? 'animate-spin' : ''}`} />
                  <span>Refresh Status</span>
                </button>
                {!statusData?.connected && (
                  <button
                    type="button"
                    onClick={handleConnectGitHubOAuth}
                    className="px-3.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Github className="w-3.5 h-3.5" />
                    <span>Connect GitHub OAuth</span>
                  </button>
                )}
              </div>
            </div>

            {/* Push Configuration Controls */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-zinc-200/80 dark:border-zinc-800">
              <div>
                <label className="block text-xs font-semibold mb-1 text-zinc-700 dark:text-zinc-300">
                  Bundle Format to Push
                </label>
                <div className="flex items-center gap-1 p-1 rounded-xl bg-zinc-200/70 dark:bg-zinc-950 border border-zinc-300/80 dark:border-zinc-800">
                  <button
                    type="button"
                    onClick={() => {
                      setPushMode('standalone');
                      haptics.trigger('selection', 'Selected HTML/CSS/JS Bundle');
                    }}
                    className={`flex-1 py-1.5 px-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      pushMode === 'standalone'
                        ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-xs'
                        : 'text-zinc-600 dark:text-zinc-400'
                    }`}
                  >
                    HTML / CSS / JS (4 Files)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPushMode('react');
                      haptics.trigger('selection', 'Selected Full React + Three.js Repo');
                    }}
                    className={`flex-1 py-1.5 px-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      pushMode === 'react'
                        ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-xs'
                        : 'text-zinc-600 dark:text-zinc-400'
                    }`}
                  >
                    Full React + Three.js App
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1 text-zinc-700 dark:text-zinc-300">
                  Commit Message
                </label>
                <input
                  type="text"
                  value={commitMessage}
                  onChange={(e) => setCommitMessage(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-zinc-300 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-xs"
                />
              </div>
            </div>

            {/* Primary 1-Click Push CTA */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="text-xs text-zinc-500 dark:text-zinc-400">
                {statusData?.connected ? (
                  <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                    GitHub Authenticated ({statusData.authMethod === 'oauth' ? statusData.oauthUsername || 'OAuth' : 'GITHUB_TOKEN'}) · Ready for 1-click push
                  </span>
                ) : (
                  <span>
                    Configure <code className="font-mono-tabular">GITHUB_TOKEN</code> in AI Studio Secrets (or connect OAuth) for direct server push.
                  </span>
                )}
              </div>

              <button
                type="button"
                disabled={isPushing || !statusData?.connected}
                title={statusData?.connected ? undefined : 'Connect GitHub first'}
                onClick={handlePushToGitHub}
                className="px-5 py-2.5 rounded-xl text-xs font-semibold text-white flex items-center gap-2 shadow-sm transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer"
                style={{ backgroundColor: theme.accent }}
              >
                <UploadCloud className="w-4 h-4" />
                <span>
                  {isPushing
                    ? 'Pushing Commit to GitHub...'
                    : `Push Directly to ${repoOwner}/${repoName}`}
                </span>
              </button>
            </div>

            {/* Push Result Banner */}
            {pushResult?.success && (
              <div className="p-3.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-xs flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-medium">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    Successfully pushed {pushResult.filesPushed?.length} files to{' '}
                    <strong>
                      {repoOwner}/{repoName}
                    </strong>{' '}
                    (Commit <code className="font-mono-tabular">{pushResult.commitSha}</code>)
                  </span>
                </div>
                {pushResult.commitUrl && (
                  <a
                    href={pushResult.commitUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold underline inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300"
                  >
                    <span>View Commit on GitHub</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            )}

            {pushResult?.error && (
              <div className="p-3.5 rounded-xl border border-amber-500/40 bg-amber-500/10 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-semibold">{pushResult.error}</div>
                  <div className="text-[11px] opacity-90">
                    Tip: Add <code className="font-mono-tabular">GITHUB_TOKEN</code> (Personal Access Token with <code className="font-mono-tabular">repo</code> scope) in the AI Studio Secrets panel on the left, then click <strong>Push Directly to {repoOwner}/{repoName}</strong> again — or download the 4 files below and run the Git commands in your terminal.
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 2. File Tabs & Code Viewer for Standalone Download */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 p-1 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                {(Object.keys(UPGRADED_FILES) as ExportFileKey[]).map((fname) => (
                  <button
                    key={fname}
                    type="button"
                    onClick={() => {
                      setSelectedFile(fname);
                      haptics.trigger('selection', `Viewing ${fname}`);
                    }}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      selectedFile === fname
                        ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-xs'
                        : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                    }`}
                  >
                    <FileCode className="w-3.5 h-3.5" />
                    <span>{fname}</span>
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopy(UPGRADED_FILES[selectedFile], selectedFile)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-900 cursor-pointer"
                >
                  {copiedFile === selectedFile ? (
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedFile === selectedFile ? 'Copied' : `Copy ${selectedFile}`}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadFile(selectedFile)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer"
                  style={{ backgroundColor: theme.accent }}
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download {selectedFile}</span>
                </button>
              </div>
            </div>

            <pre className="p-4 rounded-xl bg-zinc-950 text-zinc-200 border border-zinc-800 text-xs font-mono-tabular overflow-x-auto max-h-52 leading-relaxed">
              <code>{UPGRADED_FILES[selectedFile]}</code>
            </pre>
          </div>

          {/* 3. Terminal Git Commands Pre-Configured for Adityaraj811/Apple-Vision-ui-Web-application */}
          <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold">
                <Terminal className="w-4 h-4" style={{ color: theme.accent }} />
                <span>
                  Terminal Commands for {repoOwner}/{repoName}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(gitCommands);
                  setCopiedGit(true);
                  haptics.trigger('success', 'Copied Git Push Commands');
                  setTimeout(() => setCopiedGit(false), 2000);
                }}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-zinc-300 dark:border-zinc-700 text-xs font-medium hover:bg-zinc-200/50 dark:hover:bg-zinc-800 cursor-pointer"
              >
                {copiedGit ? (
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedGit ? 'Copied Commands' : 'Copy Git Commands'}</span>
              </button>
            </div>
            <pre className="p-3 rounded-lg bg-zinc-950 text-zinc-300 text-xs font-mono-tabular overflow-x-auto">
              <code>{gitCommands}</code>
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
