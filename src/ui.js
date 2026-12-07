(function (global) {
  'use strict';

  class UIController {
    constructor(levels, storage, audio) {
      this.levels = levels;
      this.storage = storage;
      this.audio = audio;

      this.screens = {
        menu: document.getElementById('screenMenu'),
        levels: document.getElementById('screenLevels'),
        guide: document.getElementById('screenGuide'),
        settings: document.getElementById('screenSettings'),
        pause: document.getElementById('screenPause'),
        gameOver: document.getElementById('screenGameOver'),
        complete: document.getElementById('screenComplete'),
        victory: document.getElementById('screenVictory')
      };

      this.hud = document.getElementById('hud');
      this.touchControls = document.getElementById('touchControls');
      this.settingsReturnScreen = 'menu';
      this.lastHeartsKey = '';
      this.bannerTimeout = null;
    }

    showScreen(name) {
      Object.keys(this.screens).forEach((key) => {
        const el = this.screens[key];
        if (!el) return;
        if (key === name) el.classList.add('active');
        else el.classList.remove('active');
      });

      const inGameplay = name === null || name === 'pause' || name === 'gameOver' || name === 'complete' || name === 'victory';
      if (this.hud) {
        if (inGameplay && name === null) {
          this.hud.classList.remove('hidden');
          this.hud.setAttribute('aria-hidden', 'false');
        } else {
          this.hud.classList.add('hidden');
          this.hud.setAttribute('aria-hidden', 'true');
        }
      }
    }

    refreshMenu() {
      const summary = this.storage.getCampaignSummary(this.levels.length);
      const countEl = document.getElementById('menuClearedCount');
      const playBtn = document.getElementById('btnPlayContinue');
      if (countEl) {
        countEl.textContent = `${summary.clearedCount} / ${this.levels.length}`;
      }
      if (playBtn) {
        if (summary.clearedCount === 0 && summary.unlockedLevel === 1) {
          playBtn.textContent = 'Play Game (Level 1)';
        } else if (summary.clearedCount >= this.levels.length) {
          playBtn.textContent = 'Replay Zenith (Level 6)';
        } else {
          playBtn.textContent = `Continue (Level ${summary.unlockedLevel})`;
        }
      }
    }

    formatTime(sec) {
      if (sec == null || Number.isNaN(sec)) return '--';
      if (sec < 60) return `${Number(sec).toFixed(1)}s`;
      const m = Math.floor(sec / 60);
      const s = (sec % 60).toFixed(0).padStart(2, '0');
      return `${m}:${s}`;
    }

    renderLevelGrid(onStartLevel) {
      const summary = this.storage.getCampaignSummary(this.levels.length);
      const grid = document.getElementById('levelGrid');
      const totalEl = document.getElementById('levelsTotalScore');
      if (totalEl) {
        totalEl.textContent = `Total: ${summary.totalScore.toLocaleString()} pts • ${summary.totalStars}/${summary.maxStars} ★`;
      }
      if (!grid) return;
      grid.innerHTML = '';

      this.levels.forEach((lvl) => {
        const unlocked = lvl.id <= summary.unlockedLevel;
        const rec = summary.levels[String(lvl.id)];
        const stars = rec ? rec.stars : 0;
        const bestScore = rec ? rec.bestScore : 0;
        const bestTimeStr = rec && rec.bestTime != null ? ` • ${this.formatTime(rec.bestTime)}` : '';

        const card = document.createElement('button');
        card.type = 'button';
        card.className = `level-card ${unlocked ? 'unlocked' : 'locked'}`;
        card.disabled = !unlocked;
        card.setAttribute('data-level-id', String(lvl.id));

        const starsHtml = [1, 2, 3]
          .map((n) => (n <= stars ? '★' : '<span class="star-empty">★</span>'))
          .join(' ');

        card.innerHTML = `
          <div class="level-card-top">
            <span class="level-num">Level ${lvl.id} • ${lvl.difficulty}</span>
            ${unlocked ? `<span class="level-stars">${starsHtml}</span>` : '<span class="level-lock-badge">🔒 Locked</span>'}
          </div>
          <div class="level-name">${lvl.name}</div>
          <div class="level-desc">${lvl.description}</div>
          <div class="level-meta">
            <span>${lvl.subtitle}</span>
            <span>${bestScore > 0 ? `Best: ${bestScore}${bestTimeStr}` : unlocked ? 'Ready' : 'Clear Prev'}</span>
          </div>
        `;

        if (unlocked) {
          card.addEventListener('click', () => {
            this.audio.init();
            onStartLevel(lvl.id);
          });
        }
        grid.appendChild(card);
      });
    }

    syncSettingsUI() {
      const data = this.storage.load();
      const s = data.settings;
      const sfx = document.getElementById('optSfx');
      const amb = document.getElementById('optAmbience');
      const touch = document.getElementById('optTouchMode');
      const snap = document.getElementById('optSnapAssist');
      const reduced = document.getElementById('optReducedMotion');

      if (sfx) sfx.checked = !!s.sfx;
      if (amb) amb.checked = !!s.ambience;
      if (touch) touch.value = s.touchMode || 'auto';
      if (snap) snap.checked = s.snapAssist !== false;
      if (reduced) reduced.checked = !!s.reducedMotion;
    }

    setTouchControlsVisible(visible) {
      if (!this.touchControls) return;
      if (visible) this.touchControls.classList.remove('hidden');
      else this.touchControls.classList.add('hidden');
    }

    showBanner(text, durationMs) {
      const el = document.getElementById('hudBanner');
      if (!el) return;
      if (!text) {
        el.classList.add('hidden');
        return;
      }
      el.textContent = text;
      el.classList.remove('hidden');
      if (this.bannerTimeout) clearTimeout(this.bannerTimeout);
      if (durationMs > 0) {
        this.bannerTimeout = setTimeout(() => {
          el.classList.add('hidden');
        }, durationMs);
      }
    }

    updateHud(state) {
      const lvl = state.level;
      document.getElementById('hudLevelNum').textContent = `LVL ${lvl.id}`;
      document.getElementById('hudLevelName').textContent = lvl.name;
      document.getElementById('hudScore').textContent = String(Math.round(state.score));
      document.getElementById('hudSpecimens').textContent = `${state.specimensCollected}/${state.totalSpecimens}`;

      const heartsKey = `${state.player.hp}/${state.player.maxHp}`;
      if (heartsKey !== this.lastHeartsKey) {
        this.lastHeartsKey = heartsKey;
        const heartsEl = document.getElementById('hudHearts');
        let html = '';
        for (let i = 0; i < state.player.maxHp; i++) {
          html += i < state.player.hp ? '<span>♥</span>' : '<span class="heart-empty">♥</span>';
        }
        heartsEl.innerHTML = html;
      }

      // Tide Gauge
      const tideLabelEl = document.getElementById('hudTideLabel');
      const tideTimerEl = document.getElementById('hudTideTimer');
      const tideBarEl = document.getElementById('hudTideBar');
      const tideIconEl = document.getElementById('hudTideIcon');

      if (!lvl.tide.enabled) {
        tideLabelEl.textContent = 'CALM TIDE';
        tideLabelEl.className = 'tide-label calm';
        tideIconEl.textContent = '≈';
        tideTimerEl.textContent = 'TUTORIAL';
        tideBarEl.style.left = '25%';
        tideBarEl.style.width = '50%';
        tideBarEl.style.background = '#5ce0b0';
      } else {
        const tf = state.tideFactor; // -1..+1
        const phaseLabel = state.tideState === 'flood' ? 'FLOOD TIDE →' : state.tideState === 'ebb' ? '← EBB TIDE' : 'TIDE REVERSAL';
        tideLabelEl.textContent = phaseLabel;
        tideLabelEl.className = `tide-label ${state.tideState === 'flood' ? 'flood' : state.tideState === 'ebb' ? 'ebb' : 'calm'}`;
        tideIconEl.textContent = state.tideState === 'flood' ? '🌊' : state.tideState === 'ebb' ? '↺' : '✦';
        tideTimerEl.textContent = `${state.timeToTideShift.toFixed(1)}s`;

        const pct = Math.min(50, Math.abs(tf) * 50);
        if (tf >= 0) {
          tideBarEl.style.left = '50%';
          tideBarEl.style.width = `${pct}%`;
          tideBarEl.style.background = '#5bd2f0';
        } else {
          tideBarEl.style.left = `${50 - pct}%`;
          tideBarEl.style.width = `${pct}%`;
          tideBarEl.style.background = '#f4b767';
        }
      }

      // Objective & Boss Bar
      const lockedCount = state.planispheres.filter((p) => p.locked).length;
      const totalP = state.planispheres.length;
      const objEl = document.getElementById('hudObjective');
      if (state.boss && !state.boss.defeated) {
        objEl.textContent = `Shatter Blight Shields: ${lockedCount}/${totalP} Planispheres Aligned`;
        document.getElementById('hudBossBar').classList.remove('hidden');
        document.getElementById('hudBossFill').style.width = `${(state.boss.shields / state.boss.maxShields) * 100}%`;
      } else {
        document.getElementById('hudBossBar').classList.add('hidden');
        if (state.portal.open) {
          objEl.textContent = 'Sky Portal OPEN! Step into the luminous vortex!';
        } else {
          objEl.textContent = `Align Planispheres: ${lockedCount}/${totalP} Constellations Revealed`;
        }
      }
    }

    showGameOver(levelId, score, reason) {
      document.getElementById('goLevel').textContent = String(levelId);
      document.getElementById('goScore').textContent = String(Math.round(score));
      document.getElementById('gameOverReason').textContent = reason;
      this.showScreen('gameOver');
    }

    showLevelComplete(result) {
      document.getElementById('completeTitle').textContent = `Level ${result.levelId} Complete!`;
      const starsStr = [1, 2, 3].map((n) => (n <= result.stars ? '★' : '☆')).join(' ');
      document.getElementById('completeStars').textContent = starsStr;
      document.getElementById('lcBaseScore').textContent = String(result.baseScore);
      document.getElementById('lcBonusScore').textContent = `+${result.bonusScore}`;
      document.getElementById('lcSpecimens').textContent = `${result.specimens} / ${result.totalSpecimens}`;
      const lcTimeEl = document.getElementById('lcTime');
      if (lcTimeEl) lcTimeEl.textContent = this.formatTime(result.elapsedSec);
      document.getElementById('lcTotalScore').textContent = String(result.totalScore);
      this.showScreen('complete');
    }

    showFinalVictory(result, campaignSummary) {
      document.getElementById('vicLevelScore').textContent = String(result.totalScore);
      document.getElementById('vicTotalScore').textContent = campaignSummary.totalScore.toLocaleString();
      document.getElementById('vicStars').textContent = `${campaignSummary.totalStars} / ${campaignSummary.maxStars} ★`;
      this.showScreen('victory');
    }
  }

  global.HerbariumGame = global.HerbariumGame || {};
  global.HerbariumGame.UI = UIController;
})(typeof window !== 'undefined' ? window : globalThis);

