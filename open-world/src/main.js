
// src/main.js
// AK Games — Prototype à pied (Jalon 1)

import { initWorldManager, CHUNK_SIZE } from './world/world_modules.js';
import { verifyWorldIntegration } from './world/integration_smoke_test.js';
import { CollisionWorld } from './physics/CollisionWorld.js';
import { InputManager } from './core/InputManager.js';
import { TouchControls } from './core/TouchControls.js';
import { CameraController } from './entities/CameraController.js';
import { Player } from './entities/Player.js';
import { PlayerView } from './entities/PlayerView.js';
import { Game } from './core/Game.js';

function getTHREE() {
  const T = typeof window !== 'undefined' ? window.THREE : null;

  if (!T) {
    throw new Error(
      '[main.js] window.THREE est introuvable. Vérifiez le CDN Three.js r128.'
    );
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

function createSkyDome(THREE, scene) {
  const skyCanvas = document.createElement('canvas');
  skyCanvas.width = 16;
  skyCanvas.height = 256;

  const ctx = skyCanvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);

  grad.addColorStop(0.0, '#182b4d');
  grad.addColorStop(0.42, '#476891');
  grad.addColorStop(0.75, '#d18e62');
  grad.addColorStop(1.0, '#f5c790');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 16, 256);

  const skyTex = new THREE.CanvasTexture(skyCanvas);

  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(280, 18, 12),
    new THREE.MeshBasicMaterial({
      map: skyTex,
      side: THREE.BackSide,
      fog: false
    })
  );

  scene.add(sky);
}

function bootstrap() {
  try {
    const THREE = getTHREE();
    const params = new URLSearchParams(window.location.search);
    const isDebug = params.has('debug');
    const touchEnabled = isTouchDevice(params);

    const container =
      document.getElementById('canvas-container') || document.body;

    // SCÈNE
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x24344d);
    scene.fog = new THREE.FogExp2(0xd79b6f, 0.0042);

    const camera = new THREE.PerspectiveCamera(
      65,
      window.innerWidth / window.innerHeight,
      0.1,
      450
    );

    // RENDU
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance'
    });

    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, touchEnabled ? 1.25 : 1.5)
    );

    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    container.appendChild(renderer.domElement);

    // LUMIÈRES GOLDEN HOUR
    createSkyDome(THREE, scene);

    scene.add(
      new THREE.HemisphereLight(0xffdfbd, 0x2c3e55, 1.15)
    );

    const sun = new THREE.DirectionalLight(0xffc285, 1.45);
    sun.position.set(60, 88, 42);
    scene.add(sun);

    const fill = new THREE.DirectionalLight(0x88b4e6, 0.42);
    fill.position.set(-55, 35, -50);
    scene.add(fill);

    // MONDE
    const world = initWorldManager(scene, THREE);

    const spawn = world.getPOI('player_spawn') || {
      x: -36,
      y: 0,
      z: -44
    };

    // VRAI MODULE PLAYER DE CLAUDE
    const player = new Player();
    player.setPosition(spawn.x, spawn.y, spawn.z);
    player.yaw = 0;

    // PERSONNAGE 3D ANIMÉ
    const playerView = new PlayerView(THREE, scene, player);

    // COLLISIONS
    const collisionWorld = new CollisionWorld({
      bounds: {
        minX: -CHUNK_SIZE,
        maxX: CHUNK_SIZE,
        minZ: -CHUNK_SIZE,
        maxZ: CHUNK_SIZE
      }
    });

    // COMMANDES
    const input = new InputManager(renderer.domElement);
    const touchControls = touchEnabled
      ? new TouchControls(input)
      : null;

    // CAMÉRA
    const cameraController = new CameraController(camera, THREE, {
      distance: 7.5,
      pivotHeight: 1.5
    });

    cameraController.snapTo(player.x, player.y, player.z);

    // HUD
    const hudChunks = document.getElementById('hud-chunks');
    const hudColliders = document.getElementById('hud-colliders');
    const hudSurface = document.getElementById('hud-surface');
    const hudFps = document.getElementById('hud-fps');
    const hudPos = document.getElementById('hud-pos');

    // TEST DE DIAGNOSTIC
    if (isDebug) {
      const report = verifyWorldIntegration(world, player);
      console.log('[AK] verifyWorldIntegration :', report);
    }

    // JEU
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
        if (hudFps) {
          hudFps.textContent = String(fps);
        }

        if (hudSurface) {
          hudSurface.textContent = paused
            ? 'PAUSE (P/Échap)'
            : surfaceType;
        }

        if (hudPos) {
          hudPos.textContent =
            `${p.x.toFixed(1)}, ${p.z.toFixed(1)}`;
        }

        if (w && hudChunks) {
          const built = [...w.chunks.values()]
            .filter((c) => c.meshBuilt).length;

          hudChunks.textContent =
            `${built} / ${w.chunks.size} actifs`;
        }

        if (w && hudColliders) {
          const cols = w.getActiveColliders(p.x, p.z, 25);

          hudColliders.textContent =
            `${cols.aabbs.length} AABB • ${cols.circles.length} cyl.`;
        }
      }
    });

    if (isDebug) {
      window.AK = {
        game,
        world,
        collisionWorld,
        player,
        playerView,
        input,
        cameraController
      };
    }

    // REDIMENSIONNEMENT
    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();

      renderer.setSize(window.innerWidth, window.innerHeight);

      renderer.setPixelRatio(
        Math.min(
          window.devicePixelRatio || 1,
          touchEnabled ? 1.25 : 1.5
        )
      );
    });

    game.start();

  } catch (err) {
    console.error('[main.js] Échec du démarrage :', err);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap, {
    once: true
  });
} else {
  bootstrap();
}
