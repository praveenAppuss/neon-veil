import { useEffect } from 'react';
import { ArrowLeft, Globe, Play, Sparkles } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { GAME_IDENTITY, type WeaponId, type WeaponUpgradeStatId } from '@neon-veil/shared';
import { GameViewportLayout } from '../components/layout/GameViewportLayout';
import { NeonButton } from '../components/ui/NeonButton';
import { WeaponInventoryPanel } from '../features/inventory/WeaponInventoryPanel';
import {
  clearWeaponFeedback,
  equipWeaponToSlot,
  purchaseWeaponUpgrade,
} from '../features/progression/progressionSlice';
import { useAppDispatch, useAppSelector } from '../hooks/storeHooks';
import { audioFeedback } from '../services/audioFeedback';

/**
 * Cyberpunk Arsenal screen (`/arsenal`) allowing players to inspect weapon
 * rarities, switch loadout slots 1-3, unlock blueprints, and calibrate upgrades.
 */
export function ArsenalPage() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const progression = useAppSelector((state) => state.progression);

  useEffect(() => {
    return () => {
      dispatch(clearWeaponFeedback());
    };
  }, [dispatch]);

  const handleEquip = (weaponId: WeaponId | null, slotIndex: 0 | 1 | 2) => {
    audioFeedback.triggerConfirm();
    void dispatch(equipWeaponToSlot({ weaponId, slotIndex }));
  };

  const handleUpgrade = (weaponId: WeaponId, statId: WeaponUpgradeStatId) => {
    audioFeedback.triggerConfirm();
    void dispatch(purchaseWeaponUpgrade({ weaponId, statId }));
  };

  return (
    <GameViewportLayout
      topSlot={
        <>
          <Link
            to="/menu"
            className="inline-flex items-center gap-2 rounded border border-white/10 bg-veil-charcoal/75 px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-veil-muted transition-colors hover:border-cyan-400/40 hover:text-cyan-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Main Menu</span>
          </Link>

          <div className="flex items-center gap-2.5">
            <Link
              to="/world"
              className="inline-flex items-center gap-1.5 rounded border border-emerald-400/35 bg-veil-charcoal/75 px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-emerald-200 transition-colors hover:border-emerald-300"
            >
              <Globe className="h-3.5 w-3.5" />
              <span>World Map</span>
            </Link>

            <Link
              to="/progression"
              className="inline-flex items-center gap-1.5 rounded border border-purple-400/35 bg-veil-charcoal/75 px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-purple-200 transition-colors hover:border-purple-300"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Skill Tree</span>
            </Link>

            <NeonButton
              variant="primary"
              onClick={() => {
                audioFeedback.triggerConfirm();
                navigate('/play');
              }}
            >
              <Play className="h-3.5 w-3.5" />
              <span>Deploy Mission</span>
            </NeonButton>
          </div>
        </>
      }
    >
      <div className="nv-screen-enter mx-auto flex w-full max-w-6xl flex-col gap-5 py-4">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.26em] text-veil-cyan">
              {GAME_IDENTITY.shortTitle} // Combat Arsenal
            </p>
            <h1 className="nv-title-glow mt-1 font-display text-3xl font-extrabold uppercase tracking-[0.16em] text-white sm:text-4xl">
              ARMORY &amp; WEAPON MODS
            </h1>
          </div>
          <p className="font-mono text-xs text-veil-muted">
            Configure slots 1–3 and tune combat telemetry before entering sector patrols.
          </p>
        </header>

        <WeaponInventoryPanel
          weaponCredits={progression.weaponCredits}
          playerLevel={progression.level}
          ownedWeaponIds={progression.ownedWeaponIds}
          equippedLoadout={progression.equippedLoadout}
          weaponUpgrades={progression.weaponUpgrades}
          weaponUnlockHistory={progression.weaponUnlockHistory}
          upgradeError={progression.weaponUpgradeError}
          lastUpgradedWeaponId={progression.lastUpgradedWeaponId}
          onEquipWeapon={handleEquip}
          onUpgradeWeapon={handleUpgrade}
        />
      </div>
    </GameViewportLayout>
  );
}
