import type { FloorLayout, LayoutPlan } from '../types/simulation';

interface Rect2D {
  x: number;
  z: number;
  w: number;
  d: number;
}

const CELL = 0.25; // 25cm navigation grid cell
const AGENT_PAD = 0.22; // human shoulder/body half-width clearance

export interface NavGrid {
  floor: number;
  cols: number;
  rows: number;
  minX: number;
  minZ: number;
  /** 0 = walkable, 1 = soft-cost (avoid if possible, e.g. parking slot), 2 = solid blocked */
  cells: Uint8Array;
}

function clampInt(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

/** Rasterize a solid or soft-cost rectangle into the floor navigation grid */
function markRect(
  grid: NavGrid,
  rect: Rect2D,
  pad: number,
  value: 0 | 1 | 2
) {
  const c0 = clampInt(Math.floor((rect.x - pad - grid.minX) / CELL), 0, grid.cols - 1);
  const c1 = clampInt(
    Math.ceil((rect.x + rect.w + pad - grid.minX) / CELL) - 1,
    0,
    grid.cols - 1
  );
  const r0 = clampInt(Math.floor((rect.z - pad - grid.minZ) / CELL), 0, grid.rows - 1);
  const r1 = clampInt(
    Math.ceil((rect.z + rect.d + pad - grid.minZ) / CELL) - 1,
    0,
    grid.rows - 1
  );
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      const idx = r * grid.cols + c;
      if (value === 0 || value > grid.cells[idx]) {
        grid.cells[idx] = value;
      }
    }
  }
}

function buildFloorNavGrid(
  layout: LayoutPlan,
  fl: FloorLayout,
  forStaff: boolean
): NavGrid {
  const minX = -0.25;
  const minZ = -0.25;
  const maxX = fl.width + 0.5;
  const maxZ =
    fl.floor === 0
      ? fl.depth + layout.config.parkingDepth + 0.75
      : fl.depth + 0.25;

  const cols = Math.ceil((maxX - minX) / CELL);
  const rows = Math.ceil((maxZ - minZ) / CELL);
  const grid: NavGrid = {
    floor: fl.floor,
    cols,
    rows,
    minX,
    minZ,
    cells: new Uint8Array(cols * rows),
  };

  // 1. Exterior perimeter walls (block outer margins so nobody phases through walls)
  markRect(grid, { x: -0.3, z: -0.3, w: fl.width + 0.8, d: 0.42 }, 0.08, 2); // Rear wall
  markRect(grid, { x: -0.3, z: -0.3, w: 0.42, d: fl.depth + 0.4 }, 0.08, 2); // Left wall
  markRect(
    grid,
    { x: fl.width - 0.12, z: -0.3, w: 0.5, d: fl.depth + 0.4 },
    0.08,
    2
  ); // Right wall

  if (fl.floor > 0) {
    // Upper floor front wall completely closed
    markRect(grid, { x: -0.3, z: fl.depth - 0.15, w: fl.width + 0.8, d: 0.45 }, 0.08, 2);
    // Upper floor balcony void cutout (cannot walk into open void!)
    if (fl.hasVoidCorner) {
      markRect(
        grid,
        { x: fl.width - 2.45, z: fl.depth - 2.25, w: 2.5, d: 2.3 },
        AGENT_PAD,
        2
      );
    }
  } else {
    // Ground floor front facade wall (z ≈ D): closed EXCEPT at the actual Entrance doorway!
    const doorX = layout.waypoints.doorOutside.x;
    const doorHalfW = 1.15;
    if (doorX - doorHalfW > 0.1) {
      markRect(
        grid,
        { x: 0, z: fl.depth - 0.16, w: Math.max(0, doorX - doorHalfW), d: 0.3 },
        0.1,
        2
      );
    }
    if (doorX + doorHalfW < fl.width - 0.1) {
      markRect(
        grid,
        {
          x: doorX + doorHalfW,
          z: fl.depth - 0.16,
          w: Math.max(0, fl.width - (doorX + doorHalfW)),
          d: 0.3,
        },
        0.1,
        2
      );
    }
  }

  // 2. Functional Zones: Counters, Backstage, WC, Stairs, Condiment, Guard Booth
  const counterPad = forStaff ? 0.12 : AGENT_PAD;
  for (const z of fl.zones) {
    if (z.id === 'pos' || z.id === 'pickup') {
      // Physical front counter slab is ALWAYS solid for BOTH customers & staff!
      markRect(grid, { x: z.x, z: z.z, w: z.w, d: z.d }, counterPad, 2);
    } else if (z.id === 'bar') {
      // Bar front counter strip (bottom 0.72m of bar zone) is solid for EVERYONE
      const cD = 0.74;
      markRect(
        grid,
        { x: z.x, z: z.z + z.d - cD, w: z.w, d: cD },
        counterPad,
        2
      );
      if (!forStaff) {
        // Customers CANNOT enter behind the bar aisle!
        markRect(grid, { x: z.x, z: z.z, w: z.w, d: z.d }, AGENT_PAD, 2);
      }
    } else if (z.id === 'storage') {
      if (!forStaff) {
        // Customers strictly barred from Backstage Storage
        markRect(grid, { x: z.x, z: z.z, w: z.w, d: z.d + 0.15 }, AGENT_PAD, 2);
      } else {
        // Staff cannot walk inside the rear fridge/shelf/sink units (top 0.65m of storage)
        markRect(grid, { x: z.x, z: z.z, w: z.w, d: 0.65 }, 0.1, 2);
        // Backstage glass partition along bottom edge of storage: leave an open 1.05m pass-through doorway on right side!
        const doorGap = 1.05;
        if (z.w > doorGap + 0.4) {
          markRect(
            grid,
            { x: z.x, z: z.z + z.d - 0.05, w: z.w - doorGap, d: 0.1 },
            0.08,
            2
          );
        }
      }
    } else if (z.id === 'condiment') {
      markRect(grid, { x: z.x, z: z.z, w: z.w, d: z.d }, AGENT_PAD, 2);
    } else if (z.id === 'wc') {
      // Block WC enclosure + louver privacy screen, keeping front doorway spot accessible
      markRect(grid, { x: z.x, z: z.z, w: z.w, d: z.d - 0.15 }, 0.1, 2);
      // Louver screen outside WC left corner
      markRect(
        grid,
        { x: z.x - 0.38, z: z.z + z.d - 0.52, w: 0.1, d: 0.62 },
        0.08,
        2
      );
    } else if (z.id === 'stairs') {
      // Staircase body is solid so nobody walks across the stair void/balustrade!
      markRect(grid, { x: z.x, z: z.z, w: z.w, d: z.d }, 0.14, 2);
    } else if (z.id === 'parking') {
      // Guard booth + Standee chữ A solid blocks
      markRect(
        grid,
        { x: z.x + z.w - 1.05, z: z.z + 0.2, w: 0.85, d: 0.72 },
        0.16,
        2
      );
      markRect(
        grid,
        { x: z.x + z.w * 0.62 - 0.28, z: z.z + 0.22, w: 0.56, d: 0.26 },
        0.14,
        2
      );
    }
  }

  // 3. ALL Furniture Items (Tables, Desks, Sofas, Bar-stool islands, Waiting bench) — STRICT SOLID BLOCKS!
  for (const furn of fl.furniture) {
    if (furn.type === 'waiting_bench') {
      markRect(
        grid,
        { x: furn.x - furn.w / 2, z: furn.z - furn.d / 2, w: furn.w, d: furn.d },
        0.18,
        2
      );
    } else if (furn.type === 'lounge_set') {
      // Block center coffee table strictly; soft-cost sofa seats so guests walk around the coffee table into their seat!
      markRect(
        grid,
        { x: furn.x - 0.42, z: furn.z - 0.42, w: 0.84, d: 0.84 },
        0.16,
        2
      );
      // Sofa backs blocked so passersby don't jump over the back of a sofa
      markRect(
        grid,
        { x: furn.x - 0.62, z: furn.z - 0.78, w: 1.24, d: 0.22 },
        0.1,
        2
      );
      markRect(
        grid,
        { x: furn.x - 0.62, z: furn.z + 0.56, w: 1.24, d: 0.22 },
        0.1,
        2
      );
    } else if (furn.type === 'bar_stool_row') {
      // High bar counter strictly blocked; stools soft-cost so seated guests step cleanly off stools into the open aisle!
      markRect(
        grid,
        { x: furn.x - furn.w / 2, z: furn.z - furn.d / 2, w: furn.w, d: furn.d },
        0.16,
        2
      );
      for (const sp of furn.seatPositions) {
        markRect(grid, { x: sp.x - 0.16, z: sp.z - 0.16, w: 0.32, d: 0.32 }, 0.05, 1);
      }
    } else {
      // Standard 2-top, 4-top, 6-top, WFH desk: tabletop strictly blocked!
      markRect(
        grid,
        { x: furn.x - furn.w / 2, z: furn.z - furn.d / 2, w: furn.w, d: furn.d },
        0.18,
        2
      );
      // Individual chair positions soft-cost so passersby steer around occupied chairs cleanly
      for (const sp of furn.seatPositions) {
        markRect(grid, { x: sp.x - 0.16, z: sp.z - 0.16, w: 0.32, d: 0.32 }, 0.05, 1);
      }
    }
  }

  // 4. Parking Motorbike Slots: soft-cost (value=1) so pedestrians prefer the clear aisle between bike rows
  if (fl.floor === 0) {
    for (const slot of layout.parkingSlots) {
      markRect(
        grid,
        { x: slot.x - 0.32, z: slot.z - 0.52, w: 0.64, d: 1.04 },
        0.04,
        1
      );
    }
    // Keep clear walkable doorway mouth
    const dOut = layout.waypoints.doorOutside;
    const dIn = layout.waypoints.doorInside;
    markRect(
      grid,
      {
        x: Math.min(dOut.x, dIn.x) - 0.55,
        z: Math.min(dOut.z, dIn.z) - 0.2,
        w: 1.1,
        d: Math.abs(dOut.z - dIn.z) + 0.4,
      },
      0,
      0
    );
  }

  return grid;
}

export class LayoutNavMesh {
  private customerGrids = new Map<number, NavGrid>();
  private staffGrids = new Map<number, NavGrid>();

  constructor(layout: LayoutPlan) {
    for (const fl of layout.floors) {
      this.customerGrids.set(fl.floor, buildFloorNavGrid(layout, fl, false));
      this.staffGrids.set(fl.floor, buildFloorNavGrid(layout, fl, true));
    }
  }

  private toCell(grid: NavGrid, x: number, z: number): [number, number] {
    return [
      clampInt(Math.floor((x - grid.minX) / CELL), 0, grid.cols - 1),
      clampInt(Math.floor((z - grid.minZ) / CELL), 0, grid.rows - 1),
    ];
  }

  private toWorld(grid: NavGrid, c: number, r: number): { x: number; z: number } {
    return {
      x: grid.minX + (c + 0.5) * CELL,
      z: grid.minZ + (r + 0.5) * CELL,
    };
  }

  /** Find nearest non-blocked cell to (c, r) in expanding rings */
  private nearestWalkable(
    grid: NavGrid,
    c: number,
    r: number
  ): [number, number] {
    if (grid.cells[r * grid.cols + c] < 2) return [c, r];
    for (let rad = 1; rad <= 10; rad++) {
      let best: [number, number] | null = null;
      let bestDist = Infinity;
      for (let dr = -rad; dr <= rad; dr++) {
        for (let dc = -rad; dc <= rad; dc++) {
          if (Math.abs(dr) !== rad && Math.abs(dc) !== rad) continue;
          const nc = c + dc;
          const nr = r + dr;
          if (nc < 0 || nr < 0 || nc >= grid.cols || nr >= grid.rows) continue;
          const val = grid.cells[nr * grid.cols + nc];
          if (val < 2) {
            const d2 = dc * dc + dr * dr + val * 0.5;
            if (d2 < bestDist) {
              bestDist = d2;
              best = [nc, nr];
            }
          }
        }
      }
      if (best) return best;
    }
    return [c, r];
  }

  /** Check whether a straight segment between two grid cells crosses any blocked cell */
  private hasLineOfSight(
    grid: NavGrid,
    c0: number,
    r0: number,
    c1: number,
    r1: number
  ): boolean {
    const steps = Math.max(Math.abs(c1 - c0), Math.abs(r1 - r0)) * 2;
    if (steps === 0) return true;
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const cf = c0 + (c1 - c0) * t;
      const rf = r0 + (r1 - r0) * t;
      const c = Math.round(cf);
      const r = Math.round(rf);
      if (c < 0 || r < 0 || c >= grid.cols || r >= grid.rows) return false;
      if (grid.cells[r * grid.cols + c] >= 2) return false;
    }
    return true;
  }

  /** Compute a collision-free smoothed 2D path on a single floor using 8-directional A* */
  findFloorPath(
    floor: number,
    from: { x: number; z: number },
    to: { x: number; z: number },
    forStaff: boolean,
    snapExactEnd = false
  ): { x: number; z: number }[] {
    const grid = (forStaff ? this.staffGrids : this.customerGrids).get(floor);
    if (!grid) return [to];

    const [scRaw, srRaw] = this.toCell(grid, from.x, from.z);
    const [gcRaw, grRaw] = this.toCell(grid, to.x, to.z);
    const [sc, sr] = this.nearestWalkable(grid, scRaw, srRaw);
    const [gc, gr] = this.nearestWalkable(grid, gcRaw, grRaw);

    if (sc === gc && sr === gr) {
      return [snapExactEnd ? to : this.toWorld(grid, gc, gr)];
    }

    const total = grid.cols * grid.rows;
    const gScore = new Float32Array(total).fill(1e9);
    const fScore = new Float32Array(total).fill(1e9);
    const cameFrom = new Int32Array(total).fill(-1);
    const closed = new Uint8Array(total);
    const inOpen = new Uint8Array(total);

    const startIdx = sr * grid.cols + sc;
    const goalIdx = gr * grid.cols + gc;
    gScore[startIdx] = 0;
    fScore[startIdx] = Math.hypot(gc - sc, gr - sr);

    const open: number[] = [startIdx];
    inOpen[startIdx] = 1;

    const dirs: [number, number, number][] = [
      [1, 0, 1],
      [-1, 0, 1],
      [0, 1, 1],
      [0, -1, 1],
      [1, 1, 1.414],
      [-1, 1, 1.414],
      [1, -1, 1.414],
      [-1, -1, 1.414],
    ];

    let found = false;
    let guard = 0;

    while (open.length > 0 && guard++ < 2500) {
      // Pick lowest fScore node from open array
      let bestPos = 0;
      let bestF = fScore[open[0]];
      for (let i = 1; i < open.length; i++) {
        const f = fScore[open[i]];
        if (f < bestF) {
          bestF = f;
          bestPos = i;
        }
      }
      const curr = open[bestPos];
      open[bestPos] = open[open.length - 1];
      open.pop();
      inOpen[curr] = 0;

      if (curr === goalIdx) {
        found = true;
        break;
      }
      closed[curr] = 1;

      const cc = curr % grid.cols;
      const cr = Math.floor(curr / grid.cols);

      for (const [dc, dr, stepCost] of dirs) {
        const nc = cc + dc;
        const nr = cr + dr;
        if (nc < 0 || nr < 0 || nc >= grid.cols || nr >= grid.rows) continue;
        const nIdx = nr * grid.cols + nc;
        if (closed[nIdx]) continue;
        const cellVal = grid.cells[nIdx];
        if (cellVal >= 2) continue;

        // Prevent corner-cutting diagonally through tight table corners!
        if (dc !== 0 && dr !== 0) {
          if (
            grid.cells[cr * grid.cols + nc] >= 2 ||
            grid.cells[nr * grid.cols + cc] >= 2
          ) {
            continue;
          }
        }

        const penalty = cellVal === 1 ? 2.4 : 0;
        const tentativeG = gScore[curr] + stepCost + penalty;
        if (tentativeG < gScore[nIdx]) {
          cameFrom[nIdx] = curr;
          gScore[nIdx] = tentativeG;
          fScore[nIdx] = tentativeG + Math.hypot(gc - nc, gr - nr);
          if (!inOpen[nIdx]) {
            open.push(nIdx);
            inOpen[nIdx] = 1;
          }
        }
      }
    }

    if (!found) {
      return [snapExactEnd ? to : this.toWorld(grid, gc, gr)];
    }

    // Reconstruct raw grid cell path
    const rawCells: [number, number][] = [];
    let trace = goalIdx;
    while (trace !== -1) {
      rawCells.push([trace % grid.cols, Math.floor(trace / grid.cols)]);
      trace = cameFrom[trace];
    }
    rawCells.reverse();

    // Line-of-sight string-pull smoothing (zero zig-zag, zero obstacle clipping!)
    const smoothed: [number, number][] = [rawCells[0]];
    let anchor = 0;
    while (anchor < rawCells.length - 1) {
      let furthest = anchor + 1;
      for (let test = rawCells.length - 1; test > anchor + 1; test--) {
        if (
          this.hasLineOfSight(
            grid,
            rawCells[anchor][0],
            rawCells[anchor][1],
            rawCells[test][0],
            rawCells[test][1]
          )
        ) {
          furthest = test;
          break;
        }
      }
      smoothed.push(rawCells[furthest]);
      anchor = furthest;
    }

    // Convert smoothed cells (include start cell if start was nudged off a seat edge!)
    const pts = smoothed
      .slice(scRaw === sc && srRaw === sr ? 1 : 0)
      .map(([c, r]) => this.toWorld(grid, c, r));
    if (snapExactEnd) {
      pts.push(to);
    }
    return pts.length > 0 ? pts : [snapExactEnd ? to : this.toWorld(grid, gc, gr)];
  }
}
