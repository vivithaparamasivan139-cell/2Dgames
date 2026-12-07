import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

// Extract all element IDs from index.html so mock DOM reflects real markup
const allIds = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);

function makeMockElement(id) {
  const listeners = new Map();
  const classes = new Set();
  const el = {
    id,
    textContent: '',
    innerHTML: '',
    value: 'auto',
    checked: true,
    disabled: false,
    width: 960,
    height: 600,
    style: {},
    children: [],
    parentElement: {
      getBoundingClientRect: () => ({ width: 960, height: 600, left: 0, top: 0 })
    },
    classList: {
      add: (...c) => c.forEach((k) => classes.add(k)),
      remove: (...c) => c.forEach((k) => classes.delete(k)),
      contains: (k) => classes.has(k)
    },
    setAttribute: () => {},
    getBoundingClientRect: () => ({ width: 960, height: 600, left: 0, top: 0 }),
    setPointerCapture: () => {},
    appendChild: (child) => { el.children.push(child); },
    addEventListener: (ev, fn) => {
      if (!listeners.has(ev)) listeners.set(ev, []);
      listeners.get(ev).push(fn);
    },
    click: () => {
      (listeners.get('click') || []).forEach((fn) => fn({ preventDefault: () => {} }));
    },
    getContext: () => ({
      save: () => {},
      restore: () => {},
      scale: () => {},
      translate: () => {},
      rotate: () => {},
      fillRect: () => {},
      strokeRect: () => {},
      beginPath: () => {},
      closePath: () => {},
      moveTo: () => {},
      lineTo: () => {},
      arc: () => {},
      ellipse: () => {},
      roundRect: () => {},
      quadraticCurveTo: () => {},
      fill: () => {},
      stroke: () => {},
      fillText: () => {},
      drawImage: () => {},
      setLineDash: () => {},
      createLinearGradient: () => ({ addColorStop: () => {} }),
      createRadialGradient: () => ({ addColorStop: () => {} })
    })
  };
  return el;
}

const domMap = new Map();
for (const id of allIds) domMap.set(id, makeMockElement(id));

const store = new Map();
const winListeners = new Map();
const docListeners = new Map();

const context = {
  window: null,
  globalThis: null,
  navigator: { maxTouchPoints: 0 },
  document: {
    hidden: false,
    getElementById: (id) => domMap.get(id) || makeMockElement(id),
    createElement: (tag) => makeMockElement(tag),
    addEventListener: (ev, fn) => {
      if (!docListeners.has(ev)) docListeners.set(ev, []);
      docListeners.get(ev).push(fn);
    }
  },
  localStorage: {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k)
  },
  performance: { now: () => Date.now() },
  setTimeout,
  clearTimeout,
  requestAnimationFrame: () => 1,
  addEventListener: (ev, fn) => {
    if (!winListeners.has(ev)) winListeners.set(ev, []);
    winListeners.get(ev).push(fn);
  },
  console
};
context.window = context;
context.globalThis = context;
vm.createContext(context);

// Load all 8 scripts in exact index.html order
const scriptPaths = [...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map((m) => m[1]);
assert.equal(scriptPaths.length, 8, 'Expected 8 scripts in index.html');
for (const rel of scriptPaths) {
  assert.ok(fs.existsSync(path.join(root, rel)), `Missing script: ${rel}`);
  const code = fs.readFileSync(path.join(root, rel), 'utf8');
  vm.runInContext(code, context, { filename: rel });
}

// Fire DOMContentLoaded to boot GameEngine
(winListeners.get('DOMContentLoaded') || []).forEach((fn) => fn());

const { Constants, Levels, Storage, Entities, Engine } = context.HerbariumGame;
assert.ok(Engine, 'GameEngine should initialize on DOMContentLoaded');
assert.equal(Engine.gameState, 'MENU');

// 1. Validate all 6 level definitions
assert.equal(Levels.length, 6);
for (const lvl of Levels) {
  const specimens = lvl.collectibles.filter((c) => c.type === 'specimen');
  assert.equal(specimens.length, 3, `Level ${lvl.id} must have 3 specimens`);
  for (const obs of lvl.obstacles) {
    assert.equal(Entities.MathUtil.circleRectCollide(lvl.playerSpawn.x, lvl.playerSpawn.y, 16, obs), false);
    assert.equal(Entities.MathUtil.circleRectCollide(lvl.portal.x, lvl.portal.y, 16, obs), false);
  }
  for (const col of lvl.collectibles) {
    assert.ok(col.x >= 45 && col.x <= Constants.WORLD_WIDTH - 45);
    assert.ok(col.y >= 45 && col.y <= Constants.WORLD_HEIGHT - 45);
    for (const obs of lvl.obstacles) {
      assert.equal(Entities.MathUtil.circleRectCollide(col.x, col.y, 8, obs), false);
    }
  }
}
console.log('✓ All 6 level geometries, spawns, obstacles, and collectibles validated.');

// 2. Test UI Navigation, Pause, Restart, Settings & Level Selection Lock/Unlock
domMap.get('btnHowToPlay').click();
assert.ok(domMap.get('screenGuide').classList.contains('active'));
domMap.get('btnGuideBack').click();
assert.ok(domMap.get('screenMenu').classList.contains('active'));

domMap.get('btnSettings').click();
assert.ok(domMap.get('screenSettings').classList.contains('active'));
domMap.get('btnSettingsBack').click();
assert.ok(domMap.get('screenMenu').classList.contains('active'));

domMap.get('btnLevelSelect').click();
assert.ok(domMap.get('screenLevels').classList.contains('active'));
const levelCards = domMap.get('levelGrid').children;
assert.equal(levelCards.length, 6, 'Level selection must display all 6 levels');
assert.equal(levelCards[0].disabled, false, 'Level 1 must be unlocked');
for (let i = 1; i < 6; i++) {
  assert.equal(levelCards[i].disabled, true, `Level ${i + 1} must initially be locked`);
}
domMap.get('btnLevelsBack').click();
console.log('✓ Main Menu, Field Guide, Settings, and Level Selection lock states verified.');

// 3. Play-through simulation of ALL 6 LEVELS via Engine.update(dt)
for (let lvlId = 1; lvlId <= 6; lvlId++) {
  Engine.startLevel(lvlId);
  assert.equal(Engine.gameState, 'PLAYING');
  assert.equal(Engine.state.level.id, lvlId);

  // Test Pause -> Resume -> Restart on Level 1
  if (lvlId === 1) {
    Engine.pauseGame();
    assert.equal(Engine.gameState, 'PAUSED');
    Engine.resumeGame();
    assert.equal(Engine.gameState, 'PLAYING');
    domMap.get('btnHudRestart').click();
    assert.equal(Engine.gameState, 'PLAYING');
  }

  // Solve every planisphere using spin-driven logic across tide reversals
  const state = Engine.state;
  for (const node of state.planispheres) {
    // Move player to the planisphere
    state.player.x = node.x;
    state.player.y = node.y + 20;

    // Spin each ring until aligned
    for (let rIdx = 0; rIdx < node.rings.length; rIdx++) {
      node.activeRingIndex = rIdx;
      let guard = 0;
      while (!node.rings[rIdx].aligned && guard < 400) {
        Engine.handleDirectDialRotate(node.id, 4);
        guard++;
      }
      assert.ok(node.rings[rIdx].aligned, `Level ${lvlId} ${node.name} ring ${rIdx} failed to align`);
    }

    // If tide-locked, advance Engine.update(dt) until matching tide locks it
    let tideGuard = 0;
    while (!node.locked && tideGuard < 350) {
      // Keep player safely away from spores while waiting for tide reversal
      state.player.invulnTimer = 1.0;
      Engine.update(0.05);
      tideGuard++;
    }
    assert.ok(node.locked, `Level ${lvlId} ${node.name} failed to lock (tideLock=${node.tideLock})`);
  }

  // Verify boss defeated in Level 6
  if (lvlId === 6) {
    assert.equal(state.boss.defeated, true, 'Level 6 Boss must be defeated when all 4 shields shatter');
  }

  // Tick once so Sky Portal opens
  Engine.update(0.05);
  assert.equal(state.portal.open, true, `Level ${lvlId} Sky Portal should open once planispheres lock`);

  // Step into the Sky Portal to complete the level
  state.player.x = state.portal.x;
  state.player.y = state.portal.y;
  Engine.update(0.05);

  if (lvlId < 6) {
    assert.equal(Engine.gameState, 'LEVEL_COMPLETE', `Level ${lvlId} should enter LEVEL_COMPLETE`);
    assert.equal(Storage.load().unlockedLevel, lvlId + 1, `Completing Level ${lvlId} must unlock Level ${lvlId + 1}`);
  } else {
    assert.equal(Engine.gameState, 'VICTORY', 'Level 6 completion must trigger Final Victory Screen');
  }
}
console.log('✓ Full engine simulation completed all 6 levels (including gear links, tide locks, boss shields & victory).');

// 4. Test Game Over state & Retry
Engine.startLevel(2);
Engine.state.player.invulnTimer = 0;
for (let k = 0; k < 4; k++) {
  Engine.state.player.invulnTimer = 0;
  Engine.state.player.damage(1);
}
// Trigger collision & health depletion check via spore hit
Engine.state.player.hp = 1;
Engine.state.player.invulnTimer = 0;
Engine.state.player.x = Engine.state.spores[0].x;
Engine.state.player.y = Engine.state.spores[0].y;
Engine.state.spores[0].activeHazard = true;
Engine.update(0.016);
assert.equal(Engine.gameState, 'GAME_OVER', 'Depleting vitality via spore contact must trigger GAME_OVER');
domMap.get('btnRetry').click();
assert.equal(Engine.gameState, 'PLAYING', 'Retry button must restart the level');
assert.equal(Engine.state.player.hp, Engine.state.level.playerMaxHp);
console.log('✓ Game Over & Retry flow verified.');

// Clean up test save state
Storage.resetAll();

// 5. Focused Level 1 & Level 2 mechanics verification
Engine.startLevel(1);
assert.equal(Engine.state.level.tide.enabled, false, 'Level 1 tutorial should disable tide current push');
assert.equal(Engine.state.planispheres.length, 1, 'Level 1 should have 1 Silver Fern planisphere');

Engine.startLevel(2);
assert.equal(Engine.state.level.tide.enabled, true, 'Level 2 must enable reversing tide currents');
const l2Rider = Engine.state.spores.find((s) => s.type === 'tideRider');
assert.ok(l2Rider, 'Level 2 must include tideRider spores');
const xStart = l2Rider.x;
l2Rider.update(0.25, 1, Engine.state.player, []);
assert.notEqual(l2Rider.x, xStart, 'Level 2 tideRider must move during Flood tide');
console.log('✓ Level 1 tutorial & Level 2 tide-rider physics verified.');

// 6. Focused Level 3 gear coupling & Level 4 tide-lock assertions
Engine.startLevel(3);
const l3P1 = Engine.state.planispheres[0];
const l3P2 = Engine.state.planispheres[1];
const p2Before = l3P2.rings[0].angle;
l3P1.rotateActiveRing(1, 0.4, Engine.state.planispheres, true, 'flood');
assert.notEqual(l3P2.rings[0].angle, p2Before, 'Level 3 Planisphere A must gear-drive Planisphere B');

Engine.startLevel(4);
const floodDial = Engine.state.planispheres.find((p) => p.tideLock === 'flood');
const ebbDial = Engine.state.planispheres.find((p) => p.tideLock === 'ebb');
assert.ok(floodDial && ebbDial, 'Level 4 must have both Flood-locked and Ebb-locked dials');
floodDial.rings[0].angle = floodDial.rings[0].targetAngle;
floodDial.evaluateAlignment(true, 'ebb');
assert.equal(floodDial.locked, false, 'Flood-locked dial must stay unlocked during Ebb');
floodDial.evaluateAlignment(true, 'flood');
assert.equal(floodDial.locked, true, 'Flood-locked dial must seal during Flood');
console.log('✓ Level 3 gear coupling & Level 4 phase-locked tide dials verified.');

// 7. Focused Level 5 spore-haze & Level 6 boss shield assertions
Engine.startLevel(5);
const l5Dial = Engine.state.planispheres[0];
const orbitSpore = Engine.state.spores.find((s) => s.type === 'orbit');
assert.ok(orbitSpore, 'Level 5 must include orbiting spore-cyclones');
orbitSpore.x = l5Dial.x;
orbitSpore.y = l5Dial.y;
Engine.update(0.016);
assert.ok(l5Dial.hazeTimer > 0, 'Spore passing over unsealed Level 5 dial should apply spore haze');

Engine.startLevel(6);
assert.equal(Engine.state.boss.shields, 4, 'Level 6 Mycelial Apex must start with 4 Blight Shields');
const zDial = Engine.state.planispheres[0];
zDial.rings.forEach((r) => { r.angle = r.targetAngle; });
Engine.handlePlanisphereEvents(zDial, { newlyAlignedRing: true, newlyLocked: true });
assert.equal(Engine.state.boss.shields, 3, 'Locking a Zenith Planisphere must shatter 1 Boss shield');
console.log('✓ Level 5 spore-haze & Level 6 boss shield mechanics verified.');

// 8. Verify reducedMotion, mute toggle, getLevelRecord & SkyPortal shockwave
Storage.recordLevelWin(1, 1450, 3, 3, 28.4, Levels.length);
const rec1 = Storage.getLevelRecord(1);
assert.ok(rec1 && rec1.bestScore === 1450 && rec1.bestTime === 28.4, 'getLevelRecord must return saved metrics');

Engine.applySettings(Storage.updateSettings({ reducedMotion: true }).settings);
assert.equal(Engine.renderer.reducedMotion, true, 'Renderer must reflect reducedMotion setting');

Engine.startLevel(1);
const initialSfx = Engine.settings.sfx;
Engine.toggleMute();
assert.equal(Engine.settings.sfx, !initialSfx, 'toggleMute must flip audio preference');
Engine.toggleMute();

Engine.state.portal.open = true;
Engine.state.portal.update(0.25);
assert.ok(Engine.state.portal.shockwave > 0, 'Open SkyPortal must advance shockwave animation');
console.log('✓ Settings, getLevelRecord, mute toggle, and portal shockwave verified.');

Storage.resetAll();
console.log('ALL FULL-ENGINE VERIFICATION TESTS PASSED!');
