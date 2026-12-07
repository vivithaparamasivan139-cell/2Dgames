(function (global) {
  'use strict';

  const { Constants, Levels, Storage, Audio, Entities, Renderer, Input, UI } = global.HerbariumGame;

  class GameEngine {
    constructor() {
      this.canvas = document.getElementById('gameCanvas');
      this.renderer = new Renderer(this.canvas, Constants.WORLD_WIDTH, Constants.WORLD_HEIGHT);
      this.ui = new UI(Levels, Storage, Audio);

      this.gameState = 'MENU'; // 'MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER' | 'LEVEL_COMPLETE' | 'VICTORY'
      this.state = null;
      this.lastTimestamp = 0;
      this.settings = Storage.load().settings;

      this.input = new Input(this.canvas, this.renderer, {
        onSwitchRing: () => this.handleSwitchRing(),
        onTogglePause: () => this.handleTogglePause(),
        onQuickRestart: () => {
          if (this.gameState === 'PLAYING' || this.gameState === 'GAME_OVER') {
            this.startLevel(this.state.level.id);
          }
        },
        onToggleMute: () => this.toggleMute(),
        getNearbyPlanisphere: (pt) => this.findPlanisphereAtPoint(pt),
        getPlanisphereById: (id) =>
          this.state ? this.state.planispheres.find((p) => p.id === id) : null,
        onDirectDialRotate: (id, deltaDeg) => this.handleDirectDialRotate(id, deltaDeg)
      });

      this.bindUIEvents();
      this.applySettings(this.settings);
      this.ui.refreshMenu();
      this.ui.showScreen('menu');

      this.renderer.resize();
      window.addEventListener('resize', () => {
        this.renderer.resize();
        this.updateTouchVisibility();
      });

      document.addEventListener('visibilitychange', () => {
        if (document.hidden && this.gameState === 'PLAYING') {
          this.pauseGame();
        }
      });

      requestAnimationFrame((ts) => this.loop(ts));
    }

    applySettings(s) {
      this.settings = s;
      this.renderer.reducedMotion = !!s.reducedMotion;
      Audio.setPreferences(s.sfx, s.ambience);
      this.updateTouchVisibility();
    }

    toggleMute() {
      const nextMute = !(this.settings.sfx || this.settings.ambience);
      const updated = Storage.updateSettings({ sfx: nextMute, ambience: nextMute });
      this.applySettings(updated.settings);
      this.ui.syncSettingsUI();
      if (nextMute && this.gameState === 'PLAYING') {
        Audio.startAmbience();
      }
      this.ui.showBanner(nextMute ? 'Audio Unmuted (M)' : 'Audio Muted (M)', 1500);
    }

    updateTouchVisibility() {
      const show = this.gameState === 'PLAYING' && this.input.shouldShowTouchControls(this.settings.touchMode);
      this.ui.setTouchControlsVisible(show);
    }

    bindUIEvents() {
      const onClick = (id, fn) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('click', fn);
      };

      onClick('btnPlayContinue', () => {
        Audio.init();
        const summary = Storage.getCampaignSummary(Levels.length);
        const targetLvl =
          summary.clearedCount >= Levels.length ? Levels.length : summary.unlockedLevel;
        this.startLevel(targetLvl);
      });

      onClick('btnLevelSelect', () => {
        this.openLevelSelect();
      });

      onClick('btnHowToPlay', () => {
        this.ui.showScreen('guide');
      });

      onClick('btnGuideBack', () => {
        this.ui.showScreen('menu');
      });

      onClick('btnSettings', () => {
        this.ui.settingsReturnScreen = 'menu';
        this.ui.syncSettingsUI();
        this.ui.showScreen('settings');
      });

      onClick('btnSettingsBack', () => {
        this.ui.showScreen(this.ui.settingsReturnScreen || 'menu');
      });

      onClick('btnLevelsBack', () => {
        this.ui.refreshMenu();
        this.ui.showScreen('menu');
      });

      // Settings Inputs
      const bindSetting = (id, handler) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('change', handler);
      };
      bindSetting('optSfx', (e) => {
        const updated = Storage.updateSettings({ sfx: e.target.checked });
        this.applySettings(updated.settings);
      });
      bindSetting('optAmbience', (e) => {
        const updated = Storage.updateSettings({ ambience: e.target.checked });
        this.applySettings(updated.settings);
        if (this.gameState === 'PLAYING' && updated.settings.ambience) Audio.startAmbience();
      });
      bindSetting('optTouchMode', (e) => {
        const updated = Storage.updateSettings({ touchMode: e.target.value });
        this.applySettings(updated.settings);
      });
      bindSetting('optSnapAssist', (e) => {
        const updated = Storage.updateSettings({ snapAssist: e.target.checked });
        this.applySettings(updated.settings);
      });
      bindSetting('optReducedMotion', (e) => {
        const updated = Storage.updateSettings({ reducedMotion: e.target.checked });
        this.applySettings(updated.settings);
      });

      onClick('btnResetProgress', () => {
        Storage.resetAll();
        this.ui.refreshMenu();
        this.ui.syncSettingsUI();
        this.ui.showBanner('Saved progress cleared.', 2200);
      });

      // HUD Buttons
      onClick('btnHudPause', () => this.pauseGame());
      onClick('btnHudRestart', () => {
        if (this.state) this.startLevel(this.state.level.id);
      });

      // Pause Modal
      onClick('btnResume', () => this.resumeGame());
      onClick('btnPauseRestart', () => {
        if (this.state) this.startLevel(this.state.level.id);
      });
      onClick('btnPauseSettings', () => {
        this.ui.settingsReturnScreen = 'pause';
        this.ui.syncSettingsUI();
        this.ui.showScreen('settings');
      });
      onClick('btnPauseLevels', () => this.openLevelSelect());
      onClick('btnPauseMenu', () => this.returnToMenu());

      // Game Over Modal
      onClick('btnRetry', () => {
        if (this.state) this.startLevel(this.state.level.id);
      });
      onClick('btnGoLevels', () => this.openLevelSelect());
      onClick('btnGoMenu', () => this.returnToMenu());

      // Level Complete Modal
      onClick('btnNextLevel', () => {
        if (!this.state) return;
        const nextId = Math.min(Levels.length, this.state.level.id + 1);
        this.startLevel(nextId);
      });
      onClick('btnCompleteReplay', () => {
        if (this.state) this.startLevel(this.state.level.id);
      });
      onClick('btnCompleteLevels', () => this.openLevelSelect());

      // Final Victory Modal
      onClick('btnVictoryLevels', () => this.openLevelSelect());
      onClick('btnVictoryMenu', () => this.returnToMenu());
    }

    openLevelSelect() {
      this.gameState = 'LEVEL_SELECT';
      Audio.stopAmbience();
      this.ui.renderLevelGrid((lvlId) => this.startLevel(lvlId));
      this.ui.showScreen('levels');
      this.updateTouchVisibility();
    }

    returnToMenu() {
      this.gameState = 'MENU';
      this.state = null;
      Audio.stopAmbience();
      this.ui.refreshMenu();
      this.ui.showScreen('menu');
      this.updateTouchVisibility();
    }

    startLevel(levelId) {
      const cfg = Levels.find((l) => l.id === levelId) || Levels[0];
      this.input.clearTransient();

      const player = new Entities.Player(cfg.playerSpawn.x, cfg.playerSpawn.y, cfg.playerMaxHp);
      const planispheres = cfg.planispheres.map((p) => new Entities.Planisphere(p));
      const spores = cfg.spores.map((s) => new Entities.SporeDrift(s));
      const collectibles = cfg.collectibles.map((c) => new Entities.Collectible(c));
      const portal = new Entities.SkyPortal(cfg.portal);
      const boss = cfg.boss ? new Entities.BossMycelialApex(cfg.boss) : null;
      const particles = new Entities.ParticleSystem();

      this.state = {
        level: cfg,
        time: 0,
        score: 0,
        player,
        planispheres,
        spores,
        collectibles,
        portal,
        boss,
        particles,
        nearestPlanisphere: null,
        tideFactor: cfg.tide.enabled ? 1 : 0,
        tideState: cfg.tide.enabled ? 'flood' : 'calm',
        prevTideSign: 1,
        tideShiftFlash: 0,
        timeToTideShift: cfg.tide.period * 0.5,
        specimensCollected: 0,
        totalSpecimens: collectibles.filter((c) => c.type === 'specimen').length
      };

      this.gameState = 'PLAYING';
      this.ui.showScreen(null);
      this.ui.showBanner(cfg.tutorialHint, 6500);
      this.updateTouchVisibility();
      Audio.init();
      Audio.startAmbience();
      this.ui.updateHud(this.state);
    }

    pauseGame() {
      if (this.gameState !== 'PLAYING') return;
      this.gameState = 'PAUSED';
      this.input.clearTransient();
      Audio.stopAmbience();
      document.getElementById('pauseLevelTitle').textContent = `Level ${this.state.level.id}: ${this.state.level.name}`;
      this.ui.showScreen('pause');
      this.updateTouchVisibility();
    }

    resumeGame() {
      if (this.gameState !== 'PAUSED') return;
      this.gameState = 'PLAYING';
      this.ui.showScreen(null);
      this.updateTouchVisibility();
      if (this.settings.ambience) Audio.startAmbience();
    }

    handleTogglePause() {
      if (this.gameState === 'PLAYING') this.pauseGame();
      else if (this.gameState === 'PAUSED') this.resumeGame();
    }

    findNearestPlanisphere(maxBonusDist) {
      if (!this.state) return null;
      const p = this.state.player;
      let best = null;
      let bestDist = Infinity;
      for (let i = 0; i < this.state.planispheres.length; i++) {
        const node = this.state.planispheres[i];
        const d = Math.hypot(p.x - node.x, p.y - node.y);
        if (d <= node.interactRadius + (maxBonusDist || 0) && d < bestDist) {
          best = node;
          bestDist = d;
        }
      }
      return best;
    }

    findPlanisphereAtPoint(worldPt) {
      if (this.gameState !== 'PLAYING' || !this.state) return null;
      const p = this.state.player;
      for (let i = 0; i < this.state.planispheres.length; i++) {
        const node = this.state.planispheres[i];
        if (node.locked) continue;
        const clickDist = Math.hypot(worldPt.x - node.x, worldPt.y - node.y);
        const playerDist = Math.hypot(p.x - node.x, p.y - node.y);
        if (clickDist <= node.radius + 26 && playerDist <= node.interactRadius + 30) {
          return node;
        }
      }
      return null;
    }

    handleSwitchRing() {
      if (this.gameState !== 'PLAYING' || !this.state) return;
      const near = this.findNearestPlanisphere();
      if (!near || near.locked) return;
      if (near.switchActiveRing()) {
        Audio.playTone(520, 0.08, 'triangle', 0.08);
        if (!this.settings.reducedMotion) {
          this.state.particles.burst(near.x, near.y, '#ffe291', 8, 65);
        }
        this.ui.showBanner(`${near.name}: Switched to ${near.activeRingIndex === 0 ? 'Outer' : 'Inner'} Ring`, 1600);
      }
    }

    handleDirectDialRotate(planisphereId, deltaDeg) {
      if (this.gameState !== 'PLAYING' || !this.state) return;
      const node = this.state.planispheres.find((p) => p.id === planisphereId);
      if (!node || node.locked) return;
      const ring = node.rings[node.activeRingIndex];
      const dtEquiv = Math.abs(deltaDeg) / Math.max(1, ring.speed);
      const dir = deltaDeg >= 0 ? 1 : -1;
      const res = node.rotateActiveRing(
        dir,
        dtEquiv,
        this.state.planispheres,
        this.settings.snapAssist,
        this.state.tideState
      );
      if (res.rotated) {
        this.state.player.spinningAnim = 0.2;
        Audio.playSpinTick();
        this.handlePlanisphereEvents(node, res);
      }
    }

    handlePlanisphereEvents(node, res) {
      if (res.newlyAlignedRing && !res.newlyLocked) {
        Audio.playRingAlign();
        this.state.particles.burst(node.x, node.y, '#f5d17a', 10, 85);
      }
      if (res.newlyLocked) {
        Audio.playPlanisphereLock(node.flora);
        this.state.score += 250;
        this.state.particles.burst(node.x, node.y, '#5ce0b0', 22, 135);
        this.ui.showBanner(`${node.name} Constellation Revealed!`, 2400);

        if (this.state.boss && !node.beamFired) {
          node.beamFired = true;
          const broke = this.state.boss.shatterShield();
          if (broke) {
            Audio.playBossBreak();
            this.state.score += 350;
            this.state.particles.burst(this.state.boss.x, this.state.boss.y, '#f3a6ff', 30, 170);
            if (this.state.boss.defeated) {
              this.ui.showBanner('Mycelial Apex Shattered! Enter the Grand Sky Portal!', 4500);
            } else {
              this.ui.showBanner(`Blight Shield Shattered! (${this.state.boss.shields} remaining)`, 2600);
            }
          }
        }
      }
    }

    computeTideCurrentAtPlayer() {
      const s = this.state;
      const cfg = s.level.tide;
      if (!cfg.enabled) return { x: 0, y: 0 };
      const px = s.player.x;
      const py = s.player.y;
      for (let i = 0; i < cfg.channels.length; i++) {
        const ch = cfg.channels[i];
        if (px >= ch.x && px <= ch.x + ch.w && py >= ch.y && py <= ch.y + ch.h) {
          return {
            x: ch.dirX * cfg.strength * s.tideFactor,
            y: ch.dirY * cfg.strength * s.tideFactor
          };
        }
      }
      return { x: 0, y: 0 };
    }

    update(dt) {
      const s = this.state;
      s.time += dt;

      // 1. Update Ebb / Flood Tide Oscillator
      if (s.tideShiftFlash > 0) {
        s.tideShiftFlash = Math.max(0, s.tideShiftFlash - dt * 1.4);
      }
      if (s.level.tide.enabled) {
        const period = s.level.tide.period;
        const omega = (Math.PI * 2) / period;
        s.tideFactor = Math.cos(s.time * omega);
        const absFactor = Math.abs(s.tideFactor);
        if (absFactor < 0.16) {
          s.tideState = 'calm';
        } else {
          s.tideState = s.tideFactor > 0 ? 'flood' : 'ebb';
        }

        const sign = s.tideFactor >= 0 ? 1 : -1;
        if (sign !== s.prevTideSign) {
          s.prevTideSign = sign;
          s.tideShiftFlash = 1.0;
          Audio.playTideShift();
        }
        const halfPeriod = period * 0.5;
        const posInHalf = (s.time + period * 0.25) % halfPeriod;
        s.timeToTideShift = halfPeriod - posInHalf;
      }

      // 2. Player Movement & Obstacles
      const moveVec = this.input.getMoveVector();
      const tidePush = this.computeTideCurrentAtPlayer();
      s.player.update(dt, moveVec, tidePush, s.level.obstacles, Constants.WORLD_WIDTH, Constants.WORLD_HEIGHT);

      // 3. Planisphere Spin Input & Alignment Checks
      s.nearestPlanisphere = this.findNearestPlanisphere();
      const spinDir = this.input.getSpinDirection();
      if (s.nearestPlanisphere && !s.nearestPlanisphere.locked && spinDir !== 0) {
        s.player.spinningAnim = 0.15;
        const res = s.nearestPlanisphere.rotateActiveRing(
          spinDir,
          dt,
          s.planispheres,
          this.settings.snapAssist,
          s.tideState
        );
        if (res.rotated) {
          Audio.playSpinTick();
          this.handlePlanisphereEvents(s.nearestPlanisphere, res);
        }
      }

      for (let i = 0; i < s.planispheres.length; i++) {
        const node = s.planispheres[i];
        const wasLocked = node.locked;
        node.update(dt, s.tideState, this.settings.snapAssist);
        if (!wasLocked && node.locked) {
          this.handlePlanisphereEvents(node, { newlyAlignedRing: true, newlyLocked: true });
        }
      }

      // 4. Boss Update & Core Contact (Level 6)
      if (s.boss && !s.boss.defeated) {
        s.boss.update(dt, s.player, (boltCfg) => {
          s.spores.push(new Entities.SporeDrift(boltCfg));
        });
        const bDist = Math.hypot(s.player.x - s.boss.x, s.player.y - s.boss.y);
        if (bDist < s.boss.radius + s.player.radius - 4) {
          if (s.player.damage(1)) {
            Audio.playHurt();
            s.particles.burst(s.player.x, s.player.y, '#ff7a9e', 18, 125);
            if (s.player.hp <= 0) {
              this.triggerGameOver('The Mycelial Apex overwhelmed your vitality.');
              return;
            }
          }
        }
      }

      // 5. Spore-Drift Updates & Collisions
      for (let i = s.spores.length - 1; i >= 0; i--) {
        const sp = s.spores[i];
        sp.update(dt, s.level.tide.enabled ? s.tideFactor : 1, s.player, s.level.obstacles);
        if (sp.life <= 0) {
          s.spores.splice(i, 1);
          continue;
        }
        // Spore haze on unsealed planispheres (Level 5+)
        if (s.level.id >= 5 && sp.type !== 'vent') {
          for (let j = 0; j < s.planispheres.length; j++) {
            const p = s.planispheres[j];
            if (!p.locked && Math.hypot(sp.x - p.x, sp.y - p.y) < p.radius + 8) {
              p.hazeTimer = 2.0;
            }
          }
        }
        if (sp.hitsCircle(s.player.x, s.player.y, s.player.radius)) {
          if (s.player.damage(1)) {
            Audio.playHurt();
            s.particles.burst(s.player.x, s.player.y, '#ff7a9e', 18, 125);
            if (s.player.hp <= 0) {
              this.triggerGameOver('Spore-drift contamination overwhelmed your vitality.');
              return;
            }
          }
        }
      }

      // 6. Collectibles
      for (let i = 0; i < s.collectibles.length; i++) {
        const c = s.collectibles[i];
        if (c.collected) continue;
        c.update(dt);
        const dist = Math.hypot(c.x - s.player.x, c.y - s.player.y);
        if (dist <= c.radius + s.player.radius) {
          c.collected = true;
          if (c.type === 'specimen') {
            s.specimensCollected++;
            s.score += 150;
            Audio.playCollect(true);
            s.particles.burst(c.x, c.y, '#f5d17a', 16, 100);
            this.ui.showBanner(`Specimen Pressed: ${c.name} (+150)`, 2000);
          } else {
            s.player.heal(1);
            s.score += 75;
            Audio.playCollect(false);
            s.particles.burst(c.x, c.y, '#73e8ff', 12, 85);
          }
        }
      }

      // 7. Portal Activation & Win Check
      const allLocked = s.planispheres.every((p) => p.locked);
      const bossClear = !s.boss || s.boss.defeated;
      if (allLocked && bossClear && !s.portal.open) {
        s.portal.open = true;
        Audio.playPortalOpen();
        s.particles.burst(s.portal.x, s.portal.y, '#7cf0c6', 28, 160);
        this.ui.showBanner('Constellation Complete! Enter the Sky Portal!', 4000);
      }

      s.portal.update(dt);
      s.particles.update(dt);

      if (s.portal.open) {
        const pDist = Math.hypot(s.player.x - s.portal.x, s.player.y - s.portal.y);
        if (pDist <= s.portal.radius + s.player.radius * 0.4) {
          this.triggerLevelWin();
          return;
        }
      }

      this.ui.updateHud(s);
    }

    triggerGameOver(reason) {
      this.gameState = 'GAME_OVER';
      this.input.clearTransient();
      Audio.stopAmbience();
      this.updateTouchVisibility();
      this.ui.showGameOver(this.state.level.id, this.state.score, reason);
    }

    triggerLevelWin() {
      const s = this.state;
      this.input.clearTransient();
      Audio.stopAmbience();
      Audio.playVictory();

      const hpBonus = s.player.hp * 120;
      const timeBonus = Math.max(0, Math.round((150 - s.time) * 4));
      const bonusScore = hpBonus + timeBonus;
      const baseScore = Math.round(s.score + 400);
      const totalScore = baseScore + bonusScore;

      let stars = 1;
      if (s.specimensCollected >= 2 || s.player.hp >= s.player.maxHp - 1) stars = 2;
      if (s.specimensCollected === s.totalSpecimens && s.player.hp >= 2) stars = 3;

      Storage.recordLevelWin(
        s.level.id,
        totalScore,
        stars,
        s.specimensCollected,
        Number(s.time.toFixed(1)),
        Levels.length
      );

      const result = {
        levelId: s.level.id,
        stars,
        baseScore,
        bonusScore,
        totalScore,
        specimens: s.specimensCollected,
        totalSpecimens: s.totalSpecimens,
        elapsedSec: Number(s.time.toFixed(1))
      };

      this.updateTouchVisibility();

      if (s.level.id === Levels.length) {
        this.gameState = 'VICTORY';
        const summary = Storage.getCampaignSummary(Levels.length);
        this.ui.showFinalVictory(result, summary);
      } else {
        this.gameState = 'LEVEL_COMPLETE';
        this.ui.showLevelComplete(result);
      }
    }

    loop(timestamp) {
      if (!this.lastTimestamp) this.lastTimestamp = timestamp;
      const dt = Math.min(0.05, Math.max(0, (timestamp - this.lastTimestamp) / 1000));
      this.lastTimestamp = timestamp;

      if (this.gameState === 'PLAYING' && this.state) {
        this.update(dt);
      }

      this.renderer.render(this.state);
      requestAnimationFrame((ts) => this.loop(ts));
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    global.HerbariumGame.Engine = new GameEngine();
  });
})(typeof window !== 'undefined' ? window : globalThis);
