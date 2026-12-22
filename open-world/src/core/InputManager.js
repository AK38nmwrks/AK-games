
export class InputManager {
  constructor(domElement = window) {
    this.dom = domElement;
    this.eventTarget =
      domElement && typeof domElement.addEventListener === 'function'
        ? domElement
        : window;

    this.moveX = 0;
    this.moveZ = 0;
    this.lookX = 0;
    this.lookY = 0;

    this.accelerate = false;
    this.brake = false;
    this.jump = false;
    this.sprint = false;
    this.interact = false;
    this.pause = false;

    this.keys = Object.create(null);

    this.pointerDown = false;
    this.activePointerId = null;
    this.lastPointerX = 0;
    this.lastPointerY = 0;
    this.lookSensitivity = 0.0022;

    // Suivi du curseur souris sans clic.
    this.mouseWasInside = false;
    this.lastMouseX = 0;
    this.lastMouseY = 0;

    this.joystickActive = false;
    this.joystickX = 0;
    this.joystickY = 0;
    this.touchSprint = false;

    this.context = 'onFoot';

    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onPointerDown = this._onPointerDown.bind(this);
    this._onPointerUp = this._onPointerUp.bind(this);
    this._onPointerMove = this._onPointerMove.bind(this);
    this._onPointerCancel = this._onPointerCancel.bind(this);
    this._onBlur = this._onBlur.bind(this);
    this._onContextMenu = (e) => e.preventDefault();

    this._setupListeners();
  }

  _setupListeners() {
    if (this.dom && this.dom.style) {
      this.dom.style.touchAction = 'none';
    }

    window.addEventListener('keydown', this._onKeyDown, { passive: false });
    window.addEventListener('keyup', this._onKeyUp);

    this.eventTarget.addEventListener('pointerdown', this._onPointerDown);

    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointercancel', this._onPointerCancel);
    window.addEventListener('blur', this._onBlur);

    if (this.dom && typeof this.dom.addEventListener === 'function') {
      this.dom.addEventListener('contextmenu', this._onContextMenu);
    }
  }

  dispose() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);

    this.eventTarget.removeEventListener('pointerdown', this._onPointerDown);

    window.removeEventListener('pointerup', this._onPointerUp);
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointercancel', this._onPointerCancel);
    window.removeEventListener('blur', this._onBlur);

    if (this.dom && typeof this.dom.removeEventListener === 'function') {
      this.dom.removeEventListener('contextmenu', this._onContextMenu);
    }
  }

  _onBlur() {
    this.keys = Object.create(null);

    this.pointerDown = false;
    this.activePointerId = null;
    this.mouseWasInside = false;

    this.joystickActive = false;
    this.touchSprint = false;

    this.moveX = 0;
    this.moveZ = 0;
    this.lookX = 0;
    this.lookY = 0;

    this.sprint = false;
    this.accelerate = false;
    this.brake = false;
  }

  _onKeyDown(e) {
    this.keys[e.code] = true;

    if (
      ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)
    ) {
      e.preventDefault();
    }

    if (e.code === 'KeyE') this.interact = true;

    if ((e.code === 'KeyP' || e.code === 'Escape') && !e.repeat) {
      this.pause = true;
    }

    if (e.code === 'Space' && this.context === 'onFoot' && !e.repeat) {
      this.jump = true;
    }
  }

  _onKeyUp(e) {
    this.keys[e.code] = false;
  }

  _onPointerDown(e) {
    if (this.pointerDown) return;

    this.pointerDown = true;
    this.activePointerId = e.pointerId ?? null;

    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;

    if (
      this.dom &&
      typeof this.dom.setPointerCapture === 'function' &&
      e.pointerId !== undefined
    ) {
      try {
        this.dom.setPointerCapture(e.pointerId);
      } catch (_err) {}
    }
  }

  _onPointerMove(e) {
    // SOURIS / PAVÉ TACTILE :
    // La caméra tourne sans avoir besoin de cliquer.
    if (e.pointerType === 'mouse') {
      if (this.dom && typeof this.dom.getBoundingClientRect === 'function') {
        const rect = this.dom.getBoundingClientRect();

        const inside =
          e.clientX >= rect.left &&
          e.clientX <= rect.right &&
          e.clientY >= rect.top &&
          e.clientY <= rect.bottom;

        if (!inside) {
          this.mouseWasInside = false;
          this.lastMouseX = e.clientX;
          this.lastMouseY = e.clientY;
          return;
        }
      }

      if (this.mouseWasInside) {
        const dx = e.clientX - this.lastMouseX;
        const dy = e.clientY - this.lastMouseY;

        this.lookX += dx * this.lookSensitivity;
        this.lookY += dy * this.lookSensitivity;
      }

      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
      this.mouseWasInside = true;

      return;
    }

    // ÉCRAN TACTILE / STYLET :
    // On conserve le déplacement du doigt avec contact.
    if (!this.pointerDown) return;

    if (
      this.activePointerId !== null &&
      e.pointerId !== undefined &&
      e.pointerId !== this.activePointerId
    ) {
      return;
    }

    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;

    this.lookX += dx * this.lookSensitivity;
    this.lookY += dy * this.lookSensitivity;

    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  }

  _onPointerUp(e) {
    if (
      this.activePointerId !== null &&
      e?.pointerId !== undefined &&
      e.pointerId !== this.activePointerId
    ) {
      return;
    }

    this.pointerDown = false;
    this.activePointerId = null;
  }

  _onPointerCancel(e) {
    if (
      this.activePointerId !== null &&
      e?.pointerId !== undefined &&
      e.pointerId !== this.activePointerId
    ) {
      return;
    }

    this.pointerDown = false;
    this.activePointerId = null;
  }

  setContext(ctx) {
    this.context = ctx === 'inVehicle' ? 'inVehicle' : 'onFoot';
  }

  setJoystick(x, y, active) {
    this.joystickActive = Boolean(active);
    this.joystickX = Number(x) || 0;
    this.joystickY = Number(y) || 0;
  }

  setSprint(value) {
    this.touchSprint = Boolean(value);
  }

  pressJump() {
    if (this.context === 'onFoot') this.jump = true;
  }

  update() {
    let ix = 0;
    let iz = 0;

    if (
      this.keys['KeyA'] ||
      this.keys['KeyQ'] ||
      this.keys['ArrowLeft']
    ) ix -= 1;

    if (
      this.keys['KeyD'] ||
      this.keys['ArrowRight']
    ) ix += 1;

    if (
      this.keys['KeyW'] ||
      this.keys['KeyZ'] ||
      this.keys['ArrowUp']
    ) iz -= 1;

    if (
      this.keys['KeyS'] ||
      this.keys['ArrowDown']
    ) iz += 1;

    if (this.joystickActive) {
      ix = this.joystickX;
      iz = this.joystickY;
    }

    const len = Math.hypot(ix, iz);

    if (len > 1) {
      ix /= len;
      iz /= len;
    }

    this.moveX = ix;
    this.moveZ = iz;

    this.accelerate = Boolean(
      this.keys['KeyW'] ||
      this.keys['KeyZ'] ||
      this.keys['ArrowUp'] ||
      (this.joystickActive && this.joystickY < -0.25)
    );

    this.brake = this.context === 'inVehicle' && Boolean(
      this.keys['KeyS'] ||
      this.keys['ArrowDown'] ||
      this.keys['Space'] ||
      (this.joystickActive && this.joystickY > 0.25)
    );

    this.sprint = Boolean(
      this.keys['ShiftLeft'] ||
      this.keys['ShiftRight'] ||
      this.touchSprint
    );
  }

  consumeLook() {
    const result = {
      x: this.lookX,
      y: this.lookY
    };

    this.lookX = 0;
    this.lookY = 0;

    return result;
  }

  consumeJump() {
    const value = this.jump;
    this.jump = false;
    return value;
  }

  consumeInteract() {
    const value = this.interact;
    this.interact = false;
    return value;
  }

  consumePause() {
    const value = this.pause;
    this.pause = false;
    return value;
  }
}
