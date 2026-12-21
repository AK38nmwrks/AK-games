// src/core/TouchControls.js
// Contrôles tactiles multitouch (joystick flottant à gauche, caméra à droite, bouton SAUT).

export class TouchControls {
  constructor(inputManager, options = {}) {
    if (!inputManager) {
      throw new Error('[TouchControls] Une instance de InputManager est requise.');
    }

    this.input = inputManager;
    this.root = options.root || (typeof document !== 'undefined' ? document.body : null);
    this.maxRadius = options.maxRadius ?? 52;
    this.sprintThreshold = options.sprintThreshold ?? 0.92;
    this.lookSensitivity = options.lookSensitivity ?? 0.0042;

    this.joystickPointerId = null;
    this.cameraPointerId = null;
    this.originX = 0;
    this.originY = 0;
    this.lastCamX = 0;
    this.lastCamY = 0;

    this._disposed = false;
    this._elements = {};

    this._onJoystickDown = this._onJoystickDown.bind(this);
    this._onJoystickMove = this._onJoystickMove.bind(this);
    this._onJoystickUp = this._onJoystickUp.bind(this);
    this._onCameraDown = this._onCameraDown.bind(this);
    this._onCameraMove = this._onCameraMove.bind(this);
    this._onCameraUp = this._onCameraUp.bind(this);
    this._onJumpDown = this._onJumpDown.bind(this);

    this._buildDom();
    this._bindEvents();
  }

  _buildDom() {
    if (!this.root || typeof document === 'undefined') return;

    const container = document.createElement('div');
    container.id = 'ak-touch-controls';
    container.style.cssText = [
      'position:fixed',
      'inset:0',
      'pointer-events:none',
      'z-index:25',
      'touch-action:none',
      'user-select:none',
      '-webkit-user-select:none'
    ].join(';');

    const camZone = document.createElement('div');
    camZone.style.cssText = [
      'position:absolute',
      'top:0',
      'right:0',
      'width:58%',
      'height:100%',
      'pointer-events:auto',
      'touch-action:none'
    ].join(';');

    const joyZone = document.createElement('div');
    joyZone.style.cssText = [
      'position:absolute',
      'left:max(18px, env(safe-area-inset-left))',
      'bottom:max(24px, env(safe-area-inset-bottom))',
      'width:150px',
      'height:150px',
      'border-radius:999px',
      'background:rgba(15,23,42,0.35)',
      'border:1px solid rgba(255,255,255,0.22)',
      'pointer-events:auto',
      'touch-action:none',
      'display:flex',
      'align-items:center',
      'justify-content:center'
    ].join(';');

    const knob = document.createElement('div');
    knob.style.cssText = [
      'width:58px',
      'height:58px',
      'border-radius:999px',
      'background:rgba(56,189,248,0.65)',
      'border:2px solid rgba(255,255,255,0.75)',
      'transform:translate(0px,0px)',
      'transition:transform 0.04s linear'
    ].join(';');
    joyZone.appendChild(knob);

    const jumpBtn = document.createElement('button');
    jumpBtn.type = 'button';
    jumpBtn.textContent = 'SAUT';
    jumpBtn.style.cssText = [
      'position:absolute',
      'right:max(22px, env(safe-area-inset-right))',
      'bottom:max(32px, env(safe-area-inset-bottom))',
      'width:78px',
      'height:78px',
      'border-radius:999px',
      'background:rgba(251,191,36,0.85)',
      'color:#0f172a',
      'font-weight:900',
      'font-size:13px',
      'letter-spacing:0.08em',
      'border:2px solid rgba(255,255,255,0.7)',
      'pointer-events:auto',
      'touch-action:none'
    ].join(';');

    container.appendChild(camZone);
    container.appendChild(joyZone);
    container.appendChild(jumpBtn);
    this.root.appendChild(container);

    this._elements = { container, camZone, joyZone, knob, jumpBtn };
  }

  _bindEvents() {
    const { joyZone, camZone, jumpBtn } = this._elements;
    if (!joyZone || !camZone || !jumpBtn) return;

    joyZone.addEventListener('pointerdown', this._onJoystickDown);
    window.addEventListener('pointermove', this._onJoystickMove);
    window.addEventListener('pointerup', this._onJoystickUp);
    window.addEventListener('pointercancel', this._onJoystickUp);

    camZone.addEventListener('pointerdown', this._onCameraDown);
    window.addEventListener('pointermove', this._onCameraMove);
    window.addEventListener('pointerup', this._onCameraUp);
    window.addEventListener('pointercancel', this._onCameraUp);

    jumpBtn.addEventListener('pointerdown', this._onJumpDown);
  }

  _resetJoystick() {
    this.joystickPointerId = null;
    if (this._elements.knob) {
      this._elements.knob.style.transform = 'translate(0px,0px)';
    }
    if (typeof this.input.setSprint === 'function') {
      this.input.setSprint(false);
    }
    this.input.setJoystick(0, 0, false);
  }

  _onJoystickDown(e) {
    if (this.joystickPointerId !== null) return;
    e.preventDefault();
    e.stopPropagation();
    this.joystickPointerId = e.pointerId;
    this.originX = e.clientX;
    this.originY = e.clientY;
    this._updateJoystick(e.clientX, e.clientY);
  }

  _onJoystickMove(e) {
    if (e.pointerId !== this.joystickPointerId) return;
    e.preventDefault();
    this._updateJoystick(e.clientX, e.clientY);
  }

  _updateJoystick(clientX, clientY) {
    const dx = clientX - this.originX;
    const dy = clientY - this.originY;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(dist, this.maxRadius);
    const angle = dist > 0.001 ? Math.atan2(dy, dx) : 0;

    const kx = Math.cos(angle) * clampedDist;
    const ky = Math.sin(angle) * clampedDist;

    if (this._elements.knob) {
      this._elements.knob.style.transform = `translate(${kx.toFixed(1)}px,${ky.toFixed(1)}px)`;
    }

    const mag = dist / this.maxRadius;
    const nx = mag > 0.08 ? Math.cos(angle) * Math.min(1, mag) : 0;
    const ny = mag > 0.08 ? Math.sin(angle) * Math.min(1, mag) : 0;

    this.input.setJoystick(nx, ny, true);
    if (typeof this.input.setSprint === 'function') {
      this.input.setSprint(mag >= this.sprintThreshold);
    }
  }

  _onJoystickUp(e) {
    if (e.pointerId !== this.joystickPointerId) return;
    this._resetJoystick();
  }

  _onCameraDown(e) {
    if (this.cameraPointerId !== null) return;
    e.preventDefault();
    this.cameraPointerId = e.pointerId;
    this.lastCamX = e.clientX;
    this.lastCamY = e.clientY;
  }

  _onCameraMove(e) {
    if (e.pointerId !== this.cameraPointerId) return;
    e.preventDefault();
    const dx = e.clientX - this.lastCamX;
    const dy = e.clientY - this.lastCamY;
    this.lastCamX = e.clientX;
    this.lastCamY = e.clientY;

    this.input.lookX += dx * this.lookSensitivity;
    this.input.lookY += dy * this.lookSensitivity;
  }

  _onCameraUp(e) {
    if (e.pointerId !== this.cameraPointerId) return;
    this.cameraPointerId = null;
  }

  _onJumpDown(e) {
    e.preventDefault();
    e.stopPropagation();
    if (typeof this.input.pressJump === 'function') {
      this.input.pressJump();
    } else {
      this.input.jump = true;
    }
  }

  setVisible(visible) {
    if (this._elements.container) {
      this._elements.container.style.display = visible ? 'block' : 'none';
    }
  }

  dispose() {
    if (this._disposed) return;
    this._disposed = true;

    const { joyZone, camZone, jumpBtn, container } = this._elements;
    if (joyZone) joyZone.removeEventListener('pointerdown', this._onJoystickDown);
    if (camZone) camZone.removeEventListener('pointerdown', this._onCameraDown);
    if (jumpBtn) jumpBtn.removeEventListener('pointerdown', this._onJumpDown);

    window.removeEventListener('pointermove', this._onJoystickMove);
    window.removeEventListener('pointerup', this._onJoystickUp);
    window.removeEventListener('pointercancel', this._onJoystickUp);
    window.removeEventListener('pointermove', this._onCameraMove);
    window.removeEventListener('pointerup', this._onCameraUp);
    window.removeEventListener('pointercancel', this._onCameraUp);

    this._resetJoystick();
    if (container && container.parentNode) {
      container.parentNode.removeChild(container);
    }
    this._elements = {};
  }
}
