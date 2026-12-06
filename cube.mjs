// Cubie model of the 3x3x3 cube, Kociemba conventions: corners URF UFL ULB UBR DFR DLF DBL DRB,
// edges UR UF UL UB DR DF DL DB FR FL BL BR. A move is face*3 + (quarter turns - 1), faces U R F D L B.
export const FACES = 'URFDLB';

const URF = 0, UFL = 1, ULB = 2, UBR = 3, DFR = 4, DLF = 5, DBL = 6, DRB = 7;
const UR = 0, UF = 1, UL = 2, UB = 3, DR = 4, DF = 5, DL = 6, DB = 7, FR = 8, FL = 9, BL = 10, BR = 11;

// The six clockwise quarter turns as cubie permutations with orientation deltas.
export const BASIC = [
  { cp: [UBR, URF, UFL, ULB, DFR, DLF, DBL, DRB], co: [0, 0, 0, 0, 0, 0, 0, 0], ep: [UB, UR, UF, UL, DR, DF, DL, DB, FR, FL, BL, BR], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [DFR, UFL, ULB, URF, DRB, DLF, DBL, UBR], co: [2, 0, 0, 1, 1, 0, 0, 2], ep: [FR, UF, UL, UB, BR, DF, DL, DB, DR, FL, BL, UR], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [UFL, DLF, ULB, UBR, URF, DFR, DBL, DRB], co: [1, 2, 0, 0, 2, 1, 0, 0], ep: [UR, FL, UL, UB, DR, FR, DL, DB, UF, DF, BL, BR], eo: [0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0] },
  { cp: [URF, UFL, ULB, UBR, DLF, DBL, DRB, DFR], co: [0, 0, 0, 0, 0, 0, 0, 0], ep: [UR, UF, UL, UB, DF, DL, DB, DR, FR, FL, BL, BR], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [URF, ULB, DBL, UBR, DFR, UFL, DLF, DRB], co: [0, 1, 2, 0, 0, 2, 1, 0], ep: [UR, UF, BL, UB, DR, DF, FL, DB, FR, UL, DL, BR], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [URF, UFL, UBR, DRB, DFR, DLF, ULB, DBL], co: [0, 0, 1, 2, 0, 0, 2, 1], ep: [UR, UF, UL, BR, DR, DF, DL, BL, FR, FL, UB, DB], eo: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1] },
];

export class Cubie {
  constructor(cp, co, ep, eo) {
    this.cp = cp ? cp.slice() : [0, 1, 2, 3, 4, 5, 6, 7];
    this.co = co ? co.slice() : [0, 0, 0, 0, 0, 0, 0, 0];
    this.ep = ep ? ep.slice() : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
    this.eo = eo ? eo.slice() : [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  }
  clone() { return new Cubie(this.cp, this.co, this.ep, this.eo); }
  // this = this * m (m a cubie-like with cp/co/ep/eo)
  multiply(m) {
    const cp = new Array(8), co = new Array(8), ep = new Array(12), eo = new Array(12);
    for (let i = 0; i < 8; i++) { const f = m.cp[i]; cp[i] = this.cp[f]; co[i] = (this.co[f] + m.co[i]) % 3; }
    for (let i = 0; i < 12; i++) { const f = m.ep[i]; ep[i] = this.ep[f]; eo[i] = (this.eo[f] + m.eo[i]) % 2; }
    this.cp = cp; this.co = co; this.ep = ep; this.eo = eo;
    return this;
  }
  cornerMultiply(m) {
    const cp = new Array(8), co = new Array(8);
    for (let i = 0; i < 8; i++) { const f = m.cp[i]; cp[i] = this.cp[f]; co[i] = (this.co[f] + m.co[i]) % 3; }
    this.cp = cp; this.co = co;
    return this;
  }
  edgeMultiply(m) {
    const ep = new Array(12), eo = new Array(12);
    for (let i = 0; i < 12; i++) { const f = m.ep[i]; ep[i] = this.ep[f]; eo[i] = (this.eo[f] + m.eo[i]) % 2; }
    this.ep = ep; this.eo = eo;
    return this;
  }
  turn(move) {
    const b = BASIC[(move / 3) | 0];
    for (let k = 0, n = (move % 3) + 1; k < n; k++) this.multiply(b);
    return this;
  }
  apply(moves) { for (const m of moves) this.turn(m); return this; }
  isSolved() {
    for (let i = 0; i < 8; i++) if (this.cp[i] !== i || this.co[i] !== 0) return false;
    for (let i = 0; i < 12; i++) if (this.ep[i] !== i || this.eo[i] !== 0) return false;
    return true;
  }
  inverse() {
    const inv = new Cubie();
    for (let i = 0; i < 8; i++) { inv.cp[this.cp[i]] = i; inv.co[this.cp[i]] = (3 - this.co[i]) % 3; }
    for (let i = 0; i < 12; i++) { inv.ep[this.ep[i]] = i; inv.eo[this.ep[i]] = this.eo[i]; }
    return inv;
  }
}

const fc = (face, n) => 9 * FACES.indexOf(face) + n - 1;
const CORNER_FACELET = [
  [fc('U', 9), fc('R', 1), fc('F', 3)], [fc('U', 7), fc('F', 1), fc('L', 3)],
  [fc('U', 1), fc('L', 1), fc('B', 3)], [fc('U', 3), fc('B', 1), fc('R', 3)],
  [fc('D', 3), fc('F', 9), fc('R', 7)], [fc('D', 1), fc('L', 9), fc('F', 7)],
  [fc('D', 7), fc('B', 9), fc('L', 7)], [fc('D', 9), fc('R', 9), fc('B', 7)],
];
const EDGE_FACELET = [
  [fc('U', 6), fc('R', 2)], [fc('U', 8), fc('F', 2)], [fc('U', 4), fc('L', 2)], [fc('U', 2), fc('B', 2)],
  [fc('D', 6), fc('R', 8)], [fc('D', 2), fc('F', 8)], [fc('D', 4), fc('L', 8)], [fc('D', 8), fc('B', 8)],
  [fc('F', 6), fc('R', 4)], [fc('F', 4), fc('L', 6)], [fc('B', 6), fc('L', 4)], [fc('B', 4), fc('R', 6)],
];
const CORNER_COLOR = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'];
const EDGE_COLOR = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'];

/** Parse a 54-letter Kociemba facelet string into a Cubie, or null when it names no legal cube. */
export function fromFacelets(s) {
  if (typeof s !== 'string' || s.length !== 54) return null;
  const cube = new Cubie();
  for (let i = 0; i < 8; i++) {
    let ori = 0;
    for (; ori < 3; ori++) { const ch = s[CORNER_FACELET[i][ori]]; if (ch === 'U' || ch === 'D') break; }
    if (ori === 3) return null;
    const c1 = s[CORNER_FACELET[i][(ori + 1) % 3]];
    const c2 = s[CORNER_FACELET[i][(ori + 2) % 3]];
    let j = 0;
    for (; j < 8; j++) if (CORNER_COLOR[j][1] === c1 && CORNER_COLOR[j][2] === c2) break;
    if (j === 8) return null;
    cube.cp[i] = j; cube.co[i] = ori;
  }
  for (let i = 0; i < 12; i++) {
    let found = false;
    for (let j = 0; j < 12 && !found; j++) {
      if (s[EDGE_FACELET[i][0]] === EDGE_COLOR[j][0] && s[EDGE_FACELET[i][1]] === EDGE_COLOR[j][1]) { cube.ep[i] = j; cube.eo[i] = 0; found = true; }
      else if (s[EDGE_FACELET[i][0]] === EDGE_COLOR[j][1] && s[EDGE_FACELET[i][1]] === EDGE_COLOR[j][0]) { cube.ep[i] = j; cube.eo[i] = 1; found = true; }
    }
    if (!found) return null;
  }
  return cube;
}

export const moveName = (m) => FACES[(m / 3) | 0] + ['', '2', "'"][m % 3];
export const invertMove = (m) => ((m / 3) | 0) * 3 + (2 - (m % 3));
export const invertSequence = (moves) => moves.slice().reverse().map(invertMove);

/** The 54-letter facelet string of this cube (Kociemba's order). */
Cubie.prototype.toFacelets = function () {
  const out = new Array(54);
  for (let f = 0; f < 6; f++) out[f * 9 + 4] = FACES[f];
  for (let i = 0; i < 8; i++) {
    const j = this.cp[i], ori = this.co[i];
    for (let k = 0; k < 3; k++) out[CORNER_FACELET[i][(k + ori) % 3]] = CORNER_COLOR[j][k];
  }
  for (let i = 0; i < 12; i++) {
    const j = this.ep[i], ori = this.eo[i];
    out[EDGE_FACELET[i][ori]] = EDGE_COLOR[j][0];
    out[EDGE_FACELET[i][1 - ori]] = EDGE_COLOR[j][1];
  }
  return out.join('');
};

// ------------------------------------------------- whole-cube rotations
// Each facelet gets a 3D position and outward normal (x: L->R, y: D->U, z: B->F) from its place
// in the net. A rotation matrix R (entries -1/0/1) then maps every facelet to the facelet whose
// position and normal are R times its own, which is exactly turning the whole cube in the hand.
const FACELET_3D = (() => {
  const defs = {
    U: (r, c) => [[c - 1, 1, r - 1], [0, 1, 0]],
    D: (r, c) => [[c - 1, -1, 1 - r], [0, -1, 0]],
    F: (r, c) => [[c - 1, 1 - r, 1], [0, 0, 1]],
    B: (r, c) => [[1 - c, 1 - r, -1], [0, 0, -1]],
    R: (r, c) => [[1, 1 - r, 1 - c], [1, 0, 0]],
    L: (r, c) => [[-1, 1 - r, c - 1], [-1, 0, 0]],
  };
  const list = [];
  for (const face of FACES) for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    const [pos, nor] = defs[face](r, c);
    list.push({ pos, nor });
  }
  return list;
})();
const key3 = (v) => v.join(',');
const FACELET_BY_PN = new Map(FACELET_3D.map((f, i) => [key3(f.pos) + '|' + key3(f.nor), i]));
const FACE_BY_NORMAL = new Map(FACELET_3D.filter((_, i) => i % 9 === 4).map((f, i) => [key3(f.nor), (i / 9) | 0]));

/**
 * Build a rotation of the whole cube from a 3x3 matrix (rows) over the (x, y, z) axes.
 * Returns { apply(cube) -> rotated Cubie, faceBack } where faceBack maps a face index in the
 * rotated frame back to the original frame, so a solution found there translates move by move.
 */
export function makeRotation(m) {
  const applyV = (v) => [
    m[0][0] * v[0] + m[0][1] * v[1] + m[0][2] * v[2],
    m[1][0] * v[0] + m[1][1] * v[1] + m[1][2] * v[2],
    m[2][0] * v[0] + m[2][1] * v[1] + m[2][2] * v[2],
  ];
  const perm = new Array(54);
  for (let i = 0; i < 54; i++) {
    const f = FACELET_3D[i];
    perm[i] = FACELET_BY_PN.get(key3(applyV(f.pos)) + '|' + key3(applyV(f.nor)));
  }
  const faceBack = new Array(6);
  for (let f = 0; f < 6; f++) {
    // The rotated frame's face f has the normal that R sends to face f's normal; invert: the
    // original face whose normal R maps onto f's normal.
    const target = FACELET_3D[f * 9 + 4].nor;
    for (let g = 0; g < 6; g++) if (key3(applyV(FACELET_3D[g * 9 + 4].nor)) === key3(target)) faceBack[f] = g;
  }
  const raw = (cube) => {
    const s = cube.toFacelets();
    const out = new Array(54);
    for (let i = 0; i < 54; i++) out[perm[i]] = s[i];
    return fromFacelets(out.join(''));
  };
  // Turning the solved cube by R gives a non-identity cubie rho (the centres move); the frame
  // cube used for solving is rho^-1 * R(C), which is exactly C with its moves renamed by R.
  const rhoInv = raw(new Cubie()).inverse();
  return {
    apply(cube) { return rhoInv.clone().multiply(raw(cube)); },
    faceBack,
    mapBack(moves) { return moves.map((mv) => faceBack[(mv / 3) | 0] * 3 + (mv % 3)); },
  };
}

// Rotations that move the two-phase axis: about the F-B axis (U -> R) and about the R-L axis
// (U -> F). Together with the identity they give the three axis choices of the decomposition.
export const ROT_IDENTITY = { apply: (c) => c.clone(), faceBack: [0, 1, 2, 3, 4, 5], mapBack: (moves) => moves.slice() };
export const ROT_Z = makeRotation([[0, 1, 0], [-1, 0, 0], [0, 0, 1]]);
export const ROT_X = makeRotation([[1, 0, 0], [0, 0, -1], [0, 1, 0]]);
