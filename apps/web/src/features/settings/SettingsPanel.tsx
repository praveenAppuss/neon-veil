import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Maximize2,
  Minimize2,
  Monitor,
  Power,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { GRAPHICS_QUALITY_OPTIONS, type GraphicsQuality } from '@neon-veil/shared';
import { NeonButton } from '../../components/ui/NeonButton';
import { useAppDispatch, useAppSelector } from '../../hooks/storeHooks';
import { audioFeedback } from '../../services/audioFeedback';
import {
  resetSettings,
  setAmbientVolume,
  setAudioEnabled,
  setFullscreenPreferred,
  setGraphicsQuality,
  setMasterVolume,
  setMusicVolume,
  setReducedMotion,
  setSfxVolume,
  toggleMuted,
} from './settingsSlice';

interface SettingsPanelProps {
  onBack: () => void;
}

interface VolumeSliderProps {
  id: string;
  label: string;
  value: number;
  disabled?: boolean;
  onChange: (value: number) => void;
}

function VolumeSlider({ id, label, value, disabled = false, onChange }: VolumeSliderProps) {
  return (
    <div className={`space-y-2 ${disabled ? 'opacity-50' : ''}`}>
      <div className="flex items-center justify-between font-mono text-xs">
        <label htmlFor={id} className="uppercase tracking-wider text-slate-200">
          {label}
        </label>
        <span className="text-veil-cyan">{value}%</span>
      </div>
      <input
        id={id}
        type="range"
        min={0}
        max={100}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(Number(event.target.value))}
        className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-800 accent-cyan-400 disabled:cursor-not-allowed"
      />
    </div>
  );
}

/**
 * Interactive game settings panel persisting preferences locally and staged
 * for future Phaser 3 audio/graphics bridge consumption.
 */
export function SettingsPanel({ onBack }: SettingsPanelProps) {
  const dispatch = useAppDispatch();
  const settings = useAppSelector((state) => state.settings);

  const fullscreenSupported =
    typeof document !== 'undefined' && Boolean(document.fullscreenEnabled);
  const [isFullscreenActive, setIsFullscreenActive] = useState<boolean>(() =>
    typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : false,
  );
  const [fullscreenNote, setFullscreenNote] = useState<string | null>(null);

  useEffect(() => {
    if (typeof document === 'undefined') {
      return;
    }
    const handleFullscreenChange = () => {
      const active = Boolean(document.fullscreenElement);
      setIsFullscreenActive(active);
      dispatch(setFullscreenPreferred(active));
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, [dispatch]);

  const handleToggleFullscreen = async () => {
    audioFeedback.triggerConfirm();
    setFullscreenNote(null);

    if (!fullscreenSupported) {
      setFullscreenNote('Fullscreen API is unavailable in this browser context.');
      return;
    }

    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        dispatch(setFullscreenPreferred(true));
      } else {
        await document.exitFullscreen();
        dispatch(setFullscreenPreferred(false));
      }
    } catch {
      setFullscreenNote('Browser blocked fullscreen toggle; try triggering directly in-window.');
    }
  };

  return (
    <section className="nv-screen-enter mx-auto flex w-full max-w-3xl flex-col gap-6">
      <div className="nv-chamfer-panel border border-cyan-400/25 bg-veil-charcoal/85 p-6 backdrop-blur-md sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.26em] text-veil-cyan">
              Rig Calibration // Settings
            </p>
            <h1 className="mt-1 font-display text-3xl font-extrabold uppercase tracking-[0.18em] text-white">
              SYSTEM SETTINGS
            </h1>
          </div>
          <NeonButton
            variant="ghost"
            onClick={() => {
              audioFeedback.triggerConfirm();
              dispatch(resetSettings());
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Defaults</span>
          </NeonButton>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          {/* Audio controls */}
          <div className="space-y-4 rounded border border-white/10 bg-veil-surface/65 p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-veil-cyan">
                {settings.muted || settings.audioEnabled === false ? (
                  <VolumeX className="h-4 w-4 text-rose-300" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
                <span>Audio Engine</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  data-testid="toggle-mute-button"
                  aria-pressed={Boolean(settings.muted)}
                  onClick={() => {
                    dispatch(toggleMuted());
                    audioFeedback.triggerConfirm();
                  }}
                  className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider transition-colors ${
                    settings.muted
                      ? 'border-rose-400/60 bg-rose-500/20 text-rose-200'
                      : 'border-cyan-400/40 bg-cyan-500/15 text-cyan-200 hover:border-cyan-300'
                  }`}
                >
                  {settings.muted ? <VolumeX className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}
                  <span>{settings.muted ? 'Muted' : 'Mute'}</span>
                </button>

                <button
                  type="button"
                  data-testid="toggle-audio-enabled"
                  aria-pressed={settings.audioEnabled !== false}
                  onClick={() => {
                    const nextEnabled = settings.audioEnabled === false;
                    dispatch(setAudioEnabled(nextEnabled));
                    if (nextEnabled) {
                      audioFeedback.triggerConfirm();
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider transition-colors ${
                    settings.audioEnabled !== false
                      ? 'border-emerald-400/55 bg-emerald-500/20 text-emerald-200'
                      : 'border-slate-500 bg-slate-800/70 text-slate-300'
                  }`}
                >
                  <Power className="h-3 w-3" />
                  <span>{settings.audioEnabled !== false ? 'Audio On' : 'Audio Off'}</span>
                </button>
              </div>
            </div>

            <VolumeSlider
              id="master-volume"
              label="Master Volume"
              value={settings.masterVolume}
              disabled={settings.audioEnabled === false}
              onChange={(val) => dispatch(setMasterVolume(val))}
            />
            <VolumeSlider
              id="music-volume"
              label="Music Volume"
              value={settings.musicVolume}
              disabled={settings.audioEnabled === false}
              onChange={(val) => dispatch(setMusicVolume(val))}
            />
            <VolumeSlider
              id="sfx-volume"
              label="Sound Effects Volume"
              value={settings.sfxVolume}
              disabled={settings.audioEnabled === false}
              onChange={(val) => dispatch(setSfxVolume(val))}
            />
            <VolumeSlider
              id="ambient-volume"
              label="Ambient Volume"
              value={settings.ambientVolume ?? 65}
              disabled={settings.audioEnabled === false}
              onChange={(val) => dispatch(setAmbientVolume(val))}
            />
          </div>

          {/* Display & Graphics controls */}
          <div className="space-y-5 rounded border border-white/10 bg-veil-surface/65 p-5">
            <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-purple-300">
              <Monitor className="h-4 w-4" />
              <span>Display &amp; Rendering</span>
            </div>

            <div className="space-y-2">
              <span className="block font-mono text-xs uppercase tracking-wider text-slate-200">
                Graphics Quality
              </span>
              <div
                role="radiogroup"
                aria-label="Graphics Quality"
                className="grid grid-cols-2 gap-2"
              >
                {GRAPHICS_QUALITY_OPTIONS.map((quality: GraphicsQuality) => {
                  const selected = settings.graphicsQuality === quality;
                  return (
                    <button
                      key={quality}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => {
                        audioFeedback.triggerConfirm();
                        dispatch(setGraphicsQuality(quality));
                      }}
                      className={`rounded border px-3 py-2 font-mono text-xs uppercase tracking-wider transition-all ${
                        selected
                          ? 'border-cyan-300/75 bg-cyan-500/20 text-cyan-100 shadow-neon-cyan'
                          : 'border-white/10 bg-veil-charcoal/70 text-veil-muted hover:border-white/25 hover:text-white'
                      }`}
                    >
                      {quality}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 border-t border-white/10 pt-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-mono text-xs uppercase tracking-wider text-slate-200">
                    Fullscreen Mode
                  </p>
                  <p className="text-[11px] text-veil-muted">
                    {fullscreenSupported
                      ? isFullscreenActive
                        ? 'Currently active'
                        : 'Supported in this browser'
                      : 'Unavailable in current browser'}
                  </p>
                </div>

                <NeonButton
                  variant="secondary"
                  disabled={!fullscreenSupported}
                  onClick={() => void handleToggleFullscreen()}
                >
                  {isFullscreenActive ? (
                    <>
                      <Minimize2 className="h-3.5 w-3.5" />
                      <span>Exit</span>
                    </>
                  ) : (
                    <>
                      <Maximize2 className="h-3.5 w-3.5" />
                      <span>Enable</span>
                    </>
                  )}
                </NeonButton>
              </div>
              {fullscreenNote ? (
                <p className="font-mono text-[11px] text-rose-300">{fullscreenNote}</p>
              ) : null}
            </div>

            <div className="space-y-2 border-t border-white/10 pt-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-mono text-xs uppercase tracking-wider text-slate-200">
                    Reduced Motion
                  </p>
                  <p className="text-[11px] text-veil-muted">
                    Dampens screen shake, flashes, and ambient CSS motion.
                  </p>
                </div>

                <button
                  type="button"
                  data-testid="toggle-reduced-motion"
                  aria-pressed={Boolean(settings.reducedMotion)}
                  onClick={() => {
                    audioFeedback.triggerConfirm();
                    dispatch(setReducedMotion(!settings.reducedMotion));
                  }}
                  className={`inline-flex items-center gap-1.5 rounded border px-3 py-1.5 font-mono text-xs uppercase tracking-wider transition-colors ${
                    settings.reducedMotion
                      ? 'border-cyan-300/75 bg-cyan-500/20 text-cyan-100'
                      : 'border-white/15 bg-veil-charcoal/70 text-veil-muted hover:border-white/30'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{settings.reducedMotion ? 'Reduced' : 'Full FX'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
          <p className="font-mono text-[11px] text-veil-muted">
            Audio &amp; visual settings persist locally and apply immediately across UI and Phaser.
          </p>
          <NeonButton variant="primary" onClick={onBack}>
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back</span>
          </NeonButton>
        </div>
      </div>
    </section>
  );
}
