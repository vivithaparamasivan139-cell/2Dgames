(function (global) {
  'use strict';

  class InputManager {
    constructor(canvas, renderer, callbacks) {
      this.canvas = canvas;
      this.renderer = renderer;
      this.callbacks = callbacks || {};

      this.keys = new Set();
      this.stickVec = { x: 0, y: 0 };
      this.stickPointerId = null;
      this.touchSpinDir = 0;
      this.dragState = null; // { pointerId, planisphereId, lastAngle }

      this.isTouchDevice =
        'ontouchstart' in window || (navigator.maxTouchPoints && navigator.maxTouchPoints > 0);

      this.bindKeyboard();
      this.bindTouchOverlay();
      this.bindCanvasPointer();
    }

    bindKeyboard() {
      window.addEventListener('keydown', (e) => {
        const code = e.code;
        if (
          ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)
        ) {
          e.preventDefault();
        }
        if (!this.keys.has(code)) {
          this.keys.add(code);
          if (code === 'Space' || code === 'KeyF') {
            this.callbacks.onSwitchRing && this.callbacks.onSwitchRing();
          } else if (code === 'Escape' || code === 'KeyP') {
            this.callbacks.onTogglePause && this.callbacks.onTogglePause();
          } else if (code === 'KeyR') {
            this.callbacks.onQuickRestart && this.callbacks.onQuickRestart();
          } else if (code === 'KeyM') {
            this.callbacks.onToggleMute && this.callbacks.onToggleMute();
          }
        }
      });

      window.addEventListener('keyup', (e) => {
        this.keys.delete(e.code);
      });
    }

    bindTouchOverlay() {
      const stickZone = document.getElementById('touchStickZone');
      const stickBase = document.getElementById('touchStickBase');
      const stickKnob = document.getElementById('touchStickKnob');
      const btnCCW = document.getElementById('btnTouchCCW');
      const btnCW = document.getElementById('btnTouchCW');
      const btnSwitch = document.getElementById('btnTouchSwitch');

      if (!stickZone || !stickBase || !stickKnob) return;

      const updateStick = (clientX, clientY) => {
        const rect = stickBase.getBoundingClientRect();
        const cx = rect.left + rect.width * 0.5;
        const cy = rect.top + rect.height * 0.5;
        const maxDist = rect.width * 0.42;
        let dx = clientX - cx;
        let dy = clientY - cy;
        const dist = Math.hypot(dx, dy);
        if (dist > maxDist) {
          dx = (dx / dist) * maxDist;
          dy = (dy / dist) * maxDist;
        }
        this.stickVec.x = dx / maxDist;
        this.stickVec.y = dy / maxDist;
        stickKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
      };

      const resetStick = () => {
        this.stickPointerId = null;
        this.stickVec.x = 0;
        this.stickVec.y = 0;
        stickKnob.style.transform = 'translate(-50%, -50%)';
      };

      stickZone.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.stickPointerId = e.pointerId;
        stickZone.setPointerCapture(e.pointerId);
        updateStick(e.clientX, e.clientY);
      });

      stickZone.addEventListener('pointermove', (e) => {
        if (e.pointerId !== this.stickPointerId) return;
        updateStick(e.clientX, e.clientY);
      });

      stickZone.addEventListener('pointerup', (e) => {
        if (e.pointerId === this.stickPointerId) resetStick();
      });
      stickZone.addEventListener('pointercancel', resetStick);

      const bindHoldSpin = (btn, dir) => {
        if (!btn) return;
        const start = (e) => {
          e.preventDefault();
          this.touchSpinDir = dir;
          btn.classList.add('pressed');
        };
        const end = () => {
          if (this.touchSpinDir === dir) this.touchSpinDir = 0;
          btn.classList.remove('pressed');
        };
        btn.addEventListener('pointerdown', start);
        btn.addEventListener('pointerup', end);
        btn.addEventListener('pointercancel', end);
        btn.addEventListener('pointerleave', end);
      };

      bindHoldSpin(btnCCW, -1);
      bindHoldSpin(btnCW, 1);

      if (btnSwitch) {
        btnSwitch.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          btnSwitch.classList.add('pressed');
          this.callbacks.onSwitchRing && this.callbacks.onSwitchRing();
        });
        const release = () => btnSwitch.classList.remove('pressed');
        btnSwitch.addEventListener('pointerup', release);
        btnSwitch.addEventListener('pointercancel', release);
      }
    }

    bindCanvasPointer() {
      this.canvas.addEventListener('pointerdown', (e) => {
        if (!this.callbacks.getNearbyPlanisphere) return;
        const worldPt = this.renderer.screenToWorld(e.clientX, e.clientY);
        const planisphere = this.callbacks.getNearbyPlanisphere(worldPt);
        if (!planisphere) return;
        const angle = Math.atan2(worldPt.y - planisphere.y, worldPt.x - planisphere.x);
        this.dragState = {
          pointerId: e.pointerId,
          planisphereId: planisphere.id,
          lastAngle: angle
        };
        this.canvas.setPointerCapture(e.pointerId);
      });

      this.canvas.addEventListener('pointermove', (e) => {
        if (!this.dragState || e.pointerId !== this.dragState.pointerId) return;
        if (!this.callbacks.onDirectDialRotate) return;
        const worldPt = this.renderer.screenToWorld(e.clientX, e.clientY);
        const target = this.callbacks.getPlanisphereById
          ? this.callbacks.getPlanisphereById(this.dragState.planisphereId)
          : null;
        if (!target) return;
        const nextAngle = Math.atan2(worldPt.y - target.y, worldPt.x - target.x);
        let deltaRad = nextAngle - this.dragState.lastAngle;
        while (deltaRad > Math.PI) deltaRad -= Math.PI * 2;
        while (deltaRad < -Math.PI) deltaRad += Math.PI * 2;
        this.dragState.lastAngle = nextAngle;
        const deltaDeg = (deltaRad * 180) / Math.PI;
        this.callbacks.onDirectDialRotate(target.id, deltaDeg);
      });

      const endDrag = (e) => {
        if (this.dragState && e.pointerId === this.dragState.pointerId) {
          this.dragState = null;
        }
      };
      this.canvas.addEventListener('pointerup', endDrag);
      this.canvas.addEventListener('pointercancel', endDrag);
    }

    getMoveVector() {
      let x = this.stickVec.x;
      let y = this.stickVec.y;

      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) y -= 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) y += 1;

      const mag = Math.hypot(x, y);
      if (mag > 1) {
        x /= mag;
        y /= mag;
      }
      return { x, y };
    }

    getSpinDirection() {
      let dir = this.touchSpinDir;
      if (this.keys.has('KeyQ') || this.keys.has('KeyZ')) dir -= 1;
      if (this.keys.has('KeyE') || this.keys.has('KeyX')) dir += 1;
      return Math.max(-1, Math.min(1, dir));
    }

    shouldShowTouchControls(touchMode) {
      if (touchMode === 'on') return true;
      if (touchMode === 'off') return false;
      return this.isTouchDevice || window.innerWidth <= 900;
    }

    clearTransient() {
      this.keys.clear();
      this.touchSpinDir = 0;
      this.dragState = null;
      this.stickVec.x = 0;
      this.stickVec.y = 0;
    }
  }

  global.HerbariumGame = global.HerbariumGame || {};
  global.HerbariumGame.Input = InputManager;
})(typeof window !== 'undefined' ? window : globalThis);

