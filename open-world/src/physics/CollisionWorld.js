
export class CollisionWorld {
  constructor(options = {}) {
    this.aabbs = [];
    this.circles = [];
    this.groundHeight = 0;
    this.surfaceType = 'sidewalk';

    this.bounds = options.bounds || null;
  }

  update(colliderData) {
    if (!colliderData) return;

    this.aabbs = colliderData.aabbs || [];
    this.circles = colliderData.circles || [];

    this.groundHeight = colliderData.groundHeight ?? 0;
    this.surfaceType = colliderData.surfaceType || 'sidewalk';

    // On conserve les limites définies au constructeur
    // si le monde ne fournit pas de nouvelles limites.
    if (colliderData.bounds) {
      this.bounds = colliderData.bounds;
    }
  }
