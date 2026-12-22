/**
 * AK Games — World Modules (2x2 Prototype, 120x120 m)
 * Chunks de 60x60 m :
 *   cx = 0 -> X global [-60, 0]   (origine ox = -60)
 *   cx = 1 -> X global [0, 60]    (origine ox = 0)
 *   cz = 0 -> Z global [-60, 0]   (origine oz = -60)
 *   cz = 1 -> Z global [0, 60]    (origine oz = 0)
 */

export const CHUNK_SIZE = 60;

export const CHUNKS_2X2_DATA = [
  {
    id: 'chunk_0_0',
    cx: 0,
    cz: 0,
    groundHeight: 0,
    buildings: [
      { x: 10, z: 10, w: 14, d: 12, h: 10, color: 0xffe4c4 },
      { x: 10, z: 48, w: 14, d: 12, h: 16, color: 0xf4a261 }
    ],
    trees: [
      { x: 4, z: 22, r: 0.55 },
      { x: 18, z: 4, r: 0.55 }
    ],
    roads: [
      { minX: 28, maxX: 60, minZ: 28, maxZ: 60 }
    ],
    pois: [
      { id: 'player_spawn', label: 'Spawn Joueur', x: 24, z: 16, color: 0x38bdf8 },
      { id: 'garage_car', label: 'Voiture (Garage)', x: 16, z: 18, color: 0xfbbf24 }
    ]
  },
  {
    id: 'chunk_1_0',
    cx: 1,
    cz: 0,
    groundHeight: 0,
    buildings: [
      { x: 44, z: 10, w: 16, d: 12, h: 22, color: 0xe76f51 },
      { x: 44, z: 48, w: 16, d: 12, h: 14, color: 0xfef3c7 }
    ],
    trees: [
      { x: 34, z: 12, r: 0.55 },
      { x: 34, z: 46, r: 0.55 }
    ],
    roads: [
      { minX: 0, maxX: 24, minZ: 28, maxZ: 60 }
    ],
    pois: []
  },
  {
    id: 'chunk_0_1',
    cx: 0,
    cz: 1,
    groundHeight: 0,
    buildings: [
      { x: 10, z: 12, w: 14, d: 12, h: 18, color: 0x2a9d8f },
      { x: 10, z: 48, w: 14, d: 12, h: 12, color: 0xfde68a }
    ],
    trees: [
      { x: 20, z: 12, r: 0.55 },
      { x: 20, z: 48, r: 0.55 }
    ],
    roads: [
      { minX: 28, maxX: 60, minZ: 0, maxZ: 24 }
    ],
    pois: []
  },
  {
    id: 'chunk_1_1',
    cx: 1,
    cz: 1,
    groundHeight: 0,
    buildings: [
      { x: 42, z: 10, w: 16, d: 12, h: 26, color: 0x457b9d },
      { x: 42, z: 46, w: 16, d: 12, h: 15, color: 0xf4a261 }
    ],
    trees: [
      { x: 30, z: 12, r: 0.55 },
      { x: 30, z: 44, r: 0.55 }
    ],
    roads: [
      { minX: 0, maxX: 24, minZ: 0, maxZ: 24 }
    ],
    pois: [
      { id: 'mission_dest', label: 'Arrivée Mission', x: 12, z: 12, color: 0x10b981 }
    ]
  }
];

export function parseChunkColliders(data) {
  const ox = data.cx * CHUNK_SIZE - CHUNK_SIZE;
  const oz = data.cz * CHUNK_SIZE - CHUNK_SIZE;
  const groundHeight = data.groundHeight ?? 0;

  const aabbs = (data.buildings || []).map((b) => {
    const gx = ox + b.x;
    const gz = oz + b.z;
    return {
      minX: gx - b.w / 2,
      maxX: gx + b.w / 2,
      minZ: gz - b.d / 2,
      maxZ: gz + b.d / 2,
      height: b.h
    };
  });

  const circles = (data.trees || []).map((t) => ({
    x: ox + t.x,
    z: oz + t.z,
    radius: t.r ?? 0.55,
    height: 7
  }));

  const roads = (data.roads || []).map((r) => ({
    minX: ox + r.minX,
    maxX: ox + r.maxX,
    minZ: oz + r.minZ,
    maxZ: oz + r.maxZ
  }));

  return { aabbs, circles, roads, groundHeight };
}

export class WorldLoader {
  constructor(THREE) {
    if (!THREE) {
      throw new Error('[WorldLoader] Une instance valide de THREE est requise.');
    }
    this.THREE = THREE;
  }

  buildChunkGroup(data, parsed) {
    const THREE = this.THREE;
    const ox = data.cx * CHUNK_SIZE - CHUNK_SIZE;
    const oz = data.cz * CHUNK_SIZE - CHUNK_SIZE;
    const groundHeight = data.groundHeight ?? 0;

    const group = new THREE.Group();
    group.name = data.id;

    const groundGeo = new THREE.PlaneGeometry(CHUNK_SIZE, CHUNK_SIZE);
    const groundMat = new THREE.MeshStandardMaterial({ color: 0x3f4756, roughness: 0.92 });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(ox + CHUNK_SIZE / 2, groundHeight, oz + CHUNK_SIZE / 2);
    group.add(ground);

    const roadMat = new THREE.MeshStandardMaterial({ color: 0x1e2430, roughness: 0.85 });
    for (const r of parsed.roads) {
      const rw = Math.max(0.1, r.maxX - r.minX);
      const rd = Math.max(0.1, r.maxZ - r.minZ);
      const roadMesh = new THREE.Mesh(new THREE.PlaneGeometry(rw, rd), roadMat);
      roadMesh.rotation.x = -Math.PI / 2;
      roadMesh.position.set(r.minX + rw / 2, groundHeight + 0.03, r.minZ + rd / 2);
      group.add(roadMesh);
    }

    for (const b of data.buildings || []) {
      const gx = ox + b.x;
      const gz = oz + b.z;
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(b.w, b.h, b.d),
        new THREE.MeshStandardMaterial({ color: b.color, roughness: 0.65, metalness: 0.1 })
      );
      mesh.position.set(gx, groundHeight + b.h / 2, gz);
      group.add(mesh);
    }

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x7c5338, roughness: 0.9 });
    const crownMat = new THREE.MeshStandardMaterial({ color: 0x2f855a, roughness: 0.8 });
    for (const t of data.trees || []) {
      const gx = ox + t.x;
      const gz = oz + t.z;
      const trunkR = t.r ?? 0.55;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(trunkR * 0.72, trunkR, 7, 7), trunkMat);
      trunk.position.set(gx, groundHeight + 3.5, gz);
      group.add(trunk);

      const crown = new THREE.Mesh(new THREE.ConeGeometry(2.6, 2.2, 7), crownMat);
      crown.position.set(gx, groundHeight + 7.2, gz);
      group.add(crown);
    }

    for (const poi of data.pois || []) {
      const gx = ox + poi.x;
      const gz = oz + poi.z;
      const marker = new THREE.Mesh(
        new THREE.CylinderGeometry(1.4, 1.4, 0.18, 20),
        new THREE.MeshBasicMaterial({ color: poi.color, transparent: true, opacity: 0.78 })
      );
      marker.position.set(gx, groundHeight + 0.12, gz);
      group.add(marker);
    }

    return group;
  }

  disposeChunkGroup(scene, group) {
    if (!group) return;
    if (scene) scene.remove(group);
    group.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
  }
}

export class ChunkManager {
  constructor(scene, THREE, chunksData = CHUNKS_2X2_DATA, options = {}) {
    this.scene = scene;
    this.THREE = THREE;
    this.loader = scene && THREE ? new WorldLoader(THREE) : null;

    this.activeRadius = options.activeRadius ?? 1;
    this.preloadMargin = options.preloadMargin ?? 1;

    this.chunks = new Map();
    this.allPOIs = [];

    for (const data of chunksData) {
      const parsed = parseChunkColliders(data);
      const ox = data.cx * CHUNK_SIZE - CHUNK_SIZE;
      const oz = data.cz * CHUNK_SIZE - CHUNK_SIZE;

      for (const poi of data.pois || []) {
        this.allPOIs.push({
          id: poi.id,
          label: poi.label,
          x: ox + poi.x,
          y: data.groundHeight ?? 0,
          z: oz + poi.z
        });
      }

      this.chunks.set(data.id, {
        data,
        group: null,
        aabbs: parsed.aabbs,
        circles: parsed.circles,
        roads: parsed.roads,
        groundHeight: parsed.groundHeight,
        loaded: true,
        meshBuilt: false
      });
    }
  }

  update(playerX, playerZ) {
    const pcx = Math.floor((playerX + CHUNK_SIZE) / CHUNK_SIZE);
    const pcz = Math.floor((playerZ + CHUNK_SIZE) / CHUNK_SIZE);
    let visibleCount = 0;

    for (const chunk of this.chunks.values()) {
      const dist = Math.max(Math.abs(chunk.data.cx - pcx), Math.abs(chunk.data.cz - pcz));
      const shouldRender = dist <= this.activeRadius;
      chunk.loaded = dist <= this.activeRadius + this.preloadMargin;

      if (shouldRender) {
        if (!chunk.meshBuilt && this.loader && this.scene) {
          chunk.group = this.loader.buildChunkGroup(chunk.data, chunk);
          this.scene.add(chunk.group);
          chunk.meshBuilt = true;
        }
        if (chunk.group) chunk.group.visible = true;
        visibleCount++;
      } else if (chunk.meshBuilt) {
        if (this.loader) {
          this.loader.disposeChunkGroup(this.scene, chunk.group);
        }
        chunk.group = null;
        chunk.meshBuilt = false;
      }
    }

    return visibleCount;
  }

  getGroundHeight(x, z) {
    const cx = Math.floor((x + CHUNK_SIZE) / CHUNK_SIZE);
    const cz = Math.floor((z + CHUNK_SIZE) / CHUNK_SIZE);
    for (const chunk of this.chunks.values()) {
      if (chunk.data.cx === cx && chunk.data.cz === cz) {
        return chunk.groundHeight ?? 0;
      }
    }
    return 0;
  }

  getActiveColliders(x, z, radius = 30) {
    const aabbs = [];
    const circles = [];
    let surfaceType = 'sidewalk';
    let groundHeight = this.getGroundHeight(x, z);

    for (const chunk of this.chunks.values()) {
      if (!chunk.loaded) continue;

      for (const box of chunk.aabbs) {
        if (x + radius >= box.minX && x - radius <= box.maxX &&
            z + radius >= box.minZ && z - radius <= box.maxZ) {
          aabbs.push(box);
        }
      }

      for (const c of chunk.circles) {
        if (Math.hypot(c.x - x, c.z - z) <= radius + c.radius) {
          circles.push(c);
        }
      }

      for (const r of chunk.roads) {
        if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) {
          surfaceType = 'road';
        }
      }
    }

    return { aabbs, circles, groundHeight, surfaceType };
  }

  getPOI(id = null) {
    if (!id) return this.allPOIs;
    return this.allPOIs.find((p) => p.id === id) || null;
  }

  verifyRoadContinuity() {
    const byCoord = new Map();
    for (const chunk of this.chunks.values()) {
      byCoord.set(`${chunk.data.cx}_${chunk.data.cz}`, chunk);
    }

    const seams = [];
    const eps = 0.001;

    const checkBoundary = (label, listA, listB, axis, border) => {
      let ok = false;
      for (const a of listA) {
        for (const b of listB) {
          if (axis === 'x') {
            const touches =
              (a.maxX >= border - eps && a.minX <= border + eps && b.minX <= border + eps && b.maxX >= border - eps);
            const overlap = Math.min(a.maxZ, b.maxZ) - Math.max(a.minZ, b.minZ);
            if (touches && overlap > 0) {
              ok = true;
              seams.push({ seam: label, axis, border, overlap: Number(overlap.toFixed(2)), continuous: true });
              return;
            }
          } else {
            const touches =
              (a.maxZ >= border - eps && a.minZ <= border + eps && b.minZ <= border + eps && b.maxZ >= border - eps);
            const overlap = Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX);
            if (touches && overlap > 0) {
              ok = true;
              seams.push({ seam: label, axis, border, overlap: Number(overlap.toFixed(2)), continuous: true });
              return;
            }
          }
        }
      }
      seams.push({ seam: label, axis, border, overlap: 0, continuous: ok });
    };

    const c00 = byCoord.get('0_0');
    const c10 = byCoord.get('1_0');
    const c01 = byCoord.get('0_1');
    const c11 = byCoord.get('1_1');

    if (c00 && c10) checkBoundary('chunk_0_0 <-> chunk_1_0 (X=0)', c00.roads, c10.roads, 'x', 0);
    if (c01 && c11) checkBoundary('chunk_0_1 <-> chunk_1_1 (X=0)', c01.roads, c11.roads, 'x', 0);
    if (c00 && c01) checkBoundary('chunk_0_0 <-> chunk_0_1 (Z=0)', c00.roads, c01.roads, 'z', 0);
    if (c10 && c11) checkBoundary('chunk_1_0 <-> chunk_1_1 (Z=0)', c10.roads, c11.roads, 'z', 0);

    return { ok: seams.every((s) => s.continuous), seams };
  }

  runStreamingTest(testRadius = 0) {
    const prevRadius = this.activeRadius;
    this.activeRadius = testRadius;

    this.update(-30, -30);
    const at00 = [...this.chunks.values()].filter((c) => c.meshBuilt).map((c) => c.data.id);

    this.update(30, 30);
    const at11 = [...this.chunks.values()].filter((c) => c.meshBuilt).map((c) => c.data.id);

    this.activeRadius = prevRadius;
    return { at00, at11, unloadedChunk00: !at11.includes('chunk_0_0') };
  }
}

let activeManager = null;

export function initWorldManager(scene, THREE, chunksData = CHUNKS_2X2_DATA, options = {}) {
  activeManager = new ChunkManager(scene, THREE, chunksData, options);
  activeManager.update(0, 0);
  return activeManager;
}

export function getWorldManager() {
  return activeManager;
}
