/**
 * AK Games — src/entities/CharacterAnimator.js
 *
 * Animation procédurale du personnage (aucun fichier d'animation à charger).
 * Module PUR : aucune dépendance à Three.js (testable sous Node).
 */

import { DIM } from './CharacterMesh.js';

const TWO_PI = Math.PI * 2;
const JUMP_REF_SPEED = 7.5;

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const damp = (cur, target, lambda, dt) => cur + (target - cur) * (1 - Math.exp(-lambda * dt));

export function createPose() {
  return {
    bodyY: 0,
    breath: 0,
    upperLean: 0,
    upperTwist: 0,
    headX: 0,
    hipL: 0, hipR: 0,
    kneeL: 0, kneeR: 0,
    shoulderL: 0, shoulderR: 0,
    elbowL: 0, elbowR: 0,
    rollL: 0, rollR: 0
  };
}

export function legReach(hip, knee) {
  return DIM.thigh * Math.cos(hip) + DIM.shin * Math.cos(hip - knee);
}

export class CharacterAnimator {
  constructor() {
    this.pose = createPose();
    this.reset();

    this.walkStride = 1.9;
    this.runStride = 3.2;
    this.landDuration = 0.18;
  }

  reset() {
    this.time = 0;
    this.phase = 0;
    this.speed = 0;
    this.run = 0;
    this.air = 0;
    this.wasGrounded = true;
    this.airTime = 0;
    this.lastAirVy = 0;
    this.landT = 0;
    this.landStrength = 0;
    Object.assign(this.pose, createPose());
  }

  update(state, dt) {
    dt = clamp(dt, 0, 0.1);
    const p = this.pose;
    const grounded = Boolean(state.grounded);
    const vy = Number.isFinite(state.vy) ? state.vy : 0;

    this.time += dt;

    this.speed = damp(this.speed, clamp(Number.isFinite(state.speed) ? state.speed : 0, 0, 14), 14, dt);
    this.run = damp(this.run, smoothstep(3.5, 9.0, this.speed), 8, dt);
    this.air = damp(this.air, grounded ? 0 : 1, grounded ? 10 : 25, dt);

    if (!grounded) {
      this.airTime += dt;
      this.lastAirVy = vy;
    } else {
      if (!this.wasGrounded && this.airTime > 0.12) {
        this.landT = this.landDuration;
        this.landStrength = clamp(-this.lastAirVy / JUMP_REF_SPEED, 0.25, 1);
      }
      this.airTime = 0;
    }
    this.wasGrounded = grounded;
    this.landT = Math.max(0, this.landT - dt);
    const land = (this.landT / this.landDuration) * this.landStrength;

    const stride = lerp(this.walkStride, this.runStride, this.run);
    if (grounded) this.phase = (this.phase + (this.speed / stride) * TWO_PI * dt) % TWO_PI;

    const move = clamp(this.speed / 2.0, 0, 1);
    const amp = 0.4 + 0.6 * clamp(this.speed / 3.2, 0, 1);
    const s = Math.sin(this.phase);
    const A = lerp(0.42, 0.58, this.run) * amp * move;
    const B = lerp(0.40, 0.95, this.run) * amp * move;

    const kBase = lerp(0.06, 0.18, this.run) * move;
    const kSwing = lerp(0.55, 1.15, this.run) * move;

    let hipL = A * s;
    let hipR = -A * s;
    let kneeL = kBase + kSwing * Math.max(0, Math.cos(this.phase + 0.4));
    let kneeR = kBase + kSwing * Math.max(0, Math.cos(this.phase + Math.PI + 0.4));

    let shoulderL = -B * s;
    let shoulderR = B * s;
    const elbowBase = lerp(0.12, 1.30, this.run * move) + 0.12 * (1 - move);
    let elbowL = elbowBase + 0.35 * Math.max(0, shoulderL);
    let elbowR = elbowBase + 0.35 * Math.max(0, shoulderR);

    let rollL = -(0.05 + 0.04 * (1 - move));
    let rollR = 0.05 + 0.04 * (1 - move);

    let upperLean = -lerp(0.03, 0.28, this.run) * move;
    let upperTwist = 0.12 * move * s;
    let headX = -0.6 * upperLean;

    if (this.air > 0.001) {
      const u = (clamp(vy / JUMP_REF_SPEED, -1, 1) + 1) / 2;
      const a = this.air;

      hipL = lerp(hipL, 0.35 + 0.60 * u, a);
      kneeL = lerp(kneeL, 0.35 + 0.70 * u, a);
      hipR = lerp(hipR, -0.15 - 0.15 * u, a);
      kneeR = lerp(kneeR, 0.30 + 0.50 * u, a);

      const armUp = 1.0 + 1.2 * u;
      shoulderL = lerp(shoulderL, armUp, a);
      shoulderR = lerp(shoulderR, armUp, a);
      elbowL = lerp(elbowL, 0.5, a);
      elbowR = lerp(elbowR, 0.5, a);
      rollL = lerp(rollL, -0.35, a);
      rollR = lerp(rollR, 0.35, a);

      upperLean = lerp(upperLean, -0.10, a);
      upperTwist = lerp(upperTwist, 0, a);
      headX = lerp(headX, 0.08, a);
    }

    if (land > 0.001) {
      const w = clamp(land, 0, 1);
      hipL = lerp(hipL, 0.55, w);
      hipR = lerp(hipR, 0.55, w);
      kneeL = lerp(kneeL, 1.0, w);
      kneeR = lerp(kneeR, 1.0, w);
      shoulderL = lerp(shoulderL, 0.4, w);
      shoulderR = lerp(shoulderR, 0.4, w);
      elbowL = lerp(elbowL, 0.5, w);
      elbowR = lerp(elbowR, 0.5, w);
      upperLean = lerp(upperLean, -0.25, w);
      headX = lerp(headX, 0.15, w);
    }

    let bodyY = 0;
    if (this.air < 0.999) {
      const reach = Math.max(legReach(hipL, kneeL), legReach(hipR, kneeR));
      bodyY = clamp(reach - DIM.hipHeight, -0.35, 0);
    }
    bodyY *= 1 - this.air;

    p.bodyY = bodyY;
    p.breath = Math.sin(this.time * 2.2) * 0.005 * (1 - move) * (1 - this.air);
    p.upperLean = upperLean;
    p.upperTwist = upperTwist;
    p.headX = headX;
    p.hipL = hipL; p.hipR = hipR;
    p.kneeL = kneeL; p.kneeR = kneeR;
    p.shoulderL = shoulderL; p.shoulderR = shoulderR;
    p.elbowL = elbowL; p.elbowR = elbowR;
    p.rollL = rollL; p.rollR = rollR;

    return p;
  }
}
