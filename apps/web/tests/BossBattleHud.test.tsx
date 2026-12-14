import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { computeLevelProgress } from '@neon-veil/shared';
import { createAppStore } from '../src/app/store';
import { GameHudOverlay } from '../src/features/game/GameHudOverlay';
import { MissionResultOverlay } from '../src/features/game/MissionResultOverlay';
import {
  INITIAL_COMBAT_HUD,
  setBossDefeated,
  setBossHud,
} from '../src/features/game/gameShellSlice';
import { recordMissionCompletionLocal } from '../src/features/progression/progressionSlice';
import { WorldMapPage } from '../src/pages/WorldMapPage';

vi.mock('../src/services/authService', () => ({
  loginAccount: vi.fn(),
  registerAccount: vi.fn(),
  fetchCurrentUser: vi.fn(),
  logoutSession: vi.fn(),
}));

vi.mock('../src/services/progressionService', () => ({
  fetchBackendProgression: vi.fn(),
  syncMissionCompletionToBackend: vi.fn(),
  purchaseUpgradeOnBackend: vi.fn(),
  equipWeaponOnBackend: vi.fn(),
  purchaseWeaponUpgradeOnBackend: vi.fn(),
  selectWorldTargetOnBackend: vi.fn(),
}));

describe('Stage 11 Boss Battle HUD, Boss Raids & Progression Integration', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renders live Boss Battle HUD with phase indicator, HP bar, shield, vulnerability, and attack telegraph warnings', () => {
    const { rerender } = render(
      <GameHudOverlay
        districtName="NEON CITY // CITADEL OVERPASS"
        sectorLabel="SECTOR 01"
        combatHud={{
          ...INITIAL_COMBAT_HUD,
          boss: {
            bossId: 'the_warden',
            name: 'THE WARDEN',
            codename: 'AEGIS COMMAND CHASSIS // MK-I',
            hp: 980,
            maxHp: 1400,
            hpPercent: 70,
            phase: 2,
            phaseLabel: 'AEGIS OVERDRIVE',
            shieldActive: true,
            vulnerable: false,
            activeTelegraph: 'GROUND SHOCKWAVE IMMINENT',
            defeated: false,
          },
        }}
        mission={null}
        playerLevel={3}
        savedTotalXp={420}
        upgradePoints={1}
        levelUpEvent={null}
        isPaused={false}
        isEnded={false}
        onPauseClick={() => undefined}
      />,
    );

    expect(screen.getByTestId('boss-battle-hud')).toBeInTheDocument();
    expect(screen.getByText('THE WARDEN')).toBeInTheDocument();
    expect(screen.getByTestId('boss-phase-badge')).toHaveTextContent('PHASE 2/3 // AEGIS OVERDRIVE');
    expect(screen.getByTestId('boss-hp-text')).toHaveTextContent('980 / 1400 (70%)');
    expect(screen.getByTestId('boss-shield-badge')).toHaveTextContent('SHIELD ACTIVE (-65% DMG)');
    expect(screen.getByTestId('boss-telegraph-alert')).toHaveTextContent(
      'WARNING: GROUND SHOCKWAVE IMMINENT',
    );

    rerender(
      <GameHudOverlay
        districtName="NEON CITY // CITADEL OVERPASS"
        sectorLabel="SECTOR 01"
        combatHud={{
          ...INITIAL_COMBAT_HUD,
          boss: {
            bossId: 'phantom_zero',
            name: 'PHANTOM ZERO',
            codename: 'EXPERIMENTAL RECON UNIT // P-0',
            hp: 360,
            maxHp: 1200,
            hpPercent: 30,
            phase: 3,
            phaseLabel: 'SINGULARITY PROTOCOL',
            shieldActive: false,
            vulnerable: true,
            activeTelegraph: null,
            defeated: false,
          },
        }}
        mission={null}
        playerLevel={4}
        savedTotalXp={780}
        upgradePoints={0}
        levelUpEvent={null}
        isPaused={false}
        isEnded={false}
        onPauseClick={() => undefined}
      />,
    );

    expect(screen.getByText('PHANTOM ZERO')).toBeInTheDocument();
    expect(screen.getByTestId('boss-phase-badge')).toHaveTextContent(
      'PHASE 3/3 // SINGULARITY PROTOCOL',
    );
    expect(screen.getByTestId('boss-vulnerable-badge')).toHaveTextContent('CORE EXPOSED (+30% DMG)');
    expect(screen.queryByTestId('boss-telegraph-alert')).not.toBeInTheDocument();
  });

  it('tracks boss defeat rewards once without duplicate first-clear bounty and displays boss victory banner', async () => {
    const store = createAppStore();
    const initialCredits = store.getState().progression.weaponCredits;

    store.dispatch(
      recordMissionCompletionLocal({
        missionId: 'mission-11-warden-citadel',
        missionTitle: 'BOSS RAID: THE WARDEN',
        rewardClaimId: 'boss-win-1',
        objectivesCompleted: 1,
        totalObjectives: 1,
        rewards: {
          baseMissionXp: 450,
          eliminationXp: 90,
          waveBonusXp: 0,
          totalXpEarned: 540,
          enemiesEliminated: 2,
        },
        totalPlayerXp: 540,
        levelProgress: computeLevelProgress(540),
        bossDefeatedId: 'the_warden',
        nextMissionId: 'mission-03-sublevel-tap',
      }),
    );

    const afterFirstWin = store.getState().progression;
    expect(afterFirstWin.defeatedBossIds).toContain('the_warden');
    expect(afterFirstWin.weaponCredits).toBe(initialCredits + 90 + 30 + 180);

    // Replaying THE WARDEN raid awards standard mission credits only, not duplicate +180 bounty
    store.dispatch(
      recordMissionCompletionLocal({
        missionId: 'mission-11-warden-citadel',
        missionTitle: 'BOSS RAID: THE WARDEN',
        rewardClaimId: 'boss-win-2',
        objectivesCompleted: 1,
        totalObjectives: 1,
        rewards: {
          baseMissionXp: 450,
          eliminationXp: 90,
          waveBonusXp: 0,
          totalXpEarned: 540,
          enemiesEliminated: 2,
        },
        totalPlayerXp: 1080,
        levelProgress: computeLevelProgress(1080),
        bossDefeatedId: 'the_warden',
        nextMissionId: 'mission-03-sublevel-tap',
      }),
    );

    expect(store.getState().progression.weaponCredits).toBe(
      initialCredits + 90 + 30 + 180 + 90 + 30,
    );

    // Verify boss HUD slice reducer updates
    store.dispatch(
      setBossHud({
        bossId: 'the_warden',
        name: 'THE WARDEN',
        codename: 'AEGIS COMMAND CHASSIS // MK-I',
        hp: 400,
        maxHp: 1400,
        hpPercent: 29,
        phase: 3,
        phaseLabel: 'PROTOCOL TERMINATION',
        shieldActive: false,
        vulnerable: false,
        activeTelegraph: null,
        defeated: false,
      }),
    );
    expect(store.getState().gameShell.combatHud.boss?.phase).toBe(3);
    store.dispatch(
      setBossDefeated({
        bossId: 'the_warden',
        bossName: 'THE WARDEN',
        xpBonus: 250,
        creditsBonus: 180,
      }),
    );
    expect(store.getState().gameShell.combatHud.boss?.defeated).toBe(true);
    expect(store.getState().gameShell.combatHud.boss?.hp).toBe(0);

    // Verify World Map shows Boss Raid card as Boss Defeated and deploys cleanly
    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={['/world']}>
          <Routes>
            <Route path="/world" element={<WorldMapPage />} />
            <Route path="/play" element={<div data-testid="boss-deploy-play">DEPLOYED</div>} />
          </Routes>
        </MemoryRouter>
      </Provider>,
    );

    fireEvent.click(screen.getByTestId('world-node-neon_city'));

    expect(screen.getByTestId('mission-card-mission-11-warden-citadel')).toHaveTextContent(
      'Boss Raid',
    );
    expect(screen.getByTestId('mission-card-mission-11-warden-citadel')).toHaveTextContent(
      'Boss Defeated',
    );

    fireEvent.click(screen.getByTestId('deploy-mission-mission-11-warden-citadel'));
    await waitFor(() => {
      expect(screen.getByTestId('boss-deploy-play')).toBeInTheDocument();
    });
    expect(store.getState().progression.currentMissionId).toBe('mission-11-warden-citadel');

    // Verify MissionResultOverlay displays Boss Neutralized banner
    render(
      <MissionResultOverlay
        completed={{
          missionId: 'mission-11-warden-citadel',
          missionTitle: 'BOSS RAID: THE WARDEN',
          rewardClaimId: 'boss-win-1',
          objectivesCompleted: 1,
          totalObjectives: 1,
          rewards: {
            baseMissionXp: 450,
            eliminationXp: 90,
            waveBonusXp: 0,
            totalXpEarned: 540,
            enemiesEliminated: 2,
          },
          totalPlayerXp: 540,
          levelProgress: computeLevelProgress(540),
          bossDefeatedId: 'the_warden',
          nextMissionId: 'mission-03-sublevel-tap',
        }}
        failed={null}
        agentLevel={4}
        upgradePoints={1}
        onContinueNextMission={() => undefined}
        onReplayOrRetry={() => undefined}
        onOpenSkills={() => undefined}
        onMainMenu={() => undefined}
      />,
    );

    expect(screen.getByTestId('mission-boss-defeat-banner')).toHaveTextContent('THE WARDEN');
    expect(screen.getByTestId('mission-boss-defeat-banner')).toHaveTextContent('+180 CR Bounty');
  });
});
