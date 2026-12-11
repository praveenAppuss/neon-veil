import Phaser from 'phaser';
import {
  FORGOTTEN_DISTRICT_MAP,
  type BuildingBlock,
  type ObstacleProp,
  type RectArea,
} from './forgottenDistrictMap';

/**
 * Renders the procedural cyberpunk architecture, roads, sidewalks, alleys,
 * exploration courtyard, damaged buildings, vehicles, and static colliders
 * for The Forgotten District.
 */
export function buildForgottenDistrictWorld(scene: Phaser.Scene): Phaser.Physics.Arcade.StaticGroup {
  const { worldWidth, worldHeight, mainRoad, sidewalks, alleys, explorationZone, explorationLandmark } =
    FORGOTTEN_DISTRICT_MAP;

  const ground = scene.add.graphics().setDepth(0);

  // Base dark asphalt & concrete floor
  ground.fillStyle(0x070a12, 1);
  ground.fillRect(0, 0, worldWidth, worldHeight);

  // Subtle ambient district grid
  ground.lineStyle(1, 0x111827, 0.7);
  for (let gx = 0; gx <= worldWidth; gx += 80) {
    ground.lineBetween(gx, 0, gx, worldHeight);
  }
  for (let gy = 0; gy <= worldHeight; gy += 80) {
    ground.lineBetween(0, gy, worldWidth, gy);
  }

  // Sidewalks
  for (const walk of sidewalks) {
    drawSidewalk(ground, walk);
  }

  // Alleys
  for (const alley of alleys) {
    ground.fillStyle(0x0c111e, 1);
    ground.fillRect(alley.x, alley.y, alley.width, alley.height);
    ground.lineStyle(1, 0x1e293b, 0.8);
    ground.strokeRect(alley.x, alley.y, alley.width, alley.height);
  }

  // Substation Courtyard Exploration Area
  ground.fillStyle(0x0d1222, 1);
  ground.fillRect(explorationZone.x, explorationZone.y, explorationZone.width, explorationZone.height);
  ground.lineStyle(2, 0xa855f7, 0.35);
  ground.strokeRect(
    explorationZone.x + 4,
    explorationZone.y + 4,
    explorationZone.width - 8,
    explorationZone.height - 8,
  );

  // Courtyard cracked tile pattern
  ground.lineStyle(1, 0x1e293b, 0.65);
  for (let cx = explorationZone.x + 60; cx < explorationZone.x + explorationZone.width; cx += 60) {
    ground.lineBetween(cx, explorationZone.y, cx, explorationZone.y + explorationZone.height);
  }

  // Main Road
  drawMainRoad(ground, mainRoad);

  // Relay Beacon Exploration Shrine ring
  const shrine = scene.add.graphics().setDepth(2);
  shrine.lineStyle(2, 0x22d3ee, 0.45);
  shrine.strokeCircle(explorationLandmark.x, explorationLandmark.y, explorationLandmark.radius);
  shrine.lineStyle(1.5, 0xa855f7, 0.55);
  shrine.strokeCircle(explorationLandmark.x, explorationLandmark.y, explorationLandmark.radius * 0.68);
  scene.add
    .text(explorationLandmark.x, explorationLandmark.y + 52, explorationLandmark.name, {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: '#C084FC',
    })
    .setOrigin(0.5)
    .setDepth(3);

  // Static collider group
  const colliders = scene.physics.add.staticGroup();
  const structureGraphics = scene.add.graphics().setDepth(10);

  for (const bldg of FORGOTTEN_DISTRICT_MAP.buildings) {
    drawBuilding(scene, structureGraphics, bldg);
    addStaticCollider(scene, colliders, bldg);
  }

  for (const prop of FORGOTTEN_DISTRICT_MAP.obstacles) {
    drawObstacle(structureGraphics, prop);
    addStaticCollider(scene, colliders, prop);
  }

  // Holographic neon signs
  for (const sign of FORGOTTEN_DISTRICT_MAP.neonSigns) {
    const badge = scene.add
      .text(sign.x, sign.y, sign.text, {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: sign.color,
        backgroundColor: '#070A12',
        padding: { x: 6, y: 3 },
      })
      .setOrigin(0.5)
      .setDepth(15);

    structureGraphics.lineStyle(1, sign.borderColor, 0.55);
    structureGraphics.strokeRect(
      badge.x - badge.width / 2 - 2,
      badge.y - badge.height / 2 - 2,
      badge.width + 4,
      badge.height + 4,
    );
  }

  // Street lamp poles
  for (const lamp of FORGOTTEN_DISTRICT_MAP.streetLights) {
    structureGraphics.fillStyle(0x334155, 1);
    structureGraphics.fillCircle(lamp.x, lamp.y, 6);
    structureGraphics.fillStyle(lamp.color, 0.9);
    structureGraphics.fillCircle(lamp.x, lamp.y, 3);
  }

  colliders.refresh();
  return colliders;
}

function drawSidewalk(g: Phaser.GameObjects.Graphics, walk: RectArea): void {
  g.fillStyle(0x111726, 1);
  g.fillRect(walk.x, walk.y, walk.width, walk.height);
  g.lineStyle(2, 0x22d3ee, 0.22);
  g.lineBetween(walk.x, walk.y, walk.x + walk.width, walk.y);
  g.lineBetween(walk.x, walk.y + walk.height, walk.x + walk.width, walk.y + walk.height);
}

function drawMainRoad(g: Phaser.GameObjects.Graphics, road: RectArea): void {
  g.fillStyle(0x090d16, 1);
  g.fillRect(road.x, road.y, road.width, road.height);

  // Subtle curb shadow
  g.fillStyle(0x04060b, 0.65);
  g.fillRect(road.x, road.y, road.width, 14);
  g.fillRect(road.x, road.y + road.height - 14, road.width, 14);

  // Center lane dashed cyan-amber guide
  const centerY = road.y + road.height / 2;
  g.lineStyle(3, 0x22d3ee, 0.36);
  for (let x = 24; x < road.width; x += 96) {
    g.lineBetween(x, centerY, x + 52, centerY);
  }

  // Crosswalk stripes near intersections
  g.fillStyle(0x1e293b, 0.85);
  for (const crossX of [480, 1020, 1800]) {
    for (let y = road.y + 24; y < road.y + road.height - 24; y += 28) {
      g.fillRect(crossX, y, 42, 14);
    }
  }
}

function drawBuilding(
  scene: Phaser.Scene,
  g: Phaser.GameObjects.Graphics,
  bldg: BuildingBlock,
): void {
  // Ground drop shadow
  g.fillStyle(0x020307, 0.72);
  g.fillRect(bldg.x + 12, bldg.y + 14, bldg.width, bldg.height);

  // Structure body
  g.fillStyle(0x12192b, 1);
  g.fillRect(bldg.x, bldg.y, bldg.width, bldg.height);

  // Inner rooftop recess
  g.fillStyle(0x0b101d, 1);
  g.fillRect(bldg.x + 14, bldg.y + 14, bldg.width - 28, bldg.height - 28);

  // Perimeter neon trim
  g.lineStyle(2, bldg.accentColor, 0.48);
  g.strokeRect(bldg.x, bldg.y, bldg.width, bldg.height);

  // Rooftop vents / solar units
  g.fillStyle(0x1e293b, 1);
  g.fillRect(bldg.x + 32, bldg.y + 34, 68, 42);
  g.fillRect(bldg.x + bldg.width - 108, bldg.y + 34, 68, 42);

  // Damaged fracture lines for abandoned atmosphere
  if (bldg.damaged) {
    g.lineStyle(2, 0x05070c, 0.9);
    g.lineBetween(bldg.x + 48, bldg.y + bldg.height - 80, bldg.x + 115, bldg.y + bldg.height - 24);
    g.lineBetween(bldg.x + 115, bldg.y + bldg.height - 24, bldg.x + 148, bldg.y + bldg.height - 54);
  }

  if (bldg.label) {
    scene.add
      .text(bldg.x + bldg.width / 2, bldg.y + bldg.height / 2, bldg.label, {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#64748B',
      })
      .setOrigin(0.5)
      .setDepth(12);
  }
}

function drawObstacle(g: Phaser.GameObjects.Graphics, prop: ObstacleProp): void {
  // Ground shadow
  g.fillStyle(0x020307, 0.65);
  g.fillRect(prop.x + 5, prop.y + 6, prop.width, prop.height);

  if (prop.kind === 'vehicle') {
    g.fillStyle(0x1b2436, 1);
    g.fillRoundedRect(prop.x, prop.y, prop.width, prop.height, 8);
    // Windshield & cabin
    g.fillStyle(0x0f172a, 1);
    g.fillRoundedRect(prop.x + 24, prop.y + 8, prop.width - 48, prop.height - 16, 4);
    // Dim emergency/headlight strips
    g.fillStyle(prop.accentColor, 0.65);
    g.fillRect(prop.x + 4, prop.y + 10, 4, prop.height - 20);
    g.fillStyle(0xf43f5e, 0.55);
    g.fillRect(prop.x + prop.width - 8, prop.y + 12, 4, 12);
    g.fillRect(prop.x + prop.width - 8, prop.y + prop.height - 24, 4, 12);
    g.lineStyle(1.5, prop.accentColor, 0.45);
    g.strokeRoundedRect(prop.x, prop.y, prop.width, prop.height, 8);
    return;
  }

  if (prop.kind === 'barricade') {
    g.fillStyle(0x1f2937, 1);
    g.fillRect(prop.x, prop.y, prop.width, prop.height);
    g.lineStyle(2, prop.accentColor, 0.75);
    g.strokeRect(prop.x, prop.y, prop.width, prop.height);
    g.fillStyle(prop.accentColor, 0.35);
    for (let sx = prop.x + 8; sx < prop.x + prop.width - 8; sx += 24) {
      g.fillRect(sx, prop.y + 6, 10, prop.height - 12);
    }
    return;
  }

  if (prop.kind === 'pillar') {
    g.fillStyle(0x162033, 1);
    g.fillRect(prop.x, prop.y, prop.width, prop.height);
    g.lineStyle(2, prop.accentColor, 0.75);
    g.strokeRect(prop.x, prop.y, prop.width, prop.height);
    g.fillStyle(prop.accentColor, 0.5);
    g.fillCircle(prop.x + prop.width / 2, prop.y + prop.height / 2, 7);
    return;
  }

  // Wall or crate
  g.fillStyle(prop.kind === 'wall' ? 0x101625 : 0x1a2334, 1);
  g.fillRect(prop.x, prop.y, prop.width, prop.height);
  g.lineStyle(1.5, prop.accentColor, 0.5);
  g.strokeRect(prop.x, prop.y, prop.width, prop.height);
}

function addStaticCollider(
  scene: Phaser.Scene,
  group: Phaser.Physics.Arcade.StaticGroup,
  rect: RectArea,
): void {
  const zone = scene.add.zone(
    rect.x + rect.width / 2,
    rect.y + rect.height / 2,
    rect.width,
    rect.height,
  );
  scene.physics.add.existing(zone, true);
  group.add(zone);
}
