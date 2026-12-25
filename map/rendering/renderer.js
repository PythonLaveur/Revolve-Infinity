import { UNIT_ICON_IMAGES } from '../../assets/heroes/icons.js';
import { EFFECT_ICON_IMAGES } from '../../assets/heroes/effect_icons.js';
import { EFFECT_SPRITE_IMAGES, EFFECT_SPRITE_FRAMES } from '../../assets/heroes/effect_sprites.js';
import { WEAPON_IMAGES } from '../../assets/heroes/weapons.js';
import { NEUTRAL_DRAGON_STATS } from '../../stats/dragons/dragon.js';
import { collisionRadiusOf, RADIUS_PER_SIZE } from '../../combat/units/stats.js';
import { applyArenaTransform, arenaTransformScale } from './arena_coordinates.js';
import { GAME_PARAMS } from '../../stats/constants/index.js';
import { JUNGLE_MONSTER_TYPES, JUNGLE_WANDERER_TYPES } from '../../stats/monsters/index.js';
import { isHoovering, movementTypeOf } from '../../combat/units/movement_mode.js';
import { drawTariffLine } from './tariff_line.js';
import { traceUnitCircle } from './unit_shape.js';

const spriteAlphaBounds = new WeakMap();
const regressionLineTextureCache = new WeakMap();

function regressionLineTexture(image) {
  if (!image?.complete || image.naturalWidth <= 0) return null;
  if (regressionLineTextureCache.has(image)) return regressionLineTextureCache.get(image);

  // Extract a central, endpoint-free section of the supplied diagonal line,
  // rotate it horizontally and trim it to the neon line and its close glow.
  const sourceCrop = { x: 390, y: 220, width: 1000, height: 500 };
  const sourceAngle = -0.293;
  const rotation = -sourceAngle;
  const cos = Math.abs(Math.cos(rotation));
  const sin = Math.abs(Math.sin(rotation));
  const rotatedWidth = Math.ceil(sourceCrop.width * cos + sourceCrop.height * sin);
  const rotatedHeight = Math.ceil(sourceCrop.width * sin + sourceCrop.height * cos);
  const rotated = document.createElement('canvas');
  rotated.width = rotatedWidth;
  rotated.height = rotatedHeight;
  const rotatedContext = rotated.getContext('2d');
  rotatedContext.translate(rotatedWidth / 2, rotatedHeight / 2);
  rotatedContext.rotate(rotation);
  rotatedContext.drawImage(image, sourceCrop.x, sourceCrop.y, sourceCrop.width, sourceCrop.height,
    -sourceCrop.width / 2, -sourceCrop.height / 2, sourceCrop.width, sourceCrop.height);

  const stripHeight = Math.min(260, rotatedHeight);
  const texture = document.createElement('canvas');
  texture.width = rotatedWidth;
  texture.height = stripHeight;
  texture.getContext('2d').drawImage(rotated, 0, (rotatedHeight - stripHeight) / 2,
    rotatedWidth, stripHeight, 0, 0, rotatedWidth, stripHeight);
  regressionLineTextureCache.set(image, texture);
  return texture;
}

function drawRegressionLineTexture(context, zone, visual) {
  const image = EFFECT_SPRITE_IMAGES[visual.spriteKey];
  const texture = regressionLineTexture(image);
  if (!texture) return false;
  const dx = zone.end.x - zone.start.x;
  const dy = zone.end.y - zone.start.y;
  const length = Math.hypot(dx, dy);
  const tileLength = visual.tileLengthUnits || length;
  const tileHeight = tileLength * texture.height / texture.width;
  const overlap = Math.min(tileLength * 0.2, visual.tileOverlapUnits || 0);
  const stride = Math.max(1, tileLength - overlap);

  context.save();
  context.translate(zone.start.x, zone.start.y);
  context.rotate(Math.atan2(dy, dx));
  context.globalAlpha = visual.opacity ?? 1;
  context.beginPath();
  context.rect(0, -tileHeight / 2, length, tileHeight);
  context.clip();
  for (let offset = 0; offset < length; offset += stride)
    context.drawImage(texture, offset, -tileHeight / 2, tileLength, tileHeight);
  context.restore();
  return true;
}

function pointOnProjectilePath(animation, distance) {
  const { pathPoints, pathDistances } = animation;
  let segmentIndex = 1;
  while (segmentIndex < pathDistances.length - 1 && pathDistances[segmentIndex] < distance) segmentIndex += 1;
  const fromDistance = pathDistances[segmentIndex - 1] || 0;
  const toDistance = pathDistances[segmentIndex] || fromDistance;
  const progress = toDistance > fromDistance ? (distance - fromDistance) / (toDistance - fromDistance) : 0;
  const from = pathPoints[segmentIndex - 1];
  const to = pathPoints[segmentIndex];
  return { x: from.x + (to.x - from.x) * progress, y: from.y + (to.y - from.y) * progress };
}

function traceProjectileTrail(context, animation, startDistance, endDistance) {
  const start = pointOnProjectilePath(animation, startDistance);
  context.beginPath();
  context.moveTo(start.x, start.y);
  for (let index = 1; index < animation.pathDistances.length - 1; index++) {
    const distance = animation.pathDistances[index];
    if (distance > startDistance && distance < endDistance) {
      const point = animation.pathPoints[index];
      context.lineTo(point.x, point.y);
    }
  }
  const end = pointOnProjectilePath(animation, endDistance);
  context.lineTo(end.x, end.y);
  context.stroke();
}

function getSpriteAlphaBounds(image) {
  if (spriteAlphaBounds.has(image)) return spriteAlphaBounds.get(image);

  let bounds = { x: 0, y: 0, width: image.naturalWidth, height: image.naturalHeight };
  try {
    const scan = document.createElement('canvas');
    scan.width = image.naturalWidth;
    scan.height = image.naturalHeight;
    const context = scan.getContext('2d', { willReadFrequently: true });
    context.drawImage(image, 0, 0);
    const pixels = context.getImageData(0, 0, scan.width, scan.height).data;
    let minX = scan.width;
    let minY = scan.height;
    let maxX = -1;
    let maxY = -1;
    for (let y = 0; y < scan.height; y++) {
      for (let x = 0; x < scan.width; x++) {
        if (pixels[(y * scan.width + x) * 4 + 3] < 12) continue;
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
      }
    }
    if (maxX >= minX && maxY >= minY) {
      bounds = { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 };
    }
  } catch {
    // Keep the full image bounds if an asset cannot be inspected.
  }
  spriteAlphaBounds.set(image, bounds);
  return bounds;
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.arenaBackground = new Image();
    this.arenaBackground.src = new URL('../../assets/arena/arena-background-no-bridges-expanded.png', import.meta.url).href;
    this.boundaryZoneImages = new Map();
    const boundaryImage = new Image();
    boundaryImage.src = new URL('../../assets/heroes/macron/macron-republican-arena.png', import.meta.url).href;
    this.boundaryZoneImages.set('macron-republican-arena.png', boundaryImage);
    this.bridgeImages = new Map();
    for (const bridge of GAME_PARAMS.arena.bridges) {
      if (this.bridgeImages.has(bridge.sprite)) continue;
      const image = new Image();
      image.src = new URL(`../../assets/arena/${bridge.sprite}`, import.meta.url).href;
      this.bridgeImages.set(bridge.sprite, image);
    }
    this.jungleCampImages = new Map();
    for (let index = 1; index <= 4; index++) {
      const image = new Image();
      image.src = new URL(`../../assets/monsters/camps/jungle-camp${index}.png`, import.meta.url).href;
      this.jungleCampImages.set(`jungle-camp${index}.png`, image);
    }
    this.jungleMonsterImages = new Map();
    this.jungleZoneImages = new Map();
    for (const monster of [...JUNGLE_MONSTER_TYPES, ...JUNGLE_WANDERER_TYPES]) {
      for (const sprite of monster.sprites || [monster.sprite]) {
        if (!sprite || this.jungleMonsterImages.has(sprite)) continue;
        const image = new Image();
        image.src = new URL(`../../assets/monsters/sprites/${sprite}`, import.meta.url).href;
        this.jungleMonsterImages.set(sprite, image);
      }
      const zoneSprite = monster.rewardZone?.sprite;
      if (zoneSprite && !this.jungleZoneImages.has(zoneSprite)) {
        const image = new Image();
        image.src = new URL(`../../assets/monsters/zones/${zoneSprite}`, import.meta.url).href;
        this.jungleZoneImages.set(zoneSprite, image);
      }
    }
    this.centralLakeImage = new Image();
    this.centralLakeImage.src = new URL('../../assets/arena/central-vortex.png', import.meta.url).href;
    this.dragonIslandImage = new Image();
    this.dragonIslandImage.src = new URL('../../assets/arena/dragon-island.png', import.meta.url).href;
    this.elementalDragonImages = Object.fromEntries(
      NEUTRAL_DRAGON_STATS.variants.map((variant) => {
        const image = new Image();
        image.src = new URL(`../../assets/dragons/sprites/${variant.spriteFile}`, import.meta.url).href;
        return [variant.id, image];
      }),
    );
  }
  draw(game, hover, selectedMode, selectedCard = null) {
    this.game = game;
    const c = this.ctx,
      w = this.canvas.width,
      h = this.canvas.height;
    // Reset the canvas state before clearing. A transform or compositing mode
    // left behind by a layered effect must not redraw the arena background as
    // a shifted rectangle on the next frame.
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    c.clearRect(0, 0, w, h);
    if (this.arenaBackground.complete && this.arenaBackground.naturalWidth > 0) {
      // Show the full illustration. The expanded asset now matches the arena
      // aspect ratio, so this uniform scale neither crops nor distorts it.
      const scale = Math.min(w / this.arenaBackground.naturalWidth, h / this.arenaBackground.naturalHeight);
      const imageWidth = this.arenaBackground.naturalWidth * scale;
      const imageHeight = this.arenaBackground.naturalHeight * scale;
      c.drawImage(
        this.arenaBackground,
        (w - imageWidth) / 2,
        (h - imageHeight) / 2,
        imageWidth,
        imageHeight,
      );
    } else {
      c.fillStyle = '#18212c';
      c.fillRect(0, 0, w, h);
    }
    c.save();
    applyArenaTransform(c, game.board.width, game.board.height);
    this.drawBridges(c, game.board.bridges);
    this.drawJungle(c, game);
    this.drawCentralHazard(c, game.board.centralHazard);
    for (const patch of game.board.grassPatches) {
      c.fillStyle = patch.team === 0 ? '#70b85a45' : '#8dcc5545';
      c.strokeStyle = patch.team === 0 ? '#9de87988' : '#c2f28e88';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(patch.x, patch.y, patch.radius, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
    for (const structure of [...game.board.turrets, ...game.board.towers]) {
      if (structure.hp <= 0) continue;
      const inhibitionRange = structure.radius + structure.attackRange * structure.inhibitionRangeMultiplier;
      const emphasizedEnemyTurret = selectedMode === 'deploy' && selectedCard?.kind === 'troop' &&
        game.board.turrets.includes(structure) && structure.team !== game.turns.currentTeam;
      c.fillStyle = emphasizedEnemyTurret
        ? '#ff334326'
        : structure.team === 0 ? '#55e1dd10' : '#ff697810';
      c.beginPath();
      c.arc(structure.x, structure.y, inhibitionRange, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = emphasizedEnemyTurret
        ? '#ff536d'
        : structure.team === 0 ? '#55e1dd88' : '#ff697888';
      c.lineWidth = emphasizedEnemyTurret ? 3.5 : 2;
      c.setLineDash(emphasizedEnemyTurret ? [12, 6] : [10, 8]);
      if (emphasizedEnemyTurret) {
        c.shadowColor = '#ff365f';
        c.shadowBlur = 11;
      }
      c.beginPath();
      c.arc(structure.x, structure.y, inhibitionRange, 0, Math.PI * 2);
      c.stroke();
      c.shadowBlur = 0;
      c.setLineDash([]);
    }
    for (const zone of game.board.zones) {
      c.save();
      if (zone.visual) {
        const visual = zone.visual;
        c.fillStyle = visual.fill || '#7be7ff20';
        c.beginPath();
        c.arc(zone.x, zone.y, zone.radius, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = visual.stroke || '#8cecffbb';
        c.lineWidth = visual.lineWidth || 2;
        c.setLineDash(visual.dash || []);
        c.beginPath();
        c.arc(zone.x, zone.y, zone.radius, 0, Math.PI * 2);
        c.stroke();
        c.setLineDash([]);
        if (visual.innerRadiusMultiplier) {
          c.globalAlpha = 0.75;
          c.beginPath();
          c.arc(zone.x, zone.y, zone.radius * visual.innerRadiusMultiplier, 0, Math.PI * 2);
          c.stroke();
          c.globalAlpha = 1;
        }
        c.restore();
        continue;
      }
      c.fillStyle = '#7be7ff20';
      c.strokeStyle = '#8cecffbb';
      c.lineWidth = 2;
      c.setLineDash([7, 5]);
      c.beginPath();
      c.arc(zone.x, zone.y, zone.radius, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.setLineDash([]);
      c.restore();
    }
    for (const zone of game.board.visualZones || []) {
      const visual = zone.visual || {};
      if (visual.type === 'prismatic-beam' && zone.start && zone.end) {
        c.save();
        c.globalAlpha = 0.9;
        c.strokeStyle = visual.color || '#f6a8ff';
        c.shadowColor = c.strokeStyle;
        c.shadowBlur = visual.secondary ? 12 : 20;
        c.lineWidth = visual.secondary ? 4 : 7;
        c.beginPath(); c.moveTo(zone.start.x, zone.start.y); c.lineTo(zone.end.x, zone.end.y); c.stroke();
        c.restore();
        continue;
      }
      if (visual.type === 'prism-lens') {
        const sprite = EFFECT_SPRITE_IMAGES[visual.spriteKey];
        c.save();
        c.translate(zone.x, zone.y);
        c.rotate(zone.angle || 0);
        c.shadowColor = '#f6a8ff';
        c.shadowBlur = 18;
        c.globalAlpha = 0.92;
        if (sprite?.complete && sprite.naturalWidth > 0)
          c.drawImage(sprite, -visual.width / 2, -visual.thickness / 2, visual.width, visual.thickness);
        else {
          c.strokeStyle = '#ffe3ff'; c.lineWidth = visual.thickness;
          c.beginPath(); c.moveTo(-visual.width / 2, 0); c.lineTo(visual.width / 2, 0); c.stroke();
        }
        c.restore();
        continue;
      }
      if (visual.type === 'grande-fleur-pollen') {
        c.save();
        c.fillStyle = visual.color || '#ed8df399';
        c.strokeStyle = '#ffd8ffcc';
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(zone.x, zone.y);
        c.arc(zone.x, zone.y, zone.length, zone.angle - zone.halfAngle, zone.angle + zone.halfAngle);
        c.closePath();
        c.fill(); c.stroke();
        c.restore();
        continue;
      }
      if (visual.type === 'tariff-gate' && zone.start && zone.end) {
        drawTariffLine(c, zone.start, zone.end, visual);
        continue;
      }
      if (visual.type === 'segment' && zone.start && zone.end) {
        c.save();
        c.lineCap = 'round';
        c.strokeStyle = visual.glow || visual.stroke || '#f5cc61';
        c.globalAlpha = visual.opacity ?? 0.3;
        c.lineWidth = (visual.lineWidth || 5) * 2.8;
        c.shadowColor = visual.glow || visual.stroke || '#f5cc61';
        c.shadowBlur = visual.glowBlur || 12;
        c.beginPath();
        c.moveTo(zone.start.x, zone.start.y);
        c.lineTo(zone.end.x, zone.end.y);
        c.stroke();
        c.shadowBlur = 0;
        c.globalAlpha = visual.opacity ?? 0.92;
        c.strokeStyle = visual.stroke || '#f5cc61';
        c.lineWidth = visual.lineWidth || 5;
        c.beginPath();
        c.moveTo(zone.start.x, zone.start.y);
        c.lineTo(zone.end.x, zone.end.y);
        c.stroke();
        c.restore();
        continue;
      }
      if (visual.type === 'xinyu-regression-line' && zone.start && zone.end) {
        if (!visual.dashed && visual.spriteKey && drawRegressionLineTexture(c, zone, visual)) continue;
        c.save();
        c.lineCap = 'round';
        c.strokeStyle = visual.glow || '#5d75ff';
        c.globalAlpha = visual.opacity ?? 0.9;
        c.lineWidth = visual.lineWidth || 4;
        c.shadowColor = visual.glow || '#5d75ff';
        c.shadowBlur = visual.glowBlur || 12;
        c.setLineDash(visual.dashed ? [8, 8] : []);
        c.beginPath(); c.moveTo(zone.start.x, zone.start.y); c.lineTo(zone.end.x, zone.end.y); c.stroke();
        c.shadowBlur = 0;
        c.strokeStyle = visual.stroke || '#89baff';
        c.lineWidth = Math.max(2, (visual.lineWidth || 4) * 0.55);
        c.beginPath(); c.moveTo(zone.start.x, zone.start.y); c.lineTo(zone.end.x, zone.end.y); c.stroke();
        c.setLineDash([]);
        c.restore();
        continue;
      }
      if (visual.type === 'oriented-rectangle') {
        const image = visual.spriteKey ? EFFECT_SPRITE_IMAGES[visual.spriteKey] : null;
        c.save();
        c.translate(zone.x, zone.y);
        c.rotate(zone.angle || 0);
        c.globalAlpha = visual.opacity ?? 1;
        if (visual.fill) {
          c.fillStyle = visual.fill;
          c.fillRect(-zone.length / 2, -zone.width / 2, zone.length, zone.width);
        }
        if (image?.complete && image.naturalWidth > 0) {
          if (visual.trimTransparentBounds) {
            const bounds = getSpriteAlphaBounds(image);
            c.drawImage(image, bounds.x, bounds.y, bounds.width, bounds.height,
              -zone.length / 2, -zone.width / 2, zone.length, zone.width);
          } else c.drawImage(image, -zone.length / 2, -zone.width / 2, zone.length, zone.width);
        }
        if (visual.stroke) {
          c.strokeStyle = visual.stroke;
          c.lineWidth = visual.lineWidth || 2;
          c.strokeRect(-zone.length / 2, -zone.width / 2, zone.length, zone.width);
        }
        c.restore();
        continue;
      }
      if (visual.type === 'sprite') {
        const sprite = EFFECT_SPRITE_IMAGES[visual.spriteKey];
        if (sprite?.complete && sprite.naturalWidth > 0) {
          c.save();
          c.globalAlpha = visual.opacity ?? 1;
          c.translate(zone.x, zone.y);
          c.drawImage(sprite, -(visual.width || 20) / 2, -(visual.height || 20) / 2, visual.width || 20, visual.height || 20);
          c.restore();
        }
        continue;
      }
      const image = visual.spriteKey ? EFFECT_SPRITE_IMAGES[visual.spriteKey] : null;
      c.save();
      if (visual.fill) {
        c.fillStyle = visual.fill;
        c.beginPath();
        c.arc(zone.x, zone.y, zone.radius, 0, Math.PI * 2);
        c.fill();
      }
      if (image?.complete && image.naturalWidth > 0) {
        c.globalAlpha = visual.opacity ?? 1;
        c.drawImage(image, zone.x - zone.radius, zone.y - zone.radius, zone.radius * 2, zone.radius * 2);
      }
      if (visual.stroke) {
        c.globalAlpha = visual.opacity ?? 1;
        c.strokeStyle = visual.stroke;
        c.lineWidth = visual.lineWidth || 2;
        c.beginPath();
        c.arc(zone.x, zone.y, zone.radius, 0, Math.PI * 2);
        c.stroke();
      }
      c.restore();
    }
    c.restore();
  }
  drawBridges(c, bridges) {
    for (const bridge of bridges) {
      const image = this.bridgeImages.get(bridge.sprite);
      if (!image?.complete || image.naturalWidth <= 0) continue;
      const visualWidth = bridge.w * (bridge.visualWidthMultiplier || 1);
      const crop = bridge.spriteCrop || { x: 0, y: 0, width: 1, height: 1 };
      const sourceX = image.naturalWidth * crop.x;
      const sourceY = image.naturalHeight * crop.y;
      const sourceWidth = image.naturalWidth * crop.width;
      const sourceHeight = image.naturalHeight * crop.height;
      c.drawImage(
        image,
        sourceX, sourceY, sourceWidth, sourceHeight,
        bridge.x + (bridge.w - visualWidth) / 2, bridge.y, visualWidth, bridge.h,
      );
    }
  }
  drawWandererZones(c, game) {
    const scale = arenaTransformScale(this.canvas.width, this.canvas.height);
    for (const zone of game.jungleRewardZones || []) {
      const image = this.jungleZoneImages.get(zone.config.sprite);
      c.save();
      c.translate(zone.x, zone.y);
      c.scale(1 / scale.x, 1 / scale.y);
      c.globalAlpha = 0.42;
      c.fillStyle = zone.config.color;
      c.beginPath();
      c.arc(0, 0, zone.radius, 0, Math.PI * 2);
      c.fill();
      if (image?.complete && image.naturalWidth > 0) {
        const sourceSize = Math.min(image.naturalWidth, image.naturalHeight);
        const sourceX = (image.naturalWidth - sourceSize) / 2;
        const sourceY = (image.naturalHeight - sourceSize) / 2;
        c.globalAlpha = 0.68;
        c.save();
        c.beginPath();
        c.arc(0, 0, zone.radius, 0, Math.PI * 2);
        c.clip();
        c.drawImage(
          image,
          sourceX, sourceY, sourceSize, sourceSize,
          -zone.radius, -zone.radius, zone.radius * 2, zone.radius * 2,
        );
        c.restore();
      }
      c.globalAlpha = 1;
      c.strokeStyle = zone.config.color;
      c.lineWidth = 3.5;
      c.shadowColor = zone.config.color;
      c.shadowBlur = 5;
      c.beginPath();
      c.arc(0, 0, zone.radius, 0, Math.PI * 2);
      c.stroke();
      c.shadowBlur = 0;
      c.restore();
    }
  }
  drawRaykaStormOverlay(c, game, timestamp = 0) {
    const scale = arenaTransformScale(this.canvas.width, this.canvas.height);
    for (const [zoneIndex, zone] of game.board.zones.entries()) {
      if (zone.abilityId !== 'rayka_storm' || zone.remainingTurns <= 0) continue;
      c.save();
      c.translate(zone.x, zone.y);
      c.scale(1 / scale.x, 1 / scale.y);
      const pulse = (Math.sin(timestamp / 115 + zoneIndex) + 1) / 2;
      const rotation = timestamp / 520 + zoneIndex * 1.7;
      const radius = zone.radius;
      const haze = c.createRadialGradient(0, 0, radius * 0.12, 0, 0, radius);
      haze.addColorStop(0, `rgba(80, 203, 255, ${0.08 + pulse * 0.04})`);
      haze.addColorStop(0.76, 'rgba(80, 203, 255, 0.035)');
      haze.addColorStop(1, 'rgba(80, 203, 255, 0)');
      c.fillStyle = haze;
      c.beginPath();
      c.arc(0, 0, radius, 0, Math.PI * 2);
      c.fill();

      c.globalAlpha = 0.48 + pulse * 0.3;
      c.strokeStyle = '#64d8ff';
      c.shadowColor = '#54cbff';
      c.shadowBlur = 12 + pulse * 8;
      c.lineWidth = 2.5;
      c.setLineDash([12, 9]);
      c.lineDashOffset = -timestamp / 35;
      c.beginPath();
      c.arc(0, 0, radius * 0.94, rotation, rotation + Math.PI * 2);
      c.stroke();
      c.setLineDash([]);

      c.globalAlpha = 0.55 + pulse * 0.4;
      c.strokeStyle = '#e5fbff';
      c.shadowColor = '#65ddff';
      c.shadowBlur = 16;
      c.lineWidth = 2.5;
      for (let bolt = 0; bolt < 3; bolt += 1) {
        const angle = rotation + bolt * Math.PI * 2 / 3;
        c.beginPath();
        c.moveTo(Math.cos(angle) * radius * 0.86, Math.sin(angle) * radius * 0.86);
        for (let step = 1; step <= 5; step += 1) {
          const progress = step / 5;
          const wobble = Math.sin(timestamp / 75 + bolt * 2.1 + step * 2.4) * 0.12 * (1 - progress);
          const pointAngle = angle + wobble;
          const pointRadius = radius * (0.86 - progress * 0.68);
          c.lineTo(Math.cos(pointAngle) * pointRadius, Math.sin(pointAngle) * pointRadius);
        }
        c.stroke();
      }
      c.restore();
    }
  }
  drawWandererExplosion(c, effect) {
    const scale = arenaTransformScale(this.canvas.width, this.canvas.height);
    const progress = Math.max(0, Math.min(1, 1 - effect.remainingSeconds / effect.duration));
    const eased = 1 - (1 - progress) ** 3;
    const radius = effect.radius;
    const color = effect.color || '#ff759b';
    c.save();
    c.translate(effect.x, effect.y);
    c.scale(1 / scale.x, 1 / scale.y);
    const flashRadius = radius * (0.12 + (1 - eased) * 0.2);
    const flash = c.createRadialGradient(0, 0, 0, 0, 0, flashRadius);
    flash.addColorStop(0, '#fff8dc');
    flash.addColorStop(0.28, '#fff2bd');
    flash.addColorStop(0.72, color);
    flash.addColorStop(1, 'rgba(255, 117, 155, 0)');
    c.globalAlpha = 1 - progress * 0.82;
    c.fillStyle = flash;
    c.beginPath();
    c.arc(0, 0, flashRadius, 0, Math.PI * 2);
    c.fill();

    c.lineCap = 'round';
    c.shadowColor = color;
    c.shadowBlur = 18 * (1 - progress);
    for (let ring = 0; ring < 2; ring += 1) {
      const ringProgress = Math.max(0, Math.min(1, (progress - ring * 0.16) / (1 - ring * 0.16)));
      c.globalAlpha = Math.max(0, (1 - ringProgress) * (ring === 0 ? 0.95 : 0.58));
      c.strokeStyle = ring === 0 ? '#fff5ce' : color;
      c.lineWidth = ring === 0 ? 5 : 3;
      c.beginPath();
      c.arc(0, 0, radius * (0.08 + ringProgress * 0.9), 0, Math.PI * 2);
      c.stroke();
    }

    c.globalAlpha = (1 - progress) * 0.85;
    c.strokeStyle = '#fff2cf';
    c.lineWidth = 2.5;
    for (let shard = 0; shard < 12; shard += 1) {
      const angle = shard / 12 * Math.PI * 2 + progress * 0.34;
      const inner = radius * (0.18 + progress * 0.16);
      const outer = radius * (0.5 + progress * 0.44) * (shard % 2 ? 0.88 : 1);
      c.beginPath();
      c.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner);
      c.lineTo(Math.cos(angle) * outer, Math.sin(angle) * outer);
      c.stroke();

      const particleRadius = radius * (0.2 + progress * 0.72);
      c.fillStyle = shard % 3 === 0 ? '#fff8df' : color;
      c.beginPath();
      c.arc(Math.cos(angle) * particleRadius, Math.sin(angle) * particleRadius, 2.5 + (shard % 2), 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }
  drawJungle(c, game) {
    const scale = arenaTransformScale(this.canvas.width, this.canvas.height);
    for (const camp of game.jungleCamps || []) {
      const image = this.jungleCampImages.get(camp.sprite);
      if (image?.complete && image.naturalWidth > 0) {
        const size = camp.visualRadius * 2;
        const radius = camp.visualRadius;
        c.save();
        c.globalAlpha = camp.isSpawned ? 0.98 : 0.62;
        c.shadowColor = '#10242a';
        c.shadowBlur = 4;
        c.fillStyle = '#101821';
        c.beginPath();
        c.arc(camp.x, camp.y, radius + 1, 0, Math.PI * 2);
        c.fill();
        c.shadowBlur = 0;
        c.beginPath();
        c.arc(camp.x, camp.y, radius, 0, Math.PI * 2);
        c.clip();
        c.filter = 'saturate(1.3) contrast(1.14) brightness(1.06)';
        c.drawImage(image, camp.x - size / 2, camp.y - size / 2, size, size);
        c.filter = 'none';
        c.globalAlpha = camp.isSpawned ? 0.96 : 0.74;
        c.strokeStyle = camp.isSpawned ? '#83e7d4' : '#78929b';
        c.lineWidth = 2.5;
        c.beginPath();
        c.arc(camp.x, camp.y, radius - 1, 0, Math.PI * 2);
        c.stroke();
        c.restore();
      }
      if (camp.archetype?.id === 'inseparable') {
        const [first, second] = camp.aliveMonsters;
        if (first && second) {
          const dx = second.x - first.x;
          const dy = second.y - first.y;
          const distance = Math.hypot(dx, dy);
          const reduction = camp.distanceEntityDamageReduction(first);
          const maxReduction = camp.archetype.link?.maxDamageReduction || 1;
          const intensity = Math.max(0, Math.min(1, reduction / maxReduction));
          if (distance > 0) {
            const angle = Math.atan2(dy, dx);
            c.save();
            c.lineCap = 'round';
            c.shadowColor = '#ff183b';
            c.shadowBlur = 3 + intensity * 17;
            c.strokeStyle = `rgba(111, 0, 20, ${0.72 + intensity * 0.28})`;
            c.lineWidth = 5;
            c.beginPath();
            c.moveTo(first.x, first.y);
            c.lineTo(second.x, second.y);
            c.stroke();
            c.shadowBlur = 2 + intensity * 12;
            c.strokeStyle = `rgba(255, ${Math.round(80 - intensity * 45)}, ${Math.round(92 - intensity * 45)}, ${0.5 + intensity * 0.5})`;
            c.lineWidth = 2;
            c.beginPath();
            c.moveTo(first.x, first.y);
            c.lineTo(second.x, second.y);
            c.stroke();
            const linkCount = Math.max(2, Math.floor(distance / 16));
            for (let index = 1; index < linkCount; index++) {
              const along = index / linkCount;
              const x = first.x + dx * along;
              const y = first.y + dy * along;
              c.save();
              c.translate(x, y);
              c.rotate(angle);
              c.shadowBlur = 3 + intensity * 15;
              c.strokeStyle = '#ff334d';
              c.lineWidth = 2.2;
              c.beginPath();
              c.ellipse(0, 0, 5.5, 2.6, 0, 0, Math.PI * 2);
              c.stroke();
              c.restore();
            }
            c.restore();
          }
        }
      }
      for (const monster of camp.aliveMonsters) {
        const monsterImage = this.jungleMonsterImages.get(monster.sprite || monster.monsterConfig.sprite);
        c.save();
        c.translate(monster.x, monster.y);
        c.scale(1 / scale.x, 1 / scale.y);
        c.globalAlpha = monster.isUntargetable ? 0.18 : 1;
        const radius = Math.max(12, monster.collisionRadius * 1.15);
        const hasSprite = monsterImage?.complete && monsterImage.naturalWidth > 0;
        const bounds = hasSprite ? getSpriteAlphaBounds(monsterImage) : null;
        const zoom = 1.35;
        const cropSize = bounds ? Math.max(bounds.width, bounds.height) / zoom : 0;
        const centerX = bounds ? bounds.x + bounds.width / 2 : 0;
        const centerY = bounds ? bounds.y + bounds.height / 2 : 0;
        const cropX = bounds
          ? Math.max(0, Math.min(monsterImage.naturalWidth - cropSize, centerX - cropSize / 2))
          : 0;
        const cropY = bounds
          ? Math.max(0, Math.min(monsterImage.naturalHeight - cropSize, centerY - cropSize / 2))
          : 0;
        const spriteScale = bounds ? radius * 2 / cropSize : 0;
        c.fillStyle = '#070c13f0';
        c.shadowColor = '#36d9c477';
        c.shadowBlur = monster.isUntargetable ? 0 : 3;
        c.beginPath();
        c.arc(0, 0, radius + 2, 0, Math.PI * 2);
        c.fill();
        if (hasSprite) {
          c.filter = 'saturate(1.4) contrast(1.18) brightness(1.08)';
          // Fill the circular body with a zoomed crop centered on the opaque
          // part of the art, then let transparent appendages extend beyond it.
          c.save();
          c.beginPath();
          c.arc(0, 0, radius, 0, Math.PI * 2);
          c.clip();
          c.drawImage(monsterImage, cropX, cropY, cropSize, cropSize, -radius, -radius, radius * 2, radius * 2);
          c.restore();

          const spriteWidth = monsterImage.naturalWidth * spriteScale;
          const spriteHeight = monsterImage.naturalHeight * spriteScale;
          const spriteX = -centerX * spriteScale;
          const spriteY = -centerY * spriteScale;
          const clipExtent = Math.max(spriteWidth, spriteHeight, radius * 2) + radius * 2;
          c.save();
          c.beginPath();
          c.rect(-clipExtent, -clipExtent, clipExtent * 2, clipExtent * 2);
          c.arc(0, 0, radius, 0, Math.PI * 2, true);
          c.clip('evenodd');
          c.drawImage(monsterImage, spriteX, spriteY, spriteWidth, spriteHeight);
          c.restore();
          c.filter = 'none';
        } else {
          c.fillStyle = '#c99a53';
          c.beginPath();
          c.arc(0, 0, radius, 0, Math.PI * 2);
          c.fill();
        }
        c.globalAlpha = 1;
        c.strokeStyle = monster.isUntargetable ? '#bcbcbcaa' : '#82f5e1';
        c.lineWidth = 2.5;
        c.beginPath();
        c.arc(0, 0, radius, 0, Math.PI * 2);
        c.stroke();
        if (monster.isUntargetable) {
          c.fillStyle = '#e6e9ef';
          c.font = 'bold 10px Segoe UI';
          c.textAlign = 'center';
          c.fillText('HIDDEN', 0, radius + 13);
        }
        const barWidth = Math.min(GAME_PARAMS.presentation.healthBars.maximumLength, Math.max(28, radius * 1.5));
        this.drawHealthBar(monster, -barWidth / 2, -radius - GAME_PARAMS.presentation.healthBars.maximumGap, barWidth, 4, '#e8c568');
        c.restore();
      }
      const storage = camp.archetype?.apStorage && camp.apStored > 0;
      if (storage && camp.isSpawned) {
        c.fillStyle = '#161a21dd';
        c.fillRect(camp.x - 26, camp.y + camp.radius * 0.58, 52, 16);
        c.fillStyle = '#f0d477';
        c.font = 'bold 10px Segoe UI';
        c.textAlign = 'center';
        c.fillText(`${Math.floor(camp.apStored)} / ${camp.archetype.apStorage.threshold} AP`, camp.x, camp.y + camp.radius * 0.58 + 11);
      }
    }
  }
  drawWandererCreatures(c, game) {
    const scale = arenaTransformScale(this.canvas.width, this.canvas.height);
    for (const fairy of game.jungleWanderers?.aliveCreatures || []) {
      const image = this.jungleMonsterImages.get(fairy.sprite);
      const radius = fairy.collisionRadius;
      c.save();
      c.translate(fairy.x, fairy.y);
      c.scale(1 / scale.x, 1 / scale.y);
      if (image?.complete && image.naturalWidth > 0) {
        const bounds = getSpriteAlphaBounds(image);
        const zoom = 1.12;
        const cropSize = Math.max(bounds.width, bounds.height) / zoom;
        const centerX = bounds.x + bounds.width / 2;
        const centerY = bounds.y + bounds.height / 2;
        const cropX = Math.max(0, Math.min(image.naturalWidth - cropSize, centerX - cropSize / 2));
        const cropY = Math.max(0, Math.min(image.naturalHeight - cropSize, centerY - cropSize / 2));
        const spriteScale = radius * 2 / cropSize;
        const spriteWidth = image.naturalWidth * spriteScale;
        const spriteHeight = image.naturalHeight * spriteScale;
        c.save();
        c.beginPath();
        c.arc(0, 0, radius, 0, Math.PI * 2);
        c.clip();
        c.drawImage(image, cropX, cropY, cropSize, cropSize, -radius, -radius, radius * 2, radius * 2);
        c.restore();
        const imageX = -centerX * spriteScale;
        const imageY = -centerY * spriteScale;
        const clipExtent = Math.max(spriteWidth, spriteHeight, radius * 2) + radius * 2;
        c.save();
        c.beginPath();
        c.rect(-clipExtent, -clipExtent, clipExtent * 2, clipExtent * 2);
        c.arc(0, 0, radius, 0, Math.PI * 2, true);
        c.clip('evenodd');
        c.drawImage(image, imageX, imageY, spriteWidth, spriteHeight);
        c.restore();
      } else {
        c.fillStyle = '#f5f5ff';
        c.beginPath();
        c.arc(0, 0, radius, 0, Math.PI * 2);
        c.fill();
      }
      c.strokeStyle = fairy.stats.id === 'wandering_amnesty' ? '#b8f5ff' : '#ff759b';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(0, 0, radius + 1, 0, Math.PI * 2);
      c.stroke();
      const width = Math.min(GAME_PARAMS.presentation.healthBars.maximumLength, Math.max(34, radius * 2.5));
      this.drawHealthBar(fairy, -width / 2, -radius - GAME_PARAMS.presentation.healthBars.maximumGap, width, 4, '#d7e5ef');
      c.restore();
    }
  }
  drawTower(t) {
    if (t.hp <= 0) return;
    const c = this.ctx;
    c.save();
    c.translate(t.x, t.y);
    const arenaScale = arenaTransformScale(this.canvas.width, this.canvas.height);
    c.scale(1 / arenaScale.x, 1 / arenaScale.y);
    const color = t.stats.color || (t.team === 0 ? '#55e1dd' : '#ff6978');
    c.fillStyle = color;
    c.shadowColor = color;
    c.shadowBlur = 22;
    const radius = t.radius || RADIUS_PER_SIZE * (t.size || 3);
    c.fillRect(-radius, -radius, radius * 2, radius * 2);
    c.fillStyle = '#10141b';
    c.fillRect(-radius * 0.75, -radius * 0.75, radius * 1.5, radius * 1.5);
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(0, -radius * 0.5);
    c.lineTo(radius * 0.5, radius / 3);
    c.lineTo(-radius * 0.5, radius / 3);
    c.closePath();
    c.fill();
    c.shadowBlur = 0;
    const limits = GAME_PARAMS.presentation.healthBars;
    const gap = Math.min(limits.maximumGap, 4 * Math.sqrt(t.size || 3));
    const barHeight = Math.min(limits.maximumThickness, 5 * Math.sqrt(t.size || 3));
    const barWidth = Math.min(limits.maximumLength, radius * 1.6);
    const barY = -radius - gap - barHeight;
    this.drawHealthBar(t, -barWidth / 2, barY, barWidth, barHeight, color);
    c.fillStyle = '#eef3f7';
    c.font = 'bold 11px Segoe UI';
    c.textAlign = 'center';
    c.fillText(Math.round(t.hp), 0, barY - 3);
    c.restore();
  }
  drawCentralHazard(c, hazard) {
    if (!hazard) return;
    const arenaScale = arenaTransformScale(this.canvas.width, this.canvas.height);
    c.save();
    c.translate(hazard.x, hazard.y);
    // The scenery field is mapped with separate X/Y scales. Cancel that
    // stretch here so the hazard's gameplay radii remain round on screen.
    c.scale(1 / arenaScale.x, 1 / arenaScale.y);
    if (this.centralLakeImage.complete && this.centralLakeImage.naturalWidth > 0) {
      const sourceSize = Math.min(this.centralLakeImage.naturalWidth, this.centralLakeImage.naturalHeight);
      const sourceX = (this.centralLakeImage.naturalWidth - sourceSize) / 2;
      const sourceY = (this.centralLakeImage.naturalHeight - sourceSize) / 2;
      c.drawImage(
        this.centralLakeImage,
        sourceX,
        sourceY,
        sourceSize,
        sourceSize,
        -hazard.lakeRadius,
        -hazard.lakeRadius,
        hazard.lakeRadius * 2,
        hazard.lakeRadius * 2,
      );
    }
    if (hazard.phase !== 'vortex' && this.dragonIslandImage.complete && this.dragonIslandImage.naturalWidth > 0) {
      const image = this.dragonIslandImage;
      // Fit the composition to the gameplay geometry: preserve the island's
      // round 98-unit footprint and scale each causeway to its 35-by-56-unit
      // opening between the island and lake shores.
      const islandSource = {
        x: image.naturalWidth * 0.28,
        y: image.naturalHeight * 0.12,
        w: image.naturalWidth * 0.44,
        h: image.naturalHeight * 0.76,
      };
      const bridgeSource = {
        leftX: image.naturalWidth * 0.036,
        y: image.naturalHeight * 0.39,
        h: image.naturalHeight * 0.21,
        w: image.naturalWidth * 0.28,
      };
      c.drawImage(
        image,
        bridgeSource.leftX,
        bridgeSource.y,
        bridgeSource.w,
        bridgeSource.h,
        -hazard.lakeRadius,
        -hazard.smallBridgeWidth / 2,
        hazard.lakeRadius - hazard.islandRadius,
        hazard.smallBridgeWidth,
      );
      c.drawImage(
        image,
        image.naturalWidth - bridgeSource.leftX - bridgeSource.w,
        bridgeSource.y,
        bridgeSource.w,
        bridgeSource.h,
        hazard.islandRadius,
        -hazard.smallBridgeWidth / 2,
        hazard.lakeRadius - hazard.islandRadius,
        hazard.smallBridgeWidth,
      );
      c.drawImage(
        image,
        islandSource.x,
        islandSource.y,
        islandSource.w,
        islandSource.h,
        -hazard.islandRadius,
        -hazard.islandRadius,
        hazard.islandRadius * 2,
        hazard.islandRadius * 2,
      );
    }
    if (hazard.phase === 'warning') {
      c.strokeStyle = '#ff625d';
      c.lineWidth = 3;
      c.setLineDash([7, 4]);
      c.beginPath();
      c.arc(0, 0, hazard.islandRadius + 2, 0, Math.PI * 2);
      c.stroke();
      c.setLineDash([]);
      c.fillStyle = '#521918dd';
      const label = hazard.collapseDelayedByDragon ? 'VORTEX HELD' : `VORTEX IN ${hazard.warningTurnsRemaining}`;
      const labelWidth = hazard.collapseDelayedByDragon ? 88 : 78;
      c.fillRect(-labelWidth / 2, -hazard.islandRadius - 18, labelWidth, 15);
      c.fillStyle = '#fff0d5';
      c.font = 'bold 9px sans-serif';
      c.textAlign = 'center';
      c.fillText(label, 0, -hazard.islandRadius - 7);
    }
    c.restore();
  }
  drawTroopEffectVisuals(t) {
    const c = this.ctx;
    const activeVisuals = t.effects.filter((effect) => effect.visual?.type === 'wind-currents');
    for (const effect of activeVisuals) {
      const visual = effect.visual;
      const time = performance.now() / 1000;
      const rotation = time * (visual.speedRadiansPerSecond || 1);
      const radius = RADIUS_PER_SIZE * (visual.radiusMultiplier || 1.4);
      const pulse = 0.82 + Math.sin(time * 2.4) * 0.18;
      c.save();
      c.globalAlpha = (visual.alpha || 0.25) * pulse;
      c.strokeStyle = visual.color || '#b8f5ff';
      c.lineWidth = 1.25 / t.size;
      c.lineCap = 'round';
      c.shadowColor = visual.color || '#b8f5ff';
      c.shadowBlur = 5 / t.size;
      for (let stream = 0; stream < 3; stream++) {
        c.save();
        c.rotate(rotation + stream * Math.PI * 2 / 3);
        const inner = radius * 0.76;
        const outer = radius * 1.16;
        c.beginPath();
        c.moveTo(-inner * 0.8, -inner * 0.52);
        c.bezierCurveTo(-outer * 0.35, -outer * 0.75, outer * 0.55, -outer * 0.62, outer * 0.72, -inner * 0.2);
        c.bezierCurveTo(outer * 0.95, inner * 0.35, inner * 0.12, outer * 0.76, -inner * 0.48, inner * 0.55);
        c.stroke();
        c.restore();
      }
      c.restore();
    }
    for (const effect of t.effects) {
      const visual = effect.visual;
      if (visual?.type !== 'energy-bubble') continue;
      const time = performance.now() / 1000;
      const pulse = 0.88 + Math.sin(time * 5.2) * 0.12;
      const radius = RADIUS_PER_SIZE * (visual.radiusMultiplier || 1.65);
      c.save();
      c.globalAlpha = (visual.opacity ?? 0.3) * pulse;
      c.fillStyle = visual.color || '#b341ff';
      c.shadowColor = visual.color || '#b341ff';
      c.shadowBlur = 12 / t.size;
      c.beginPath();
      c.arc(0, 0, radius, 0, Math.PI * 2);
      c.fill();
      c.globalAlpha = Math.min(0.9, (visual.opacity ?? 0.3) * 2.2 * pulse);
      c.lineWidth = 2 / t.size;
      c.strokeStyle = '#e9b5ff';
      c.beginPath();
      c.arc(0, 0, radius, 0, Math.PI * 2);
      c.stroke();
      c.globalAlpha *= 0.72;
      c.setLineDash([8 / t.size, 6 / t.size]);
      c.lineDashOffset = -time * 24 / t.size;
      c.beginPath();
      c.arc(0, 0, radius * 0.78, 0, Math.PI * 2);
      c.stroke();
      c.restore();
    }
    for (const effect of t.effects) {
      const visual = effect.visual;
      if (visual?.type === 'camera-sector') {
        const angle = effect.cameraAngle ?? t.amelieCameraAngle ?? 0;
        const halfArc = visual.arcAngle * Math.PI / 360;
        const start = angle - halfArc;
        const end = angle + halfArc;
        c.save();
        c.globalAlpha = 0.16;
        c.fillStyle = visual.color || '#cf54e8';
        c.beginPath();
        c.moveTo(0, 0);
        c.arc(0, 0, visual.radius, start, end);
        c.closePath();
        c.fill();
        c.globalAlpha = 0.72;
        c.strokeStyle = visual.color || '#cf54e8';
        c.lineWidth = 2 / t.size;
        c.shadowColor = visual.color || '#cf54e8';
        c.shadowBlur = 7 / t.size;
        c.beginPath();
        c.arc(0, 0, visual.radius, start, end);
        c.moveTo(0, 0);
        c.lineTo(Math.cos(start) * visual.radius, Math.sin(start) * visual.radius);
        c.moveTo(0, 0);
        c.lineTo(Math.cos(end) * visual.radius, Math.sin(end) * visual.radius);
        c.stroke();
        c.restore();
      }
      if (visual?.type !== 'insect-swarm') continue;
      const time = performance.now() / 1000;
      const radius = (visual.radius || RADIUS_PER_SIZE * 1.25) / t.size;
      const insectCount = Math.max(1, Math.floor(visual.insectCount || 6));
      const orbitSpeed = visual.orbitSpeedRadiansPerSecond || 1.7;
      const color = visual.color || '#91d96b';
      const insectSize = (visual.insectSize || 5) / t.size;
      c.save();
      c.globalAlpha = visual.radiusOpacity ?? 0.3;
      c.strokeStyle = color;
      c.fillStyle = `${color}0a`;
      c.lineWidth = 1.5 / t.size;
      c.setLineDash([5 / t.size, 5 / t.size]);
      c.beginPath();
      c.arc(0, 0, radius, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.setLineDash([]);
      for (let index = 0; index < insectCount; index++) {
        const phase = time * orbitSpeed + index * Math.PI * 2 / insectCount;
        const orbitRadius = radius * (0.53 + (index % 2) * 0.13);
        const x = Math.cos(phase) * orbitRadius;
        const y = Math.sin(phase * (index % 2 ? 1.08 : 0.92)) * orbitRadius * 0.72;
        c.save();
        c.translate(x, y);
        c.rotate(phase + Math.PI / 2);
        c.globalAlpha = 0.75 + Math.sin(time * 8 + index) * 0.15;
        c.fillStyle = '#d5ff9b';
        c.strokeStyle = color;
        c.lineWidth = 0.8 / t.size;
        c.shadowColor = color;
        c.shadowBlur = 4 / t.size;
        c.beginPath();
        c.ellipse(-insectSize * 0.33, -insectSize * 0.18, insectSize * 0.38, insectSize * 0.2, -0.5, 0, Math.PI * 2);
        c.ellipse(insectSize * 0.33, -insectSize * 0.18, insectSize * 0.38, insectSize * 0.2, 0.5, 0, Math.PI * 2);
        c.fill();
        c.beginPath();
        c.ellipse(0, insectSize * 0.12, insectSize * 0.22, insectSize * 0.55, 0, 0, Math.PI * 2);
        c.fill();
        c.beginPath();
        c.arc(0, -insectSize * 0.48, insectSize * 0.22, 0, Math.PI * 2);
        c.fill();
        c.shadowBlur = 0;
        c.beginPath();
        c.moveTo(-insectSize * 0.12, -insectSize * 0.62);
        c.lineTo(-insectSize * 0.34, -insectSize * 0.86);
        c.moveTo(insectSize * 0.12, -insectSize * 0.62);
        c.lineTo(insectSize * 0.34, -insectSize * 0.86);
        for (const side of [-1, 1]) {
          c.moveTo(side * insectSize * 0.12, -insectSize * 0.02);
          c.lineTo(side * insectSize * 0.44, insectSize * 0.12);
          c.moveTo(side * insectSize * 0.12, insectSize * 0.2);
          c.lineTo(side * insectSize * 0.42, insectSize * 0.42);
          c.moveTo(side * insectSize * 0.1, insectSize * 0.42);
          c.lineTo(side * insectSize * 0.3, insectSize * 0.64);
        }
        c.stroke();
        c.restore();
      }
      c.restore();
    }
  }
  drawTroop(t) {
    if (t.burrowed) return;
    const c = this.ctx;
    c.save();
    const airborne = movementTypeOf(t) === 'air' || t.effects.some((effect) => effect.type === 'airborne');
    const hovering = isHoovering(t);
    const jumping = Boolean(t.isSusanBondJumping);
    c.translate(t.x, t.y - (airborne ? 25 : hovering ? 10 : jumping ? 25 : 0) * t.size);
    const arenaScale = arenaTransformScale(this.canvas.width, this.canvas.height);
    c.scale(1 / arenaScale.x, 1 / arenaScale.y);
    c.scale(t.size, t.size);
    for (const effect of t.effects) {
      if (effect.visual?.type !== 'sprite-aura') continue;
      const aura = EFFECT_SPRITE_IMAGES[effect.visual.spriteKey];
      if (!aura?.complete || !aura.naturalWidth) continue;
      const radius = effect.visual.radius || RADIUS_PER_SIZE * 3.2;
      c.save();
      c.globalCompositeOperation = 'screen';
      c.globalAlpha = effect.visual.opacity ?? 0.62;
      c.drawImage(aura, -radius / t.size, -radius / t.size, radius * 2 / t.size, radius * 2 / t.size);
      c.restore();
    }
    if (t.movementBlockStatus) {
      const pulse = 0.72 + (Math.sin(performance.now() / 170) + 1) * 0.14;
      c.save();
      c.globalAlpha = pulse;
      c.fillStyle = '#ff26301e';
      c.strokeStyle = '#ff2630';
      c.lineWidth = 2.2 / t.size;
      c.shadowColor = '#ff172f';
      c.shadowBlur = 12 / t.size;
      c.beginPath();
      c.arc(0, 0, RADIUS_PER_SIZE + 4 / t.size, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.restore();
    }
    if (t.eliGolemAnchor) {
      const pillar = WEAPON_IMAGES.eliPillar;
      if (pillar?.complete && pillar.naturalWidth > 0) {
        const anchorX = (t.eliGolemAnchor.x - t.x) / t.size;
        const anchorY = (t.eliGolemAnchor.y - t.y) / t.size;
        const anchorSize = 56 / t.size;
        c.drawImage(pillar, anchorX - anchorSize / 2, anchorY - anchorSize / 2, anchorSize, anchorSize);
      }
    }
    const color = t.team === 0 ? '#55e1dd' : '#ff6978';
    const equippedWeaponId = t.weaponSprite || t.stats.weaponSprite;
    const equippedWeaponVisual = t.stats.weaponVisuals?.[equippedWeaponId];
    const spin = this.game?.board.attackAnimations.find((animation) =>
      animation.attacker === t && animation.style === 'spin' && animation.elapsed >= (animation.delaySeconds || 0),
    );
    const weaponSwing = this.game?.board.attackAnimations
      .filter((animation) =>
        animation.attacker === t &&
        (animation.style === 'weapon-swing' || animation.style === equippedWeaponVisual?.animationStyle) &&
        animation.elapsed >= (animation.delaySeconds || 0),
      )
      .sort((a, b) => b.elapsed - (b.delaySeconds || 0) - (a.elapsed - (a.delaySeconds || 0)))[0];
    if (t.momentumMagnitude > 0.001 && t.momentumMaximum > 0) {
      const progress = Math.min(1, t.momentumMagnitude / t.momentumMaximum);
      const length = GAME_PARAMS.momentum.maximumVisualLength * progress / t.size;
      // Draw the streaks behind the momentum vector: the segment extends
      // from the unit toward the direction opposite to its stored momentum.
      const angle = Math.atan2(t.momentum.y, t.momentum.x);
      c.save();
      c.rotate(angle);
      c.globalAlpha = 0.12 + progress * 0.18;
      c.strokeStyle = color;
      c.lineWidth = 1.5 / t.size;
      for (let index = 0; index < 3; index++) {
        const offset = (index - 1) * 7 / t.size;
        const lineLength = length * (1 - Math.abs(index - 1) * 0.16);
        c.beginPath();
        c.moveTo(-RADIUS_PER_SIZE * 0.55 / t.size, offset);
        c.lineTo(-RADIUS_PER_SIZE * 0.55 / t.size - lineLength, offset);
        c.stroke();
      }
      c.restore();
    }
    if (airborne || t.stats.movementType === 'air') {
      c.fillStyle = '#07111b88';
      c.beginPath();
      c.ellipse(0, airborne ? 47 : 22, 18, 7, 0, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#d8f5ff';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(-15, -7);
      c.quadraticCurveTo(-23, -17, -26, -9);
      c.moveTo(15, -7);
      c.quadraticCurveTo(23, -17, 26, -9);
      c.stroke();
      const flightSprite = t.stats.flightVisual?.spriteKey ? WEAPON_IMAGES[t.stats.flightVisual.spriteKey] : null;
      if (flightSprite?.complete && flightSprite.naturalWidth > 0) {
        const width = RADIUS_PER_SIZE * (t.stats.flightVisual.widthMultiplier || 5.2);
        const height = RADIUS_PER_SIZE * (t.stats.flightVisual.heightMultiplier || 1.9);
        c.drawImage(flightSprite, -width / 2, -height * 0.8, width, height);
      }
    } else if (jumping) {
      c.fillStyle = '#07111b88';
      c.beginPath();
      c.ellipse(0, 25 / t.size, 18, 7, 0, 0, Math.PI * 2);
      c.fill();
    }
    c.save();
    const bodySprite = t.stats.visuals?.bodySpriteKey ? WEAPON_IMAGES[t.stats.visuals.bodySpriteKey] : null;
    const hasBodySprite = bodySprite?.complete && bodySprite.naturalWidth > 0;
    if (spin) {
      const progress = Math.max(0, Math.min(1, (spin.elapsed - (spin.delaySeconds || 0)) / spin.duration));
      c.rotate(Math.PI * 2 * spin.spinRevolutions * progress);
    }
    if (!hasBodySprite) {
      c.fillStyle = color;
      c.shadowColor = color;
      c.shadowBlur = t === window.activeTroop ? 10 : (t.isMoving && t.isMoving() ? 8 : 3.5);
      traceUnitCircle(c, RADIUS_PER_SIZE);
      c.fill();
      c.fillStyle = '#171b24';
      traceUnitCircle(c, RADIUS_PER_SIZE * 0.946);
      c.fill();
    }
    const icon = UNIT_ICON_IMAGES[t.visualIconId || t.stats.id];
    if (hasBodySprite) {
      c.save();
      if (t.stats.visuals?.bodySpritePreOriented) {
        let relativeAngle = (t.facing || 0) - (t.stats.visuals.bodySpriteBaseAngle || 0);
        while (relativeAngle > Math.PI / 2) relativeAngle -= Math.PI;
        while (relativeAngle < -Math.PI / 2) relativeAngle += Math.PI;
        c.rotate(relativeAngle);
      } else c.rotate(t.facing || 0);
      const width = (t.stats.visuals.bodySpriteWidth || RADIUS_PER_SIZE * 2) / t.size;
      const height = (t.stats.visuals.bodySpriteHeight || RADIUS_PER_SIZE * 2) / t.size;
      if (!t.collisionShape && !t.stats.collisionShape) {
        traceUnitCircle(c, RADIUS_PER_SIZE * 0.946);
        c.clip();
      }
      c.drawImage(bodySprite, -width / 2, -height / 2, width, height);
      c.restore();
    } else if (icon?.complete && icon.naturalWidth > 0) {
      c.save();
      traceUnitCircle(c, RADIUS_PER_SIZE * 0.946);
      c.clip();
      c.drawImage(icon, -RADIUS_PER_SIZE * 0.96, -RADIUS_PER_SIZE * 0.96, RADIUS_PER_SIZE * 1.92, RADIUS_PER_SIZE * 1.92);
      c.restore();
      c.strokeStyle = color;
      c.lineWidth = 0.55;
      traceUnitCircle(c, RADIUS_PER_SIZE * 0.946);
      c.stroke();
    } else {
      c.fillStyle = color;
      c.font = '900 16px Segoe UI';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(t.stats.icon || t.stats.name?.[0] || '?', 0, 0);
    }
    this.drawTroopEffectVisuals(t);
    if (t.medhiAmbulanceActive) {
      const vehicle = WEAPON_IMAGES.medhiAmbulance;
      if (vehicle?.complete && vehicle.naturalWidth > 0) {
        const visual = t.stats.visuals || {};
        const width = (t.medhiAmbulanceWidth || RADIUS_PER_SIZE * (visual.dashVehicleWidthMultiplier || 3.2)) / t.size;
        const height = (t.medhiAmbulanceHeight || RADIUS_PER_SIZE * (visual.dashVehicleHeightMultiplier || 2.2)) / t.size;
        c.save();
        c.translate(0, -RADIUS_PER_SIZE * 0.4);
        c.rotate(t.facing || 0);
        c.drawImage(vehicle, -width / 2, -height / 2, width, height);
        c.restore();
      }
    }
    const weaponId = weaponSwing?.weaponSprite || equippedWeaponId;
    const weapon = WEAPON_IMAGES[weaponId];
    if (weapon?.complete && weapon.naturalWidth > 0) {
      c.save();
      const weaponVisual = t.stats.weaponVisuals?.[weaponId];
      const weaponTarget = weaponSwing?.target || t.focus;
      const weaponFacing = weaponSwing && weaponVisual?.animationStyle && weaponSwing.style === weaponVisual.animationStyle
        ? (Number.isFinite(weaponSwing.facingAngle) ? weaponSwing.facingAngle : t.facing || 0)
        : weaponTarget && weaponTarget.hp > 0
        ? Math.atan2(weaponTarget.y - t.y, weaponTarget.x - t.x)
        : (t.facing || 0);
      c.rotate(weaponFacing + (weaponVisual?.angleOffset || 0));
      if (weaponSwing?.style === 'weapon-swing') {
        const progress = Math.max(0, Math.min(1, (weaponSwing.elapsed - (weaponSwing.delaySeconds || 0)) / weaponSwing.duration));
        c.rotate(-1.05 + Math.sin(progress * Math.PI) * 2.25);
      }
      let weaponX = RADIUS_PER_SIZE * (weaponVisual?.x ?? 0.45);
      let weaponY = RADIUS_PER_SIZE * (weaponVisual?.y ?? -0.64);
      let weaponWidth = RADIUS_PER_SIZE * (weaponVisual?.width ?? 2.75);
      let weaponHeight = RADIUS_PER_SIZE * (weaponVisual?.height ?? 1.38);
      if (weaponVisual?.forwardReachMode === 'attack-range-from-edge') {
        const gripFraction = Math.max(0.05, Math.min(0.95, weaponVisual.gripFraction ?? 1 / 3));
        const forwardReach = (t.attackRange + t.collisionRadius) / t.size;
        const side = forwardReach / ((1 - gripFraction) * Math.SQRT2);
        weaponWidth = side;
        weaponHeight = side;
        weaponX = -side * gripFraction;
        weaponY = -side * (1 - gripFraction) + RADIUS_PER_SIZE * (weaponVisual.gripOffsetY || 0);
        if (weaponSwing && weaponVisual?.animationStyle && weaponSwing.style === weaponVisual.animationStyle) {
          const progress = Math.max(0, Math.min(1, (weaponSwing.elapsed - (weaponSwing.delaySeconds || 0)) / weaponSwing.duration));
          const thrustProgress = progress < 0.25
            ? 1 - (1 - progress / 0.25) ** 3
            : progress < 0.42
              ? 1
              : 1 - (1 - Math.max(0, (progress - 0.42) / 0.58)) ** 2;
          const targetRadius = collisionRadiusOf(weaponSwing.target);
          const thrustDistance = thrustProgress * (targetRadius * weaponSwing.impactTargetRadiusFraction + 3) / t.size;
          weaponX += thrustDistance / Math.SQRT2;
          weaponY -= thrustDistance / Math.SQRT2;
        }
      }
      c.drawImage(weapon, weaponX, weaponY, weaponWidth, weaponHeight);
      c.restore();
    }
    if (t.stats.id === 'susan' && t.effects.some((effect) => effect.type === 'susan-gene-awaken')) {
      const origami = WEAPON_IMAGES.susanOrigami;
      if (origami?.complete && origami.naturalWidth > 0) {
        const awaken = t.effects.find((effect) => effect.type === 'susan-gene-awaken');
        const count = awaken.origamiCount;
        const orbit = Date.now() / (t.stats.origamiOrbitPeriodSeconds * 1000) * Math.PI * 2;
        for (let index = 0; index < count; index++) {
          const angle = orbit + index * Math.PI * 2 / count;
          const x = Math.cos(angle) * t.stats.origamiOrbitDistance / t.size;
          const y = Math.sin(angle) * t.stats.origamiOrbitDistance * t.stats.origamiOrbitVerticalRatio / t.size;
          const visualSize = t.stats.origamiVisualSize / t.size;
          c.drawImage(origami, x - visualSize / 2, y - visualSize / 2, visualSize, visualSize);
        }
      }
    }
    c.restore();
    if (!t.stats.isBuilding && !t.isPhysicalObstacle) {
      c.save();
      c.scale(1 / Math.sqrt(t.size), 1 / Math.sqrt(t.size));
      c.rotate(t.facing || 0);
      c.fillStyle = '#f4f6fa';
      c.strokeStyle = '#10141b';
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(19, 0);
      c.lineTo(12, -5);
      c.lineTo(12, 5);
      c.closePath();
      c.fill();
      c.stroke();
      c.restore();
    }
    c.shadowBlur = 0;
    const limits = GAME_PARAMS.presentation.healthBars;
    const barWidth = Math.min(limits.maximumLength / t.size, t.stats.isBuilding ? 52 : 44);
    const bodyRadius = RADIUS_PER_SIZE;
    const barHeight = Math.min(limits.maximumThickness / t.size, 5);
    const gap = Math.min(limits.maximumGap, 4 * Math.sqrt(t.size)) / t.size;
    const barY = -bodyRadius - gap - barHeight;
    this.drawHealthBar(t, -barWidth / 2, barY, barWidth, barHeight, color);
    const psychological = Object.entries(t.psychologicalMeters || {}).filter(([, meter]) => meter.amount > 0);
    if (psychological.length) {
      c.save();
      c.scale(1 / t.size, 1 / t.size);
      psychological.forEach(([type, meter], index) => {
        const maximum = meter.maximum || t.maxHp * 0.5;
        const width = Math.min(42, barWidth * t.size);
        const y = barY - barHeight - 8 - index * 6;
        c.fillStyle = '#10141beF';
        c.fillRect(-width / 2, y, width, 4);
        c.fillStyle = meter.color || '#ed438b';
        c.fillRect(-width / 2, y, width * Math.max(0, Math.min(1, meter.amount / maximum)), 4);
        const icon = EFFECT_ICON_IMAGES[meter.iconKey];
        if (icon?.complete && icon.naturalWidth > 0) c.drawImage(icon, -width / 2 - 12, y - 4, 11, 11);
        else {
          c.fillStyle = meter.color || '#ed438b';
          c.font = 'bold 9px Segoe UI';
          c.textAlign = 'center';
          c.fillText('◉', -width / 2 - 7, y + 3);
        }
      });
      c.restore();
    }
    const overheadEffects = t.effects.filter((effect) => effect.visual?.type === 'icon-above');
    if (overheadEffects.length) {
      c.save();
      c.scale(1 / t.size, 1 / t.size);
      const iconY = barY - 13;
      const visible = overheadEffects.slice(0, 5);
      visible.forEach((effect, index) => {
        const x = (index - (visible.length - 1) / 2) * 17;
        const image = EFFECT_ICON_IMAGES[effect.visual.iconKey];
        c.fillStyle = '#111923dd';
        c.strokeStyle = effect.visual.color || '#f6d77c';
        c.lineWidth = 1.4;
        c.beginPath(); c.arc(x, iconY, 7.5, 0, Math.PI * 2); c.fill(); c.stroke();
        if (image?.complete && image.naturalWidth) c.drawImage(image, x - 6, iconY - 6, 12, 12);
      });
      c.restore();
    }
    if (t.stats.usesEnergy)
      this.drawEnergyBar(t, -barWidth / 2, barY - barHeight - 3, barWidth, 3);
    const jungleBuffs = t.effects.filter((effect) => effect.isJungleBuff);
    if (jungleBuffs.length) {
      c.save();
      c.scale(1 / t.size, 1 / t.size);
      const iconY = barY - 13;
      const visibleBuffs = jungleBuffs.slice(0, 6);
      visibleBuffs.forEach((effect, index) => {
        const x = (index - (visibleBuffs.length - 1) / 2) * 17;
        c.fillStyle = '#111923eF';
        c.strokeStyle = '#ffd88a';
        c.lineWidth = 1.4;
        c.beginPath();
        c.arc(x, iconY, 7, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.fillStyle = '#fff3d4';
        c.font = 'bold 9px Segoe UI';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(effect.icon || '✦', x, iconY + 0.5);
        const duration = effect.remainingTurns === undefined ? '∞' : `${Math.max(0, effect.remainingTurns)}t`;
        c.font = 'bold 7px Segoe UI';
        c.lineWidth = 2;
        c.strokeStyle = '#111923';
        c.strokeText(duration, x + 5, iconY + 6);
        c.fillStyle = '#fff';
        c.fillText(duration, x + 5, iconY + 6);
      });
      c.restore();
    }
    c.restore();
  }
  drawEffectTethers(c, game) {
    for (const source of game.board.troops) {
      if (source.hp <= 0) continue;
      for (const effect of source.effects || []) {
        if (effect.visual?.type !== 'tether') continue;
        const target = effect.linkedUnit;
        if (!target || target.hp <= 0) continue;
        const pulse = 0.75 + (Math.sin(performance.now() / 190) + 1) * 0.12;
        if (effect.visual.style === 'lightning') {
          const now = performance.now();
          const dx = target.x - source.x;
          const dy = target.y - source.y;
          const length = Math.hypot(dx, dy) || 1;
          const normalX = -dy / length;
          const normalY = dx / length;
          const pointCount = Math.max(7, Math.ceil(length / 24));
          const points = Array.from({ length: pointCount + 1 }, (_, index) => {
            const progress = index / pointCount;
            const jagged = index === 0 || index === pointCount
              ? 0
              : Math.sin(now / 34 + index * 2.71) * 7 + Math.sin(now / 57 + index * 4.13) * 3;
            return {
              x: source.x + dx * progress + normalX * jagged,
              y: source.y + dy * progress + normalY * jagged,
            };
          });
          const strokeLightning = (color, width, alpha, blur) => {
            c.save();
            c.globalAlpha = alpha * pulse;
            c.strokeStyle = color;
            c.lineWidth = width;
            c.lineCap = 'round';
            c.lineJoin = 'round';
            c.shadowColor = effect.visual.color || '#ff254b';
            c.shadowBlur = blur;
            c.beginPath();
            c.moveTo(points[0].x, points[0].y);
            for (const point of points.slice(1)) c.lineTo(point.x, point.y);
            c.stroke();
            c.restore();
          };
          strokeLightning(effect.visual.color || '#ff254b', effect.visual.glowWidth || 13, 0.44, 22);
          strokeLightning(effect.visual.color || '#ff254b', effect.visual.width || 4, 1, 13);
          strokeLightning('#fff1f4', 1.25, 0.9, 8);
          continue;
        }
        c.save();
        c.globalAlpha = pulse;
        c.strokeStyle = effect.visual.color || '#e32f47';
        c.lineWidth = effect.visual.width || 3;
        c.lineCap = 'round';
        c.shadowColor = c.strokeStyle;
        c.shadowBlur = 9;
        c.setLineDash([12, 5]);
        c.lineDashOffset = -performance.now() / 45;
        c.beginPath();
        c.moveTo(source.x, source.y);
        c.lineTo(target.x, target.y);
        c.stroke();
        c.restore();
      }
    }
  }
  drawHealthBar(target, x, y, width, height, color) {
    const c = this.ctx;
    const limits = GAME_PARAMS.presentation.healthBars;
    const cappedWidth = Math.min(width, limits.maximumLength);
    const cappedHeight = Math.min(height, limits.maximumThickness);
    x += (width - cappedWidth) / 2;
    width = cappedWidth;
    height = cappedHeight;
    const ratio = Math.max(0, Math.min(1, target.hp / Math.max(1, target.maxHp)));
    const now = Date.now();
    const lagRatio = target.damageBarUntil > now
      ? Math.max(ratio, Math.min(1, (target.damageBarHp || target.hp) / Math.max(1, target.maxHp)))
      : ratio;
    c.fillStyle = '#080b10';
    c.fillRect(x, y, width, height);
    if (lagRatio > ratio) {
      const fade = target.damageBarUntil > now
        ? Math.min(0.88, (target.damageBarUntil - now) / 500)
        : 0;
      c.globalAlpha = fade;
      c.fillStyle = '#ffd34e';
      c.fillRect(x + width * ratio, y, width * (lagRatio - ratio), height);
      c.globalAlpha = 1;
    } else if (target.damageBarUntil <= now) target.damageBarHp = target.hp;
    c.fillStyle = color;
    c.fillRect(x, y, width * ratio, height);
  }
  drawEnergyBar(target, x, y, width, height) {
    const c = this.ctx;
    const maximum = GAME_PARAMS.energy.maximum;
    const now = Date.now();
    const value = this.game?.energyDisplayValue(target, now) ?? target.energy;
    const ratio = Math.max(0, Math.min(1, value / maximum));
    c.fillStyle = '#07111b';
    c.fillRect(x, y, width, height);
    c.shadowColor = '#38bdf8';
    c.shadowBlur = ratio > 0 ? 5 : 0;
    const fill = c.createLinearGradient(x, y, x + width, y);
    fill.addColorStop(0, '#1674c4');
    fill.addColorStop(0.55, '#39c6ff');
    fill.addColorStop(1, '#9deaff');
    c.fillStyle = fill;
    c.fillRect(x, y, width * ratio, height);
    c.shadowBlur = 0;
  }
  drawNeutralDragon(dragon, turnNumber) {
    if (!dragon?.alive) return;
    const c = this.ctx;
    const scale = arenaTransformScale(this.canvas.width, this.canvas.height);
    c.save();
    c.translate(dragon.x, dragon.y);
    c.scale(1 / scale.x, 1 / scale.y);
    const radius = dragon.collisionRadius;
    const variant = dragon.variant;
    const image = this.elementalDragonImages[variant.id];
    c.save();
    c.shadowColor = variant.waveColor;
    c.shadowBlur = radius * 0.34;
    c.globalAlpha = 0.7;
    c.fillStyle = '#080d17';
    c.beginPath();
    c.arc(0, 0, radius * 1.08, 0, Math.PI * 2);
    c.fill();
    const tint = c.createLinearGradient(-radius, -radius, radius, radius);
    tint.addColorStop(0, '#111927');
    tint.addColorStop(0.55, variant.waveColor);
    tint.addColorStop(1, '#090f19');
    c.globalAlpha = 0.38;
    c.fillStyle = tint;
    c.beginPath();
    c.arc(0, 0, radius * 1.08, 0, Math.PI * 2);
    c.fill();
    c.globalAlpha = 0.95;
    c.shadowBlur = 0;
    c.strokeStyle = variant.waveColor;
    c.lineWidth = Math.max(1.5, radius * 0.055);
    c.beginPath();
    c.arc(0, 0, radius * 1.08, 0, Math.PI * 2);
    c.stroke();
    c.restore();
    if (image?.complete && image.naturalWidth > 0) {
      c.save();
      c.shadowColor = variant.waveColor;
      c.shadowBlur = 20;
      c.filter = 'saturate(1.35) contrast(1.15) brightness(1.08)';
      const bounds = getSpriteAlphaBounds(image);
      const zoom = 1.35;
      const cropSize = Math.max(bounds.width, bounds.height) / zoom;
      const centerX = bounds.x + bounds.width / 2;
      const centerY = bounds.y + bounds.height / 2;
      const cropX = Math.max(0, Math.min(image.naturalWidth - cropSize, centerX - cropSize / 2));
      const cropY = Math.max(0, Math.min(image.naturalHeight - cropSize, centerY - cropSize / 2));
      const spriteScale = radius * 2 / cropSize;

      // Use a zoomed central crop as the circular body, then expose the
      // transparent wings, tail, and other silhouette details beyond it.
      c.save();
      c.beginPath();
      c.arc(0, 0, radius, 0, Math.PI * 2);
      c.clip();
      c.drawImage(image, cropX, cropY, cropSize, cropSize, -radius, -radius, radius * 2, radius * 2);
      c.restore();

      const imageWidth = image.naturalWidth * spriteScale;
      const imageHeight = image.naturalHeight * spriteScale;
      const imageX = -centerX * spriteScale;
      const imageY = -centerY * spriteScale;
      const clipExtent = Math.max(imageWidth, imageHeight, radius * 2) + radius * 2;
      c.save();
      c.beginPath();
      c.rect(-clipExtent, -clipExtent, clipExtent * 2, clipExtent * 2);
      c.arc(0, 0, radius, 0, Math.PI * 2, true);
      c.clip('evenodd');
      c.drawImage(image, imageX, imageY, imageWidth, imageHeight);
      c.restore();
      c.restore();
    } else {
      c.fillStyle = '#b87743';
      c.beginPath();
      c.arc(0, 0, radius, 0, Math.PI * 2);
      c.fill();
    }
    c.strokeStyle = variant.waveColor;
    c.lineWidth = Math.max(1.5, radius * 0.055);
    c.beginPath();
    c.arc(0, 0, radius, 0, Math.PI * 2);
    c.stroke();
    c.strokeStyle = '#f2eadb';
    c.lineWidth = 3;
    c.fillStyle = '#373b40';
    c.font = 'bold 12px Segoe UI';
    c.textAlign = 'center';
    c.strokeText(variant.name.toUpperCase(), 0, radius + 15);
    c.fillText(variant.name.toUpperCase(), 0, radius + 15);
    for (const team of [0, 1]) {
      const bar = dragon.bars[team];
      const color = team === 0 ? '#55e1dd' : '#ff6978';
      const x = team === 0 ? -42 : 7;
      const y = -radius - GAME_PARAMS.presentation.healthBars.maximumGap - 5;
      const width = GAME_PARAMS.presentation.healthBars.maximumLength;
      c.fillStyle = '#10141be8';
      c.fillRect(x - 2, y - 13, width + 4, 24);
      c.fillStyle = '#373b40';
      c.strokeStyle = '#eee9df';
      c.lineWidth = 2;
      c.font = 'bold 10px Segoe UI';
      c.textAlign = 'left';
      c.strokeText(team === 0 ? 'BLUE' : 'RED', x, y - 3);
      c.fillText(team === 0 ? 'BLUE' : 'RED', x, y - 3);
      c.fillStyle = '#080b10';
      c.fillRect(x, y, width, 5);
      c.fillStyle = color;
      c.fillRect(x, y, width * Math.max(0, bar.hp / bar.maxHp), 5);
      c.fillStyle = '#080b10';
      c.fillRect(x, y + 7, width, 4);
      c.fillStyle = '#d5e9ff';
      c.fillRect(x, y + 7, width * Math.max(0, bar.shield / bar.maxShield), 4);
      c.lineWidth = 3;
      c.strokeStyle = '#eee9df';
      c.fillStyle = '#373b40';
      c.font = 'bold 14px Segoe UI';
      c.textAlign = 'center';
      const healthLabel = `${Math.ceil(bar.hp)} + ${Math.ceil(bar.shield)}`;
      c.strokeText(healthLabel, x + width / 2, y + 20);
      c.fillText(healthLabel, x + width / 2, y + 20);
      if (dragon.isEnragedAgainst(team, turnNumber)) {
        c.fillStyle = color;
        c.font = 'bold 17px Segoe UI';
        c.fillText('!', team === 0 ? -65 : 65, -radius - 9);
      }
    }
    c.restore();
  }
  drawAmnestyAuraTrigger(c, effect) {
    const scale = arenaTransformScale(this.canvas.width, this.canvas.height);
    const progress = Math.max(0, Math.min(1, 1 - effect.remainingSeconds / effect.duration));
    const eased = 1 - (1 - progress) ** 3;
    const radius = effect.radius;
    const color = effect.color || '#b8f5ff';
    c.save();
    c.translate(effect.x, effect.y);
    c.scale(1 / scale.x, 1 / scale.y);

    const flashRadius = radius * (0.18 + (1 - eased) * 0.3);
    const flash = c.createRadialGradient(0, 0, 0, 0, 0, flashRadius);
    flash.addColorStop(0, '#ffffff');
    flash.addColorStop(0.35, '#e8fdff');
    flash.addColorStop(1, `${color}00`);
    c.globalAlpha = 1 - progress;
    c.fillStyle = flash;
    c.beginPath();
    c.arc(0, 0, flashRadius, 0, Math.PI * 2);
    c.fill();

    c.lineCap = 'round';
    c.shadowColor = color;
    c.shadowBlur = 14 * (1 - progress);
    for (let ring = 0; ring < 2; ring += 1) {
      const ringProgress = Math.max(0, Math.min(1, (progress - ring * 0.2) / (1 - ring * 0.2)));
      c.globalAlpha = (1 - ringProgress) * (ring === 0 ? 0.95 : 0.6);
      c.strokeStyle = ring === 0 ? '#f5ffff' : color;
      c.lineWidth = ring === 0 ? 4 : 2.5;
      c.beginPath();
      c.arc(0, 0, radius * (0.12 + ringProgress * 0.82), 0, Math.PI * 2);
      c.stroke();
    }

    c.globalAlpha = (1 - progress) * 0.85;
    c.strokeStyle = '#e9fcff';
    c.lineWidth = 2;
    c.shadowBlur = 8;
    for (let shard = 0; shard < 8; shard += 1) {
      const angle = shard / 8 * Math.PI * 2 - progress * 0.25;
      const distance = radius * (0.28 + eased * 0.45);
      const x = Math.cos(angle) * distance;
      const y = Math.sin(angle) * distance;
      c.beginPath();
      c.ellipse(x, y, 4, 2.2, angle, 0, Math.PI * 2);
      c.stroke();
      c.beginPath();
      c.moveTo(x - Math.cos(angle) * 3, y - Math.sin(angle) * 3);
      c.lineTo(x + Math.cos(angle) * 5, y + Math.sin(angle) * 5);
      c.stroke();
    }
    c.restore();
  }
  drawBoardProjectiles(game) {
    const c = this.ctx;
    for (const projectile of game.board.projectiles) {
      if (projectile.minatoLetter) {
        const sprite = EFFECT_SPRITE_IMAGES.minatoLetter;
        c.save();
        c.translate(projectile.x, projectile.y);
        c.rotate(Math.atan2(projectile.vy, projectile.vx));
        if (sprite?.complete && sprite.naturalWidth > 0)
          c.drawImage(sprite, -12, -9, 24, 18);
        else { c.fillStyle = '#fff2d6'; c.fillRect(-10, -6, 20, 12); }
        c.restore();
        continue;
      }
      if (!projectile.isBrownianMathMissile || !projectile.visual) continue;
      const sprite = EFFECT_SPRITE_IMAGES[projectile.visual.spriteKey];
      const length = projectile.visual.length || 24;
      const width = projectile.visual.width || 20;
      c.save();
      c.translate(
        Number.isFinite(projectile.renderX) ? projectile.renderX : projectile.x,
        Number.isFinite(projectile.renderY) ? projectile.renderY : projectile.y,
      );
      c.rotate(projectile.heading || 0);
      c.shadowColor = '#a8ddff';
      c.shadowBlur = 10;
      if (sprite?.complete && sprite.naturalWidth > 0) {
        c.drawImage(sprite, -length / 2, -width / 2, length, width);
      } else {
        c.fillStyle = '#b7e5ff';
        c.beginPath();
        c.arc(0, 0, width * 0.3, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
    }
  }
  drawAttackAnimations(game) {
    const c = this.ctx;
    for (const animation of game.board.attackAnimations) {
      if (animation.elapsed < (animation.delaySeconds || 0)) continue;
      const progress = Math.max(0, Math.min(1, (animation.elapsed - (animation.delaySeconds || 0)) / animation.duration));
      const attacker = animation.attacker;
      const target = animation.target;
      if (animation.kind === 'minato-wave-spray') {
        const wave = animation.wave;
        if (!wave) continue;
        const progress = Math.max(0, Math.min(1, animation.elapsed / Math.max(0.001, animation.duration)));
        const centerX = wave.renderX ?? wave.x;
        const centerY = wave.renderY ?? wave.y;
        const cos = Math.cos(wave.angle);
        const sin = Math.sin(wave.angle);
        c.save();
        for (const side of [-1, 1]) {
          for (let index = 0; index < animation.dropletsPerSide; index++) {
            const phase = progress * Math.PI * 3 + index * 1.73 + side * 0.8;
            const along = Math.sin(phase * 1.7) * animation.waveLength * 0.42;
            const outward = animation.waveWidth / 2 + 5 + (0.5 + 0.5 * Math.sin(phase)) * 13;
            const x = centerX + cos * along - sin * side * outward;
            const y = centerY + sin * along + cos * side * outward;
            const radius = 1.5 + (0.5 + 0.5 * Math.sin(phase * 2.3)) * 2.5;
            c.globalAlpha = (1 - progress * 0.45) * (0.45 + 0.4 * (0.5 + 0.5 * Math.sin(phase)));
            c.fillStyle = index % 3 === 0 ? '#ffffff' : '#9df4ff';
            c.shadowColor = '#62dfff';
            c.shadowBlur = 9;
            c.beginPath();
            c.ellipse(x, y, radius * 1.5, radius, wave.angle + side * 0.35, 0, Math.PI * 2);
            c.fill();
          }
        }
        c.restore();
        continue;
      }
      if (animation.kind === 'directional-charge') {
        const from = animation.from;
        const dx = target.x - from.x;
        const dy = target.y - from.y;
        const length = Math.hypot(dx, dy) || 1;
        const angle = Math.atan2(dy, dx);
        const progressScale = 0.45 + progress * 0.55;
        const arrowLength = Math.min(64, Math.max(30, length - (attacker.collisionRadius || 0))) * progressScale;
        c.save();
        c.translate(from.x + Math.cos(angle) * (attacker.collisionRadius || 0),
          from.y + Math.sin(angle) * (attacker.collisionRadius || 0));
        c.rotate(angle);
        c.globalAlpha = 0.3 + progress * 0.7;
        c.strokeStyle = animation.color || '#ff254b';
        c.fillStyle = animation.color || '#ff254b';
        c.lineWidth = 6 + progress * 4;
        c.lineCap = 'round';
        c.shadowColor = animation.color || '#ff254b';
        c.shadowBlur = 12 + progress * 16;
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(arrowLength * 0.72, 0);
        c.stroke();
        c.beginPath();
        c.moveTo(arrowLength * 0.62, -10 * progressScale);
        c.lineTo(arrowLength, 0);
        c.lineTo(arrowLength * 0.62, 10 * progressScale);
        c.closePath();
        c.fill();
        c.restore();
        continue;
      }
      if (animation.kind === 'impact-sprite') {
        const sprite = EFFECT_SPRITE_IMAGES[animation.spriteKey];
        if (sprite?.complete && sprite.naturalWidth > 0) {
          const scale = 0.7 + progress * 0.3;
          const size = animation.size * scale;
          c.save();
          c.globalAlpha = 1 - progress;
          c.drawImage(sprite, animation.x - size / 2, animation.y - size / 2, size, size);
          c.restore();
        }
        continue;
      }
      if (animation.kind === 'sprite-sequence') {
        const frames = EFFECT_SPRITE_FRAMES[animation.framesKey] || [];
        const desiredIndex = Math.min(frames.length - 1, Math.floor(progress * frames.length));
        const desiredFrame = frames[desiredIndex];
        const desiredImage = desiredFrame?.image || desiredFrame;
        if (desiredImage?.complete && desiredImage.naturalWidth > 0)
          animation.lastDrawableFrameIndex = desiredIndex;
        else if (animation.lastDrawableFrameIndex === undefined) {
          const previousReady = frames.findLastIndex((frame, index) => {
            const image = frame?.image || frame;
            return index <= desiredIndex && image?.complete && image.naturalWidth > 0;
          });
          animation.lastDrawableFrameIndex = previousReady >= 0
            ? previousReady
            : frames.findIndex((frame) => {
              const image = frame?.image || frame;
              return image?.complete && image.naturalWidth > 0;
            });
        }
        const frame = frames[animation.lastDrawableFrameIndex ?? desiredIndex];
        const image = frame?.image || frame;
        if (image?.complete && image.naturalWidth > 0) {
          const width = animation.width;
          const height = animation.height;
          const y = animation.y - (animation.fallHeight || 0) * (1 - progress);
          c.save();
          c.globalAlpha = 0.9 * (1 - progress * 0.25);
          if (frame?.image) {
            c.drawImage(image, frame.x, frame.y, frame.width, frame.height,
              animation.x - width / 2, y - height / 2, width, height);
          } else c.drawImage(image, animation.x - width / 2, y - height / 2, width, height);
          c.restore();
        }
        continue;
      }
      if (animation.kind === 'origami-projectile') {
        const dx = target.x - animation.from.x;
        const dy = target.y - animation.from.y;
        const length = Math.hypot(dx, dy) || 1;
        const x = animation.from.x + dx * progress;
        const y = animation.from.y + dy * progress - Math.sin(Math.PI * progress) * 20;
        const origami = WEAPON_IMAGES.susanOrigami;
        c.save();
        c.translate(x, y);
        c.rotate(Math.atan2(dy, dx) + Math.sin(progress * Math.PI * 2) * 0.25);
        c.globalAlpha = 1 - progress * 0.15;
        c.shadowColor = '#f1d9ff';
        c.shadowBlur = 10;
        if (origami?.complete && origami.naturalWidth > 0)
          c.drawImage(origami, -10, -10, 20, 20);
        else {
          c.fillStyle = '#f5e4ff';
          c.beginPath();
          c.moveTo(0, -9); c.lineTo(8, 0); c.lineTo(0, 9); c.lineTo(-8, 0); c.closePath(); c.fill();
        }
        c.restore();
        continue;
      }
      if (animation.kind === 'converging-hook-projectile') {
        const distance = animation.pathLength * progress;
        let segmentIndex = 1;
        while (segmentIndex < animation.pathDistances.length - 1 && animation.pathDistances[segmentIndex] < distance)
          segmentIndex += 1;
        const segmentStartDistance = animation.pathDistances[segmentIndex - 1] || 0;
        const segmentEndDistance = animation.pathDistances[segmentIndex] || segmentStartDistance;
        const segmentLength = Math.max(1e-6, segmentEndDistance - segmentStartDistance);
        const segmentProgress = Math.max(0, Math.min(1, (distance - segmentStartDistance) / segmentLength));
        const start = animation.pathPoints[segmentIndex - 1];
        const end = animation.pathPoints[segmentIndex];
        const x = start.x + (end.x - start.x) * segmentProgress;
        const y = start.y + (end.y - start.y) * segmentProgress;
        const sprite = EFFECT_SPRITE_IMAGES[animation.projectileSpriteKey];
        const trailStart = animation.projectileTrailStartDistance ?? animation.pathLength;
        if (distance > trailStart) {
          c.save();
          c.globalAlpha = 0.32;
          c.strokeStyle = animation.projectileColor || '#398dff';
          c.lineWidth = animation.projectileTrailWidth;
          c.lineCap = 'butt';
          c.shadowColor = '#398dff';
          c.shadowBlur = animation.projectileTrailWidth * 0.45;
          traceProjectileTrail(c, animation, trailStart, distance);
          c.restore();
        }
        c.save();
        c.translate(x, y);
        c.rotate(animation.projectileSpriteRotationRadians);
        c.globalAlpha = 1 - progress * 0.18;
        c.shadowColor = animation.projectileColor || '#62b8ff';
        c.shadowBlur = 10;
        if (sprite?.complete && sprite.naturalWidth > 0) {
          const bounds = getSpriteAlphaBounds(sprite);
          c.drawImage(sprite, bounds.x, bounds.y, bounds.width, bounds.height,
            -animation.projectileVisualWidth / 2, -animation.projectileVisualHeight / 2,
            animation.projectileVisualWidth, animation.projectileVisualHeight);
        } else {
          c.fillStyle = animation.projectileColor || '#62b8ff';
          c.beginPath();
          c.arc(0, 0, animation.projectileVisualHeight * 0.25, 0, Math.PI * 2);
          c.fill();
        }
        c.restore();
        continue;
      }
      if (animation.kind === 'projectile') {
        const start = animation.from;
        const dx = target.x - start.x;
        const dy = target.y - start.y;
        const distance = Math.hypot(dx, dy) || 1;
        const sourceRadius = animation.sourceRadius ?? attacker.collisionRadius ?? attacker.radius ?? 0;
        const targetRadius = target.collisionRadius || target.radius || 0;
        const normalX = -dy / distance;
        const normalY = dx / distance;
        const handSide = animation.projectileHandSide === 'right' ? 1 : animation.projectileHandSide === 'left' ? -1 : 0;
        const startX = start.x + sourceRadius * dx / distance + normalX * handSide * animation.projectileHandOffset;
        const startY = start.y + sourceRadius * dy / distance + normalY * handSide * animation.projectileHandOffset;
        const endX = target.x - targetRadius * dx / distance;
        const endY = target.y - targetRadius * dy / distance;
        const controlX = (startX + endX) / 2 + normalX * animation.projectileArcOffset;
        const controlY = (startY + endY) / 2 + normalY * animation.projectileArcOffset - 2 * (animation.projectileVerticalArc || 0);
        const pointAt = (t) => {
          const inverse = 1 - t;
          return {
            x: inverse * inverse * startX + 2 * inverse * t * controlX + t * t * endX,
            y: inverse * inverse * startY + 2 * inverse * t * controlY + t * t * endY,
          };
        };
        const projectile = pointAt(progress);
        const trailLength = 15 * Math.sqrt(attacker.size || 1);
        const trailProgress = Math.min(progress, trailLength / Math.max(1, Math.hypot(endX - startX, endY - startY)));
        const tail = pointAt(Math.max(0, progress - trailProgress));
        const color = animation.projectileColor || (animation.damageType === 'heal'
          ? '#79f2ae'
          : animation.damageType === 'magic' ? '#81aaff' : '#ffd875');
        c.save();
        c.globalAlpha = 1 - progress * 0.25;
        const arrow = animation.projectileSpriteKey ? EFFECT_SPRITE_IMAGES[animation.projectileSpriteKey] : null;
        if (arrow?.complete && arrow.naturalWidth > 0) {
          const tangentX = 2 * (1 - progress) * (controlX - startX) + 2 * progress * (endX - controlX);
          const tangentY = 2 * (1 - progress) * (controlY - startY) + 2 * progress * (endY - controlY);
          c.translate(projectile.x, projectile.y);
          c.rotate(Math.atan2(tangentY, tangentX));
          c.globalAlpha = 1 - progress * 0.15;
          if (animation.projectileFilter) c.filter = animation.projectileFilter;
          c.shadowColor = animation.projectileColor || '#ff254b';
          c.shadowBlur = animation.projectileColor ? 16 : 0;
          c.drawImage(arrow, -animation.projectileVisualWidth / 2, -animation.projectileVisualHeight / 2,
            animation.projectileVisualWidth, animation.projectileVisualHeight);
          c.restore();
          continue;
        }
        c.strokeStyle = color;
        c.lineWidth = 3 * Math.sqrt(attacker.size || 1);
        c.lineCap = 'round';
        c.shadowColor = color;
        c.shadowBlur = 12;
        c.beginPath();
        c.moveTo(tail.x, tail.y);
        c.lineTo(projectile.x, projectile.y);
        c.stroke();
        c.fillStyle = '#fff7dc';
        c.beginPath();
        c.arc(projectile.x, projectile.y, 4.5 * Math.sqrt(attacker.size || 1), 0, Math.PI * 2);
        c.fill();
        c.restore();
        continue;
      }

      if (animation.style === 'spear-thrust') {
        const impactStart = 0.18;
        if (progress < impactStart) continue;
        const impactProgress = Math.min(1, (progress - impactStart) / (1 - impactStart));
        const impactPoint = animation.impactPoint || { x: target.x, y: target.y };
        const targetRadius = collisionRadiusOf(target);
        const intensity = Math.max(0.5, animation.animationIntensity || 1);
        const sizeScale = Math.sqrt(attacker.size || 1) * Math.sqrt(intensity);
        const fade = (1 - impactProgress) ** 1.15;
        const sparkCount = 4 + Math.round(4 * intensity);
        const bloodCount = 3 + Math.round(2 * intensity);
        c.save();
        c.translate(impactPoint.x, impactPoint.y);
        c.globalAlpha = Math.min(1, fade * intensity);
        for (let shard = 0; shard < sparkCount; shard++) {
          const angle = shard * 2.399963 + (animation.facingAngle || 0) + impactProgress * 0.45;
          const spread = targetRadius * (0.18 + impactProgress * 0.72) + impactProgress * (5 + intensity * 3);
          const startX = Math.cos(angle) * spread * 0.25;
          const startY = Math.sin(angle) * spread * 0.25;
          const endX = Math.cos(angle) * spread;
          const endY = Math.sin(angle) * spread;
          const isSpark = shard % 3 !== 0;
          c.strokeStyle = isSpark ? (shard % 2 ? '#fff2a1' : '#fffdf0') : '#c8293d';
          c.lineWidth = (isSpark ? 1.6 : 1.2) * sizeScale;
          c.shadowColor = isSpark ? '#ffd65e' : '#a9162b';
          c.shadowBlur = (isSpark ? 8 : 4) * sizeScale;
          c.beginPath();
          c.moveTo(startX, startY);
          c.lineTo(endX, endY);
          c.stroke();
        }
        for (let drop = 0; drop < bloodCount; drop++) {
          const angle = drop * 2.399963 + 0.7 + (animation.facingAngle || 0);
          const travel = targetRadius * (0.2 + impactProgress * 0.62) + impactProgress * 5;
          const x = Math.cos(angle) * travel;
          const y = Math.sin(angle) * travel + impactProgress * 3;
          c.fillStyle = drop % 2 ? '#d83c4c' : '#94192b';
          c.beginPath();
          c.ellipse(x, y, (1.7 + intensity * 0.45) * sizeScale, (1.1 + intensity * 0.25) * sizeScale, angle, 0, Math.PI * 2);
          c.fill();
        }
        c.restore();
        continue;
      }

      const angle = Math.atan2(target.y - attacker.y, target.x - attacker.x);
      const visualScale = Math.sqrt(attacker.size || 1);
      const color = attacker.team === 0 ? '#b9fbff' : '#ffe0e4';
      const fade = Math.sin(Math.PI * progress);
      c.save();
      c.globalAlpha = Math.max(0, fade);
      c.translate(attacker.x, attacker.y);
      c.rotate(angle);
      c.scale(visualScale, visualScale);
      c.strokeStyle = color;
      c.fillStyle = color;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      c.shadowColor = attacker.team === 0 ? '#55e1dd' : '#ff6978';
      c.shadowBlur = 10;
      if (animation.style === 'spin') {
        c.lineWidth = 3;
        for (let ring = 0; ring < 3; ring++) {
          c.beginPath();
          c.arc(0, 0, 18 + ring * 8, -Math.PI * 0.8 + progress * Math.PI * 1.8,
            -Math.PI * 0.45 + progress * Math.PI * 1.8);
          c.stroke();
        }
      } else if (animation.style === 'swing' || animation.style === 'hook' || animation.style === 'weapon-swing') {
        c.lineWidth = animation.style === 'swing' ? 5 : animation.style === 'weapon-swing' ? 6 : 7;
        const radius = animation.style === 'swing' ? 27 : animation.style === 'weapon-swing' ? 34 : 20;
        const startAngle = animation.style === 'swing' ? -1.65 : animation.style === 'weapon-swing' ? -1.25 : 1.45;
        const sweep = (animation.style === 'swing' ? 2.5 : animation.style === 'weapon-swing' ? 2.6 : -2.15) * progress;
        c.beginPath();
        c.arc(9, 0, radius, startAngle, startAngle + sweep, sweep < 0);
        c.stroke();
      } else {
        const reach = animation.style === 'stab' ? 50 : animation.style === 'shove' ? 38 : 34;
        const end = 12 + reach * progress;
        c.lineWidth = animation.style === 'shove' ? 10 : animation.style === 'punch' ? 8 : 4;
        c.beginPath();
        c.moveTo(8, animation.style === 'hook' ? 4 : 0);
        c.lineTo(end, animation.style === 'hook' ? 4 : 0);
        c.stroke();
        c.beginPath();
        c.arc(end, 0, (animation.style === 'shove' ? 8 : 5), 0, Math.PI * 2);
        c.fill();
        if (animation.style === 'stab') {
          c.beginPath();
          c.moveTo(end + 8, 0);
          c.lineTo(end - 1, -5);
          c.lineTo(end - 1, 5);
          c.closePath();
          c.fill();
        }
      }
      c.restore();
    }
  }
  drawDamageNumbers(game) {
    const c = this.ctx;
    const now = Date.now();
    const lifetime = GAME_PARAMS.floatingNumbers.durationSeconds * 1000;
    game.damageNumbers = game.damageNumbers.filter((number) => now - number.createdAt < lifetime);
    for (const number of game.damageNumbers) {
      const progress = Math.max(0, Math.min(1, (now - number.createdAt) / lifetime));
      const healing = number.kind === 'healing';
      const energyGain = number.kind === 'energy-gain';
      const energyLoss = number.kind === 'energy-loss';
      const energyConsumption = number.kind === 'energy-consumption';
      const energyNumber = energyGain || energyLoss || energyConsumption;
      const height = energyGain
        ? -55 * (1 - Math.exp(-7 * progress)) + 8 * Math.exp(-10 * progress) * Math.sin(progress * 16)
        : energyLoss
          ? -92 * progress + 92 * progress * progress
          : healing || energyConsumption
            ? -58 * progress
            : -132 * progress + 132 * progress * progress;
      const horizontal = healing || energyConsumption || energyGain
        ? 0
        : number.direction * 28 * progress;
      const alpha = progress < 0.72 ? 1 : Math.max(0, (1 - progress) / 0.28);
      const vivid = energyGain
        ? [65, 224, 255]
        : energyConsumption
          ? [159, 239, 255]
        : energyLoss
          ? [104, 169, 236]
        : healing
        ? [80, 255, 130]
        : number.damageType === 'true' ? [255, 205, 72]
        : number.damageType === 'magic' ? [77, 157, 255] : number.damageType === 'mixed' ? [197, 178, 255] : [255, 74, 72];
      const dull = [142, 148, 158];
      const intensity = healing || energyNumber ? 1 : Math.max(0, Math.min(1, number.intensity));
      const rgb = vivid.map((channel, index) => Math.round(dull[index] + (channel - dull[index]) * intensity));
      c.save();
      const arenaScale = arenaTransformScale(this.canvas.width, this.canvas.height);
      c.translate(number.x, number.y);
      c.scale(1 / arenaScale.x, 1 / arenaScale.y);
      c.globalAlpha = alpha;
      const gainPop = energyGain ? Math.exp(-10 * progress) * Math.sin(progress * 16) : 0;
      c.translate(horizontal, height);
      c.scale(1 + gainPop * 0.18, 1 + gainPop * 0.18);
      c.shadowColor = energyNumber ? `rgb(${rgb.join(',')})` : 'transparent';
      c.shadowBlur = energyNumber ? 10 : 0;
      c.font = '900 17px Segoe UI, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.lineWidth = 3;
      c.strokeStyle = '#11151dcc';
      const amount = Number.isInteger(number.amount) ? String(number.amount) : number.amount.toFixed(1);
      const sign = healing || energyGain ? '+' : energyLoss || energyConsumption ? '−' : '';
      const text = `${sign}${amount}`;
      const textX = !healing && !energyNumber && number.shield ? 7 : 0;
      const textY = 0;
      c.strokeText(text, textX, textY);
      c.fillStyle = `rgb(${rgb.join(',')})`;
      c.fillText(text, textX, textY);
      if (!healing && !energyNumber && number.shield) {
        const shieldX = textX - c.measureText(text).width / 2 - 9;
        c.fillStyle = '#bdeaff';
        c.strokeStyle = '#152333';
        c.lineWidth = 1.5;
        c.beginPath();
        c.moveTo(shieldX - 5, textY - 7);
        c.lineTo(shieldX + 5, textY - 7);
        c.lineTo(shieldX + 4, textY + 1);
        c.lineTo(shieldX, textY + 6);
        c.lineTo(shieldX - 4, textY + 1);
        c.closePath();
        c.fill();
        c.stroke();
      }
      c.restore();
    }
  }
}
