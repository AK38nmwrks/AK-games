/**
 * AK Games — src/entities/PlayerView.js
 *
 * Représentation visuelle du joueur : personnage low-poly animé procéduralement.
 * Coût : 10 meshes, 1 matériau partagé (couleurs par sommet), aucune allocation par frame.
 */

import { BONES, DIM, buildBoneGeometry } from './CharacterMesh.js';
import { CharacterAnimator } from './CharacterAnimator.js';

export class PlayerView {
  constructor(THREE, scene, player) {
    this.THREE = THREE;
    this.scene = scene;

    this.animator = new CharacterAnimator();

    this.material = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.75,
      metalness: 0.0
    });

    this.root = new THREE.Group();
    this.root.name = 'player_view';
    this.body = new THREE.Group();
    this.body.name = 'player_body';
    this.root.add(this.body);

    this.group = this.root;
    this.bones = { body: this.body };
    this.geometries = [];

    for (const spec of BONES) {
      const data = buildBoneGeometry(spec.parts);
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(data.positions, 3));
      geometry.setAttribute('normal', new THREE.BufferAttribute(data.normals, 3));
      geometry.setAttribute('color', new THREE.BufferAttribute(data.colors, 3));
      geometry.setIndex(new THREE.BufferAttribute(data.indices, 1));
      this.geometries.push(geometry);

      const bone = new THREE.Group();
      bone.name = `bone_${spec.name}`;
      bone.position.set(spec.pivot[0], spec.pivot[1], spec.pivot[2]);
      bone.add(new THREE.Mesh(geometry, this.material));

      const parent = this.bones[spec.parent];
      if (!parent) throw new Error(`[PlayerView] os parent introuvable : ${spec.parent}`);
      parent.add(bone);
      this.bones[spec.name] = bone;
    }

    scene.add(this.root);

    this._hasPrev = false;
    this._prevX = 0;
    this._prevZ = 0;
    this._lastClock = null;
    this.speed = 0;

    if (player) this.sync(player, 0);
  }

  sync(player, delta) {
    let dt = delta;
    if (dt === undefined) {
      const now = performance.now();
      dt = this._lastClock === null ? 0 : (now - this._lastClock) / 1000;
      this._lastClock = now;
    }

    const facingYaw = player.facingYaw ?? player.yaw ?? 0;
    const isGrounded = player.isGrounded ?? player.grounded ?? true;
    const verticalVelocity = player.verticalVelocity ?? player.vy ?? 0;

    this.root.position.set(player.x, player.y, player.z);
    this.root.rotation.y = facingYaw;

    let speed = 0;
    if (this._hasPrev && dt > 1e-4) {
      const dist = Math.hypot(player.x - this._prevX, player.z - this._prevZ);
      if (dist < 3) speed = dist / dt;
    }
    this._prevX = player.x;
    this._prevZ = player.z;
    this._hasPrev = true;
    this.speed = speed;

    const pose = this.animator.update(
      { speed, grounded: isGrounded, vy: verticalVelocity },
      dt
    );

    const b = this.bones;
    b.body.position.y = pose.bodyY;

    b.upper.position.y = DIM.hipHeight + pose.breath;
    b.upper.rotation.set(pose.upperLean, pose.upperTwist, 0);
    b.head.rotation.x = pose.headX;

    b.armL.rotation.set(pose.shoulderL, 0, pose.rollL);
    b.armR.rotation.set(pose.shoulderR, 0, pose.rollR);
    b.foreArmL.rotation.x = pose.elbowL;
    b.foreArmR.rotation.x = pose.elbowR;

    b.legL.rotation.x = pose.hipL;
    b.legR.rotation.x = pose.hipR;
    b.shinL.rotation.x = -pose.kneeL;
    b.shinR.rotation.x = -pose.kneeR;
  }

  dispose() {
    if (this.scene) this.scene.remove(this.root);
    for (const g of this.geometries) g.dispose();
    this.geometries.length = 0;
    this.material.dispose();
  }
}
