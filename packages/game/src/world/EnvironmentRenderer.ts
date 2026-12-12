import Phaser from 'phaser';
import type { BuildingBlock, ObstacleProp, RectArea } from './forgottenDistrictMap';
import type { EnvironmentMapConfig, HazardZoneSpec, SecurityDoorSpec } from './environments';

export interface SecurityDoorRuntime {
  spec: SecurityDoorSpec;
  bar: Phaser.GameObjects.Rectangle;
  label: Phaser.GameObjects.Text;
  colliderBody: Phaser.GameObjects.Rectangle;
  opened: boolean;
}

export interface HazardZoneRuntime {
  spec: HazardZoneSpec;
  zone: Phaser.GameObjects.Rectangle;
  label: Phaser.GameObjects.Text;
  lastTriggeredMs: number;
}

export interface RenderedEnvironmentWorld {
  colliders: Phaser.Physics.Arcade.StaticGroup;
  doors: SecurityDoorRuntime[];
  hazards: HazardZoneRuntime[];
  createdObjects: Phaser.GameObjects.GameObject[];
}

/**
 * Parameterized world renderer creating geometry, lighting pools, security doors,
 * hazard fields, and static physics colliders for any EnvironmentMapConfig.
 */
export function renderEnvironmentWorld(
  scene: Phaser.Scene,
  env: EnvironmentMapConfig,
): RenderedEnvironmentWorld {
  const createdObjects: Phaser.GameObjects.GameObject[] = [];
  const {
    worldWidth,
    worldHeight,
    theme,
    mainRoad,
    sidewalks,
    alleys,
    explorationZone,
    explorationLandmark,
  } = env;

  const ground = scene.add.graphics().setDepth(0);
  createdObjects.push(ground);

  ground.fillStyle(theme.floorColor, 1);
  ground.fillRect(0, 0, worldWidth, worldHeight);

  ground.lineStyle(1, theme.gridColor, 0.72);
  for (let gx = 0; gx <= worldWidth; gx += 80) {
    ground.lineBetween(gx, 0, gx, worldHeight);
  }
  for (let gy = 0; gy <= worldHeight; gy += 80) {
    ground.lineBetween(0, gy, worldWidth, gy);
  }

  for (const walk of sidewalks) {
    ground.fillStyle(theme.sidewalkColor, 1);
    ground.fillRect(walk.x, walk.y, walk.width, walk.height);
    ground.lineStyle(1, theme.zoneBorderColor, 0.25);
    ground.strokeRect(walk.x, walk.y, walk.width, walk.height);
  }

  for (const alley of alleys) {
    ground.fillStyle(theme.alleyColor, 1);
    ground.fillRect(alley.x, alley.y, alley.width, alley.height);
    ground.lineStyle(1, theme.gridColor, 0.85);
    ground.strokeRect(alley.x, alley.y, alley.width, alley.height);
  }

  ground.fillStyle(theme.zoneBgColor, 1);
  ground.fillRect(explorationZone.x, explorationZone.y, explorationZone.width, explorationZone.height);
  ground.lineStyle(2, theme.zoneBorderColor, 0.42);
  ground.strokeRect(
    explorationZone.x + 4,
    explorationZone.y + 4,
    explorationZone.width - 8,
    explorationZone.height - 8,
  );

  // Main corridor / boulevard
  ground.fillStyle(theme.roadColor, 1);
  ground.fillRect(mainRoad.x, mainRoad.y, mainRoad.width, mainRoad.height);
  ground.lineStyle(2, theme.particleColor, 0.24);
  ground.lineBetween(mainRoad.x, mainRoad.y + 4, mainRoad.x + mainRoad.width, mainRoad.y + 4);
  ground.lineBetween(
    mainRoad.x,
    mainRoad.y + mainRoad.height - 4,
    mainRoad.x + mainRoad.width,
    mainRoad.y + mainRoad.height - 4,
  );
  const centerY = mainRoad.y + mainRoad.height / 2;
  ground.lineStyle(2, theme.zoneBorderColor, 0.35);
  for (let rx = 20; rx < mainRoad.width; rx += 90) {
    ground.lineBetween(rx, centerY, rx + 46, centerY);
  }

  // Landmark shrine ring
  const shrine = scene.add.graphics().setDepth(2);
  shrine.lineStyle(2, theme.particleColor, 0.5);
  shrine.strokeCircle(explorationLandmark.x, explorationLandmark.y, explorationLandmark.radius);
  shrine.lineStyle(1.5, theme.zoneBorderColor, 0.6);
  shrine.strokeCircle(
    explorationLandmark.x,
    explorationLandmark.y,
    explorationLandmark.radius * 0.68,
  );
  const landmarkLabel = scene.add
    .text(explorationLandmark.x, explorationLandmark.y + 52, explorationLandmark.name, {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: '#E2E8F0',
    })
    .setOrigin(0.5)
    .setDepth(3);
  createdObjects.push(shrine, landmarkLabel);

  const colliders = scene.physics.add.staticGroup();
  const structureGraphics = scene.add.graphics().setDepth(10);
  createdObjects.push(structureGraphics);

  for (const bldg of env.buildings) {
    drawBuilding(scene, structureGraphics, bldg, createdObjects);
    addStaticCollider(scene, colliders, bldg);
  }

  for (const prop of env.obstacles) {
    drawObstacle(structureGraphics, prop);
    addStaticCollider(scene, colliders, prop);
  }

  for (const sign of env.neonSigns) {
    const badge = scene.add
      .text(sign.x, sign.y, sign.text, {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: sign.color,
        backgroundColor: '#05070C',
        padding: { x: 6, y: 3 },
      })
      .setDepth(15);
    const frame = scene.add
      .rectangle(
        badge.x + badge.width / 2,
        badge.y + badge.height / 2,
        badge.width + 6,
        badge.height + 4,
      )
      .setStrokeStyle(1, sign.borderColor, 0.7)
      .setDepth(14);
    createdObjects.push(badge, frame);
  }

  // Environmental hazard fields
  const hazards: HazardZoneRuntime[] = env.hazards.map((spec) => {
    const zone = scene.add
      .rectangle(spec.x + spec.width / 2, spec.y + spec.height / 2, spec.width, spec.height, spec.color, 0.18)
      .setStrokeStyle(2, spec.color, 0.8)
      .setDepth(5);
    const label = scene.add
      .text(spec.x + spec.width / 2, spec.y + spec.height / 2, spec.label, {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#F8FAFC',
        backgroundColor: '#05070C',
        padding: { x: 4, y: 2 },
      })
      .setOrigin(0.5)
      .setDepth(8);
    createdObjects.push(zone, label);
    return {
      spec,
      zone,
      label,
      lastTriggeredMs: -Infinity,
    };
  });

  // Security bulkhead doors
  const doors: SecurityDoorRuntime[] = env.securityDoors.map((spec) => {
    const cx = spec.x + spec.width / 2;
    const cy = spec.y + spec.height / 2;
    const bar = scene.add
      .rectangle(cx, cy, spec.width, spec.height, 0xf43f5e, 0.35)
      .setStrokeStyle(2, spec.accentColor, 0.9)
      .setDepth(12);
    const colliderBody = addStaticCollider(scene, colliders, spec);
    const label = scene.add
      .text(cx, cy - 22, `[LOCKED] ${spec.label}`, {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#FDA4AF',
        backgroundColor: '#05070C',
        padding: { x: 4, y: 2 },
      })
      .setOrigin(0.5)
      .setDepth(16);
    createdObjects.push(bar, label);
    return {
      spec,
      bar,
      label,
      colliderBody,
      opened: false,
    };
  });

  return {
    colliders,
    doors,
    hazards,
    createdObjects,
  };
}

function drawBuilding(
  scene: Phaser.Scene,
  g: Phaser.GameObjects.Graphics,
  bldg: BuildingBlock,
  createdObjects: Phaser.GameObjects.GameObject[],
): void {
  g.fillStyle(0x04060b, 0.65);
  g.fillRect(bldg.x + 12, bldg.y + 12, bldg.width, bldg.height);

  g.fillStyle(0x111726, 1);
  g.fillRect(bldg.x, bldg.y, bldg.width, bldg.height);
  g.fillStyle(0x182136, 1);
  g.fillRect(bldg.x + 12, bldg.y + 12, bldg.width - 24, bldg.height - 24);

  g.lineStyle(2, bldg.accentColor, 0.45);
  g.strokeRect(bldg.x, bldg.y, bldg.width, bldg.height);

  if (bldg.damaged) {
    g.lineStyle(1.5, 0xf43f5e, 0.4);
    g.lineBetween(bldg.x + 28, bldg.y + 24, bldg.x + 115, bldg.y + 92);
    g.lineBetween(bldg.x + bldg.width - 90, bldg.y + 38, bldg.x + bldg.width - 28, bldg.y + 118);
  }

  if (bldg.label) {
    const labelObj = scene.add
      .text(bldg.x + 18, bldg.y + 18, bldg.label, {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#94A3B8',
      })
      .setDepth(12);
    createdObjects.push(labelObj);
  }
}

function drawObstacle(g: Phaser.GameObjects.Graphics, prop: ObstacleProp): void {
  g.fillStyle(0x030509, 0.65);
  g.fillRect(prop.x + 6, prop.y + 6, prop.width, prop.height);

  if (prop.kind === 'vehicle') {
    g.fillStyle(0x1b263b, 1);
    g.fillRect(prop.x, prop.y, prop.width, prop.height);
    g.fillStyle(0x0f172a, 1);
    g.fillRect(prop.x + 14, prop.y + 10, prop.width - 36, prop.height - 20);
    g.lineStyle(2, prop.accentColor, 0.72);
    g.strokeRect(prop.x, prop.y, prop.width, prop.height);
    return;
  }

  if (prop.kind === 'barricade') {
    g.fillStyle(0x28131d, 1);
    g.fillRect(prop.x, prop.y, prop.width, prop.height);
    g.lineStyle(2, prop.accentColor, 0.85);
    g.strokeRect(prop.x, prop.y, prop.width, prop.height);
    return;
  }

  if (prop.kind === 'pillar') {
    g.fillStyle(0x162135, 1);
    g.fillRect(prop.x, prop.y, prop.width, prop.height);
    g.lineStyle(2, prop.accentColor, 0.75);
    g.strokeRect(prop.x, prop.y, prop.width, prop.height);
    return;
  }

  g.fillStyle(0x1a2234, 1);
  g.fillRect(prop.x, prop.y, prop.width, prop.height);
  g.lineStyle(1.5, prop.accentColor, 0.5);
  g.strokeRect(prop.x, prop.y, prop.width, prop.height);
}

function addStaticCollider(
  scene: Phaser.Scene,
  group: Phaser.Physics.Arcade.StaticGroup,
  rect: RectArea,
): Phaser.GameObjects.Rectangle {
  const collider = scene.add.rectangle(
    rect.x + rect.width / 2,
    rect.y + rect.height / 2,
    rect.width,
    rect.height,
    0x000000,
    0,
  );
  scene.physics.add.existing(collider, true);
  group.add(collider);
  return collider;
}
