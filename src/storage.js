(function (global) {
  'use strict';

  const STORAGE_KEY = 'herbarium_planisphere_save_v1';

  const DEFAULT_SAVE = {
    unlockedLevel: 1,
    levels: {
      // [levelId]: { completed: false, bestScore: 0, stars: 0, bestSpecimens: 0, bestTime: null }
    },
    settings: {
      sfx: true,
      ambience: true,
      touchMode: 'auto', // 'auto' | 'on' | 'off'
      snapAssist: true,
      reducedMotion: false
    }
  };

  function cloneDefault() {
    return JSON.parse(JSON.stringify(DEFAULT_SAVE));
  }

  function load() {
    try {
      const raw = global.localStorage ? global.localStorage.getItem(STORAGE_KEY) : null;
      if (!raw) return cloneDefault();
      const parsed = JSON.parse(raw);
      const base = cloneDefault();
      base.unlockedLevel = Math.max(1, Math.min(6, Number(parsed.unlockedLevel) || 1));
      if (parsed.levels && typeof parsed.levels === 'object') {
        base.levels = parsed.levels;
      }
      if (parsed.settings && typeof parsed.settings === 'object') {
        base.settings = Object.assign(base.settings, parsed.settings);
      }
      return base;
    } catch (e) {
      return cloneDefault();
    }
  }

  function save(data) {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      }
    } catch (e) {
      // Ignore storage quota / private mode errors gracefully
    }
  }

  function recordLevelWin(levelId, score, stars, specimens, elapsedSec, totalLevels) {
    const data = load();
    const key = String(levelId);
    const prev = data.levels[key] || {
      completed: false,
      bestScore: 0,
      stars: 0,
      bestSpecimens: 0,
      bestTime: null
    };

    data.levels[key] = {
      completed: true,
      bestScore: Math.max(prev.bestScore || 0, Math.round(score)),
      stars: Math.max(prev.stars || 0, stars),
      bestSpecimens: Math.max(prev.bestSpecimens || 0, specimens),
      bestTime: prev.bestTime == null ? elapsedSec : Math.min(prev.bestTime, elapsedSec)
    };

    if (levelId >= data.unlockedLevel && levelId < totalLevels) {
      data.unlockedLevel = levelId + 1;
    }

    save(data);
    return data;
  }

  function updateSettings(partial) {
    const data = load();
    data.settings = Object.assign({}, data.settings, partial);
    save(data);
    return data;
  }

  function resetAll() {
    const fresh = cloneDefault();
    save(fresh);
    return fresh;
  }

  function getLevelRecord(levelId) {
    const data = load();
    return data.levels[String(levelId)] || null;
  }

  function getCampaignSummary(totalLevels) {
    const data = load();
    let totalScore = 0;
    let totalStars = 0;
    let clearedCount = 0;
    for (let i = 1; i <= totalLevels; i++) {
      const rec = data.levels[String(i)];
      if (rec && rec.completed) {
        clearedCount++;
        totalScore += rec.bestScore || 0;
        totalStars += rec.stars || 0;
      }
    }
    return {
      unlockedLevel: data.unlockedLevel,
      clearedCount,
      totalScore,
      totalStars,
      maxStars: totalLevels * 3,
      levels: data.levels,
      settings: data.settings
    };
  }

  global.HerbariumGame = global.HerbariumGame || {};
  global.HerbariumGame.Storage = {
    load,
    save,
    recordLevelWin,
    updateSettings,
    resetAll,
    getLevelRecord,
    getCampaignSummary
  };
})(typeof window !== 'undefined' ? window : globalThis);

