(function (global) {
  'use strict';

  class ConservatoryRenderer {
    constructor(canvas, worldW, worldH) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.worldW = worldW;
      this.worldH = worldH;
      this.dpr = 1;
      this.scale = 1;
      this.offsetX = 0;
      this.offsetY = 0;

      this.bgCache = document.createElement('canvas');
      this.bgCache.width = worldW;
      this.bgCache.height = worldH;
      this.cachedLevelId = null;
      this.reducedMotion = false;

      this.ambientStars = Array.from({ length: 45 }, () => ({
        x: Math.random() * worldW,
        y: Math.random() * worldH,
        r: 0.7 + Math.random() * 1.6,
        phase: Math.random() * Math.PI * 2
      }));
    }

    resize() {
      const rect = this.canvas.parentElement.getBoundingClientRect();
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssW = Math.max(320, rect.width);
      const cssH = Math.max(240, rect.height);

      this.canvas.width = Math.floor(cssW * this.dpr);
      this.canvas.height = Math.floor(cssH * this.dpr);

      const scaleX = cssW / this.worldW;
      const scaleY = cssH / this.worldH;
      this.scale = Math.min(scaleX, scaleY);
      this.offsetX = (cssW - this.worldW * this.scale) * 0.5;
      this.offsetY = (cssH - this.worldH * this.scale) * 0.5;
    }

    screenToWorld(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const sx = clientX - rect.left;
      const sy = clientY - rect.top;
      return {
        x: (sx - this.offsetX) / this.scale,
        y: (sy - this.offsetY) / this.scale
      };
    }

    buildBackgroundCache(level) {
      if (this.cachedLevelId === level.id) return;
      this.cachedLevelId = level.id;
      const ctx = this.bgCache.getContext('2d');
      const w = this.worldW;
      const h = this.worldH;

      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, level.theme.bgTop);
      grad.addColorStop(1, level.theme.bgBottom);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Glasshouse conservatory dome ribs & panes
      ctx.save();
      ctx.strokeStyle = level.theme.ribColor;
      ctx.lineWidth = 1.5;
      for (let x = 80; x < w; x += 80) {
        ctx.beginPath();
        ctx.moveTo(x, 28);
        ctx.lineTo(x, h - 28);
        ctx.stroke();
      }
      for (let y = 75; y < h; y += 75) {
        ctx.beginPath();
        ctx.moveTo(28, y);
        ctx.lineTo(w - 28, y);
        ctx.stroke();
      }

      // Radial conservatory glass dome arches
      ctx.strokeStyle = level.theme.glassTint;
      ctx.lineWidth = 2;
      [140, 250, 360].forEach((rad) => {
        ctx.beginPath();
        ctx.ellipse(w * 0.5, h * 0.5, rad * 1.25, rad * 0.78, 0, 0, Math.PI * 2);
        ctx.stroke();
      });

      // Outer brass conservatory border
      ctx.strokeStyle = 'rgba(201, 164, 92, 0.55)';
      ctx.lineWidth = 6;
      ctx.strokeRect(24, 24, w - 48, h - 48);
      ctx.strokeStyle = 'rgba(79, 212, 164, 0.2)';
      ctx.lineWidth = 2;
      ctx.strokeRect(32, 32, w - 64, h - 64);

      // Corner brass rivets on conservatory frame
      ctx.fillStyle = 'rgba(229, 193, 114, 0.72)';
      [
        [28, 28],
        [w - 28, 28],
        [28, h - 28],
        [w - 28, h - 28]
      ].forEach(([rx, ry]) => {
        ctx.beginPath();
        ctx.arc(rx, ry, 4.5, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    render(state) {
      const ctx = this.ctx;
      const cssW = this.canvas.width / this.dpr;
      const cssH = this.canvas.height / this.dpr;

      ctx.save();
      ctx.scale(this.dpr, this.dpr);

      // Deep ambient backdrop around conservatory frame
      ctx.fillStyle = '#050d0e';
      ctx.fillRect(0, 0, cssW, cssH);

      ctx.translate(this.offsetX, this.offsetY);
      ctx.scale(this.scale, this.scale);

      if (!state || !state.level) {
        this.renderMenuBackdrop(ctx, performance.now() * 0.001);
        ctx.restore();
        return;
      }

      const level = state.level;
      this.buildBackgroundCache(level);
      ctx.drawImage(this.bgCache, 0, 0);

      // Subtle twinkling stars through glass roof
      for (let i = 0; i < this.ambientStars.length; i++) {
        const s = this.ambientStars[i];
        const alpha = this.reducedMotion ? 0.35 : 0.25 + 0.35 * Math.sin(state.time * 1.8 + s.phase);
        ctx.fillStyle = `rgba(245, 229, 178, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      this.renderTideChannels(ctx, level, state);
      this.renderGearLinks(ctx, state.planispheres, state.time);
      this.renderConstellationBeams(ctx, state);
      this.renderObstacles(ctx, level.obstacles, state.time);
      this.renderPortal(ctx, state.portal, state.boss, state.time);
      this.renderPlanispheres(ctx, state);
      this.renderCollectibles(ctx, state.collectibles, state.time);
      this.renderBoss(ctx, state.boss, state.time);
      this.renderSpores(ctx, state.spores, state.time);
      this.renderPlayer(ctx, state.player, state.time);
      this.renderParticles(ctx, state.particles);

      // Subtle tide-reversal perimeter shimmer
      if (state.tideShiftFlash > 0 && !this.reducedMotion) {
        ctx.strokeStyle =
          state.tideState === 'flood'
            ? `rgba(91, 210, 240, ${(state.tideShiftFlash * 0.55).toFixed(2)})`
            : `rgba(244, 183, 103, ${(state.tideShiftFlash * 0.55).toFixed(2)})`;
        ctx.lineWidth = 8;
        ctx.strokeRect(24, 24, this.worldW - 48, this.worldH - 48);
      }

      ctx.restore();
    }

    renderMenuBackdrop(ctx, t) {
      const w = this.worldW;
      const h = this.worldH;
      const g = ctx.createRadialGradient(w * 0.5, h * 0.45, 40, w * 0.5, h * 0.5, 460);
      g.addColorStop(0, '#133733');
      g.addColorStop(1, '#061012');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.translate(w * 0.5, h * 0.5);
      ctx.rotate(t * 0.08);
      ctx.strokeStyle = 'rgba(201, 164, 92, 0.22)';
      ctx.lineWidth = 2;
      [110, 175, 240].forEach((r, idx) => {
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + idx * 0.2;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 4, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(245, 209, 122, 0.35)';
          ctx.fill();
        }
      });
      ctx.restore();
    }

    renderTideChannels(ctx, level, state) {
      const channels = level.tide.channels || [];
      const tf = state.tideFactor; // -1 (ebb) .. +1 (flood)
      for (let i = 0; i < channels.length; i++) {
        const ch = channels[i];
        ctx.save();
        ctx.fillStyle = level.theme.waterColor;
        ctx.beginPath();
        ctx.roundRect(ch.x, ch.y, ch.w, ch.h, 14);
        ctx.fill();

        ctx.strokeStyle = 'rgba(130, 224, 240, 0.24)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Flow chevrons showing Ebb/Flood reversal direction
        const dirX = ch.dirX * (level.tide.enabled ? tf : 0.35);
        const dirY = ch.dirY * (level.tide.enabled ? tf : 0.35);
        const mag = Math.hypot(dirX, dirY);
        if (mag > 0.08) {
          const angle = Math.atan2(dirY, dirX);
          const flowOffset = (state.time * 48 * (tf >= 0 ? 1 : -1)) % 60;
          ctx.strokeStyle = tf >= 0 ? 'rgba(110, 225, 255, 0.38)' : 'rgba(244, 183, 103, 0.38)';
          ctx.lineWidth = 2;
          for (let px = ch.x + 36; px < ch.x + ch.w - 24; px += 65) {
            for (let py = ch.y + 28; py < ch.y + ch.h - 16; py += 46) {
              const cx = px + (ch.dirX !== 0 ? flowOffset * 0.45 : 0);
              const cy = py + (ch.dirY !== 0 ? flowOffset * 0.45 : 0);
              ctx.save();
              ctx.translate(cx, cy);
              ctx.rotate(angle);
              ctx.beginPath();
              ctx.moveTo(-6, -5);
              ctx.lineTo(5, 0);
              ctx.lineTo(-6, 5);
              ctx.stroke();
              ctx.restore();
            }
          }
        }
        ctx.restore();
      }
    }

    renderGearLinks(ctx, planispheres, time) {
      for (let i = 0; i < planispheres.length; i++) {
        const p = planispheres[i];
        if (!p.gearLink) continue;
        const target = planispheres.find((q) => q.id === p.gearLink.targetId);
        if (!target) continue;

        ctx.save();
        ctx.strokeStyle = 'rgba(232, 196, 104, 0.48)';
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 6]);
        ctx.lineDashOffset = -time * 24;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(target.x, target.y);
        ctx.stroke();

        // Midpoint gear emblem
        const mx = (p.x + target.x) * 0.5;
        const my = (p.y + target.y) * 0.5;
        ctx.translate(mx, my);
        ctx.rotate(time * 0.9);
        ctx.setLineDash([]);
        ctx.fillStyle = '#1c281f';
        ctx.strokeStyle = '#e8c468';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#e8c468';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('⚙', 0, 1);
        ctx.restore();
      }
    }

    renderConstellationBeams(ctx, state) {
      const targetX = state.boss && !state.boss.defeated ? state.boss.x : state.portal.x;
      const targetY = state.boss && !state.boss.defeated ? state.boss.y : state.portal.y;

      for (let i = 0; i < state.planispheres.length; i++) {
        const p = state.planispheres[i];
        if (!p.locked) continue;
        ctx.save();
        const grad = ctx.createLinearGradient(p.x, p.y, targetX, targetY);
        grad.addColorStop(0, 'rgba(245, 209, 122, 0.72)');
        grad.addColorStop(1, 'rgba(79, 212, 164, 0.55)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 3 + Math.sin(state.time * 5 + i) * 1.1;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(targetX, targetY);
        ctx.stroke();
        ctx.restore();
      }
    }

    renderObstacles(ctx, obstacles, time) {
      for (let i = 0; i < obstacles.length; i++) {
        const o = obstacles[i];
        ctx.save();
        if (o.kind === 'glasswall') {
          ctx.fillStyle = 'rgba(130, 214, 224, 0.16)';
          ctx.strokeStyle = 'rgba(182, 238, 248, 0.58)';
        } else if (o.kind === 'thorns') {
          ctx.fillStyle = 'rgba(42, 24, 38, 0.85)';
          ctx.strokeStyle = '#a85d7e';
        } else {
          ctx.fillStyle = 'rgba(24, 54, 42, 0.88)';
          ctx.strokeStyle = '#6db884';
        }
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(o.x, o.y, o.w, o.h, 8);
        ctx.fill();
        ctx.stroke();

        // Botanical leaf or thorn detail
        ctx.fillStyle = o.kind === 'thorns' ? 'rgba(220, 108, 154, 0.45)' : 'rgba(120, 224, 164, 0.35)';
        const step = 28;
        for (let py = o.y + 16; py < o.y + o.h - 8; py += step) {
          for (let px = o.x + 16; px < o.x + o.w - 8; px += step) {
            ctx.beginPath();
            ctx.arc(px, py + Math.sin(time * 2 + px) * 1.5, 4.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      }
    }

    renderPortal(ctx, portal, boss, time) {
      if (boss && !boss.defeated) return; // Boss guards zenith until shields shatter

      ctx.save();
      ctx.translate(portal.x, portal.y);

      // Outer stone-brass altar ring
      ctx.strokeStyle = portal.open ? '#f5d17a' : 'rgba(201, 164, 92, 0.4)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, portal.radius + 6, 0, Math.PI * 2);
      ctx.stroke();

      if (portal.open) {
        if (portal.shockwave > 0 && portal.shockwave < 1 && !this.reducedMotion) {
          ctx.strokeStyle = `rgba(124, 240, 198, ${(1 - portal.shockwave).toFixed(2)})`;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, portal.radius + portal.shockwave * 48, 0, Math.PI * 2);
          ctx.stroke();
        }

        const g = ctx.createRadialGradient(0, 0, 4, 0, 0, portal.radius);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.35, '#86f7d2');
        g.addColorStop(0.75, '#3b9be8');
        g.addColorStop(1, 'rgba(59, 155, 232, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, portal.radius * (0.9 + 0.1 * Math.sin(time * 5)), 0, Math.PI * 2);
        ctx.fill();

        // Swirling celestial arcs
        ctx.rotate(portal.spin);
        ctx.strokeStyle = 'rgba(255, 245, 198, 0.85)';
        ctx.lineWidth = 2.5;
        for (let i = 0; i < 3; i++) {
          ctx.rotate((Math.PI * 2) / 3);
          ctx.beginPath();
          ctx.arc(0, 0, portal.radius * 0.68, 0, Math.PI * 0.65);
          ctx.stroke();
        }
      } else {
        ctx.fillStyle = 'rgba(15, 36, 38, 0.72)';
        ctx.beginPath();
        ctx.arc(0, 0, portal.radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(201, 164, 92, 0.65)';
        ctx.font = '600 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('SKY PORTAL', 0, 4);
      }
      ctx.restore();
    }

    renderPlanispheres(ctx, state) {
      const nearest = state.nearestPlanisphere;
      for (let i = 0; i < state.planispheres.length; i++) {
        const p = state.planispheres[i];
        const isNear = nearest && nearest.id === p.id && !p.locked;

        ctx.save();
        ctx.translate(p.x, p.y);

        // Interaction aura when player is in range
        if (isNear) {
          ctx.strokeStyle = 'rgba(245, 209, 122, 0.55)';
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 5]);
          ctx.beginPath();
          ctx.arc(0, 0, p.interactRadius - 12, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);

          // Active ring angle readout
          const activeRing = p.rings[p.activeRingIndex];
          if (activeRing) {
            let diff = (activeRing.targetAngle - activeRing.angle + 540) % 360 - 180;
            const label = activeRing.aligned
              ? 'ALIGNED'
              : `${diff >= 0 ? '+' : ''}${Math.round(diff)}°`;
            ctx.fillStyle = activeRing.aligned ? '#5ce0b0' : '#f5d17a';
            ctx.font = '700 10px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(label, 0, -p.radius - 26);
          }
        } else if (state.level.id === 1 && !p.locked && !this.reducedMotion) {
          // Gentle tutorial beacon ring on Level 1
          const pulse = (Math.sin(state.time * 4) + 1) * 0.5;
          ctx.strokeStyle = `rgba(92, 224, 176, ${(0.25 + pulse * 0.4).toFixed(2)})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, p.radius + 14 + pulse * 8, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Tide-lock outer indicator
        let lockRingColor = 'rgba(201, 164, 92, 0.65)';
        if (p.tideLock === 'flood') lockRingColor = '#5bd2f0';
        if (p.tideLock === 'ebb') lockRingColor = '#f4b767';

        ctx.fillStyle = 'rgba(10, 24, 25, 0.88)';
        ctx.beginPath();
        ctx.arc(0, 0, p.radius + 7, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = p.locked ? '#5ce0b0' : lockRingColor;
        ctx.lineWidth = p.locked ? 4 : 3;
        ctx.stroke();

        // Render each concentric rotating ring
        for (let rIdx = 0; rIdx < p.rings.length; rIdx++) {
          const ring = p.rings[rIdx];
          const ringRad = p.radius - rIdx * 17;
          const isActiveRing = isNear && p.activeRingIndex === rIdx;

          // Target angle golden notch on fixed bezel
          const targRad = (ring.targetAngle * Math.PI) / 180;
          const nx = Math.cos(targRad) * (ringRad + 4);
          const ny = Math.sin(targRad) * (ringRad + 4);
          ctx.fillStyle = ring.aligned ? '#5ce0b0' : '#f5d17a';
          ctx.beginPath();
          ctx.arc(nx, ny, 5.5, 0, Math.PI * 2);
          ctx.fill();

          // Rotating ring plate
          ctx.save();
          ctx.rotate((ring.angle * Math.PI) / 180);

          ctx.strokeStyle = ring.aligned
            ? '#5ce0b0'
            : isActiveRing
            ? '#ffe291'
            : 'rgba(201, 164, 92, 0.62)';
          ctx.lineWidth = isActiveRing ? 3.5 : 2;
          ctx.beginPath();
          ctx.arc(0, 0, ringRad - 3, 0, Math.PI * 2);
          ctx.stroke();

          // Pressed flora motif inside the ring
          this.drawPressedFlora(ctx, p.flora, ringRad - 10, ring.aligned);

          // Moving alignment pointer star on the ring
          ctx.fillStyle = ring.aligned ? '#ffffff' : '#f5d17a';
          ctx.beginPath();
          ctx.moveTo(ringRad - 3, 0);
          ctx.lineTo(ringRad - 13, -5);
          ctx.lineTo(ringRad - 13, 5);
          ctx.closePath();
          ctx.fill();

          ctx.restore();
        }

        // Revealed constellation lines in center when locked
        if (p.locked && p.constellation.length > 1) {
          ctx.strokeStyle = 'rgba(255, 240, 178, 0.9)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          p.constellation.forEach((pt, idx) => {
            if (idx === 0) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          });
          ctx.stroke();
          p.constellation.forEach((pt) => {
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 2.8, 0, Math.PI * 2);
            ctx.fill();
          });
        }

        // Spore haze overlay if fouled
        if (p.hazeTimer > 0) {
          ctx.fillStyle = 'rgba(180, 92, 224, 0.28)';
          ctx.beginPath();
          ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
          ctx.fill();
        }

        // Label below pedestal
        ctx.fillStyle = p.locked ? '#7cf0c6' : '#dcebe3';
        ctx.font = '600 11px sans-serif';
        ctx.textAlign = 'center';
        const tideTag = p.tideLock === 'any' ? '' : ` [${p.tideLock.toUpperCase()}]`;
        ctx.fillText(p.name + tideTag, 0, p.radius + 20);

        const allRingsAligned = p.rings.every((r) => r.aligned);
        if (!p.locked && allRingsAligned && p.tideLock !== 'any') {
          ctx.fillStyle = p.tideLock === 'flood' ? '#5bd2f0' : '#f4b767';
          ctx.font = '700 10px sans-serif';
          ctx.fillText(`HOLD FOR ${p.tideLock.toUpperCase()} TIDE`, 0, -p.radius - 14);
        }

        ctx.restore();
      }
    }

    drawPressedFlora(ctx, flora, rad, aligned) {
      ctx.save();
      const col = aligned ? 'rgba(110, 245, 195, 0.55)' : 'rgba(148, 212, 165, 0.34)';
      ctx.strokeStyle = col;
      ctx.fillStyle = col;
      ctx.lineWidth = 1.6;

      if (flora === 'ginkgo') {
        for (let i = 0; i < 4; i++) {
          ctx.save();
          ctx.rotate((i / 4) * Math.PI * 2);
          ctx.beginPath();
          ctx.moveTo(4, 0);
          ctx.lineTo(rad * 0.78, -rad * 0.28);
          ctx.quadraticCurveTo(rad * 0.9, 0, rad * 0.78, rad * 0.28);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
        return;
      }

      if (flora === 'kelp') {
        for (let i = 0; i < 5; i++) {
          ctx.save();
          ctx.rotate((i / 5) * Math.PI * 2);
          ctx.beginPath();
          ctx.moveTo(4, 0);
          ctx.bezierCurveTo(rad * 0.35, -7, rad * 0.65, 7, rad * 0.88, 0);
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
        return;
      }

      const petals = flora === 'anise' ? 8 : flora === 'fern' ? 5 : flora === 'nightshade' ? 3 : 6;
      for (let i = 0; i < petals; i++) {
        ctx.save();
        ctx.rotate((i / petals) * Math.PI * 2);
        ctx.beginPath();
        ctx.ellipse(rad * 0.52, 0, rad * 0.3, flora === 'nightshade' ? 6.2 : 4.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }

    renderCollectibles(ctx, collectibles, time) {
      for (let i = 0; i < collectibles.length; i++) {
        const c = collectibles[i];
        if (c.collected) continue;
        const bobY = Math.sin(c.bob) * 3.5;

        ctx.save();
        ctx.translate(c.x, c.y + bobY);
        if (c.type === 'specimen') {
          // Pressed Golden Botanical Specimen
          ctx.fillStyle = 'rgba(245, 209, 122, 0.22)';
          ctx.beginPath();
          ctx.arc(0, 0, 17, 0, Math.PI * 2);
          ctx.fill();

          ctx.rotate(Math.sin(time * 2 + i) * 0.15);
          ctx.fillStyle = '#f5d17a';
          ctx.strokeStyle = '#fff4cc';
          ctx.lineWidth = 1.4;
          for (let p = 0; p < 5; p++) {
            ctx.rotate((Math.PI * 2) / 5);
            ctx.beginPath();
            ctx.ellipse(7, 0, 6, 3, 0, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = '#5ce0b0';
          ctx.beginPath();
          ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Starlight Dewdrop (heal + score)
          ctx.fillStyle = 'rgba(91, 210, 240, 0.25)';
          ctx.beginPath();
          ctx.arc(0, 0, 14, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#73e8ff';
          ctx.beginPath();
          ctx.moveTo(0, -10);
          ctx.quadraticCurveTo(9, 2, 0, 10);
          ctx.quadraticCurveTo(-9, 2, 0, -10);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    renderBoss(ctx, boss, time) {
      if (!boss || boss.defeated) return;
      ctx.save();
      ctx.translate(boss.x, boss.y);

      const pulseR = boss.radius + Math.sin(boss.pulse) * 4;
      const g = ctx.createRadialGradient(0, 0, 8, 0, 0, pulseR + 18);
      g.addColorStop(0, boss.hurtFlash > 0 ? '#ffffff' : '#ff9ee5');
      g.addColorStop(0.55, '#a83fd6');
      g.addColorStop(1, 'rgba(110, 32, 148, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, pulseR + 18, 0, Math.PI * 2);
      ctx.fill();

      // Core Mycelial Crown
      ctx.fillStyle = boss.hurtFlash > 0 ? '#fff2f8' : '#4a185c';
      ctx.strokeStyle = '#f39cff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, boss.radius * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Remaining orbital Blight Shields
      for (let i = 0; i < boss.shields; i++) {
        const a = time * 1.4 + (i / boss.shields) * Math.PI * 2;
        const sx = Math.cos(a) * (boss.radius + 14);
        const sy = Math.sin(a) * (boss.radius + 14);
        ctx.fillStyle = '#e568d8';
        ctx.strokeStyle = '#ffd6fa';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sx, sy, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    renderSpores(ctx, spores, time) {
      for (let i = 0; i < spores.length; i++) {
        const s = spores[i];
        ctx.save();
        ctx.translate(s.x, s.y);

        if (s.type === 'vent') {
          // Draw warning ring + erupting spore cloud
          ctx.strokeStyle = s.activeHazard ? 'rgba(232, 107, 160, 0.8)' : 'rgba(232, 180, 107, 0.4)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, s.maxRadius, 0, Math.PI * 2);
          ctx.stroke();

          const g = ctx.createRadialGradient(0, 0, 4, 0, 0, s.currentRadius);
          g.addColorStop(0, s.activeHazard ? 'rgba(244, 112, 178, 0.85)' : 'rgba(196, 144, 214, 0.35)');
          g.addColorStop(1, 'rgba(130, 50, 150, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(0, 0, s.currentRadius, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const r = s.radius + Math.sin(s.pulse) * 2.2;
          const colorCore =
            s.type === 'hunter'
              ? 'rgba(255, 118, 128, 0.92)'
              : s.type === 'tideRider'
              ? 'rgba(182, 134, 255, 0.9)'
              : 'rgba(218, 112, 214, 0.88)';
          const g = ctx.createRadialGradient(0, 0, 2, 0, 0, r + 8);
          g.addColorStop(0, '#ffe3f7');
          g.addColorStop(0.45, colorCore);
          g.addColorStop(1, 'rgba(90, 28, 112, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(0, 0, r + 8, 0, Math.PI * 2);
          ctx.fill();

          // Orbiting micro-spores
          for (let k = 0; k < 3; k++) {
            const a = time * 3.5 + (k * Math.PI * 2) / 3 + i;
            ctx.fillStyle = 'rgba(255, 210, 245, 0.75)';
            ctx.beginPath();
            ctx.arc(Math.cos(a) * (r * 0.65), Math.sin(a) * (r * 0.65), 2.6, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      }
    }

    renderPlayer(ctx, player, time) {
      if (!player) return;
      ctx.save();
      ctx.translate(player.x, player.y);

      if (player.invulnTimer > 0 && Math.floor(time * 16) % 2 === 0) {
        ctx.globalAlpha = 0.45;
      }

      // Spin-casting aura
      if (player.spinningAnim > 0) {
        ctx.strokeStyle = 'rgba(245, 209, 122, 0.75)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, player.radius + 9, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Soft ground shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.beginPath();
      ctx.ellipse(0, 13, 13, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Botanist Cloak & Body
      const stepBob = Math.sin(player.walkCycle) * 2;
      ctx.fillStyle = '#2d8b6f';
      ctx.strokeStyle = '#9be8c8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, stepBob, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Brass Botanist Hood / Hat
      ctx.fillStyle = '#d9b15f';
      ctx.beginPath();
      ctx.arc(0, stepBob - 3, 8.5, 0, Math.PI * 2);
      ctx.fill();

      // Starlight Lantern pointing in facing direction
      const lx = Math.cos(player.facing) * 16;
      const ly = Math.sin(player.facing) * 16 + stepBob;
      ctx.fillStyle = '#fff2b2';
      ctx.beginPath();
      ctx.arc(lx, ly, 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    renderParticles(ctx, particles) {
      if (!particles) return;
      for (let i = 0; i < particles.items.length; i++) {
        const p = particles.items[i];
        const alpha = Math.max(0, p.life / p.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  global.HerbariumGame = global.HerbariumGame || {};
  global.HerbariumGame.Renderer = ConservatoryRenderer;
})(typeof window !== 'undefined' ? window : globalThis);
