# Game Design Document (GDD) — NEON VEIL: THE LAST SIGNAL

> **Title:** NEON VEIL: THE LAST SIGNAL  
> **Genre:** Real-time Browser Cyberpunk Action RPG (Top-Down / 2.5D)  
> **Developer:** **Developed by Praveen MP**

---

## 1. High Concept & Premise

In the year **2148**, the megacity **Aethelgard-9** is shrouded beneath the *Neon Veil*—an atmospheric neural mesh operated by the **Helios-Vanguard Syndicate** that suppresses unrest by rewriting citizen memory.

You play as **Kaelen Voss**, a former Veil Architect stripped of clearance after refusing to purge Sector 4. When an encrypted, impossible broadcast—**The Last Signal**—pulses from the flooded Undercity up toward the Orbital Relay, every syndicate enforcer, rogue drone, and cyber-cultist converges to silence it. Kaelen must fight through four escalating districts, recover Signal Fragments, upgrade cybernetic rigs, and uncover who—or what—is still transmitting from beneath the Veil.

---

## 2. Core Gameplay Loop

1. **Infiltrate Sector:** Enter a district zone with distinct hazards, patrol patterns, and atmospheric lighting.
2. **Engage in Kinetic Combat:** Chain fast directional dashes, mono-blade melee combos, suppressed sidearm/pulse-rifle bursts, and tactical cyber-skills (*Overclock*, *EMP Surge*, *Holo-Decoy*).
3. **Manage Energy & Heat:** Balance **Neural RAM** (used for cybernetic abilities and phase-dashing) with weapon heat and stamina windows.
4. **Scavenge & Upgrade:** Collect **Signal Shards**, **Credits**, and **Cyberware Modules** dropped by elite units and encrypted terminals.
5. **Confront Sector Wardens (Bosses):** Defeat multi-phase bosses guarding each Signal Relay node.
6. **Sync & Persist:** Return to Safehouse Terminal to decode Signal Fragments, equip upgraded implants, allocate skill points, and save progress to the cloud backend.

---

## 3. Controls & Combat Feel

- **Movement:** `WASD` / Arrow Keys (8-directional crisp velocity with micro-acceleration)
- **Aim & Primary Fire / Slash:** Mouse cursor aim + Left Click (Primary weapon/blade), Right Click (Heavy strike / alt-fire)
- **Phase Dash:** `Space` or `Shift` (short invulnerability frames, neon afterimage trail, brief cooldown)
- **Cybernetic Abilities:** `Q`, `E`, `R` (modularly bound to equipped cyberware)
- **Heal / Nano-Injector:** `F`
- **Interact / Terminal Hack:** `G` or `E` contextual prompt
- **Pause / Inventory / Map:** `Esc`, `Tab`, `M`

Combat design emphasizes:
- **Hit-stop & Impact Feedback:** Brief frame hit-stop on heavy melee crits, directional knockback, spark particles, and subtle camera recoil.
- **Telegraphed Enemy Attacks:** Distinct laser sights, ground warning rings, and audio cues before elite/boss strikes so skilled players can dash-counter.

---

## 4. World & Sectors (Planned Progression)

| Sector | Name | Theme & Visual Palette | Primary Threats | Boss Warden |
| :--- | :--- | :--- | :--- | :--- |
| **Sector 01** | **Rustwater Alley** | Rain-soaked neon markets, cyan/magenta signage, steam vents | Street Enforcers, Recon Drones, Riot Bruisers | **Krieg-04 "Ironhound"** |
| **Sector 02** | **Sub-Grid Transit** | Flooded mag-lev tunnels, flickering amber strobes, rail hazards | Cyber-Stalkers, Turret Nodes, Arc Engineers | **Conductor Vex** |
| **Sector 03** | **Synth-Foundry Spire** | Industrial plasma vats, molten orange & toxic teal glow | Heavy Mechs, Shield Sentinels, Nanite Swarms | **Forge-Mother Lyra** |
| **Sector 04** | **The Veil Core** | High-altitude obsidian server monoliths, ultraviolet laser grids | Vanguard Black-Ops, Void Drones, Signal Echoes | **Archon-Zero (The Veil)** |

---

## 5. Progression & RPG Systems

- **Player Stats:** Integrity (HP), Neural RAM (Energy), Kinetic Power (Melee/Ranged), Mitigation (Armor), Reflex (Cooldown & Move Speed).
- **Cyberware Slots:**
  - *Neural Cortex* (ability power & RAM regen)
  - *Optic Visor* (crit chance & enemy weak-point highlights)
  - *Chassis / Plating* (max HP & damage resistance)
  - *Thruster Rig* (dash cooldown & afterimage shockwaves)
- **Signal Fragments (Lore & Endgame):** Hidden data logs and boss keys that unlock dialogue, narrative revelations, and the true finale.

---

## 6. Visual, Audio & Identity Standards

- **Aesthetic:** Crisp pixel/vector-hybrid cyberpunk readability—high-contrast foreground actors against deep obsidian/slate environments lit by selective cyan (`#00F5D4`), electric magenta (`#FF2A85`), and warning amber (`#FFB703`).
- **Audio:** Procedural Web Audio / royalty-free synthwave-industrial SFX and ambient loops (toggleable mute and separate SFX/Music sliders).
- **Attribution:** The signature **Developed by Praveen MP** must appear clearly on the Title Screen, Pause/About drawer, and End Credits sequence.
