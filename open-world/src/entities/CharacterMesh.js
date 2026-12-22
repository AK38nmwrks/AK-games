
/**
 * AK Games — src/entities/CharacterMesh.js
 *
 * Définition du personnage joueur : squelette (os) + formes low-poly colorées.
 * Module PUR : aucune dépendance à Three.js.
 *
 * Repère : origine aux pieds, l'avant du personnage est -Z.
 * Dimensions : hauteur 1,8 m, rayon de collision 0,45 m.
 *
 * 10 meshes, 1 matériau partagé.
 */

export const DIM = {
  totalHeight: 1.8,
  hipHeight: 0.86,
  thigh: 0.43,
  shin: 0.43,
  upperArm: 0.28,
  foreArm: 0.28
};

export const COLORS = {
  skin: 0xe0a878,
  hair: 0x2b1d16,
  eye: 0x111827,
  jacket: 0x38bdf8,
  belt: 0x0f172a,
  pants: 0x1e293b,
  shoe: 0xf1f5f9,
  sole: 0x0f172a,
  pack: 0xf59e0b
};

const box = (pos, size, color) => ({
  shape: 'box', pos, size, color
});

const sphere = (pos, radii, color, segs = [8, 6]) => ({
  shape: 'sphere', pos, size: radii, color, segs
});

const upperParts = [
  box([0, -0.02, 0], [0.36, 0.16, 0.22], COLORS.pants),
  box([0, 0.31, 0], [0.40, 0.50, 0.23], COLORS.jacket),
  box([0, 0.07, 0], [0.41, 0.05, 0.235], COLORS.belt),
  box([0, 0.34, 0.19], [0.26, 0.30, 0.14], COLORS.pack)
];

const headParts = [
  box([0, 0.0, 0], [0.10, 0.10, 0.10], COLORS.skin),
  sphere([0, 0.14, 0], [0.15, 0.165, 0.15], COLORS.skin, [10, 8]),
  sphere([0, 0.185, 0.03], [0.162, 0.15, 0.165], COLORS.hair, [8, 6]),
  box([-0.055, 0.16, -0.148], [0.035, 0.04, 0.02], COLORS.eye),
  box([0.055, 0.16, -0.148], [0.035, 0.04, 0.02], COLORS.eye),
  box([0, 0.13, -0.15], [0.03, 0.04, 0.03], COLORS.skin)
];

const upperArmParts = [
  box([0, -0.14, 0], [0.11, 0.28, 0.11], COLORS.jacket)
];

const foreArmParts = [
  box([0, -0.13, 0], [0.095, 0.26, 0.095], COLORS.skin),
  sphere([0, -0.29, 0], [0.055, 0.06, 0.055], COLORS.skin, [6, 5])
];

const thighParts = [
  box([0, -0.215, 0], [0.15, 0.43, 0.16], COLORS.pants)
];

const shinParts = [
  box([0, -0.19, 0], [0.13, 0.30, 0.14], COLORS.pants),
  box([0, -0.375, -0.045], [0.15, 0.07, 0.26], COLORS.shoe),
  box([0, -0.415, -0.045], [0.15, 0.03, 0.27], COLORS.sole)
];

/** Os du squelette. Pivot relatif au parent. */
export const BONES = [
  {
    name: 'upper',
    parent: 'body',
    pivot: [0, DIM.hipHeight, 0],
    parts: upperParts
  },
  {
    name: 'head',
    parent: 'upper',
    pivot: [0, 0.60, 0],
    parts: headParts
  },
  {
    name: 'armL',
    parent: 'upper',
    pivot: [-0.255, 0.50, 0],
    parts: upperArmParts
  },
  {
    name: 'foreArmL',
    parent: 'armL',
    pivot: [0, -DIM.upperArm, 0],
    parts: foreArmParts
  },
  {
    name: 'armR',
    parent: 'upper',
    pivot: [0.255, 0.50, 0],
    parts: upperArmParts
  },
  {
    name: 'foreArmR',
    parent: 'armR',
    pivot: [0, -DIM.upperArm, 0],
    parts: foreArmParts
  },
  {
    name: 'legL',
    parent: 'body',
    pivot: [-0.10, DIM.hipHeight, 0],
    parts: thighParts
  },
  {
    name: 'shinL',
    parent: 'legL',
    pivot: [0, -DIM.thigh, 0],
    parts: shinParts
  },
  {
    name: 'legR',
    parent: 'body',
    pivot: [0.10, DIM.hipHeight, 0],
    parts: thighParts
  },
  {
    name: 'shinR',
    parent: 'legR',
    pivot: [0, -DIM.thigh, 0],
    parts: shinParts
  }
];

// --- Génération de géométrie --------------------------------

const BOX_FACES = [
  { n: [1, 0, 0], t: [0, 0, -1], b: [0, 1, 0] },
  { n: [-1, 0, 0], t: [0, 0, 1], b: [0, 1, 0] },
  { n: [0, 1, 0], t: [1, 0, 0], b: [0, 0, -1] },
  { n: [0, -1, 0], t: [1, 0, 0], b: [0, 0, 1] },
  { n: [0, 0, 1], t: [1, 0, 0], b: [0, 1, 0] },
  { n: [0, 0, -1], t: [-1, 0, 0], b: [0, 1, 0] }
];

function colorToRGB(hex) {
  return [
    ((hex >> 16) & 255) / 255,
    ((hex >> 8) & 255) / 255,
    (hex & 255) / 255
  ];
}

function pushBox(out, part) {
  const [cx, cy, cz] = part.pos;
  const h = part.size.map((s) => s / 2);
  const [r, g, b] = colorToRGB(part.color);

  for (const f of BOX_FACES) {
    const base = out.positions.length / 3;

    for (const [st, sb] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1]
    ]) {
      out.positions.push(
        cx + f.n[0] * h[0] + f.t[0] * st * h[0] + f.b[0] * sb * h[0],
        cy + f.n[1] * h[1] + f.t[1] * st * h[1] + f.b[1] * sb * h[1],
        cz + f.n[2] * h[2] + f.t[2] * st * h[2] + f.b[2] * sb * h[2]
      );

      out.normals.push(f.n[0], f.n[1], f.n[2]);
      out.colors.push(r, g, b);
    }

    out.indices.push(
      base, base + 1, base + 2,
      base, base + 2, base + 3
    );
  }
}

function pushSphere(out, part) {
  const [cx, cy, cz] = part.pos;
  const [rx, ry, rz] = part.size;
  const [lat, lon] = part.segs || [8, 6];
  const [r, g, b] = colorToRGB(part.color);

  const base = out.positions.length / 3;

  for (let i = 0; i <= lat; i++) {
    const theta = (i / lat) * Math.PI;

    for (let j = 0; j <= lon; j++) {
      const phi = (j / lon) * Math.PI * 2;

      const ux = Math.sin(theta) * Math.cos(phi);
      const uy = Math.cos(theta);
      const uz = Math.sin(theta) * Math.sin(phi);

      out.positions.push(
        cx + ux * rx,
        cy + uy * ry,
        cz + uz * rz
      );

      let nx = ux / rx;
      let ny = uy / ry;
      let nz = uz / rz;

      const len = Math.hypot(nx, ny, nz) || 1;

      out.normals.push(
        nx / len,
        ny / len,
        nz / len
      );

      out.colors.push(r, g, b);
    }
  }

  for (let i = 0; i < lat; i++) {
    for (let j = 0; j < lon; j++) {
      const a = base + i * (lon + 1) + j;
      const b2 = a + lon + 1;

      if (i !== 0) {
        out.indices.push(a, a + 1, b2);
      }

      if (i !== lat - 1) {
        out.indices.push(a + 1, b2 + 1, b2);
      }
    }
  }
}

export function buildBoneGeometry(parts) {
  const out = {
    positions: [],
    normals: [],
    colors: [],
    indices: []
  };

  for (const part of parts) {
    if (part.shape === 'box') {
      pushBox(out, part);
    } else if (part.shape === 'sphere') {
      pushSphere(out, part);
    } else {
      throw new Error(
        `[CharacterMesh] forme inconnue : ${part.shape}`
      );
    }
  }

  const vertexCount = out.positions.length / 3;

  if (vertexCount > 65535) {
    throw new Error(
      '[CharacterMesh] trop de sommets pour des indices 16 bits.'
    );
  }

  return {
    positions: new Float32Array(out.positions),
    normals: new Float32Array(out.normals),
    colors: new Float32Array(out.colors),
    indices: new Uint16Array(out.indices)
  };
}
