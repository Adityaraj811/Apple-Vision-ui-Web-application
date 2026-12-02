import React, { useState } from 'react';
import { useDialog } from '../utils/useDialog';
import { VisionTheme } from '../types/theme';
import { haptics } from '../utils/haptics';
import { X, Check, Eye, Cpu, Layers, Compass } from 'lucide-react';

export type ModalTopic = 'hardware' | 'apps' | 'design' | 'notify' | null;

interface InteractiveCloserLookModalProps {
  topic: ModalTopic;
  onClose: () => void;
  theme: VisionTheme;
}

export const InteractiveCloserLookModal: React.FC<InteractiveCloserLookModalProps> = ({
  topic,
  onClose,
  theme,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<number>(0);
  const [email, setEmail] = useState<string>('');
  const [storeLocation, setStoreLocation] = useState<string>('Apple Park Visitor Center, Cupertino');
  const [submitted, setSubmitted] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  useDialog(Boolean(topic), onClose);

  if (!topic) return null;

  const handleNotifySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes('@') || !email.includes('.')) {
      setError('Please enter a valid email address to reserve a demo session.');
      haptics.trigger('heavy', 'Validation Error');
      return;
    }
    setError('');
    setSubmitted(true);
    haptics.trigger('success', 'Spatial Demo Reserved');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="closer-look-title"
        className="w-full max-w-2xl rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {topic === 'hardware' && <Eye className="w-4 h-4" style={{ color: theme.accent }} />}
            {topic === 'apps' && <Compass className="w-4 h-4" style={{ color: theme.accent }} />}
            {topic === 'design' && <Layers className="w-4 h-4" style={{ color: theme.accent }} />}
            {topic === 'notify' && <Cpu className="w-4 h-4" style={{ color: theme.accent }} />}
            <h3 id="closer-look-title" className="text-base font-bold tracking-tight">
              {topic === 'hardware' && 'A Closer Look at Apple Vision Pro'}
              {topic === 'apps' && 'visionOS Spatial Workspace Architecture'}
              {topic === 'design' && 'Three-Dimensional Laminated Glass & Light Seal'}
              {topic === 'notify' && 'Book a Personal Spatial Computing Demo'}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => {
              haptics.trigger('light', 'Closed Detail Modal');
              onClose();
            }}
            className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6">
          {topic === 'notify' ? (
            submitted ? (
              <div className="py-6 text-center space-y-3">
                <div
                  className="w-12 h-12 rounded-full mx-auto flex items-center justify-center text-white"
                  style={{ backgroundColor: theme.accent }}
                >
                  <Check className="w-6 h-6" />
                </div>
                <h4 className="text-lg font-bold">Demo Invitation Confirmed</h4>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 max-w-md mx-auto">
                  We have registered <span className="font-semibold text-zinc-900 dark:text-white">{email}</span> for a personalized 30-minute Apple Vision Pro fitting at <span className="font-semibold text-zinc-900 dark:text-white">{storeLocation}</span>.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false);
                    onClose();
                  }}
                  className="mt-2 px-5 py-2 rounded-lg text-xs font-semibold text-white cursor-pointer"
                  style={{ backgroundColor: theme.accent }}
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleNotifySubmit} className="space-y-4">
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                  Experience spatial computing, custom ZEISS Optical Inserts fitting, and real-time EyeSight calibration in person.
                </p>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Email Address</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@icloud.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-sm focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Preferred Apple Store</label>
                  <select
                    value={storeLocation}
                    onChange={(e) => {
                      setStoreLocation(e.target.value);
                      haptics.trigger('selection', 'Selected Store Location');
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-sm"
                  >
                    <option>Apple Park Visitor Center, Cupertino</option>
                    <option>Apple Fifth Avenue, New York</option>
                    <option>Apple BKC, Mumbai</option>
                    <option>Apple Saket, New Delhi</option>
                    <option>Apple Regent Street, London</option>
                  </select>
                </div>
                {error && <p className="text-xs text-red-500 font-medium">{error}</p>}
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 text-xs font-medium cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl text-xs font-semibold text-white cursor-pointer"
                    style={{ backgroundColor: theme.accent }}
                  >
                    Confirm Demo Slot
                  </button>
                </div>
              </form>
            )
          ) : (
            <div className="space-y-5">
              {/* Interactive Sub-Tabs */}
              <div className="flex items-center gap-1 p-1 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                {['Optical Architecture', 'Spatial Ergonomics', 'Acoustic & Sensor Spec'].map((label, idx) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => {
                      setActiveSubTab(idx);
                      haptics.trigger('selection', `Switched to ${label}`);
                    }}
                    className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                      activeSubTab === idx
                        ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-xs'
                        : 'text-zinc-600 dark:text-zinc-400'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {activeSubTab === 0 && (
                <div className="space-y-3">
                  <div className="text-xs text-zinc-500 font-mono-tabular">
                    23 Million Pixels · 7.5-Micron Pitch · 92% DCI-P3 Coverage
                  </div>
                  <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
                    Each custom micro-OLED display is the size of a postage stamp yet packs 64 pixels into the space of a single iPhone pixel. Custom three-element catadioptric lenses create edge-to-edge clarity across your entire field of view.
                  </p>
                </div>
              )}

              {activeSubTab === 1 && (
                <div className="space-y-3">
                  <div className="text-xs text-zinc-500 font-mono-tabular">
                    7000-Series Aluminum · 3D-Knitted Solo Knit Band · Modular Light Seal
                  </div>
                  <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
                    A singular piece of three-dimensionally formed laminated glass acts as an optical lens for the 12 cameras and 5 sensors. The modular Light Seal attaches magnetically and conforms dynamically to block stray light.
                  </p>
                </div>
              )}

              {activeSubTab === 2 && (
                <div className="space-y-3">
                  <div className="text-xs text-zinc-500 font-mono-tabular">
                    12ms Photon-to-Photon Latency · 12 Cameras · 5 Sensors · 6 Microphones
                  </div>
                  <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
                    The Apple M2 chip runs visionOS and advanced computer vision algorithms while the dedicated R1 chip processes input from cameras, LiDAR, and TrueDepth sensors—streaming images to the displays within 12 milliseconds.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
