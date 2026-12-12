import { useState, type ReactNode } from 'react';
import {
  Check,
  Crosshair,
  HeartPulse,
  Lock,
  RefreshCw,
  Shield,
  Sparkles,
  Swords,
  Zap,
} from 'lucide-react';
import {
  SKILL_CATALOG,
  getSkillUpgradeCost,
  type SkillId,
  type SkillLevelsMap,
} from '@neon-veil/shared';
import { NeonButton } from '../../components/ui/NeonButton';
import { audioFeedback } from '../../services/audioFeedback';

interface SkillTreeProps {
  skillLevels: SkillLevelsMap;
  upgradePoints: number;
  lastUpgradedSkillId: SkillId | null;
  upgradeError: string | null;
  onPurchaseSkill: (skillId: SkillId) => void;
}

const SKILL_ICONS: Record<SkillId, ReactNode> = {
  health_boost: <HeartPulse className="h-5 w-5" />,
  defensive_armor: <Shield className="h-5 w-5" />,
  combat_damage: <Swords className="h-5 w-5" />,
  tactical_speed: <Zap className="h-5 w-5" />,
  advanced_reload: <RefreshCw className="h-5 w-5" />,
  critical_strike: <Crosshair className="h-5 w-5" />,
};

interface SkillNodeCardProps {
  skillId: SkillId;
  rank: number;
  upgradePoints: number;
  selected: boolean;
  justUnlocked: boolean;
  onSelect: (skillId: SkillId) => void;
}

function SkillNodeCard({
  skillId,
  rank,
  upgradePoints,
  selected,
  justUnlocked,
  onSelect,
}: SkillNodeCardProps) {
  const def = SKILL_CATALOG[skillId];
  const cost = getSkillUpgradeCost(skillId, rank);
  const isMaxed = cost === null;
  const isUnlocked = rank > 0;
  const canAfford = cost !== null && upgradePoints >= cost;

  const accentBorder = selected
    ? 'border-cyan-300 shadow-neon-cyan'
    : isMaxed
      ? 'border-emerald-400/60'
      : isUnlocked
        ? 'border-purple-400/55 shadow-neon-violet'
        : canAfford
          ? 'border-cyan-400/40 hover:border-cyan-300/75'
          : 'border-white/10 opacity-75 hover:border-white/25';

  return (
    <button
      type="button"
      data-testid={`skill-node-${skillId}`}
      aria-pressed={selected}
      onClick={() => {
        audioFeedback.triggerHover();
        onSelect(skillId);
      }}
      className={`group flex w-full flex-col gap-2.5 rounded-lg border bg-veil-charcoal/90 p-4 text-left transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${accentBorder} ${
        justUnlocked ? 'nv-skill-unlock' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div
          className={`flex h-9 w-9 items-center justify-center rounded border ${
            isMaxed
              ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
              : isUnlocked
                ? 'border-purple-400/50 bg-purple-500/15 text-purple-200'
                : canAfford
                  ? 'border-cyan-400/45 bg-cyan-500/15 text-cyan-200'
                  : 'border-white/10 bg-slate-900/80 text-slate-400'
          }`}
        >
          {SKILL_ICONS[skillId]}
        </div>

        <span
          className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider ${
            isMaxed
              ? 'border-emerald-400/40 bg-emerald-500/10 text-emerald-300'
              : canAfford
                ? 'border-cyan-400/40 bg-cyan-500/10 text-cyan-200'
                : 'border-white/10 bg-slate-900/70 text-veil-muted'
          }`}
        >
          {isMaxed ? (
            <>
              <Check className="h-3 w-3" />
              MAX
            </>
          ) : (
            <>
              {!isUnlocked && !canAfford ? <Lock className="h-2.5 w-2.5" /> : null}
              {rank}/{def.maxLevel}
            </>
          )}
        </span>
      </div>

      <div>
        <h3 className="font-display text-sm font-bold uppercase tracking-wider text-white">
          {def.name}
        </h3>
        <p className="mt-0.5 font-mono text-[11px] text-cyan-300">{def.effectPerLevelLabel}</p>
      </div>

      {/* Rank progress pips */}
      <div className="flex items-center gap-1.5 pt-0.5" aria-hidden="true">
        {Array.from({ length: def.maxLevel }).map((_, idx) => (
          <span
            key={idx}
            className={`h-1.5 flex-1 rounded-full transition-colors ${
              idx < rank
                ? isMaxed
                  ? 'bg-emerald-400'
                  : 'bg-gradient-to-r from-cyan-400 to-purple-400'
                : 'bg-slate-800'
            }`}
          />
        ))}
      </div>
    </button>
  );
}

/**
 * Interactive futuristic skill tree displaying connected Survival and Combat
 * branches, node rank indicators, and upgrade confirmation controls.
 */
export function SkillTree({
  skillLevels,
  upgradePoints,
  lastUpgradedSkillId,
  upgradeError,
  onPurchaseSkill,
}: SkillTreeProps) {
  const [selectedSkillId, setSelectedSkillId] = useState<SkillId>('health_boost');

  const selectedDef = SKILL_CATALOG[selectedSkillId];
  const selectedRank = skillLevels[selectedSkillId] ?? 0;
  const nextCost = getSkillUpgradeCost(selectedSkillId, selectedRank);
  const canPurchaseSelected = nextCost !== null && upgradePoints >= nextCost;

  return (
    <div className="grid gap-6 lg:grid-cols-[1.55fr_1fr]">
      {/* Connected Skill Tree Graph */}
      <div className="space-y-6 rounded-lg border border-cyan-400/20 bg-veil-charcoal/75 p-5 backdrop-blur-md">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-veil-cyan">
              Cybernetic Matrix
            </p>
            <h2 className="font-display text-lg font-bold uppercase tracking-[0.16em] text-white">
              SKILL UPGRADE TREE
            </h2>
          </div>
          <span
            data-testid="skill-tree-points"
            className="inline-flex items-center gap-1.5 rounded border border-purple-400/40 bg-purple-500/15 px-3 py-1 font-mono text-xs font-semibold text-purple-200"
          >
            <Sparkles className="h-3.5 w-3.5 text-veil-violet" />
            {upgradePoints} Upgrade Point{upgradePoints === 1 ? '' : 's'}
          </span>
        </div>

        {/* Survival Branch */}
        <div className="space-y-3">
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-cyan-300">
            01 // Survival &amp; Chassis Branch
          </p>
          <div className="grid items-center gap-3 sm:grid-cols-[1fr_auto_1fr]">
            <SkillNodeCard
              skillId="health_boost"
              rank={skillLevels.health_boost}
              upgradePoints={upgradePoints}
              selected={selectedSkillId === 'health_boost'}
              justUnlocked={lastUpgradedSkillId === 'health_boost'}
              onSelect={setSelectedSkillId}
            />
            <div
              aria-hidden="true"
              className={`hidden h-0.5 w-8 sm:block ${
                skillLevels.health_boost > 0
                  ? 'bg-gradient-to-r from-cyan-400 to-purple-400 shadow-neon-cyan'
                  : 'bg-slate-700'
              }`}
            />
            <SkillNodeCard
              skillId="defensive_armor"
              rank={skillLevels.defensive_armor}
              upgradePoints={upgradePoints}
              selected={selectedSkillId === 'defensive_armor'}
              justUnlocked={lastUpgradedSkillId === 'defensive_armor'}
              onSelect={setSelectedSkillId}
            />
          </div>
        </div>

        {/* Combat Branch */}
        <div className="space-y-3 border-t border-white/10 pt-5">
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-purple-300">
            02 // Tactical &amp; Weaponry Branch
          </p>
          <div className="space-y-3">
            <div className="max-w-xs">
              <SkillNodeCard
                skillId="combat_damage"
                rank={skillLevels.combat_damage}
                upgradePoints={upgradePoints}
                selected={selectedSkillId === 'combat_damage'}
                justUnlocked={lastUpgradedSkillId === 'combat_damage'}
                onSelect={setSelectedSkillId}
              />
            </div>

            {/* Connector bar */}
            <div
              aria-hidden="true"
              className={`ml-8 h-4 w-0.5 ${
                skillLevels.combat_damage > 0 ? 'bg-purple-400' : 'bg-slate-700'
              }`}
            />

            <div className="grid gap-3 sm:grid-cols-3">
              <SkillNodeCard
                skillId="tactical_speed"
                rank={skillLevels.tactical_speed}
                upgradePoints={upgradePoints}
                selected={selectedSkillId === 'tactical_speed'}
                justUnlocked={lastUpgradedSkillId === 'tactical_speed'}
                onSelect={setSelectedSkillId}
              />
              <SkillNodeCard
                skillId="advanced_reload"
                rank={skillLevels.advanced_reload}
                upgradePoints={upgradePoints}
                selected={selectedSkillId === 'advanced_reload'}
                justUnlocked={lastUpgradedSkillId === 'advanced_reload'}
                onSelect={setSelectedSkillId}
              />
              <SkillNodeCard
                skillId="critical_strike"
                rank={skillLevels.critical_strike}
                upgradePoints={upgradePoints}
                selected={selectedSkillId === 'critical_strike'}
                justUnlocked={lastUpgradedSkillId === 'critical_strike'}
                onSelect={setSelectedSkillId}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Selected Skill Inspector & Upgrade Confirmation */}
      <aside className="nv-chamfer-panel flex flex-col justify-between gap-5 border border-purple-400/30 bg-veil-charcoal/85 p-5 backdrop-blur-md">
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
            <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-purple-300">
              Node Calibration
            </span>
            <span className="rounded border border-cyan-400/30 bg-cyan-500/10 px-2.5 py-0.5 font-mono text-xs text-cyan-200">
              Rank {selectedRank} / {selectedDef.maxLevel}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded border border-cyan-400/40 bg-cyan-500/15 text-veil-cyan">
              {SKILL_ICONS[selectedSkillId]}
            </div>
            <div>
              <h3
                data-testid="selected-skill-title"
                className="font-display text-xl font-bold uppercase tracking-wider text-white"
              >
                {selectedDef.name}
              </h3>
              <p className="font-mono text-xs text-cyan-300">{selectedDef.effectPerLevelLabel}</p>
            </div>
          </div>

          <p className="text-sm leading-relaxed text-slate-300">{selectedDef.description}</p>

          <div className="space-y-2 rounded border border-white/10 bg-veil-surface/75 p-3.5 font-mono text-xs">
            <div className="flex justify-between">
              <span className="text-veil-muted">Current Rank</span>
              <span className="text-white">
                {selectedRank} / {selectedDef.maxLevel}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-veil-muted">Next Upgrade Cost</span>
              <span className="text-purple-200">
                {nextCost !== null ? `${nextCost} Point${nextCost > 1 ? 's' : ''}` : 'MAXED OUT'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-veil-muted">Available Points</span>
              <span className={upgradePoints > 0 ? 'text-cyan-200' : 'text-rose-300'}>
                {upgradePoints}
              </span>
            </div>
          </div>

          {upgradeError ? (
            <p
              role="alert"
              className="rounded border border-rose-500/35 bg-rose-950/30 px-3 py-2 font-mono text-xs text-rose-200"
            >
              {upgradeError}
            </p>
          ) : null}
        </div>

        <NeonButton
          variant="primary"
          disabled={!canPurchaseSelected}
          onClick={() => {
            audioFeedback.triggerConfirm();
            onPurchaseSkill(selectedSkillId);
          }}
          className="w-full py-3"
        >
          <Sparkles className="h-4 w-4" />
          <span>
            {nextCost === null
              ? 'Maximum Rank Reached'
              : canPurchaseSelected
                ? `Confirm Upgrade (${nextCost} PT)`
                : `Need ${nextCost} Upgrade Point${nextCost > 1 ? 's' : ''}`}
          </span>
        </NeonButton>
      </aside>
    </div>
  );
}
