
export class CameraController {
  constructor(camera, THREE, options = {}) {
    if (!camera) {
      throw new Error('[CameraController] Une caméra Three.js est requise.');
    }

    this.camera = camera;
    this.THREE = THREE || (typeof window !== 'undefined' ? window.THREE : null);

    this.yaw = options.yaw ?? 0;
    this.pitch = options.pitch ?? 0.22;
    this.minPitch = options.minPitch ?? -0.45;
    this.maxPitch = options.maxPitch ?? 1.15;

    this.distance = options.distance ?? 7.5;
    this.minDistance = options.minDistance ?? 1.8;
    this.pivotHeight = options.pivotHeight ?? 1.5;
    this.followLambda = options.followLambda ?? 14;
    this.invertX = Boolean(options.invertX);
    this.invertY = Boolean(options.invertY);

    this.pivot = {
      x: options.x ?? 0,
      y: options.y ?? this.pivotHeight,
      z: options.z ?? 0
    };

    this._initialized = false;
  }

  _clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  snapTo(x, y, z) {
    const groundY = Number.isFinite(y) ? y : 0;

    this.pivot.x = x ?? 0;
    this.pivot.y = groundY + this.pivotHeight;
    this.pivot.z = z ?? 0;

    this._initialized = true;
    this._applyTransform(this.distance);
  }

  updateLook(input, delta = 0.016) {
    const dt = Math.min(Math.max(delta, 0), 0.05);

    if (!input || typeof input.consumeLook !== 'function' || dt === 0) {
      return;
    }

    const look = input.consumeLook();
    const sx = this.invertX ? -1 : 1;
    const sy = this.invertY ? -1 : 1;

    this.yaw -= (look.x || 0) * sx;
    this.pitch = this._clamp(
      this.pitch + (look.y || 0) * sy,
      this.minPitch,
      this.maxPitch
    );
  }

  _computeSafeDistance(targetX, targetY, targetZ, dirX, dirY, dirZ, collisionWorld) {
    let safeDist = this.distance;

    const colliders = collisionWorld?.activeColliders || collisionWorld;
    if (!colliders) return safeDist;

    const steps = 8;
    const margin = 0.35;

    for (let i = 1; i <= steps; i++) {
      const d = (this.distance * i) / steps;

      const px = targetX + dirX * d;
      const py = targetY + dirY * d;
      const pz = targetZ + dirZ * d;

      if (py <= 0.25) {
        safeDist = Math.min(safeDist, Math.max(this.minDistance, d - margin));
        break;
      }

      const aabbs = colliders.aabbs || [];
      let blocked = false;

      for (const b of aabbs) {
        const h = b.height ?? 12;

        if (
          px >= b.minX - margin && px <= b.maxX + margin &&
          pz >= b.minZ - margin && pz <= b.maxZ + margin &&
          py <= h + margin
        ) {
          blocked = true;
          break;
        }
      }

      if (!blocked) {
        const circles = colliders.circles || [];

        for (const c of circles) {
          const r = (c.radius ?? 0.55) + margin;
          const h = c.height ?? 7;

          if (py <= h && Math.hypot(px - c.x, pz - c.z) <= r) {
            blocked = true;
            break;
          }
        }
      }

      if (blocked) {
        safeDist = Math.min(safeDist, Math.max(this.minDistance, d - margin));
        break;
      }
    }

    return safeDist;
  }

  _applyTransform(dist) {
    const cosPitch = Math.cos(this.pitch);
    const sinPitch = Math.sin(this.pitch);
    const sinYaw = Math.sin(this.yaw);
    const cosYaw = Math.cos(this.yaw);

    const dirX = sinYaw * cosPitch;
    const dirY = sinPitch;
    const dirZ = cosYaw * cosPitch;

    const camX = this.pivot.x + dirX * dist;
    const camY = this.pivot.y + dirY * dist;
    const camZ = this.pivot.z + dirZ * dist;

    this.camera.position.set(camX, camY, camZ);
    this.camera.lookAt(this.pivot.x, this.pivot.y, this.pivot.z);
  }

  follow(player, collisionWorld = null, delta = 0.016) {
    const dt = Math.min(Math.max(delta, 0), 0.05);

    const px = player?.x ?? player?.position?.x ?? 0;
    const py = player?.y ?? player?.position?.y ?? 0;
    const pz = player?.z ?? player?.position?.z ?? 0;

    if (!this._initialized) {
      this.snapTo(px, py, pz);
      return;
    }

    const targetX = px;
    const targetY = py + this.pivotHeight;
    const targetZ = pz;

    const alpha = 1 - Math.exp(-this.followLambda * dt);

    this.pivot.x += (targetX - this.pivot.x) * alpha;
    this.pivot.y += (targetY - this.pivot.y) * alpha;
    this.pivot.z += (targetZ - this.pivot.z) * alpha;

    const cosPitch = Math.cos(this.pitch);
    const sinPitch = Math.sin(this.pitch);
    const sinYaw = Math.sin(this.yaw);
    const cosYaw = Math.cos(this.yaw);

    const safeDist = this._computeSafeDistance(
      this.pivot.x,
      this.pivot.y,
      this.pivot.z,
      sinYaw * cosPitch,
      sinPitch,
      cosYaw * cosPitch,
      collisionWorld
    );

    this._applyTransform(safeDist);
  }

  update(player, input, delta = 0.016, collisionWorld = null) {
    this.updateLook(input, delta);
    this.follow(player, collisionWorld, delta);
  }
}
