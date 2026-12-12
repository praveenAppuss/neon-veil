import { useEffect, useState } from 'react';
import {
  Check,
  Coins,
  Crosshair,
  History,
  Lock,
  ShieldAlert,
  Sparkles,
  Wrench,
} from 'lucide-react';
import {
  MAX_WEAPON_UPGRADE_RANK,
  WEAPON_CATALOG,
  WEAPON_CATEGORIES,
  WEAPON_CATEGORY_LABELS,
  WEAPON_IDS,
  WEAPON_RARITY_META,
  WEAPON_UPGRADE_DEFINITIONS,
  canPurchaseWeaponUpgrade,
  computeEffectiveWeaponStats,
  normalizeWeaponUpgradeLevels,
  type WeaponCategory,
  type WeaponId,
  type WeaponUnlockRecord,
  type WeaponUpgradeStatId,
  type WeaponUpgradesMap,
} from '@neon-veil/shared';
import { WeaponSvgPreview } from './WeaponSvgPreview';

interface WeaponInventoryPanelProps {
  weaponCredits: number;
  playerLevel: number;
  ownedWeaponIds: WeaponId[];
  equippedLoadout: (WeaponId | null)[];
  weaponUpgrades: WeaponUpgradesMap;
  weaponUnlockHistory: WeaponUnlockRecord[];
  upgradeError: string | null;
  lastUpgradedWeaponId: WeaponId | null;
  onEquipWeapon: (weaponId: WeaponId | null, slotIndex: 0 | 1 | 2) => void;
  onUpgradeWeapon: (weaponId: WeaponId, statId: WeaponUpgradeStatId) => void;
}

/**
 * Centralized cyberpunk weapon inventory, loadout assignment, rarity
 * inspection, and 6-channel weapon upgrade workbench.
 */
export function WeaponInventoryPanel({
  weaponCredits,
  playerLevel,
  ownedWeaponIds,
  equippedLoadout,
  weaponUpgrades,
  weaponUnlockHistory,
  upgradeError,
  lastUpgradedWeaponId,
  onEquipWeapon,
  onUpgradeWeapon,
}: WeaponInventoryPanelProps) {
  const [selectedCategory, setSelectedCategory] = useState<'all' | WeaponCategory>('all');
  const [selectedWeaponId, setSelectedWeaponId] = useState<WeaponId>('pistol');
  const [pendingUpgrade, setPendingUpgrade] = useState<{
    weaponId: WeaponId;
    statId: WeaponUpgradeStatId;
  } | null>(null);

  useEffect(() => {
    setPendingUpgrade(null);
  }, [selectedWeaponId, weaponCredits]);

  const filteredWeapons = WEAPON_IDS.filter(
    (id) => selectedCategory === 'all' || WEAPON_CATALOG[id].category === selectedCategory,
  );

  const selectedWeapon = WEAPON_CATALOG[selectedWeaponId];
  const selectedRarity = WEAPON_RARITY_META[selectedWeapon.rarity];
  const isOwned = ownedWeaponIds.includes(selectedWeaponId);
  const equippedSlotIndex = equippedLoadout.indexOf(selectedWeaponId);
  const isEquipped = equippedSlotIndex >= 0;
  const occupiedCount = equippedLoadout.filter((slot) => slot !== null).length;

  const baseStats = selectedWeapon.baseStats;
  const selectedUpgrades = normalizeWeaponUpgradeLevels(weaponUpgrades[selectedWeaponId]);
  const effectiveStats = computeEffectiveWeaponStats(selectedWeaponId, selectedUpgrades);
  const unlockEntry = weaponUnlockHistory.find((entry) => entry.weaponId === selectedWeaponId);

  const statRows = [
    {
      label: 'Damage',
      base: `${baseStats.damage}${baseStats.pelletCount > 1 ? ` x${baseStats.pelletCount}` : ''}`,
      effective: `${effectiveStats.damage}${effectiveStats.pelletCount > 1 ? ` x${effectiveStats.pelletCount}` : ''}`,
      boosted: effectiveStats.damage > baseStats.damage,
      percent: Math.min(100, Math.round((effectiveStats.damage / 110) * 100)),
    },
    {
      label: 'Fire Rate',
      base: `${(1000 / baseStats.fireCooldownMs).toFixed(1)}/s`,
      effective: `${(1000 / effectiveStats.fireCooldownMs).toFixed(1)}/s`,
      boosted: effectiveStats.fireCooldownMs < baseStats.fireCooldownMs,
      percent: Math.min(100, Math.round(((1000 / effectiveStats.fireCooldownMs) / 14) * 100)),
    },
    {
      label: 'Magazine',
      base: `${baseStats.magSize}`,
      effective: `${effectiveStats.magSize}`,
      boosted: effectiveStats.magSize > baseStats.magSize,
      percent: Math.min(100, Math.round((effectiveStats.magSize / 60) * 100)),
    },
    {
      label: 'Reload Time',
      base: `${(baseStats.reloadDurationMs / 1000).toFixed(2)}s`,
      effective: `${(effectiveStats.reloadDurationMs / 1000).toFixed(2)}s`,
      boosted: effectiveStats.reloadDurationMs < baseStats.reloadDurationMs,
      percent: Math.min(100, Math.round((1 - effectiveStats.reloadDurationMs / 2500) * 100)),
    },
    {
      label: 'Accuracy',
      base: `${Math.round(baseStats.accuracy * 100)}%`,
      effective: `${Math.round(effectiveStats.accuracy * 100)}%`,
      boosted: effectiveStats.accuracy > baseStats.accuracy,
      percent: Math.round(effectiveStats.accuracy * 100),
    },
    {
      label: 'Recoil Control',
      base: `${baseStats.recoil.toFixed(1)}`,
      effective: `${effectiveStats.recoil.toFixed(1)}`,
      boosted: effectiveStats.recoil < baseStats.recoil,
      percent: Math.max(15, Math.min(100, Math.round((1 - effectiveStats.recoil / 8) * 100))),
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      {/* Top Bar: Credits, Collection Progress & Active 3-Slot Combat Loadout */}
      <section className="nv-chamfer-panel border border-cyan-400/30 bg-veil-charcoal/85 p-4 backdrop-blur-md">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-3">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-veil-cyan">
              Armory Telemetry // Active Combat Loadout
            </p>
            <h2 className="mt-0.5 font-display text-xl font-bold uppercase tracking-[0.14em] text-white">
              WEAPON COLLECTION ({ownedWeaponIds.length} / {WEAPON_IDS.length} UNLOCKED)
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div
              data-testid="weapon-credits-badge"
              className="flex items-center gap-2 rounded border border-amber-400/45 bg-amber-500/15 px-3.5 py-2 font-mono text-xs text-amber-200"
            >
              <Coins className="h-4 w-4 text-amber-300" />
              <span>Weapon Credits:</span>
              <span className="font-bold text-white">{weaponCredits}</span>
            </div>
          </div>
        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {([0, 1, 2] as const).map((slotIndex) => {
            const slotWeaponId = equippedLoadout[slotIndex];
            const slotWeapon = slotWeaponId ? WEAPON_CATALOG[slotWeaponId] : null;
            const slotRarity = slotWeapon ? WEAPON_RARITY_META[slotWeapon.rarity] : null;

            return (
              <div
                key={slotIndex}
                data-testid={`loadout-slot-${slotIndex + 1}`}
                className="flex items-center justify-between gap-2 rounded border border-white/15 bg-veil-surface/80 p-3"
              >
                <div className="min-w-0">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-veil-muted">
                    Hotkey [{slotIndex + 1}]
                  </p>
                  {slotWeapon && slotRarity ? (
                    <>
                      <p className="truncate font-display text-sm font-bold text-white">
                        {slotWeapon.name}
                      </p>
                      <span
                        className={`mt-1 inline-block rounded border px-1.5 py-0.5 font-mono text-[9px] uppercase ${slotRarity.badgeBorderClass} ${slotRarity.badgeBgClass} ${slotRarity.badgeTextClass}`}
                      >
                        {slotRarity.label} // {WEAPON_CATEGORY_LABELS[slotWeapon.category]}
                      </span>
                    </>
                  ) : (
                    <p className="font-mono text-xs text-slate-400">Empty Slot</p>
                  )}
                </div>

                {slotWeapon ? (
                  <button
                    type="button"
                    disabled={occupiedCount <= 1}
                    onClick={() => onEquipWeapon(null, slotIndex)}
                    className="shrink-0 rounded border border-rose-400/40 bg-rose-500/10 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-rose-200 transition-colors hover:border-rose-300 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Unequip
                  </button>
                ) : null}
              </div>
            );
          })}
        </div>
      </section>

      {upgradeError ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded border border-rose-500/50 bg-rose-950/55 px-4 py-2.5 font-mono text-xs text-rose-200"
        >
          <ShieldAlert className="h-4 w-4 shrink-0 text-rose-300" />
          <span>{upgradeError}</span>
        </div>
      ) : null}

      {/* Main Split Workspace: Left Collection Grid + Right Inspector & Upgrades */}
      <div className="grid gap-5 lg:grid-cols-[1.05fr_1.35fr]">
        {/* Left: Category Tabs & Weapon Cards */}
        <section className="flex flex-col gap-3">
          <div
            role="tablist"
            aria-label="Weapon categories"
            className="flex flex-wrap gap-1.5 rounded border border-white/10 bg-veil-charcoal/80 p-2"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedCategory === 'all'}
              onClick={() => setSelectedCategory('all')}
              className={`rounded px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider transition-colors ${
                selectedCategory === 'all'
                  ? 'border border-cyan-300/70 bg-cyan-500/20 text-white'
                  : 'text-veil-muted hover:text-cyan-200'
              }`}
            >
              All ({WEAPON_IDS.length})
            </button>
            {WEAPON_CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={selectedCategory === category}
                onClick={() => setSelectedCategory(category)}
                className={`rounded px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider transition-colors ${
                  selectedCategory === category
                    ? 'border border-cyan-300/70 bg-cyan-500/20 text-white'
                    : 'text-veil-muted hover:text-cyan-200'
                }`}
              >
                {WEAPON_CATEGORY_LABELS[category]}
              </button>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {filteredWeapons.map((weaponId) => {
              const item = WEAPON_CATALOG[weaponId];
              const rarity = WEAPON_RARITY_META[item.rarity];
              const owned = ownedWeaponIds.includes(weaponId);
              const slotIdx = equippedLoadout.indexOf(weaponId);
              const selected = selectedWeaponId === weaponId;

              return (
                <button
                  key={weaponId}
                  type="button"
                  data-testid={`weapon-card-${weaponId}`}
                  onClick={() => setSelectedWeaponId(weaponId)}
                  className={`nv-chamfer-panel flex flex-col gap-2 border p-3 text-left transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                    selected
                      ? 'border-cyan-300/80 bg-cyan-950/35 shadow-neon-cyan'
                      : owned
                        ? 'border-white/15 bg-veil-charcoal/80 hover:border-cyan-400/50'
                        : 'border-white/10 bg-veil-charcoal/45 opacity-80 hover:border-slate-500'
                  }`}
                >
                  <WeaponSvgPreview weaponId={weaponId} locked={!owned} compact />

                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-display text-sm font-bold uppercase tracking-wider text-white">
                        {item.name}
                      </p>
                      <p className="font-mono text-[10px] uppercase tracking-wider text-veil-muted">
                        {WEAPON_CATEGORY_LABELS[item.category]}
                      </p>
                    </div>

                    {slotIdx >= 0 ? (
                      <span className="shrink-0 rounded border border-emerald-400/50 bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[9px] uppercase text-emerald-200">
                        Slot {slotIdx + 1}
                      </span>
                    ) : !owned ? (
                      <Lock className="h-3.5 w-3.5 shrink-0 text-rose-300" />
                    ) : null}
                  </div>

                  <div className="flex items-center justify-between font-mono text-[10px]">
                    <span className={rarity.badgeTextClass}>{rarity.label}</span>
                    <span className="text-slate-300">DMG {item.baseStats.damage}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Right: Selected Weapon Preview, Stats, Equip Controls & Upgrade Bench */}
        <section
          data-testid="weapon-inspector-panel"
          className="nv-chamfer-panel flex flex-col gap-4 border border-purple-400/30 bg-veil-charcoal/90 p-5 backdrop-blur-md"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.22em]">
                <span className="text-veil-cyan">
                  {WEAPON_CATEGORY_LABELS[selectedWeapon.category]}
                </span>
                <span className="text-slate-500">//</span>
                <span
                  data-testid="inspector-rarity-badge"
                  className={`rounded border px-2 py-0.5 ${selectedRarity.badgeBorderClass} ${selectedRarity.badgeBgClass} ${selectedRarity.badgeTextClass}`}
                >
                  {selectedRarity.label}
                </span>
              </div>
              <h3 className="mt-1 font-display text-2xl font-extrabold uppercase tracking-[0.12em] text-white">
                {selectedWeapon.name}
              </h3>
            </div>

            {lastUpgradedWeaponId === selectedWeaponId ? (
              <span className="inline-flex items-center gap-1 rounded border border-emerald-400/50 bg-emerald-500/20 px-2.5 py-1 font-mono text-[10px] uppercase text-emerald-200">
                <Sparkles className="h-3 w-3" />
                Upgrade Installed
              </span>
            ) : null}
          </div>

          <WeaponSvgPreview weaponId={selectedWeaponId} locked={!isOwned} />

          <p className="text-sm leading-relaxed text-slate-300">{selectedWeapon.description}</p>

          {/* Unlock Condition or Equip Controls */}
          {!isOwned ? (
            <div
              data-testid="locked-weapon-banner"
              className="flex items-center gap-3 rounded border border-rose-500/45 bg-rose-950/40 p-3.5 font-mono text-xs text-rose-200"
            >
              <Lock className="h-4 w-4 shrink-0 text-rose-300" />
              <div>
                <p className="font-bold uppercase tracking-wider">Blueprint Locked</p>
                <p className="mt-0.5 text-[11px] text-rose-100/80">
                  Unlock Requirement: {selectedWeapon.unlockCondition.label}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-white/10 bg-veil-surface/75 p-3">
              <div className="font-mono text-[11px] text-slate-300">
                <span className="text-veil-muted">Loadout Assignment: </span>
                {isEquipped ? (
                  <span className="font-bold text-emerald-300">
                    Equipped in Slot {equippedSlotIndex + 1}
                  </span>
                ) : (
                  <span className="text-cyan-200">Stored in Arsenal</span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {([0, 1, 2] as const).map((slotIdx) => {
                  const activeHere = equippedSlotIndex === slotIdx;
                  return (
                    <button
                      key={slotIdx}
                      type="button"
                      data-testid={`equip-slot-${slotIdx + 1}-button`}
                      disabled={activeHere}
                      onClick={() => onEquipWeapon(selectedWeaponId, slotIdx)}
                      className={`inline-flex items-center gap-1 rounded border px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider transition-colors ${
                        activeHere
                          ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                          : 'border-cyan-400/50 bg-cyan-500/15 text-cyan-100 hover:border-cyan-300 hover:bg-cyan-500/25'
                      }`}
                    >
                      {activeHere ? (
                        <>
                          <Check className="h-3 w-3" />
                          <span>Slot {slotIdx + 1}</span>
                        </>
                      ) : (
                        <>
                          <Crosshair className="h-3 w-3" />
                          <span>Equip {slotIdx + 1}</span>
                        </>
                      )}
                    </button>
                  );
                })}
                {isEquipped ? (
                  <button
                    type="button"
                    data-testid="unequip-selected-button"
                    disabled={occupiedCount <= 1}
                    onClick={() => onEquipWeapon(null, equippedSlotIndex as 0 | 1 | 2)}
                    className="rounded border border-rose-400/45 bg-rose-500/15 px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-rose-200 hover:border-rose-300 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Unequip
                  </button>
                ) : null}
              </div>
            </div>
          )}

          {/* Live Weapon Statistics */}
          <div className="grid gap-2.5 sm:grid-cols-2">
            {statRows.map((row) => (
              <div
                key={row.label}
                className="rounded border border-white/10 bg-veil-surface/65 px-3 py-2"
              >
                <div className="flex items-center justify-between font-mono text-[11px]">
                  <span className="text-veil-muted">{row.label}</span>
                  <span
                    className={row.boosted ? 'font-bold text-emerald-300' : 'font-semibold text-white'}
                  >
                    {row.effective}
                    {row.boosted ? (
                      <span className="ml-1 text-[10px] text-slate-400">(base {row.base})</span>
                    ) : null}
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-purple-400 transition-all duration-300"
                    style={{ width: `${row.percent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-3 font-mono text-[11px] text-veil-muted">
            <span>Crit Multiplier: x{effectiveStats.critMultiplier.toFixed(2)}</span>
            <span>//</span>
            <span>Effective Range: {effectiveStats.rangePx}m</span>
            {unlockEntry ? (
              <>
                <span>//</span>
                <span>Source: {unlockEntry.source}</span>
              </>
            ) : null}
          </div>

          {/* 6 Upgrade Modules with Confirmation */}
          <div className="border-t border-white/10 pt-4">
            <div className="mb-3 flex items-center justify-between">
              <h4 className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.2em] text-purple-300">
                <Wrench className="h-3.5 w-3.5" />
                Weapon Calibration Upgrades
              </h4>
              <span className="font-mono text-[10px] text-veil-muted">
                Rank 4+ requires Pilot Level 2 or 4 total mods
              </span>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              {WEAPON_UPGRADE_DEFINITIONS.map((def) => {
                const rank = selectedUpgrades[def.id];
                const check = canPurchaseWeaponUpgrade({
                  owned: isOwned,
                  upgrades: selectedUpgrades,
                  stat: def.id,
                  weaponCredits,
                  playerLevel,
                });
                const isConfirming =
                  pendingUpgrade?.weaponId === selectedWeaponId &&
                  pendingUpgrade?.statId === def.id;

                return (
                  <div
                    key={def.id}
                    data-testid={`weapon-upgrade-card-${def.id}`}
                    className="flex flex-col justify-between gap-2 rounded border border-white/10 bg-veil-surface/75 p-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-xs font-bold uppercase tracking-wider text-white">
                          {def.name}
                        </span>
                        <span className="font-mono text-[10px] text-cyan-300">
                          Rank {rank}/{MAX_WEAPON_UPGRADE_RANK}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-veil-muted">{def.effectSummary}</p>
                    </div>

                    {rank >= MAX_WEAPON_UPGRADE_RANK ? (
                      <span className="rounded border border-emerald-400/40 bg-emerald-500/15 py-1 text-center font-mono text-[10px] uppercase text-emerald-200">
                        Max Calibrated
                      </span>
                    ) : isConfirming ? (
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          data-testid={`confirm-upgrade-${def.id}`}
                          onClick={() => {
                            setPendingUpgrade(null);
                            onUpgradeWeapon(selectedWeaponId, def.id);
                          }}
                          className="flex-1 rounded border border-emerald-300/75 bg-emerald-500/25 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-100 hover:bg-emerald-500/35"
                        >
                          Confirm ({check.cost} CR)
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingUpgrade(null)}
                          className="rounded border border-white/20 px-2.5 py-1.5 font-mono text-[10px] uppercase text-slate-300 hover:border-white/40"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        data-testid={`upgrade-btn-${def.id}`}
                        disabled={!check.allowed}
                        title={check.reason}
                        onClick={() => setPendingUpgrade({ weaponId: selectedWeaponId, statId: def.id })}
                        className="rounded border border-purple-400/50 bg-purple-500/15 py-1.5 font-mono text-[10px] uppercase tracking-wider text-purple-200 transition-colors hover:border-purple-300 hover:bg-purple-500/25 disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        {isOwned
                          ? `Upgrade (${check.cost} CR)`
                          : 'Unlock Required'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Unlock History Log */}
          {weaponUnlockHistory.length > 0 ? (
            <div className="border-t border-white/10 pt-3">
              <p className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-veil-muted">
                <History className="h-3 w-3 text-cyan-300" />
                Acquisition History
              </p>
              <div className="mt-2 flex max-h-24 flex-col gap-1 overflow-y-auto pr-1 font-mono text-[10px] text-slate-300">
                {weaponUnlockHistory.map((record) => (
                  <div
                    key={`${record.weaponId}-${record.source}`}
                    className="flex items-center justify-between rounded bg-veil-surface/50 px-2.5 py-1"
                  >
                    <span className="text-cyan-200">{WEAPON_CATALOG[record.weaponId].name}</span>
                    <span className="text-veil-muted">{record.source}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}
