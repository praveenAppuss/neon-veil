import { act, fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createAppStore } from '../src/app/store';
import { EmptyState } from '../src/components/feedback/EmptyState';
import { ErrorState } from '../src/components/feedback/ErrorState';
import { LoadingState } from '../src/components/feedback/LoadingState';
import { GameViewportLayout } from '../src/components/layout/GameViewportLayout';
import { CyberModal } from '../src/components/ui/CyberModal';
import { GlassPanel } from '../src/components/ui/GlassPanel';
import { NeonButton } from '../src/components/ui/NeonButton';
import { PageHeader } from '../src/components/ui/PageHeader';
import { StatusBadge } from '../src/components/ui/StatusBadge';
import { GameHudOverlay } from '../src/features/game/GameHudOverlay';
import { PauseMenuOverlay } from '../src/features/game/PauseMenuOverlay';
import { setReducedMotion } from '../src/features/settings/settingsSlice';
import { MainMenuPage } from '../src/pages/MainMenuPage';
import { ProgressionPage } from '../src/pages/ProgressionPage';

describe('Stage 17 UI Design System, Accessibility & Responsive Validation', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renders reusable UI primitives cleanly and handles CyberModal Escape dismissal & focus', () => {
    const handleClose = vi.fn();
    const handleRetry = vi.fn();

    render(
      <div>
        <PageHeader
          eyebrow="Test Sector"
          title="System Panel"
          subtitle="Unified interface header."
          actions={<NeonButton size="sm">Action</NeonButton>}
        />
        <GlassPanel accent="cyan" chamfer>
          <StatusBadge label="Online" tone="emerald" />
          <LoadingState label="Syncing..." />
          <ErrorState message="Relay dropped" onRetry={handleRetry} />
          <EmptyState
            testId="ui-empty-card"
            title="No Telemetry"
            description="Await operative signal."
          />
        </GlassPanel>
        <CyberModal
          open
          testId="ui-cyber-modal"
          title="Confirm Protocol"
          subtitle="Security Notice"
          onClose={handleClose}
        >
          <NeonButton variant="secondary" size="lg">
            Proceed
          </NeonButton>
        </CyberModal>
      </div>,
    );

    expect(screen.getByTestId('ui-empty-card')).toHaveAttribute('role', 'status');
    expect(screen.getByTestId('ui-cyber-modal')).toHaveAttribute('role', 'dialog');
    expect(screen.getByTestId('ui-cyber-modal')).toHaveAttribute('aria-modal', 'true');

    fireEvent.click(screen.getByRole('button', { name: 'Retry Link' }));
    expect(handleRetry).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('provides Skip-to-Content navigation, reduced-motion synchronization, and responsive nav landmarks', () => {
    const store = createAppStore();

    const { container } = render(
      <Provider store={store}>
        <MemoryRouter initialEntries={['/menu']}>
          <Routes>
            <Route path="/menu" element={<MainMenuPage />} />
          </Routes>
        </MemoryRouter>
      </Provider>,
    );

    const rootWrapper = container.querySelector('[data-reduced-motion]');
    expect(rootWrapper).toHaveAttribute('data-reduced-motion', 'false');
    expect(screen.getByRole('link', { name: 'Skip to content' })).toHaveAttribute(
      'href',
      '#main-content',
    );
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main-content');
    expect(screen.getByRole('navigation', { name: 'Main game menu' })).toBeInTheDocument();

    // Toggling reducedMotion updates the layout root attribute cleanly
    act(() => {
      store.dispatch(setReducedMotion(true));
    });
    expect(container.querySelector('[data-reduced-motion="true"]')).toBeInTheDocument();
  });

  it('validates form inputs cleanly in ProgressionPage and exposes ARIA progressbars and pause focus in HUD', () => {
    const store = createAppStore();

    const { unmount } = render(
      <Provider store={store}>
        <MemoryRouter initialEntries={['/progression']}>
          <Routes>
            <Route path="/progression" element={<ProgressionPage />} />
          </Routes>
        </MemoryRouter>
      </Provider>,
    );

    fireEvent.change(screen.getByLabelText('Username'), { target: { value: 'ab' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: '123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign In' }));

    expect(screen.getByTestId('progression-auth-error')).toHaveTextContent(
      'Username must be at least 3 characters.',
    );
    expect(screen.getByLabelText('Username')).toHaveAttribute('aria-invalid', 'true');
    unmount();

    // Verify HUD progressbar & live notifications + Pause dialog auto-focus on Resume
    const onPause = vi.fn();
    const onResume = vi.fn();
    render(
      <Provider store={store}>
        <GameViewportLayout>
          <GameHudOverlay
            districtName="The Forgotten District"
            sectorLabel="Sector 01"
            combatHud={{
              health: { hp: 45, maxHp: 120, isInvulnerable: false, isDead: false },
              weapon: {
                slotNumber: 1,
                weaponId: 'pistol',
                weaponName: 'Pulse Pistol',
                rarity: 'common',
                ammoInMag: 9,
                magSize: 12,
                reserveAmmo: 48,
                isReloading: false,
                reloadProgress: 0,
              },
              enemies: { nearbyCount: 2, totalAlive: 2, defeatedCount: 0 },
              boss: {
                bossId: 'the_warden',
                name: 'THE WARDEN',
                codename: 'WARDEN-01',
                phase: 2,
                phaseLabel: 'OVERDRIVE',
                hp: 300,
                maxHp: 600,
                hpPercent: 50,
                shieldActive: false,
                vulnerable: true,
                defeated: false,
                activeTelegraph: 'SHOCKWAVE',
              },
            }}
            mission={null}
            playerLevel={3}
            savedTotalXp={700}
            upgradePoints={1}
            levelUpEvent={{
              previousLevel: 2,
              newLevel: 3,
              upgradePointsGained: 1,
              totalPlayerXp: 700,
            }}
            isPaused={false}
            isEnded={false}
            onPauseClick={onPause}
          />
          <PauseMenuOverlay
            districtName="The Forgotten District"
            onResume={onResume}
            onMainMenu={vi.fn()}
          />
        </GameViewportLayout>
      </Provider>,
    );

    const playerBar = screen.getByRole('progressbar', { name: 'Player Integrity' });
    expect(playerBar).toHaveAttribute('aria-valuenow', '45');
    expect(playerBar).toHaveAttribute('aria-valuemax', '120');

    const bossBar = screen.getByRole('progressbar', { name: 'Boss Health THE WARDEN' });
    expect(bossBar).toHaveAttribute('aria-valuenow', '300');

    expect(screen.getByTestId('hud-level-up-banner')).toHaveAttribute('aria-live', 'polite');
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Resume' }));
  });
});
