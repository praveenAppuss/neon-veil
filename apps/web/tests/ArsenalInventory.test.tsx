import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  WEAPON_CATALOG,
  computeEffectiveWeaponStats,
  computeLevelProgress,
  computePlayerAttributes,
  createDefaultSkillLevels,
} from '@neon-veil/shared';
import { createAppStore } from '../src/app/store';
import { GameHudOverlay } from '../src/features/game/GameHudOverlay';
import { MissionResultOverlay } from '../src/features/game/MissionResultOverlay';
import {
  loginAndSyncProgression,
  recordMissionCompletionLocal,
} from '../src/features/progression/progressionSlice';
import { ArsenalPage } from '../src/pages/ArsenalPage';
import { MainMenuPage } from '../src/pages/MainMenuPage';

const serviceMocks = vi.hoisted(() => ({
  loginAccount: vi.fn(),
  fetchBackendProgression: vi.fn(),
  equipWeaponOnBackend: vi.fn(),
  purchaseWeaponUpgradeOnBackend: vi.fn(),
}));

vi.mock('../src/services/authService', () => ({
  loginAccount: serviceMocks.loginAccount,
  registerAccount: vi.fn(),
  fetchCurrentUser: vi.fn(),
  logoutSession: vi.fn(),
}));

vi.mock('../src/services/progressionService', () => ({
  fetchBackendProgression: serviceMocks.fetchBackendProgression,
  syncMissionCompletionToBackend: vi.fn(),
  purchaseUpgradeOnBackend: vi.fn(),
  equipWeaponOnBackend: serviceMocks.equipWeaponOnBackend,
  purchaseWeaponUpgradeOnBackend: serviceMocks.purchaseWeaponUpgradeOnBackend,
}));

describe('Stage 8 Arsenal Inventory, Upgrades & HUD Integration', () => {
  beforeEach(() => {
    window.localStorage.clear();
    serviceMocks.loginAccount.mockReset();
    serviceMocks.fetchBackendProgression.mockReset();
    serviceMocks.equipWeaponOnBackend.mockReset();
    serviceMocks.purchaseWeaponUpgradeOnBackend.mockReset();
  });

  it('opens from Main Menu, filters categories, enforces locked state, equips weapons, and installs confirmed upgrades', async () => {
    const store = createAppStore();

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={['/menu']}>
          <Routes>
            <Route path="/menu" element={<MainMenuPage />} />
            <Route path="/arsenal" element={<ArsenalPage />} />
          </Routes>
        </MemoryRouter>
      </Provider>,
    );

    // Navigate from Main Menu -> Arsenal
    fireEvent.click(screen.getByRole('button', { name: /ARSENAL/i }));
    await waitFor(() => {
      expect(screen.getByText(/WEAPON COLLECTION \(3 \/ 8 UNLOCKED\)/i)).toBeTruthy();
    });
    expect(screen.getByTestId('weapon-credits-badge').textContent).toContain('100');

    // Filter to Sniper Rifle and inspect locked Longbow-X Rail Rifle
    fireEvent.click(screen.getByRole('tab', { name: 'Sniper Rifle' }));
    fireEvent.click(screen.getByTestId('weapon-card-sniper_rail'));
    expect(screen.getByTestId('locked-weapon-banner')).toBeTruthy();
    expect(
      (screen.getByTestId('upgrade-btn-damage') as HTMLButtonElement).disabled,
    ).toBe(true);

    // Grant mission completion unlocking smg_vector, shotgun_breacher, and sniper_rail
    fireEvent.click(screen.getByRole('tab', { name: /All/i }));
    store.dispatch(
      recordMissionCompletionLocal({
        missionId: 'mission-01-blackout-relay',
        missionTitle: 'MISSION 01: BLACKOUT RELAY',
        nextMissionId: 'mission-02-signal-purge',
        objectivesCompleted: 4,
        totalObjectives: 4,
        rewards: {
          baseMissionXp: 250,
          eliminationXp: 150,
          waveBonusXp: 150,
          totalXpEarned: 550,
          enemiesEliminated: 10,
        },
        totalPlayerXp: 550,
        levelProgress: computeLevelProgress(550),
        rewardClaimId: 'claim-arsenal-01',
      }),
    );

    await waitFor(() => {
      expect(screen.getByText(/WEAPON COLLECTION \(6 \/ 8 UNLOCKED\)/i)).toBeTruthy();
    });
    // 100 starter + 90 base + 10*15 = 340 CR
    expect(screen.getByTestId('weapon-credits-badge').textContent).toContain('340');
    expect(screen.getByTestId('inspector-rarity-badge').textContent).toContain('Epic');

    // Equip sniper_rail into Slot 3
    fireEvent.click(screen.getByTestId('equip-slot-3-button'));
    await waitFor(() => {
      expect(screen.getByTestId('loadout-slot-3').textContent).toContain('Longbow-X Rail Rifle');
    });

    // Purchase a confirmed damage upgrade on Longbow-X Rail Rifle
    fireEvent.click(screen.getByTestId('upgrade-btn-damage'));
    fireEvent.click(screen.getByTestId('confirm-upgrade-damage'));

    await waitFor(() => {
      expect(screen.getByTestId('weapon-credits-badge').textContent).toContain('305');
    });
    expect(screen.getByTestId('weapon-upgrade-card-damage').textContent).toContain('Rank 1/5');
    const expectedDamage = computeEffectiveWeaponStats('sniper_rail', { damage: 1 }).damage;
    expect(screen.getByTestId('weapon-inspector-panel').textContent).toContain(
      String(expectedDamage),
    );
  });

  it('validates authenticated backend loadout & upgrade sync and renders HUD/mission unlock badges', async () => {
    const baseSnapshot = {
      totalXp: 650,
      level: 3,
      currentLevelXp: 130,
      xpForNextLevel: 440,
      upgradePoints: 2,
      skillLevels: createDefaultSkillLevels(),
      attributes: computePlayerAttributes(createDefaultSkillLevels()),
      completedMissionIds: ['mission-01-blackout-relay'],
      currentMissionId: 'mission-02-signal-purge',
      missionsCompletedCount: 1,
      totalEliminations: 10,
      weaponCredits: 340,
      ownedWeaponIds: ['pistol', 'assault_rifle', 'energy_weapon', 'smg_vector', 'shotgun_breacher', 'sniper_rail'] as const,
      equippedLoadout: ['pistol', 'assault_rifle', 'energy_weapon'] as const,
      weaponUpgrades: {},
      weaponUnlockHistory: [],
    };

    serviceMocks.loginAccount.mockResolvedValue({
      accessToken: 'jwt-arsenal-token',
      user: { id: 9, username: 'nyx', email: 'nyx@neonveil.local', isActive: true },
    });
    serviceMocks.fetchBackendProgression.mockResolvedValue({
      ...baseSnapshot,
      ownedWeaponIds: [...baseSnapshot.ownedWeaponIds],
      equippedLoadout: [...baseSnapshot.equippedLoadout],
    });
    serviceMocks.equipWeaponOnBackend.mockResolvedValue({
      ...baseSnapshot,
      ownedWeaponIds: [...baseSnapshot.ownedWeaponIds],
      equippedLoadout: ['pistol', 'shotgun_breacher', 'energy_weapon'],
    });
    serviceMocks.purchaseWeaponUpgradeOnBackend.mockResolvedValue({
      ...baseSnapshot,
      ownedWeaponIds: [...baseSnapshot.ownedWeaponIds],
      equippedLoadout: ['pistol', 'shotgun_breacher', 'energy_weapon'],
      weaponCredits: 305,
      weaponUpgrades: { shotgun_breacher: { damage: 1 } },
    });

    const store = createAppStore();
    await store.dispatch(loginAndSyncProgression({ username: 'nyx', password: 'SecretPassword9!' }));

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={['/arsenal']}>
          <Routes>
            <Route path="/arsenal" element={<ArsenalPage />} />
          </Routes>
        </MemoryRouter>
      </Provider>,
    );

    fireEvent.click(screen.getByTestId('weapon-card-shotgun_breacher'));
    fireEvent.click(screen.getByTestId('equip-slot-2-button'));

    await waitFor(() => {
      expect(serviceMocks.equipWeaponOnBackend).toHaveBeenCalledWith({
        weapon_id: 'shotgun_breacher',
        slot_index: 1,
      });
    });

    fireEvent.click(screen.getByTestId('upgrade-btn-damage'));
    fireEvent.click(screen.getByTestId('confirm-upgrade-damage'));

    await waitFor(() => {
      expect(serviceMocks.purchaseWeaponUpgradeOnBackend).toHaveBeenCalledTimes(1);
    });
    expect(store.getState().progression.weaponCredits).toBe(305);

    // Verify HUD rarity indicator & Mission unlock announcement
    render(
      <div>
        <GameHudOverlay
          districtName="The Forgotten District"
          sectorLabel="Sector 09"
          combatHud={{
            health: { hp: 100, maxHp: 100, isInvulnerable: false, isDead: false },
            weapon: {
              weaponId: 'sniper_rail',
              weaponName: WEAPON_CATALOG.sniper_rail.name,
              slotNumber: 3,
              ammoInMag: 5,
              magSize: 5,
              reserveAmmo: 35,
              isReloading: false,
              reloadProgress: 0,
              category: 'sniper_rifle',
              rarity: 'epic',
            },
            enemies: { totalAlive: 3, nearbyCount: 2, defeatedCount: 5 },
          }}
          mission={null}
          playerLevel={3}
          savedTotalXp={650}
          upgradePoints={2}
          levelUpEvent={null}
          isPaused={false}
          isEnded={false}
          onPauseClick={() => {}}
        />
        <MissionResultOverlay
          completed={{
            missionId: 'mission-01-blackout-relay',
            missionTitle: 'MISSION 01: BLACKOUT RELAY',
            nextMissionId: 'mission-02-signal-purge',
            objectivesCompleted: 4,
            totalObjectives: 4,
            rewards: {
              baseMissionXp: 250,
              eliminationXp: 150,
              waveBonusXp: 150,
              totalXpEarned: 550,
              enemiesEliminated: 10,
            },
            totalPlayerXp: 550,
            levelProgress: computeLevelProgress(550),
            rewardClaimId: 'claim-ui-01',
          }}
          failed={null}
          agentLevel={3}
          upgradePoints={2}
          unlockedWeaponIds={['shotgun_breacher', 'sniper_rail']}
          onContinueNextMission={() => {}}
          onReplayOrRetry={() => {}}
          onOpenArsenal={() => {}}
          onOpenSkills={() => {}}
          onMainMenu={() => {}}
        />
      </div>,
    );

    expect(screen.getByTestId('hud-weapon-rarity').textContent).toBe('Epic');
    expect(screen.getByTestId('mission-weapon-unlock-banner').textContent).toContain(
      'Valkyrie-12 Arc Scatter',
    );
  });
});
