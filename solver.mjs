// Two-phase solver for the 3x3x3 cube (Kociemba's algorithm), written for short solutions:
// phase 1 reaches the subgroup <U, D, R2, F2, L2, B2>, phase 2 finishes inside it. The driver
// first takes any solution, then re-searches by total length, shortest first, over both the cube
// and its inverse, spending a fixed budget of search nodes per cube -- never the clock, so two
// runs of the program write byte-identical answers.
import { BASIC, Cubie, invertSequence, ROT_IDENTITY, ROT_X, ROT_Z } from './cube.mjs';

// ------------------------------------------------------------- coordinates
// Every coordinate is a bijection onto 0..size-1, defined by a get() from a cubie cube and a
// set() that builds one representative cubie cube holding it.

const CNK = [];
for (let n = 0; n <= 12; n++) { CNK.push([]); for (let k = 0; k <= 12; k++) CNK[n].push(k > n ? 0 : k === 0 || k === n ? 1 : CNK[n - 1][k - 1] + CNK[n - 1][k]); }
const FACT = [1, 1, 2, 6, 24, 120, 720];

function subsetRank(pos, k) {
  let r = 0;
  for (let i = 0; i < k; i++) r += CNK[pos[i]][i + 1];
  return r;
}
function subsetUnrank(rank, n, k) {
  const pos = new Array(k);
  let r = rank;
  for (let i = k - 1; i >= 0; i--) {
    let p = i;
    while (CNK[p + 1][i + 1] <= r) p++;
    pos[i] = p;
    r -= CNK[p][i + 1];
  }
  return pos;
}
function permRank(vals, k) {
  let r = 0;
  for (let i = 0; i < k; i++) {
    let c = 0;
    for (let j = i + 1; j < k; j++) if (vals[j] < vals[i]) c++;
    r += c * FACT[k - 1 - i];
  }
  return r;
}
function permUnrank(rank, k) {
  const vals = new Array(k);
  const free = Array.from({ length: k }, (_, i) => i);
  let r = rank;
  for (let i = 0; i < k; i++) {
    const f = FACT[k - 1 - i];
    const c = (r / f) | 0;
    r -= c * f;
    vals[i] = free.splice(c, 1)[0];
  }
  return vals;
}

export const COORD = {
  twist: {
    size: 2187,
    get(c) { let v = 0; for (let i = 0; i < 7; i++) v = 3 * v + c.co[i]; return v; },
    set(c, v) { let par = 0; for (let i = 6; i >= 0; i--) { const o = v % 3; v = (v / 3) | 0; c.co[i] = o; par += o; } c.co[7] = (3 - (par % 3)) % 3; return c; },
  },
  flip: {
    size: 2048,
    get(c) { let v = 0; for (let i = 0; i < 11; i++) v = 2 * v + c.eo[i]; return v; },
    set(c, v) { let par = 0; for (let i = 10; i >= 0; i--) { const o = v % 2; v = (v / 2) | 0; c.eo[i] = o; par += o; } c.eo[11] = (2 - (par % 2)) % 2; return c; },
  },
  // The four slice edges FR FL BL BR (ids 8..11) among the twelve edge positions: 495 * 24.
  frtobr: {
    size: 11880,
    get(c) {
      const pos = [], vals = [];
      for (let i = 0; i < 12; i++) if (c.ep[i] >= 8) { pos.push(i); vals.push(c.ep[i] - 8); }
      return subsetRank(pos, 4) * 24 + permRank(vals, 4);
    },
    set(c, v) {
      const pos = subsetUnrank((v / 24) | 0, 12, 4);
      const vals = permUnrank(v % 24, 4);
      const ep = c.ep;
      ep.fill(-1);
      for (let j = 0; j < 4; j++) ep[pos[j]] = vals[j] + 8;
      let next = 0;
      for (let i = 0; i < 12; i++) if (ep[i] === -1) ep[i] = next++;
      return c;
    },
  },
  // Corners URF..DLF (ids 0..5) among the eight corner positions: 28 * 720 = 20160.
  urftodlf: {
    size: 20160,
    get(c) {
      const pos = [], vals = [];
      for (let i = 0; i < 8; i++) if (c.cp[i] <= 5) { pos.push(i); vals.push(c.cp[i]); }
      return subsetRank(pos, 6) * 720 + permRank(vals, 6);
    },
    set(c, v) {
      const pos = subsetUnrank((v / 720) | 0, 8, 6);
      const vals = permUnrank(v % 720, 6);
      const cp = c.cp;
      cp.fill(-1);
      for (let j = 0; j < 6; j++) cp[pos[j]] = vals[j];
      let next = 6;
      for (let i = 0; i < 8; i++) if (cp[i] === -1) cp[i] = next++;
      return c;
    },
  },
  // Edges UR..DF (ids 0..5) among the eight U/D edge positions: a phase-2 coordinate, defined
  // where the slice edges are home so all six sit in positions 0..7: 28 * 720 = 20160.
  urtodf: {
    size: 20160,
    get(c) {
      const pos = [], vals = [];
      for (let i = 0; i < 8; i++) if (c.ep[i] <= 5) { pos.push(i); vals.push(c.ep[i]); }
      return subsetRank(pos, 6) * 720 + permRank(vals, 6);
    },
    set(c, v) {
      const pos = subsetUnrank((v / 720) | 0, 8, 6);
      const vals = permUnrank(v % 720, 6);
      const ep = c.ep;
      for (let i = 0; i < 8; i++) ep[i] = 6 + (i % 2);
      ep[8] = 8; ep[9] = 9; ep[10] = 10; ep[11] = 11;
      for (let j = 0; j < 6; j++) ep[pos[j]] = vals[j];
      return c;
    },
  },
};

export const cornerParity = (c) => {
  let s = 0;
  for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) if (c.cp[j] < c.cp[i]) s++;
  return s % 2;
};
const PARITY_MOVE = [
  [1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1],
  [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0],
];

// ------------------------------------------------------------- tables

const MOVES2 = [0, 1, 2, 4, 7, 9, 10, 11, 13, 16]; // U U2 U' R2 F2 D D2 D' L2 B2
const IN_MOVES2 = new Uint8Array(18);
for (const m of MOVES2) IN_MOVES2[m] = 1;
// Moves allowed after a move of face `last` (6 = none yet): never the same face twice, and of an
// opposite pair only in the order U before D, R before L, F before B.
const NEXT1 = [], NEXT2 = [];
for (let last = 0; last <= 6; last++) {
  const a = [], b = [];
  for (let m = 0; m < 18; m++) {
    const f = (m / 3) | 0;
    if (last === 6 || (f !== last && f !== last - 3)) { a.push(m); if (IN_MOVES2[m]) b.push(m); }
  }
  NEXT1.push(Int8Array.from(a));
  NEXT2.push(Int8Array.from(b));
}

const T = {};
let ready = false;

function moveTable(coordName, corners, onlyMoves = null) {
  const { size } = COORD[coordName];
  const table = new Int32Array(size * 18);
  const cube = new Cubie();
  const apply = corners ? 'cornerMultiply' : 'edgeMultiply';
  for (let i = 0; i < size; i++) {
    COORD[coordName].set(cube, i);
    if (onlyMoves) for (let m = 0; m < 18; m++) table[i * 18 + m] = i;
    for (let f = 0; f < 6; f++) {
      for (let k = 0; k < 3; k++) {
        cube[apply](BASIC[f]);
        if (!onlyMoves || onlyMoves.includes(f * 3 + k)) table[i * 18 + f * 3 + k] = COORD[coordName].get(cube);
      }
      cube[apply](BASIC[f]);
    }
  }
  return table;
}

/** Breadth-first distances for a phase-1 table over (coord * 495 + slice), from the solved state. */
function pruningTable1(coordTable) {
  const size = coordTable.length / 18 * 495;
  const table = new Uint8Array(size).fill(255);
  table[494] = 0;
  const queue = new Int32Array(size);
  let head = 0, tail = 0;
  queue[tail++] = 494;
  while (head < tail) {
    const i = queue[head++];
    const d = table[i] + 1;
    const slice = i % 495, coord = (i / 495) | 0;
    const crow = coord * 18, srow = slice * 18;
    for (let m = 0; m < 18; m++) {
      const j = coordTable[crow + m] * 495 + T.sliceMove[srow + m];
      if (table[j] === 255) { table[j] = d; queue[tail++] = j; }
    }
  }
  return table;
}

/** Breadth-first distances for a phase-2 table over (coord * 24 + slicePerm) * 2 + parity. */
function pruningTable2(coordTable) {
  const size = 20160 * 24 * 2;
  const table = new Uint8Array(size).fill(255);
  table[0] = 0;
  const queue = new Int32Array(size);
  let head = 0, tail = 0;
  queue[tail++] = 0;
  while (head < tail) {
    const i = queue[head++];
    const d = table[i] + 1;
    const parity = i & 1, sp = ((i >> 1) % 24), coord = (i / 48) | 0;
    const crow = coord * 18, srow = sp * 18;
    for (let q = 0; q < MOVES2.length; q++) {
      const m = MOVES2[q];
      const j = (coordTable[crow + m] * 24 + T.slicePermMove[srow + m]) * 2 + PARITY_MOVE[parity][m];
      if (table[j] === 255) { table[j] = d; queue[tail++] = j; }
    }
  }
  return table;
}

export function initTables() {
  if (ready) return;
  T.twist = moveTable('twist', true);
  T.flip = moveTable('flip', false);
  T.frtobr = moveTable('frtobr', false);
  T.urftodlf = moveTable('urftodlf', true);
  T.urtodf = moveTable('urtodf', false, MOVES2);
  // Slice transitions on their own: slice position (495) under any move, and slice permutation
  // (24) under phase-2 moves with the slice home.
  T.sliceMove = new Int16Array(495 * 18);
  for (let s = 0; s < 495; s++) for (let m = 0; m < 18; m++) T.sliceMove[s * 18 + m] = (T.frtobr[s * 24 * 18 + m] / 24) | 0;
  T.slicePermMove = new Int16Array(24 * 18);
  for (let s = 0; s < 24; s++) for (const m of MOVES2) T.slicePermMove[s * 18 + m] = T.frtobr[(494 * 24 + s) * 18 + m] % 24;
  // The solved phase-1 state is twist = flip = 0 with the slice home: slice index 494.
  T.pruneTwistSlice = pruningTable1(T.twist);
  T.pruneFlipSlice = pruningTable1(T.flip);
  // Phase 2: index (coord * 24 + slicePerm) * 2 + parity, solved state at index 0.
  T.pruneCornerSliceParity = pruningTable2(T.urftodlf);
  T.pruneEdgeSliceParity = pruningTable2(T.urtodf);
  ready = true;
}

// ------------------------------------------------------------- search

function makeContext(cube) {
  const frtobr = COORD.frtobr.get(cube);
  return {
    cube,
    twist: COORD.twist.get(cube),
    flip: COORD.flip.get(cube),
    frtobr,
    slice: (frtobr / 24) | 0,
  };
}

/**
 * Find a solution of `total` moves or fewer for ctx, spending nodes against state's counter up
 * to `cap`. Returns the move array or null (none found within the cap).
 */
function searchTotal(ctx, total, cap, state, maxD1 = 99) {
  const path = state.path;
  const twistT = T.twist, flipT = T.flip, frtobrT = T.frtobr, sliceMove = T.sliceMove;
  const urtodfT = T.urtodf, urftodlfT = T.urftodlf, slicePermMove = T.slicePermMove;
  const pruneTS = T.pruneTwistSlice, pruneFS = T.pruneFlipSlice;
  const pruneE = T.pruneEdgeSliceParity, pruneC = T.pruneCornerSliceParity;
  let found = null;

  const dist2 = (urtodf, urftodlf, sp, parity) => Math.max(
    pruneE[(urtodf * 24 + sp) * 2 + parity], pruneC[(urftodlf * 24 + sp) * 2 + parity]);

  function phase2(depth, togo, urtodf, urftodlf, sp, parity, last) {
    if (++state.nodes > cap) { state.out = true; return false; }
    if (togo === 0) return urtodf === 0 && urftodlf === 0 && sp === 0 && parity === 0;
    if (dist2(urtodf, urftodlf, sp, parity) > togo) return false;
    const next = NEXT2[last];
    for (let k = 0; k < next.length; k++) {
      const m = next[k];
      path[depth] = m;
      if (phase2(depth + 1, togo - 1, urtodfT[urtodf * 18 + m], urftodlfT[urftodlf * 18 + m], slicePermMove[sp * 18 + m], PARITY_MOVE[parity][m], (m / 3) | 0)) return true;
      if (state.out) return false;
    }
    return false;
  }

  function tryPhase2(d1) {
    const end = ctx.cube.clone();
    for (let i = 0; i < d1; i++) end.turn(path[i]);
    const urtodf = COORD.urtodf.get(end);
    const urftodlf = COORD.urftodlf.get(end);
    const sp = COORD.frtobr.get(end) % 24;
    const parity = cornerParity(end);
    const d2min = dist2(urtodf, urftodlf, sp, parity);
    const last = d1 === 0 ? 6 : (path[d1 - 1] / 3) | 0;
    for (let d2 = d2min; d1 + d2 <= total; d2++) {
      if (phase2(d1, d2, urtodf, urftodlf, sp, parity, last)) {
        found = Array.from(path.subarray(0, d1 + d2));
        return;
      }
      if (state.out) return;
    }
  }

  function phase1(depth, togo, twist, flip, slice, last) {
    if (state.out) return;
    if (++state.nodes > cap) { state.out = true; return; }
    if (togo === 0) {
      if (twist === 0 && flip === 0 && slice === 494 && (depth === 0 || !IN_MOVES2[path[depth - 1]])) tryPhase2(depth);
      return;
    }
    if (Math.max(pruneTS[twist * 495 + slice], pruneFS[flip * 495 + slice]) > togo) return;
    const next = NEXT1[last];
    for (let k = 0; k < next.length; k++) {
      const m = next[k];
      path[depth] = m;
      phase1(depth + 1, togo - 1, twistT[twist * 18 + m], flipT[flip * 18 + m], sliceMove[slice * 18 + m], (m / 3) | 0);
      if (found || state.out) return;
    }
  }

  const d1lo = Math.max(pruneTS[ctx.twist * 495 + ctx.slice], pruneFS[ctx.flip * 495 + ctx.slice]);
  const d1hi = Math.min(total, maxD1);
  for (let d1 = d1lo; d1 <= d1hi && !found && !state.out; d1++) {
    phase1(0, d1, ctx.twist, ctx.flip, ctx.slice, 6);
  }
  return found;
}

/**
 * The shortest solution of `cube` the search finds within `budget` nodes: first any solution of
 * at most 22 moves (the standard two-phase pass), then total-length searches at one move less at
 * a time across six decompositions of the cube -- the three choices of two-phase axis (the cube
 * turned so U/D, R/L or F/B is the phase axis), each with the cube and its inverse -- until every
 * decomposition fails at the target length or the budget is spent.
 */
export function solve(cube, budget = 10_000_000) {
  initTables();
  if (cube.isSolved()) return [];
  const state = { nodes: 0, out: false, path: new Int8Array(64) };
  const frames = [];
  for (const R of [ROT_IDENTITY, ROT_Z, ROT_X]) {
    const fc = R.apply(cube);
    frames.push({ ctx: makeContext(fc), back: (s) => R.mapBack(s) });
    frames.push({ ctx: makeContext(fc.clone().inverse()), back: (s) => R.mapBack(invertSequence(s)) });
  }

  let best = searchTotal(frames[0].ctx, 22, Math.min(budget, 2_000_000), state, 15);
  if (!best) { state.out = false; best = searchTotal(frames[0].ctx, 24, budget, state, 15); }
  if (!best) return null;

  while (best.length > 0 && state.nodes < budget) {
    const target = best.length - 1;
    let improved = null;
    for (const fr of frames) {
      state.out = false;
      const cap = Math.min(budget, state.nodes + 3_000_000);
      const sol = searchTotal(fr.ctx, target, cap, state, 14);
      if (sol) { improved = fr.back(sol); break; }
      if (state.nodes >= budget) break;
    }
    if (!improved) break;
    best = improved;
  }
  return best;
}
