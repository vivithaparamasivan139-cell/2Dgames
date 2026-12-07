(function (global) {
  'use strict';

  const ARENA_PAD = 42;

  function normalizeAngle(deg) {
    let a = deg % 360;
    if (a < 0) a += 360;
    return a;
  }

  function angleDiff(a, b) {
    let d = normalizeAngle(a) - normalizeAngle(b);
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    return d;
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function circleRectCollide(cx, cy, cr, rect) {
    const closestX = clamp(cx, rect.x, rect.x + rect.w);
    const closestY = clamp(cy, rect.y, rect.y + rect.h);
    const dx = cx - closestX;
    const dy = cy - closestY;
    return dx * dx + dy * dy < cr * cr;
  }

  function resolveCircleRect(entity, rect) {
    const closestX = clamp(entity.x, rect.x, rect.x + rect.w);
    const closestY = clamp(entity.y, rect.y, rect.y + rect.h);
    let dx = entity.x - closestX;
    let dy = entity.y - closestY;
    const distSq = dx * dx + dy * dy;
    if (distSq >= entity.radius * entity.radius) return;

    const dist = Math.sqrt(distSq);
    if (dist > 0.0001) {
      const overlap = entity.radius - dist;
      entity.x += (dx / dist) * overlap;
      entity.y += (dy / dist) * overlap;
    } else {
      // Center is inside rect: push out along nearest edge
      const leftPen = entity.x - rect.x;
      const rightPen = rect.x + rect.w - entity.x;
      const topPen = entity.y - rect.y;
      const bottomPen = rect.y + rect.h - entity.y;
      const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);
      if (minPen === leftPen) entity.x = rect.x - entity.radius;
      else if (minPen === rightPen) entity.x = rect.x + rect.w + entity.radius;
      else if (minPen === topPen) entity.y = rect.y - entity.radius;
      else entity.y = rect.y + rect.h + entity.radius;
    }
  }

  class Player {
    constructor(x, y, maxHp) {
      this.x = x;
      this.y = y;
      this.radius = 16;
      this.speed = 215;
      this.vx = 0;
      this.vy = 0;
      this.facing = 0;
      this.walkCycle = 0;
      this.maxHp = maxHp || 4;
      this.hp = this.maxHp;
      this.invulnTimer = 0;
      this.spinningAnim = 0;
    }

    update(dt, inputVec, tideCurrent, obstacles, worldW, worldH) {
      if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
      if (this.spinningAnim > 0) this.spinningAnim = Math.max(0, this.spinningAnim - dt);

      const moveVx = inputVec.x * this.speed;
      const moveVy = inputVec.y * this.speed;

      this.vx = moveVx + tideCurrent.x;
      this.vy = moveVy + tideCurrent.y;

      this.x += this.vx * dt;
      this.y += this.vy * dt;

      if (Math.hypot(inputVec.x, inputVec.y) > 0.12) {
        this.facing = Math.atan2(inputVec.y, inputVec.x);
        this.walkCycle += dt * 11;
      }

      this.x = clamp(this.x, ARENA_PAD, worldW - ARENA_PAD);
      this.y = clamp(this.y, ARENA_PAD, worldH - ARENA_PAD);

      for (let i = 0; i < obstacles.length; i++) {
        resolveCircleRect(this, obstacles[i]);
      }
    }

    damage(amount) {
      if (this.invulnTimer > 0) return false;
      this.hp = Math.max(0, this.hp - amount);
      this.invulnTimer = 1.35;
      return true;
    }

    heal(amount) {
      const before = this.hp;
      this.hp = Math.min(this.maxHp, this.hp + amount);
      return this.hp > before;
    }
  }

  class Planisphere {
    constructor(cfg) {
      this.id = cfg.id;
      this.name = cfg.name;
      this.flora = cfg.flora;
      this.x = cfg.x;
      this.y = cfg.y;
      this.radius = cfg.radius || 52;
      this.tideLock = cfg.tideLock || 'any'; // 'any' | 'flood' | 'ebb'
      this.gearLink = cfg.gearLink || null;
      this.constellation = cfg.constellation || [];
      this.rings = cfg.rings.map((r, idx) => ({
        index: idx,
        angle: normalizeAngle(r.startAngle),
        targetAngle: normalizeAngle(r.targetAngle),
        speed: r.speed || 115,
        aligned: false
      }));
      this.activeRingIndex = 0;
      this.locked = false;
      this.lockPulse = 0;
      this.hazeTimer = 0;
      this.beamFired = false;
    }

    get interactRadius() {
      return this.radius + 46;
    }

    canLockInTide(tideState) {
      if (this.tideLock === 'any') return true;
      return tideState === this.tideLock;
    }

    switchActiveRing() {
      if (this.rings.length <= 1) return false;
      this.activeRingIndex = (this.activeRingIndex + 1) % this.rings.length;
      return true;
    }

    evaluateAlignment(snapAssist, tideState) {
      const tol = snapAssist ? 13 : 9;
      let allAligned = true;
      let newlyAlignedRing = false;

      for (let i = 0; i < this.rings.length; i++) {
        const ring = this.rings[i];
        const diff = Math.abs(angleDiff(ring.angle, ring.targetAngle));
        const wasAligned = ring.aligned;
        ring.aligned = diff <= tol;
        if (ring.aligned && snapAssist && diff < 7) {
          ring.angle = ring.targetAngle;
        }
        if (ring.aligned && !wasAligned) {
          newlyAlignedRing = true;
        }
        if (!ring.aligned) allAligned = false;
      }

      const wasLocked = this.locked;
      if (allAligned && this.canLockInTide(tideState)) {
        this.locked = true;
        for (let i = 0; i < this.rings.length; i++) {
          this.rings[i].angle = this.rings[i].targetAngle;
        }
      } else if (!this.locked) {
        this.locked = false;
      }

      const newlyLocked = this.locked && !wasLocked;
      if (newlyLocked) this.lockPulse = 1.0;

      return { newlyAlignedRing, newlyLocked };
    }

    rotateActiveRing(dir, dt, allPlanispheres, snapAssist, tideState) {
      if (this.locked || dir === 0) return { rotated: false, newlyAlignedRing: false, newlyLocked: false };

      const ring = this.rings[this.activeRingIndex];
      const hazeFactor = this.hazeTimer > 0 ? 0.55 : 1.0;
      const deltaDeg = dir * ring.speed * hazeFactor * dt;
      ring.angle = normalizeAngle(ring.angle + deltaDeg);

      // Propagate spin-driven gear coupling if configured on ring 0
      if (this.gearLink && this.activeRingIndex === 0 && allPlanispheres) {
        const linked = allPlanispheres.find((p) => p.id === this.gearLink.targetId);
        if (linked && !linked.locked) {
          const targetRing = linked.rings[this.gearLink.targetRing || 0];
          if (targetRing) {
            targetRing.angle = normalizeAngle(targetRing.angle + deltaDeg * this.gearLink.ratio);
            linked.evaluateAlignment(snapAssist, tideState);
          }
        }
      }

      const res = this.evaluateAlignment(snapAssist, tideState);
      return {
        rotated: true,
        newlyAlignedRing: res.newlyAlignedRing,
        newlyLocked: res.newlyLocked
      };
    }

    update(dt, tideState, snapAssist) {
      if (this.lockPulse > 0) this.lockPulse = Math.max(0, this.lockPulse - dt * 1.4);
      if (this.hazeTimer > 0) this.hazeTimer = Math.max(0, this.hazeTimer - dt);
      if (!this.locked) {
        this.evaluateAlignment(snapAssist, tideState);
      }
    }
  }

  class SporeDrift {
    constructor(cfg) {
      this.type = cfg.type; // 'patrol' | 'tideRider' | 'vent' | 'hunter' | 'orbit' | 'bolt'
      this.x = cfg.x;
      this.y = cfg.y;
      this.radius = cfg.radius || 19;
      this.vx = cfg.vx || 0;
      this.vy = cfg.vy || 0;
      this.minX = cfg.minX ?? 45;
      this.maxX = cfg.maxX ?? 915;
      this.minY = cfg.minY ?? 45;
      this.maxY = cfg.maxY ?? 555;
      this.baseSpeed = cfg.baseSpeed || 100;
      this.axis = cfg.axis || 'x';
      this.min = cfg.min ?? 100;
      this.max = cfg.max ?? 860;
      this.interval = cfg.interval || 4.0;
      this.phase = cfg.phase || 0;
      this.maxRadius = cfg.maxRadius || 85;
      this.currentRadius = this.radius;
      this.speed = cfg.speed || 70;
      this.aggroRange = cfg.aggroRange || 240;
      this.cx = cfg.cx || cfg.x;
      this.cy = cfg.cy || cfg.y;
      this.orbitRadius = cfg.orbitRadius || 80;
      this.angle = cfg.angle || 0;
      this.angularSpeed = cfg.angularSpeed || 1.4;
      this.life = cfg.life ?? Infinity;
      this.pulse = Math.random() * Math.PI * 2;
      this.activeHazard = true;
    }

    update(dt, tideFactor, player, obstacles) {
      this.pulse += dt * 4.2;

      if (this.type === 'patrol') {
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        if (this.x < this.minX) { this.x = this.minX; this.vx = Math.abs(this.vx); }
        if (this.x > this.maxX) { this.x = this.maxX; this.vx = -Math.abs(this.vx); }
        if (this.y < this.minY) { this.y = this.minY; this.vy = Math.abs(this.vy); }
        if (this.y > this.maxY) { this.y = this.maxY; this.vy = -Math.abs(this.vy); }
      } else if (this.type === 'tideRider') {
        // Reverses smoothly with tideFactor (-1..+1)
        const velocity = this.baseSpeed * tideFactor;
        if (this.axis === 'x') {
          this.x += velocity * dt;
          if (this.x < this.min) this.x = this.max;
          if (this.x > this.max) this.x = this.min;
        } else {
          this.y += velocity * dt;
          if (this.y < this.min) this.y = this.max;
          if (this.y > this.max) this.y = this.min;
        }
      } else if (this.type === 'vent') {
        this.phase = (this.phase + dt) % this.interval;
        const ratio = this.phase / this.interval;
        if (ratio < 0.45) {
          // Dormant warning swell
          this.currentRadius = this.radius * (0.85 + 0.2 * Math.sin(this.pulse * 2));
          this.activeHazard = false;
        } else if (ratio < 0.78) {
          const erupt = (ratio - 0.45) / 0.33;
          this.currentRadius = this.radius + (this.maxRadius - this.radius) * Math.sin(erupt * Math.PI);
          this.activeHazard = true;
        } else {
          this.currentRadius = this.radius;
          this.activeHazard = false;
        }
      } else if (this.type === 'hunter') {
        const dx = player.x - this.x;
        const dy = player.y - this.y;
        const dist = Math.hypot(dx, dy);
        if (dist < this.aggroRange && dist > 1) {
          this.x += (dx / dist) * this.speed * dt;
          this.y += (dy / dist) * this.speed * dt;
        } else {
          // Gentle figure-eight idle drift
          this.x += Math.cos(this.pulse * 0.4) * 28 * dt;
          this.y += Math.sin(this.pulse * 0.6) * 28 * dt;
        }
        this.x = clamp(this.x, ARENA_PAD, 960 - ARENA_PAD);
        this.y = clamp(this.y, ARENA_PAD, 600 - ARENA_PAD);
        if (obstacles) {
          for (let i = 0; i < obstacles.length; i++) {
            resolveCircleRect(this, obstacles[i]);
          }
        }
      } else if (this.type === 'orbit') {
        this.angle += this.angularSpeed * dt;
        this.x = this.cx + Math.cos(this.angle) * this.orbitRadius;
        this.y = this.cy + Math.sin(this.angle) * this.orbitRadius;
      } else if (this.type === 'bolt') {
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.life -= dt;
      }
    }

    hitsCircle(cx, cy, cr) {
      if (!this.activeHazard) return false;
      const r = this.type === 'vent' ? this.currentRadius : this.radius;
      const dx = this.x - cx;
      const dy = this.y - cy;
      const sum = r + cr - 4;
      return dx * dx + dy * dy <= sum * sum;
    }
  }

  class BossMycelialApex {
    constructor(cfg) {
      this.name = cfg.name;
      this.x = cfg.x;
      this.y = cfg.y;
      this.radius = cfg.radius || 44;
      this.maxShields = cfg.shields || 4;
      this.shields = this.maxShields;
      this.volleyTimer = 1.8;
      this.volleyInterval = cfg.volleyInterval || 3.4;
      this.aimTimer = 2.6;
      this.aimInterval = cfg.aimInterval || 4.6;
      this.pulse = 0;
      this.hurtFlash = 0;
      this.defeated = false;
    }

    update(dt, player, spawnBoltFn) {
      if (this.defeated) return;
      this.pulse += dt * 3;
      if (this.hurtFlash > 0) this.hurtFlash = Math.max(0, this.hurtFlash - dt * 2);

      // Faster attack cadence as shields break
      const rage = 1 + (this.maxShields - this.shields) * 0.14;

      this.volleyTimer -= dt * rage;
      if (this.volleyTimer <= 0) {
        this.volleyTimer = this.volleyInterval;
        const count = 6 + (this.maxShields - this.shields);
        const offset = this.pulse * 0.5;
        for (let i = 0; i < count; i++) {
          const a = offset + (i / count) * Math.PI * 2;
          spawnBoltFn({
            type: 'bolt',
            x: this.x + Math.cos(a) * (this.radius + 6),
            y: this.y + Math.sin(a) * (this.radius + 6),
            vx: Math.cos(a) * 120,
            vy: Math.sin(a) * 120,
            radius: 11,
            life: 4.5
          });
        }
      }

      this.aimTimer -= dt * rage;
      if (this.aimTimer <= 0) {
        this.aimTimer = this.aimInterval;
        const angleToPlayer = Math.atan2(player.y - this.y, player.x - this.x);
        [-0.18, 0, 0.18].forEach((spread) => {
          const a = angleToPlayer + spread;
          spawnBoltFn({
            type: 'bolt',
            x: this.x + Math.cos(a) * (this.radius + 8),
            y: this.y + Math.sin(a) * (this.radius + 8),
            vx: Math.cos(a) * 165,
            vy: Math.sin(a) * 165,
            radius: 12,
            life: 4.0
          });
        });
      }
    }

    shatterShield() {
      if (this.defeated) return false;
      this.shields = Math.max(0, this.shields - 1);
      this.hurtFlash = 1.0;
      if (this.shields === 0) {
        this.defeated = true;
      }
      return true;
    }
  }

  class Collectible {
    constructor(cfg) {
      this.type = cfg.type; // 'specimen' | 'dewdrop'
      this.x = cfg.x;
      this.y = cfg.y;
      this.name = cfg.name || 'Starlight Dewdrop';
      this.radius = cfg.type === 'specimen' ? 15 : 12;
      this.collected = false;
      this.bob = Math.random() * Math.PI * 2;
    }

    update(dt) {
      this.bob += dt * 3.2;
    }
  }

  class SkyPortal {
    constructor(cfg) {
      this.x = cfg.x;
      this.y = cfg.y;
      this.radius = cfg.radius || 34;
      this.open = false;
      this.openAnim = 0;
      this.shockwave = 0;
      this.spin = 0;
    }

    update(dt) {
      this.spin += dt * (this.open ? 2.4 : 0.6);
      if (this.open && this.openAnim < 1) {
        this.openAnim = Math.min(1, this.openAnim + dt * 1.8);
      }
      if (this.open && this.shockwave < 1) {
        this.shockwave = Math.min(1, this.shockwave + dt * 1.4);
      }
    }
  }

  class ParticleSystem {
    constructor() {
      this.items = [];
    }

    burst(x, y, color, count, speed) {
      const n = count || 14;
      const spd = speed || 110;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = (0.3 + Math.random() * 0.7) * spd;
        this.items.push({
          x,
          y,
          vx: Math.cos(a) * s,
          vy: Math.sin(a) * s,
          life: 0.45 + Math.random() * 0.45,
          maxLife: 0.9,
          size: 2.5 + Math.random() * 3.5,
          color
        });
      }
    }

    update(dt) {
      for (let i = this.items.length - 1; i >= 0; i--) {
        const p = this.items[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.94;
        p.vy *= 0.94;
        p.life -= dt;
        if (p.life <= 0) {
          this.items.splice(i, 1);
        }
      }
    }
  }

  global.HerbariumGame = global.HerbariumGame || {};
  global.HerbariumGame.Entities = {
    Player,
    Planisphere,
    SporeDrift,
    BossMycelialApex,
    Collectible,
    SkyPortal,
    ParticleSystem,
    MathUtil: { normalizeAngle, angleDiff, clamp, circleRectCollide }
  };
})(typeof window !== 'undefined' ? window : globalThis);

