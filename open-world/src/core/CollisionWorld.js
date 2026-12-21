
export class CollisionWorld {
  constructor() {
    this.aabbs = [];
    this.circles = [];
    this.groundHeight = 0;
    this.surfaceType = 'sidewalk';
    this.bounds = null;
  }

  update(colliderData) {
    if (!colliderData) return;

    this.aabbs = colliderData.aabbs || [];
    this.circles = colliderData.circles || [];
    this.groundHeight = colliderData.groundHeight ?? 0;
    this.surfaceType = colliderData.surfaceType || 'sidewalk';
    this.bounds = colliderData.bounds || null;
  }

  resolvePlayer(x, z, radius = 0.45) {
    let newX = x;
    let newZ = z;

    for (let pass = 0; pass < 3; pass++) {
      for (const box of this.aabbs) {
        const closestX = Math.max(box.minX, Math.min(newX, box.maxX));
        const closestZ = Math.max(box.minZ, Math.min(newZ, box.maxZ));

        const dx = newX - closestX;
        const dz = newZ - closestZ;
        const distSq = dx * dx + dz * dz;

        if (distSq < radius * radius) {
          if (distSq < 0.000001) {
            const left = Math.abs(newX - box.minX);
            const right = Math.abs(box.maxX - newX);
            const top = Math.abs(newZ - box.minZ);
            const bottom = Math.abs(box.maxZ - newZ);
            const min = Math.min(left, right, top, bottom);

            if (min === left) newX = box.minX - radius;
            else if (min === right) newX = box.maxX + radius;
            else if (min === top) newZ = box.minZ - radius;
            else newZ = box.maxZ + radius;
          } else {
            const dist = Math.sqrt(distSq);
            const overlap = radius - dist;
            newX += (dx / dist) * overlap;
            newZ += (dz / dist) * overlap;
          }
        }
      }

      for (const c of this.circles) {
        const dx = newX - c.x;
        const dz = newZ - c.z;
        const dist = Math.hypot(dx, dz);
        const minDist = radius + c.radius;

        if (dist < minDist) {
          if (dist < 0.0001) {
            newX += minDist;
          } else {
            const overlap = minDist - dist;
            newX += (dx / dist) * overlap;
            newZ += (dz / dist) * overlap;
          }
        }
      }
    }

    if (this.bounds) {
      newX = Math.max(this.bounds.minX + radius, Math.min(newX, this.bounds.maxX - radius));
      newZ = Math.max(this.bounds.minZ + radius, Math.min(newZ, this.bounds.maxZ - radius));
    }

    return {
      x: newX,
      z: newZ,
      groundHeight: this.groundHeight,
      surfaceType: this.surfaceType
    };
  }

  resolveVehicle(x, z, radius = 1.1) {
    return this.resolvePlayer(x, z, radius);
  }
}
