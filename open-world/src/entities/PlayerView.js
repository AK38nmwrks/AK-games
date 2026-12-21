
/**
 * AK Games — src/entities/PlayerView.js
 * Représentation visuelle provisoire du joueur.
 */

export class PlayerView {
  constructor(THREE, scene, player) {
    this.THREE = THREE;
    this.scene = scene;

    const r = player?.radius ?? 0.45;
    const h = player?.height ?? 1.8;
    const bodyH = Math.max(0.01, h - 2 * r);

    this.group = new THREE.Group();
    this.group.name = 'player_view';

    this.bodyMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0369a1,
      roughness: 0.6
    });

    this.noseMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      roughness: 0.5
    });

    this.geometries = [
      new THREE.CylinderGeometry(r, r, bodyH, 12),
      new THREE.SphereGeometry(r, 12, 8),
      new THREE.BoxGeometry(0.22, 0.22, 0.34)
    ];

    const body = new THREE.Mesh(this.geometries[0], this.bodyMat);
    body.position.y = r + bodyH / 2;

    const bottom = new THREE.Mesh(this.geometries[1], this.bodyMat);
    bottom.position.y = r;

    const top = new THREE.Mesh(this.geometries[1], this.bodyMat);
    top.position.y = h - r;

    const nose = new THREE.Mesh(this.geometries[2], this.noseMat);
    nose.position.set(0, h - r - 0.1, -(r + 0.05));

    this.group.add(body, bottom, top, nose);
    scene.add(this.group);
  }

  sync(player) {
    this.group.position.set(player.x, player.y, player.z);
    this.group.rotation.y = player.yaw;
  }

  dispose() {
    if (this.scene) this.scene.remove(this.group);
    for (const g of this.geometries) g.dispose();
    this.bodyMat.dispose();
    this.noseMat.dispose();
  }
}

