// src/main.js
// Bootstrap du prototype à pied (Jalon 1) pour AK Games.
// Charge Three.js (global r128), initialise le monde 2x2, les systèmes Core/Physique,
// exécute le smoke test uniquement sous ?debug, et démarre Game.js.

import { initWorldManager, CHUNK_SIZE } from './world/world_modules.js';
import { verifyWorldIntegration } from './world/integration_smoke_test.js';
import { CollisionWorld } from './physics/CollisionWorld.js';
import { InputManager } from './core/InputManager.js';
import { TouchControls } from './core/TouchControls.js';
import { CameraController } from './entities/CameraController.js';
import { Game } from './core/Game.js';

function getTHREE() {
  const T = typeof window !== 'undefined' ? window.THREE : null;
  if (!T) {
    throw new Error('[main.js] window.THREE est introuvable. Vérifiez le chargement du CDN Three.js r128.');
  }
  return T;
}

function isTouchDevice(params) {
  if (params.get('touch') === '1') return true;
  if (typeof window === 'undefined') return false;
  return Boolean(
    window.matchMedia?.('(pointer: coarse)')?.matches ||
    (navigator.maxTouchPoints && navigator.maxTouchPoints > 0)
  );
}

function createFallbackPlayer(spawn) {
  return {
    x: spawn?.x ?? -36,
    y: spawn?.y ?? 0,
    z: spawn?.z ?? -44,
    yaw: 0,
    vy: 0,
    grounded: true,
    radius: 0.45,
    walkSpeed: 7.5,
    sprintSpeed: 12.5,
    jumpSpeed: 9.2,
    gravity: 24.0,
    updateOnFoot(input, collisionWorld, delta) {
      const dt = Math.min(Math.max(delta, 0), 0.05);
      const speed = input?.sprint ? this.sprintSpeed : this.walkSpeed;

      const moveX = input?.moveX ?? 0;
      const moveZ = input?.moveZ ?? 0;

      // Repère relatif à yaw (yaw = 0 regarde vers -Z)
      const sinYaw = Math.sin(this.yaw);
      const cosYaw = Math.cos(this.yaw);

      const forwardX = -sinYaw;
      const forwardZ = -cosYaw;
      const rightX = cosYaw;
      const rightZ = -sinYaw;

      const wishX = rightX * moveX - forwardX * moveZ;
      const wishZ = rightZ * moveX - forwardZ * moveZ;

      const targetX = this.x + wishX * speed * dt;
      const targetZ = this.z + wishZ * speed * dt;

      if (collisionWorld && typeof collisionWorld.movePlayer === 'function') {
        const moved = collisionWorld.movePlayer(this.x, this.z, targetX, targetZ, this.radius);
        this.x = moved.x;
        this.z = moved.z;
      } else {
        this.x = targetX;
        this.z = targetZ;
      }

      const groundY = collisionWorld && typeof collisionWorld.getGroundHeight === 'function'
        ? collisionWorld.getGroundHeight(this.x, this.z)
        : 0;

      const wantsJump = typeof input?.consumeJump === 'function' ? input.consumeJump() : Boolean(input?.jump);
      if (wantsJump && this.grounded) {
        this.vy = this.jumpSpeed;
        this.grounded = false;
      }

      this.vy -= this.gravity * dt;
      this.y += this.vy * dt;

      if (this.y <= groundY) {
        this.y = groundY;
        this.vy = 0;
        this.grounded = true;
      }
    }
  };
}

function createPlayerView(THREE, scene) {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.45, metalness: 0.15 });
  const noseMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.2 });

  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.0, 12), bodyMat);
  cyl.position.y = 0.9;
  const top = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 8), bodyMat);
  top.position.y = 1.4;
  const bottom = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 8), bodyMat);
  bottom.position.y = 0.4;
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.55), noseMat);
  nose.position.set(0, 1.25, -0.52);

  group.add(cyl, top, bottom, nose);
  scene.add(group);

  return {
    sync(player) {
      group.position.set(player.x ?? 0, player.y ?? 0, player.z ?? 0);
      group.rotation.y = player.yaw ?? 0;
    }
  };
}

function bootstrap() {
  try {
    const THREE = getTHREE();
    const params = new URLSearchParams(window.location.search);
    const isDebug = params.has('debug');

    const container = document.getElementById('canvas-container') || document.body;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1f2a44);
    scene.fog = new THREE.FogExp2(0xd99b66, 0.0045);

    const camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.1, 450);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    container.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xffd2a6, 0x2b3a55, 1.05));
    const sun = new THREE.DirectionalLight(0xffbe76, 1.35);
    sun.position.set(60, 85, 40);
    scene.add(sun);

    const world = initWorldManager(scene, THREE);
    const spawn = world.getPOI('player_spawn') || { x: -36, y: 0, z: -44 };
    const player = createFallbackPlayer(spawn);
    const playerView = createPlayerView(THREE, scene);
    playerView.sync(player);

    const collisionWorld = new CollisionWorld({
      groundProvider: (x, z) => world.getGroundHeight(x, z),
      bounds: { minX: -CHUNK_SIZE, maxX: CHUNK_SIZE, minZ: -CHUNK_SIZE, maxZ: CHUNK_SIZE }
    });

    const input = new InputManager(renderer.domElement);
    const touchEnabled = isTouchDevice(params);
    const touchControls = touchEnabled ? new TouchControls(input) : null;

    const cameraController = new CameraController(camera, THREE, {
      distance: 7.5,
      pivotHeight: 1.5
    });
    cameraController.snapTo(player.x, player.y, player.z);

    if (isDebug) {
      const report = verifyWorldIntegration(world, player);
      console.log('[AK] verifyWorldIntegration :', report);
    }

    const hudChunks = document.getElementById('hud-chunks');
    const hudColliders = document.getElementById('hud-colliders');
    const hudSurface = document.getElementById('hud-surface');
    const hudFps = document.getElementById('hud-fps');
    const hudPos = document.getElementById('hud-pos');

    const game = new Game({
      renderer,
      scene,
      camera,
      world,
      collisionWorld,
      player,
      playerView,
      cameraController,
      input,
      touchControls,
      colliderRadius: 25,
      onHudUpdate({ paused, fps, player: p, surfaceType, world: w }) {
        if (hudFps) hudFps.textContent = String(fps);
        if (hudSurface) hudSurface.textContent = paused ? 'PAUSE (P/Échap)' : surfaceType;
        if (hudPos) hudPos.textContent = `${p.x.toFixed(1)}, ${p.z.toFixed(1)}`;
        if (w && hudChunks) {
          const built = [...w.chunks.values()].filter((c) => c.meshBuilt).length;
          hudChunks.textContent = `${built} / ${w.chunks.size} actifs`;
        }
        if (w && hudColliders) {
          const cols = w.getActiveColliders(p.x, p.z, 25);
          hudColliders.textContent = `${cols.aabbs.length} AABB • ${cols.circles.length} cyl.`;
        }
      }
    });

    if (isDebug) {
      window.AK = { game, world, collisionWorld, player, input, cameraController };
    }

    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    });

    game.start();
  } catch (err) {
    console.error('[main.js] Échec du démarrage :', err);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
} else {
  bootstrap();
}
