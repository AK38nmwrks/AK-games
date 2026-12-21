// src/core/Game.js
// Boucle principale du jeu (Jalon 1 : prototype à pied, pause P/Échap, ordre validé par l'équipe).

export class Game {
  constructor(options = {}) {
    this.renderer = options.renderer;
    this.scene = options.scene;
    this.camera = options.camera;
    this.world = options.world;
    this.collisionWorld = options.collisionWorld;
    this.player = options.player;
    this.playerView = options.playerView || null;
    this.cameraController = options.cameraController;
    this.input = options.input;
    this.touchControls = options.touchControls || null;
    this.colliderRadius = options.colliderRadius ?? 25;
    this.onHudUpdate = typeof options.onHudUpdate === 'function' ? options.onHudUpdate : null;

    if (!this.renderer || !this.scene || !this.camera || !this.world || !this.player || !this.cameraController || !this.input) {
      throw new Error('[Game] Dépendances obligatoires manquantes (renderer, scene, camera, world, player, cameraController, input).');
    }

    this.running = false;
    this.paused = false;
    this._rafId = null;
    this._lastTime = null;
    this._fpsFrames = 0;
    this._fpsAccum = 0;
    this._fps = 60;

    this._onVisibilityChange = this._onVisibilityChange.bind(this);
    this._onBlur = this._onBlur.bind(this);
    this._loop = this._loop.bind(this);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.paused = false;
    this._lastTime = typeof performance !== 'undefined' ? performance.now() : Date.now();

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this._onVisibilityChange);
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('blur', this._onBlur);
    }

    const spawnX = this.player.x ?? 0;
    const spawnY = this.player.y ?? 0;
    const spawnZ = this.player.z ?? 0;

    if (typeof this.world.update === 'function') {
      this.world.update(spawnX, spawnZ);
    }
    if (typeof this.cameraController.snapTo === 'function') {
      this.cameraController.snapTo(spawnX, spawnY, spawnZ);
    }

    this._rafId = requestAnimationFrame(this._loop);
  }

  setPaused(paused) {
    const nextPaused = Boolean(paused);
    if (this.paused === nextPaused) return;
    this.paused = nextPaused;

    // Purge les deltas/sauts accumulés lors d'une transition pause <-> reprise
    if (typeof this.input.consumeLook === 'function') {
      this.input.consumeLook();
    }
    if (typeof this.input.consumeJump === 'function') {
      this.input.consumeJump();
    }
  }

  _onVisibilityChange() {
    if (typeof document !== 'undefined' && document.hidden && this.running) {
      this.setPaused(true);
    }
  }

  _onBlur() {
    if (this.running) {
      this.setPaused(true);
    }
  }

  _loop(now) {
    if (!this.running) return;
    this._rafId = requestAnimationFrame(this._loop);

    // 1. Temps (delta plafonné à 0.05s)
    const prev = this._lastTime ?? now;
    const rawDelta = (now - prev) / 1000;
    this._lastTime = now;
    const delta = Math.min(Math.max(rawDelta, 0), 0.05);

    // Calcul FPS léger pour le HUD
    this._fpsFrames++;
    this._fpsAccum += delta;
    if (this._fpsAccum >= 0.5) {
      this._fps = Math.round(this._fpsFrames / this._fpsAccum);
      this._fpsFrames = 0;
      this._fpsAccum = 0;
    }

    // 2. Lecture des entrées (maintenue même en pause pour pouvoir reprendre)
    if (typeof this.input.update === 'function') {
      this.input.update();
    }

    if (typeof this.input.consumePause === 'function' && this.input.consumePause()) {
      this.setPaused(!this.paused);
    }

    if (!this.paused) {
      try {
        // 3. Caméra : orientation (yaw/pitch)
        if (typeof this.cameraController.updateLook === 'function') {
          this.cameraController.updateLook(this.input, delta);
        }

        // 4. Synchronisation yaw joueur
        this.player.yaw = this.cameraController.yaw;

        // 5. Monde : streaming des chunks autour du joueur
        const px = this.player.x ?? 0;
        const pz = this.player.z ?? 0;
        if (typeof this.world.update === 'function') {
          this.world.update(px, pz);
        }

        // 6. Colliders actifs
        const colliders = typeof this.world.getActiveColliders === 'function'
          ? this.world.getActiveColliders(px, pz, this.colliderRadius)
          : { aabbs: [], circles: [], groundHeight: 0, surfaceType: 'sidewalk' };

        // 7. Mise à jour du monde de collision
        if (this.collisionWorld && typeof this.collisionWorld.update === 'function') {
          this.collisionWorld.update(colliders);
        }

        // 8. Physique / déplacement du joueur à pied
        if (typeof this.player.updateOnFoot === 'function') {
          this.player.updateOnFoot(this.input, this.collisionWorld, delta);
        }

        // 9. Synchronisation visuelle du joueur
        if (this.playerView && typeof this.playerView.sync === 'function') {
          this.playerView.sync(this.player, delta);
        }

        // 10. Caméra : suivi + anti-collision décor
        if (typeof this.cameraController.follow === 'function') {
          this.cameraController.follow(this.player, this.collisionWorld, delta);
        } else if (typeof this.cameraController.update === 'function') {
          this.cameraController.update(this.player, this.input, delta);
        }

        if (this.onHudUpdate) {
          this.onHudUpdate({
            paused: this.paused,
            fps: this._fps,
            player: this.player,
            surfaceType: colliders.surfaceType || 'sidewalk',
            world: this.world
          });
        }
      } catch (err) {
        console.error('[Game] Erreur dans la boucle de simulation :', err);
      }
    } else if (this.onHudUpdate) {
      this.onHudUpdate({
        paused: true,
        fps: this._fps,
        player: this.player,
        surfaceType: 'paused',
        world: this.world
      });
    }

    // 11. Rendu
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.running = false;
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this._onVisibilityChange);
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('blur', this._onBlur);
    }
    if (this.input && typeof this.input.dispose === 'function') {
      this.input.dispose();
    }
    if (this.touchControls && typeof this.touchControls.dispose === 'function') {
      this.touchControls.dispose();
    }
  }
}
