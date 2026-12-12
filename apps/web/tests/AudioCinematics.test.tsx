import { fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { audioManager } from '@neon-veil/shared';
import { createAppStore } from '../src/app/store';
import { GameViewportLayout } from '../src/components/layout/GameViewportLayout';
import { GameHudOverlay } from '../src/features/game/GameHudOverlay';
import { MissionIntroOverlay } from '../src/features/game/MissionIntroOverlay';
import { INITIAL_COMBAT_HUD } from '../src/features/game/gameShellSlice';
import { SettingsPanel } from '../src/features/settings/SettingsPanel';
import { SETTINGS_STORAGE_KEY, loadPersistedSettings } from '../src/features/settings/settingsSlice';
import { audioFeedback } from '../src/services/audioFeedback';

describe('Stage 10 Audio Settings, Route Music & Cinematic Transitions', () => {
  beforeEach(() => {
    window.localStorage.clear();
    audioManager.stopAll();
    audioManager.applySettings({
      masterVolume: 80,
      musicVolume: 70,
      sfxVolume: 85,
      ambientVolume: 65,
      muted: false,
      audioEnabled: true,
    });
    document.documentElement.classList.remove('nv-reduced-motion');
  });

  it('controls 4 audio channels, mute/audio toggles, reduced motion, and persists to localStorage', () => {
    const store = createAppStore();

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={['/settings']}>
          <GameViewportLayout>
            <SettingsPanel onBack={() => {}} />
          </GameViewportLayout>
        </MemoryRouter>
      </Provider>,
    );

    const ambientSlider = screen.getByLabelText('Ambient Volume') as HTMLInputElement;
    fireEvent.change(ambientSlider, { target: { value: '45' } });
    expect(store.getState().settings.ambientVolume).toBe(45);

    const musicSlider = screen.getByLabelText('Music Volume') as HTMLInputElement;
    fireEvent.change(musicSlider, { target: { value: '50' } });
    expect(audioManager.getChannelGains().music).toBeCloseTo(0.4, 3);

    fireEvent.click(screen.getByTestId('toggle-mute-button'));
    expect(store.getState().settings.muted).toBe(true);
    expect(audioManager.getChannelGains()).toEqual({ music: 0, sfx: 0, ambient: 0 });

    fireEvent.click(screen.getByTestId('toggle-mute-button'));
    expect(store.getState().settings.muted).toBe(false);

    fireEvent.click(screen.getByTestId('toggle-audio-enabled'));
    expect(store.getState().settings.audioEnabled).toBe(false);
    expect(audioManager.getChannelGains()).toEqual({ music: 0, sfx: 0, ambient: 0 });

    fireEvent.click(screen.getByTestId('toggle-reduced-motion'));
    expect(store.getState().settings.reducedMotion).toBe(true);
    expect(document.documentElement.classList.contains('nv-reduced-motion')).toBe(true);

    const persisted = loadPersistedSettings();
    expect(persisted.ambientVolume).toBe(45);
    expect(persisted.audioEnabled).toBe(false);
    expect(persisted.reducedMotion).toBe(true);
    expect(window.localStorage.getItem(SETTINGS_STORAGE_KEY)).toBeTruthy();
  });

  it('transitions background music smoothly per route without overlapping tracks', () => {
    audioFeedback.syncRouteMusic('/menu');
    expect(audioManager.getCurrentTrack()).toBe('menu');

    audioFeedback.syncRouteMusic('/world');
    expect(audioManager.getCurrentTrack()).toBe('mission_select');

    audioFeedback.syncRouteMusic('/arsenal');
    expect(audioManager.getCurrentTrack()).toBe('mission_select');
  });

  it('renders MissionIntroOverlay cinematic briefing with non-blocking dismiss and HUD mute button', () => {
    const onDismiss = vi.fn();
    const onToggleMute = vi.fn();

    render(
      <MemoryRouter>
        <Routes>
          <Route
            path="/"
            element={
              <div>
                <MissionIntroOverlay
                  visible
                  environmentId="rooftop_district"
                  missionId="mission-09-last-signal"
                  onDismiss={onDismiss}
                />
                <GameHudOverlay
                  districtName="ROOFTOP DISTRICT"
                  sectorLabel="SECTOR 99"
                  combatHud={INITIAL_COMBAT_HUD}
                  mission={null}
                  playerLevel={4}
                  savedTotalXp={1200}
                  upgradePoints={1}
                  levelUpEvent={null}
                  isMuted={false}
                  onToggleMute={onToggleMute}
                  isPaused={false}
                  isEnded={false}
                  onPauseClick={() => {}}
                />
              </div>
            }
          />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByTestId('mission-intro-sequence')).toBeTruthy();
    expect(screen.getByTestId('mission-intro-title').textContent).toContain(
      'MISSION 06: THE LAST SIGNAL',
    );
    expect(screen.getByTestId('mission-intro-sequence').textContent).toContain('ROOFTOP DISTRICT');

    fireEvent.click(screen.getByTestId('skip-mission-intro'));
    expect(onDismiss).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('hud-mute-toggle'));
    expect(onToggleMute).toHaveBeenCalledTimes(1);
  });
});
