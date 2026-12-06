# TwoPhase — a short-solution Rubik's Cube solver

![bounty](https://make.fun/badge/rubiks-cube-solver-01-run-20261206.svg)
![rank](https://make.fun/badge/rubiks-cube-solver-01-run-20261206/idx8888/makefun-rubiks-cube-solver-20261206/rank.svg)
![reward](https://make.fun/badge/rubiks-cube-solver-01-run-20261206/idx8888/makefun-rubiks-cube-solver-20261206/reward.svg)

An entry for make.fun's [“Build the best Rubik's Cube solver, 6 December 2026”](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206) bounty ($150 in USDC).

`main.ts` (Node 22, no dependencies) reads each instance's `cube.txt` — a 54-letter facelet
string in Kociemba's order — and writes a solving move string to `solution.txt`, in the
half-turn metric.

## How it works

- **Cubie model** (`cube.mjs`): corners/edges with orientations, the 18 face turns, facelet
  parsing and printing, and whole-cube rotations derived from the net's 3D geometry.
- **Two-phase search** (`solver.mjs`): Kociemba's algorithm. Phase 1 reaches the subgroup
  <U, D, R2, F2, L2, B2>; phase 2 finishes inside it. Coordinates (twist, flip, slice, corner
  and edge permutation, parity) with move tables and breadth-first pruning tables, all built
  at startup in about two seconds.
- **Shorter by construction**: after a first solution of at most 22 moves, the driver
  re-searches by exact total length — 21, 20, 19, … — across six decompositions of the cube:
  the three choices of phase axis (the cube turned so U/D, R/L or F/B is the axis), each with
  the cube and its inverse. Every phase-1 endpoint is materialised as a cubie cube so phase 2
  starts from exact coordinates.
- **Deterministic**: the search spends a fixed budget of 10,000,000 nodes per cube and never
  reads the clock, so two executions write byte-identical answers. The 10M budget is the
  measured-safe value: the 20M budget of the 29 November run timed out in the final grade run.

## Measured practice result

On the kit's practice set (10 scrambles of 16–18 moves), scored with the kit's own scorer:
**score 683,493** (10/10 answered, solutions 16–21 moves, average 19.4), total runtime
**≈ 7 s** for the whole set — well inside the 60 s wall budget. On five extra generated
10-instance sets of the same distribution: 711,094 / 716,067 / 712,650 / 714,948 / 690,280,
each in ≈ 7 s, no failures. Two consecutive runs on the practice set write byte-identical
solution files.

## Layout

- `main.ts` — the entrypoint: input/output plumbing and the per-cube node budget.
- `cube.mjs` — the cubie cube, facelets and rotations.
- `solver.mjs` — coordinates, tables and the two-phase search.

MIT licensed.
