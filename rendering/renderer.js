import { UNIT_ICON_IMAGES } from '../data/unit_icons.js';
import { NEUTRAL_DRAGON_STATS } from '../data/stats/neutral_dragon.js';
import { RADIUS_PER_SIZE } from '../units/stats.js';
import { applyArenaTransform, arenaTransformScale } from './arena_coordinates.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.arenaBackground = new Image();
    this.arenaBackground.src = new URL('../data/game-icons/rec_legends_arena_1512x560_bridge_aligned.png', import.meta.url).href;
    this.centralLakeImage = new Image();
    this.centralLakeImage.src = new URL('../data/game-icons/central-vortex.png', import.meta.url).href;
    this.dragonIslandImage = new Image();
    this.dragonIslandImage.src = new URL('../data/game-icons/dragon-island.png', import.meta.url).href;
    this.elementalDragonImages = Object.fromEntries(
      NEUTRAL_DRAGON_STATS.variants.map((variant) => {
        const image = new Image();
        image.src = new URL(`../data/game-icons/${variant.spriteFile}`, import.meta.url).href;
        return [variant.id, image];
      }),
    );
  }
  draw(game, hover, selectedMode, selectedCard = null) {
    const c = this.ctx,
      w = this.canvas.width,
      h = this.canvas.height;
    c.clearRect(0, 0, w, h);
    if (this.arenaBackground.complete && this.arenaBackground.naturalWidth > 0) {
      // Contain the full illustration without cropping its decorative border.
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
      const inhibitionRange = structure.radius + structure.range * structure.inhibitionRangeMultiplier;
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
        const label = visual.label ? `${visual.label} · ` : '';
        c.fillStyle = visual.textColor || '#eafaff';
        c.font = 'bold 12px Segoe UI';
        c.textAlign = 'center';
        c.fillText(`${label}${zone.remainingTurns} TURNS`, zone.x, zone.y - zone.radius - 7);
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
      c.fillStyle = '#eafaff';
      c.font = 'bold 12px Segoe UI';
      c.textAlign = 'center';
      c.fillText(`⚡ ${zone.remainingTurns}`, zone.x, zone.y - zone.radius - 6);
      c.restore();
    }
    c.restore();
  }
  drawTower(t) {
    if (t.hp <= 0) return;
    const c = this.ctx;
    c.save();
    c.translate(t.x, t.y);
    const arenaScale = arenaTransformScale(this.canvas.width, this.canvas.height);
    c.scale(1 / arenaScale.x, 1 / arenaScale.y);
    const color = t.team === 0 ? '#55e1dd' : '#ff6978';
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
    const gap = 4 * Math.sqrt(t.size || 3);
    const barHeight = 5 * Math.sqrt(t.size || 3);
    const barWidth = radius * 1.6;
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
  drawTroop(t) {
    if (t.burrowed) return;
    const c = this.ctx;
    c.save();
    const airborne = t.effects.some((effect) => effect.type === 'airborne');
    c.translate(t.x, t.y - (airborne ? 25 * t.size : 0));
    const arenaScale = arenaTransformScale(this.canvas.width, this.canvas.height);
    c.scale(1 / arenaScale.x, 1 / arenaScale.y);
    c.scale(t.size, t.size);
    const color = t.team === 0 ? '#55e1dd' : '#ff6978';
    if (t.stats.movementType === 'air' || airborne) {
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
    }
    c.fillStyle = color;
    c.shadowColor = color;
    c.shadowBlur = t === window.activeTroop ? 10 : (t.isMoving && t.isMoving() ? 8 : 3.5);
    c.beginPath();
    if (t.stats.isBuilding) c.rect(-RADIUS_PER_SIZE, -RADIUS_PER_SIZE, RADIUS_PER_SIZE * 2, RADIUS_PER_SIZE * 2);
    else c.arc(0, 0, RADIUS_PER_SIZE, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#171b24';
    c.beginPath();
    if (t.stats.isBuilding) c.rect(-RADIUS_PER_SIZE * 0.946, -RADIUS_PER_SIZE * 0.946, RADIUS_PER_SIZE * 1.892, RADIUS_PER_SIZE * 1.892);
    else c.arc(0, 0, RADIUS_PER_SIZE * 0.946, 0, Math.PI * 2);
    c.fill();
    const icon = UNIT_ICON_IMAGES[t.stats.id];
    if (icon?.complete && icon.naturalWidth > 0) {
      c.save();
      c.beginPath();
      if (t.stats.isBuilding) c.rect(-RADIUS_PER_SIZE * 0.946, -RADIUS_PER_SIZE * 0.946, RADIUS_PER_SIZE * 1.892, RADIUS_PER_SIZE * 1.892);
      else c.arc(0, 0, RADIUS_PER_SIZE * 0.946, 0, Math.PI * 2);
      c.clip();
      c.drawImage(icon, -RADIUS_PER_SIZE * 0.96, -RADIUS_PER_SIZE * 0.96, RADIUS_PER_SIZE * 1.92, RADIUS_PER_SIZE * 1.92);
      c.restore();
      c.strokeStyle = color;
      c.lineWidth = 0.55;
      c.beginPath();
      if (t.stats.isBuilding) c.rect(-RADIUS_PER_SIZE * 0.946, -RADIUS_PER_SIZE * 0.946, RADIUS_PER_SIZE * 1.892, RADIUS_PER_SIZE * 1.892);
      else c.arc(0, 0, RADIUS_PER_SIZE * 0.946, 0, Math.PI * 2);
      c.stroke();
    } else {
      c.fillStyle = color;
      c.font = '900 16px Segoe UI';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(t.stats.icon || t.stats.name?.[0] || '?', 0, 0);
    }
    if (!t.stats.isBuilding) {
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
    const barWidth = t.stats.isBuilding ? 52 : 44;
    const bodyRadius = RADIUS_PER_SIZE;
    const barHeight = 5;
    const gap = 4 * Math.sqrt(t.size);
    const barY = -bodyRadius - gap / t.size - barHeight;
    this.drawHealthBar(t, -barWidth / 2, barY, barWidth, barHeight, color);
    c.restore();
  }
  drawHealthBar(target, x, y, width, height, color) {
    const c = this.ctx;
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
      const aspect = image.naturalWidth / image.naturalHeight;
      const spriteScale = 1.7;
      const imageWidth = aspect >= 1 ? radius * 2 * spriteScale : radius * 2 * spriteScale * aspect;
      const imageHeight = aspect >= 1 ? radius * 2 * spriteScale / aspect : radius * 2 * spriteScale;
      c.drawImage(image, -imageWidth / 2, -imageHeight / 2, imageWidth, imageHeight);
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
      const x = team === 0 ? -61 : 11;
      const y = -radius - 25;
      const width = 50;
      c.fillStyle = '#10141be8';
      c.fillRect(x - 2, y - 11, width + 4, 22);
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
  drawAttackAnimations(game) {
    const c = this.ctx;
    for (const animation of game.board.attackAnimations) {
      const progress = Math.max(0, Math.min(1, animation.elapsed / animation.duration));
      const attacker = animation.attacker;
      const target = animation.target;
      if (animation.kind === 'projectile') {
        const start = animation.from;
        const dx = target.x - start.x;
        const dy = target.y - start.y;
        const distance = Math.hypot(dx, dy) || 1;
        const sourceRadius = attacker.collisionRadius || attacker.radius || 0;
        const targetRadius = target.collisionRadius || target.radius || 0;
        const startX = start.x + sourceRadius * dx / distance;
        const startY = start.y + sourceRadius * dy / distance;
        const endX = target.x - targetRadius * dx / distance;
        const endY = target.y - targetRadius * dy / distance;
        const x = startX + (endX - startX) * progress;
        const y = startY + (endY - startY) * progress;
        const color = animation.damageType === 'heal'
          ? '#79f2ae'
          : animation.damageType === 'magic' ? '#81aaff' : '#ffd875';
        const tail = 15 * Math.sqrt(attacker.size || 1);
        c.save();
        c.globalAlpha = 1 - progress * 0.25;
        c.strokeStyle = color;
        c.lineWidth = 3 * Math.sqrt(attacker.size || 1);
        c.lineCap = 'round';
        c.shadowColor = color;
        c.shadowBlur = 12;
        c.beginPath();
        c.moveTo(x - dx / distance * tail, y - dy / distance * tail);
        c.lineTo(x, y);
        c.stroke();
        c.fillStyle = '#fff7dc';
        c.beginPath();
        c.arc(x, y, 4.5 * Math.sqrt(attacker.size || 1), 0, Math.PI * 2);
        c.fill();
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
      if (animation.style === 'swing' || animation.style === 'hook') {
        c.lineWidth = animation.style === 'swing' ? 5 : 7;
        const radius = animation.style === 'swing' ? 27 : 20;
        const startAngle = animation.style === 'swing' ? -1.65 : 1.45;
        const sweep = (animation.style === 'swing' ? 2.5 : -2.15) * progress;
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
    game.damageNumbers = game.damageNumbers.filter((number) => now - number.createdAt < 1800);
    for (const number of game.damageNumbers) {
      const progress = Math.max(0, Math.min(1, (now - number.createdAt) / 1800));
      const healing = number.kind === 'healing';
      const height = healing ? -58 * progress : -132 * progress + 132 * progress * progress;
      const horizontal = healing ? 0 : number.direction * 28 * progress;
      const alpha = progress < 0.72 ? 1 : Math.max(0, (1 - progress) / 0.28);
      const vivid = healing
        ? [80, 255, 130]
        : number.damageType === 'magic' ? [77, 157, 255] : number.damageType === 'mixed' ? [197, 178, 255] : [255, 74, 72];
      const dull = [142, 148, 158];
      const intensity = healing ? 1 : Math.max(0, Math.min(1, number.intensity));
      const rgb = vivid.map((channel, index) => Math.round(dull[index] + (channel - dull[index]) * intensity));
      c.save();
      const arenaScale = arenaTransformScale(this.canvas.width, this.canvas.height);
      c.translate(number.x, number.y);
      c.scale(1 / arenaScale.x, 1 / arenaScale.y);
      c.globalAlpha = alpha;
      c.font = '900 17px Segoe UI, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.lineWidth = 3;
      c.strokeStyle = '#11151dcc';
      const text = `${healing ? '+' : ''}${number.amount}`;
      const textX = horizontal + (!healing && number.shield ? 7 : 0);
      const textY = height;
      c.strokeText(text, textX, textY);
      c.fillStyle = `rgb(${rgb.join(',')})`;
      c.fillText(text, textX, textY);
      if (!healing && number.shield) {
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
