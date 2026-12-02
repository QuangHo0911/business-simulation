import * as THREE from 'three';
import type { FurnitureItem, ZoneRect } from '../types/simulation';

// Shared crisp B&W Architectural Axonometric Materials (Reference Style!)
const INK_COLOR = 0x18181b;
const INK_MUTED = 0x52525b;

const WHITE_MAT = new THREE.MeshLambertMaterial({
  color: 0xffffff,
  polygonOffset: true,
  polygonOffsetFactor: 1,
  polygonOffsetUnits: 1,
});

const OFFWHITE_MAT = new THREE.MeshLambertMaterial({
  color: 0xf4f4f5,
  polygonOffset: true,
  polygonOffsetFactor: 1,
  polygonOffsetUnits: 1,
});

const WALL_CAP_MAT = new THREE.MeshLambertMaterial({
  color: 0xb8bec7, // Crisp medium architectural section-cut gray pochée top cap against pure white!
  polygonOffset: true,
  polygonOffsetFactor: 1,
  polygonOffsetUnits: 1,
});

const LIGHT_GRAY_MAT = new THREE.MeshLambertMaterial({
  color: 0xe4e4e7,
  polygonOffset: true,
  polygonOffsetFactor: 1,
  polygonOffsetUnits: 1,
});

const CHARCOAL_MAT = new THREE.MeshLambertMaterial({
  color: 0x27272a, // Accent charcoal chairs/details like reference image!
  polygonOffset: true,
  polygonOffsetFactor: 1,
  polygonOffsetUnits: 1,
});

const GLASS_BW_MAT = new THREE.MeshBasicMaterial({
  color: 0xffffff,
  transparent: true,
  opacity: 0.22,
  side: THREE.DoubleSide,
  depthWrite: false,
});

const INK_LINE_MAT = new THREE.LineBasicMaterial({ color: INK_COLOR });
const INK_SOFT_MAT = new THREE.LineBasicMaterial({ color: INK_MUTED });

/** Helper: Creates a crisp B&W architectural box with black ink edges (optional gray top cut cap) */
export function createArchBox(
  w: number,
  h: number,
  d: number,
  opts?: {
    fill?: 'white' | 'offwhite' | 'gray' | 'charcoal' | 'glass';
    cutWallCap?: boolean;
    softEdge?: boolean;
    castShadow?: boolean;
    receiveShadow?: boolean;
  }
): THREE.Group {
  const g = new THREE.Group();
  const geo = new THREE.BoxGeometry(w, h, d);

  let mat: THREE.Material | THREE.Material[];
  if (opts?.cutWallCap) {
    // [+x, -x, +y (top section cut gray cap!), -y, +z, -z]
    mat = [WHITE_MAT, WHITE_MAT, WALL_CAP_MAT, WHITE_MAT, WHITE_MAT, WHITE_MAT];
  } else if (opts?.fill === 'charcoal') {
    mat = CHARCOAL_MAT;
  } else if (opts?.fill === 'gray') {
    mat = LIGHT_GRAY_MAT;
  } else if (opts?.fill === 'offwhite') {
    mat = OFFWHITE_MAT;
  } else if (opts?.fill === 'glass') {
    mat = GLASS_BW_MAT;
  } else {
    mat = WHITE_MAT;
  }

  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = opts?.castShadow ?? opts?.fill !== 'glass';
  mesh.receiveShadow = opts?.receiveShadow ?? true;
  g.add(mesh);

  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(geo, 15),
    opts?.softEdge ? INK_SOFT_MAT : INK_LINE_MAT
  );
  g.add(edges);
  return g;
}

/** Helper: Creates a crisp B&W architectural cylinder with ink edges */
function createArchCylinder(
  rt: number,
  rb: number,
  h: number,
  segs = 14,
  fill: 'white' | 'offwhite' | 'gray' | 'charcoal' = 'white'
): THREE.Group {
  const g = new THREE.Group();
  const geo = new THREE.CylinderGeometry(rt, rb, h, segs);
  const mat =
    fill === 'charcoal'
      ? CHARCOAL_MAT
      : fill === 'gray'
        ? LIGHT_GRAY_MAT
        : fill === 'offwhite'
          ? OFFWHITE_MAT
          : WHITE_MAT;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  g.add(mesh);

  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(geo, 22),
    INK_LINE_MAT
  );
  g.add(edges);
  return g;
}

/** Creates a pure white architectural drawing floor slab texture with ultra-subtle hairline grid */
export function createArchitecturalFloorTexture(
  widthM: number,
  depthM: number,
  isParking = false
): THREE.CanvasTexture {
  const pxPerM = 64;
  const cw = Math.max(256, Math.round(widthM * pxPerM));
  const ch = Math.max(256, Math.round(depthM * pxPerM));
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = isParking ? '#f4f4f5' : '#ffffff';
  ctx.fillRect(0, 0, cw, ch);

  // Subtle architectural tile/plank drafting grid
  ctx.strokeStyle = isParking ? 'rgba(24,24,27,0.08)' : 'rgba(24,24,27,0.055)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= widthM; x++) {
    const px = x * pxPerM;
    ctx.beginPath();
    ctx.moveTo(px, 0);
    ctx.lineTo(px, ch);
    ctx.stroke();
  }
  for (let z = 0; z <= depthM; z++) {
    const pz = z * pxPerM;
    ctx.beginPath();
    ctx.moveTo(0, pz);
    ctx.lineTo(cw, pz);
    ctx.stroke();
  }

  // Subtle diagonal hatch texture for parking apron
  if (isParking) {
    ctx.strokeStyle = 'rgba(24,24,27,0.035)';
    for (let i = -ch; i < cw + ch; i += 24) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + ch, ch);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Creates crisp monochrome technical architectural flow lines with directional chevrons */
export function createFlowRibbonMesh(
  points: { x: number; z: number }[],
  type: 'takeaway' | 'dinein' | 'delivery' | 'backstage' | 'exit',
  yHeight = 0.02
): THREE.Group {
  const group = new THREE.Group();
  if (points.length < 2) return group;

  const isDashed = type === 'backstage' || type === 'takeaway';
  const strokeHex =
    type === 'backstage'
      ? '#71717a'
      : type === 'takeaway'
        ? '#18181b'
        : '#52525b';

  const laneMat = new THREE.MeshBasicMaterial({
    color: strokeHex,
    transparent: true,
    opacity: type === 'backstage' ? 0.48 : 0.62,
    depthWrite: false,
  });

  const width = type === 'backstage' ? 0.045 : 0.055;

  for (let i = 0; i < points.length - 1; i++) {
    const p1 = points[i];
    const p2 = points[i + 1];
    const dx = p2.x - p1.x;
    const dz = p2.z - p1.z;
    const len = Math.hypot(dx, dz);
    if (len < 0.05) continue;
    const angle = Math.atan2(dx, dz);

    if (isDashed) {
      const segLen = type === 'takeaway' ? 0.28 : 0.16;
      const gap = 0.16;
      let d = 0;
      while (d < len) {
        const chunk = Math.min(segLen, len - d);
        const geo = new THREE.PlaneGeometry(width, chunk);
        const m = new THREE.Mesh(geo, laneMat);
        m.rotation.x = -Math.PI / 2;
        m.rotation.z = angle;
        const mid = d + chunk / 2;
        m.position.set(p1.x + (dx / len) * mid, yHeight, p1.z + (dz / len) * mid);
        group.add(m);
        d += segLen + gap;
      }
    } else {
      const geo = new THREE.PlaneGeometry(width, len + width * 0.5);
      const m = new THREE.Mesh(geo, laneMat);
      m.rotation.x = -Math.PI / 2;
      m.rotation.z = angle;
      m.position.set((p1.x + p2.x) / 2, yHeight, (p1.z + p2.z) / 2);
      group.add(m);
    }

    // Crisp minimalist architectural directional arrow chevrons
    const arrows = Math.max(1, Math.floor(len / 1.55));
    for (let a = 0; a < arrows; a++) {
      const t = (a + 0.5) / arrows;
      const ax = p1.x + dx * t;
      const az = p1.z + dz * t;
      const chevron = createChevronMesh(strokeHex);
      chevron.position.set(ax, yHeight + 0.003, az);
      chevron.rotation.y = angle;
      group.add(chevron);
    }
  }
  return group;
}

function createChevronMesh(colorHex: string): THREE.Mesh {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.14);
  shape.lineTo(0.12, -0.06);
  shape.lineTo(0.06, -0.1);
  shape.lineTo(0, 0.01);
  shape.lineTo(-0.06, -0.1);
  shape.lineTo(-0.12, -0.06);
  shape.closePath();
  const geo = new THREE.ShapeGeometry(shape);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  });
  return new THREE.Mesh(geo, mat);
}

/**
 * Single-color Role Figurine:
 * Every actor type (Bảo vệ, Thu ngân, Barista, Phục vụ, Quản lý ca, Khách hàng)
 * is rendered in ONE vivid unmistakable signature color popping off the pure B&W architectural space!
 */
export interface ActorRig {
  root: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  bodyGroup: THREE.Group;
  trayMesh: THREE.Group;
  bagMesh: THREE.Mesh;
  tabletMesh: THREE.Mesh;
  umbrellaGroup: THREE.Group;
  pagerRing: THREE.Mesh;
  cleanKit: THREE.Mesh;
}

export function createActorRig(
  roleHex: string,
  isStaff = false
): ActorRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const baseColor = new THREE.Color(roleHex);
  const darkerColor = baseColor.clone().multiplyScalar(0.76);
  const lighterColor = baseColor.clone().lerp(new THREE.Color(0xffffff), 0.18);

  const torsoMat = new THREE.MeshLambertMaterial({ color: baseColor });
  const legMat = new THREE.MeshLambertMaterial({ color: darkerColor });
  const headMat = new THREE.MeshLambertMaterial({ color: lighterColor });
  const shoeMat = new THREE.MeshLambertMaterial({ color: 0x18181b });

  // Crisp role-colored ground indicator ring
  const ringGeo = new THREE.RingGeometry(0.19, isStaff ? 0.27 : 0.24, 24);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({
    color: baseColor,
    transparent: true,
    opacity: isStaff ? 0.85 : 0.55,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.position.y = 0.016;
  root.add(ring);

  // Subtle black outer hair-ring around actor base for crisp B&W drawing harmony
  const inkRingGeo = new THREE.RingGeometry(
    isStaff ? 0.27 : 0.24,
    isStaff ? 0.29 : 0.26,
    24
  );
  inkRingGeo.rotateX(-Math.PI / 2);
  const inkRing = new THREE.Mesh(
    inkRingGeo,
    new THREE.MeshBasicMaterial({ color: 0x18181b, transparent: true, opacity: 0.45, depthWrite: false })
  );
  inkRing.position.y = 0.017;
  root.add(inkRing);

  // Legs
  const legGeo = new THREE.BoxGeometry(0.11, 0.54, 0.12);
  legGeo.translate(0, -0.27, 0);
  const leftLeg = new THREE.Mesh(legGeo, legMat);
  leftLeg.position.set(-0.08, 0.56, 0);
  leftLeg.castShadow = true;
  bodyGroup.add(leftLeg);

  const rightLeg = new THREE.Mesh(legGeo, legMat);
  rightLeg.position.set(0.08, 0.56, 0);
  rightLeg.castShadow = true;
  bodyGroup.add(rightLeg);

  // Torso (solid signature role color!)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.48, 0.2), torsoMat);
  torso.position.y = 0.82;
  torso.castShadow = true;
  bodyGroup.add(torso);

  // Crisp white architectural collar/band for Staff so Staff vs Customer silhouette reads instantly
  if (isStaff) {
    const band = new THREE.Mesh(
      new THREE.BoxGeometry(0.335, 0.065, 0.215),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    band.position.y = 0.78;
    bodyGroup.add(band);
  }

  // Arms
  const armGeo = new THREE.BoxGeometry(0.09, 0.42, 0.1);
  armGeo.translate(0, -0.18, 0);
  const leftArm = new THREE.Mesh(armGeo, torsoMat);
  leftArm.position.set(-0.21, 0.99, 0);
  leftArm.castShadow = true;
  bodyGroup.add(leftArm);

  const rightArm = new THREE.Mesh(armGeo, torsoMat);
  rightArm.position.set(0.21, 0.99, 0);
  rightArm.castShadow = true;
  bodyGroup.add(rightArm);

  // Head + Matching Role Cap (pure clean architectural figurine!)
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), headMat);
  head.position.y = 1.22;
  head.castShadow = true;
  bodyGroup.add(head);

  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(0.146, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.52),
    torsoMat
  );
  cap.position.y = 1.24;
  bodyGroup.add(cap);

  // Shoes
  const shoeGeo = new THREE.BoxGeometry(0.11, 0.06, 0.18);
  const ls = new THREE.Mesh(shoeGeo, shoeMat);
  ls.position.set(0, -0.52, 0.03);
  leftLeg.add(ls);
  const rs = new THREE.Mesh(shoeGeo, shoeMat);
  rs.position.set(0, -0.52, 0.03);
  rightLeg.add(rs);

  // Monochrome B&W Props (Tray, Bag, Tablet, Umbrella, Cleaning Kit) so ONLY actors hold color!
  const trayMesh = new THREE.Group();
  const trayPlate = createArchBox(0.32, 0.025, 0.24, { fill: 'charcoal' });
  trayMesh.add(trayPlate);
  const cup = createArchCylinder(0.038, 0.03, 0.11, 8, 'white');
  cup.position.set(-0.05, 0.065, 0);
  trayMesh.add(cup);
  const cup2 = createArchCylinder(0.038, 0.03, 0.11, 8, 'white');
  cup2.position.set(0.06, 0.065, 0.02);
  trayMesh.add(cup2);
  trayMesh.position.set(0, 0.78, 0.25);
  trayMesh.visible = false;
  bodyGroup.add(trayMesh);

  const bagMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.22, 0.12),
    WHITE_MAT
  );
  bagMesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(bagMesh.geometry), INK_LINE_MAT));
  bagMesh.position.set(0.24, 0.65, 0.08);
  bagMesh.visible = false;
  bodyGroup.add(bagMesh);

  const tabletMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.02, 0.26),
    CHARCOAL_MAT
  );
  tabletMesh.position.set(0, 0.84, 0.24);
  tabletMesh.rotation.x = 0.55;
  tabletMesh.visible = false;
  bodyGroup.add(tabletMesh);

  const umbrellaGroup = new THREE.Group();
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.014, 0.85, 6),
    CHARCOAL_MAT
  );
  pole.position.y = 1.28;
  umbrellaGroup.add(pole);
  const canopyGeo = new THREE.ConeGeometry(0.62, 0.22, 12);
  const canopy = new THREE.Mesh(canopyGeo, OFFWHITE_MAT);
  canopy.position.y = 1.68;
  canopy.castShadow = true;
  canopy.add(new THREE.LineSegments(new THREE.EdgesGeometry(canopyGeo, 15), INK_LINE_MAT));
  umbrellaGroup.add(canopy);
  umbrellaGroup.visible = false;
  bodyGroup.add(umbrellaGroup);

  const pagerGeo = new THREE.RingGeometry(0.24, 0.33, 18);
  pagerGeo.rotateX(-Math.PI / 2);
  const pagerRing = new THREE.Mesh(
    pagerGeo,
    new THREE.MeshBasicMaterial({
      color: 0x18181b,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    })
  );
  pagerRing.position.y = 1.48;
  pagerRing.visible = false;
  bodyGroup.add(pagerRing);

  const cleanKit = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.08, 0.2, 10),
    OFFWHITE_MAT
  );
  cleanKit.add(new THREE.LineSegments(new THREE.EdgesGeometry(cleanKit.geometry, 20), INK_LINE_MAT));
  cleanKit.position.set(0.24, 0.6, 0.08);
  cleanKit.visible = false;
  bodyGroup.add(cleanKit);

  return {
    root,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    bodyGroup,
    trayMesh,
    bagMesh,
    tabletMesh,
    umbrellaGroup,
    pagerRing,
    cleanKit,
  };
}

/** Crisp Black-and-White Architectural Line-Art Urban Scooter / Motorbike */
export function createMotorbikeMesh(
  _colorHex: string,
  hasSunCover: boolean
): THREE.Group {
  const g = new THREE.Group();

  // Wheels (Charcoal with ink ring)
  const wheelGeo = new THREE.CylinderGeometry(0.21, 0.21, 0.09, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  [-0.48, 0.52].forEach((z) => {
    const w = new THREE.Mesh(wheelGeo, CHARCOAL_MAT);
    w.position.set(0, 0.21, z);
    w.castShadow = true;
    g.add(w);
  });

  // White body with black architectural edges
  const chassis = createArchBox(0.36, 0.28, 0.92, { fill: 'white' });
  chassis.position.set(0, 0.42, -0.05);
  g.add(chassis);

  const shield = createArchBox(0.38, 0.58, 0.22, { fill: 'white' });
  shield.position.set(0, 0.56, 0.44);
  shield.rotation.x = -0.18;
  g.add(shield);

  // Handlebars
  const bar = createArchCylinder(0.02, 0.02, 0.62, 8, 'charcoal');
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 0.88, 0.38);
  g.add(bar);

  // Seat (white sun-cover vs charcoal leather)
  const seat = createArchBox(0.32, 0.11, 0.64, {
    fill: hasSunCover ? 'offwhite' : 'charcoal',
  });
  seat.position.set(0, 0.61, -0.18);
  g.add(seat);

  return g;
}

/** Crisp Black-and-White Architectural Furniture (matching reference image: white tops + black outlines + contrasting charcoal/white chairs!) */
export function createFurnitureMesh(item: FurnitureItem): THREE.Group {
  const g = new THREE.Group();

  if (item.type === 'waiting_bench') {
    const bench = createArchBox(item.w, 0.08, item.d, { fill: 'white' });
    bench.position.y = 0.44;
    g.add(bench);
    [-item.d * 0.38, item.d * 0.38].forEach((dz) => {
      const leg = createArchBox(item.w * 0.85, 0.42, 0.05, { fill: 'charcoal' });
      leg.position.set(0, 0.21, dz);
      g.add(leg);
    });
    return g;
  }

  if (item.type === 'bar_stool_row') {
    const top = createArchBox(item.w, 0.05, item.d, { fill: 'white' });
    top.position.y = 0.96;
    g.add(top);
    [-item.d * 0.42, item.d * 0.42].forEach((dz) => {
      const leg = createArchBox(item.w * 0.85, 0.95, 0.05, { fill: 'white' });
      leg.position.set(0, 0.475, dz);
      g.add(leg);
    });
    item.seatPositions.forEach((sp) => {
      const stool = new THREE.Group();
      const sTop = createArchCylinder(0.16, 0.16, 0.05, 12, 'charcoal');
      sTop.position.y = 0.66;
      stool.add(sTop);
      const sLeg = createArchCylinder(0.025, 0.11, 0.65, 8, 'white');
      sLeg.position.y = 0.325;
      stool.add(sLeg);
      stool.position.set(sp.x - item.x, 0, sp.z - item.z);
      g.add(stool);
    });
    return g;
  }

  if (item.type === 'lounge_set') {
    const table = createArchCylinder(0.38, 0.38, 0.05, 16, 'white');
    table.position.y = 0.46;
    g.add(table);
    const tLeg = createArchCylinder(0.05, 0.22, 0.44, 10, 'white');
    tLeg.position.y = 0.22;
    g.add(tLeg);

    [-0.56, 0.56].forEach((dz) => {
      const sofa = new THREE.Group();
      const cushion = createArchBox(1.16, 0.26, 0.48, { fill: 'offwhite' });
      cushion.position.y = 0.26;
      sofa.add(cushion);
      const back = createArchBox(1.16, 0.38, 0.12, { fill: 'gray' });
      back.position.set(0, 0.46, dz < 0 ? -0.19 : 0.19);
      sofa.add(back);
      sofa.position.set(0, 0, dz);
      g.add(sofa);
    });
    return g;
  }

  // Standard tables: white tabletop with crisp black outline + white/charcoal chairs
  const top = createArchBox(item.w, 0.05, item.d, { fill: 'white' });
  top.position.y = 0.74;
  g.add(top);

  const ped = createArchBox(
    Math.min(0.14, item.w * 0.25),
    0.72,
    Math.min(0.14, item.d * 0.25),
    { fill: 'white' }
  );
  ped.position.y = 0.36;
  g.add(ped);

  const base = createArchBox(
    Math.min(0.42, item.w * 0.6),
    0.03,
    Math.min(0.42, item.d * 0.6),
    { fill: 'gray' }
  );
  base.position.y = 0.015;
  g.add(base);

  // Subtle dark power-socket block on WFH desks
  if (item.hasPower) {
    const strip = createArchBox(0.2, 0.025, 0.06, { fill: 'charcoal' });
    strip.position.set(0, 0.775, 0);
    g.add(strip);
  }

  // Chairs: alternating crisp charcoal & white chairs just like the reference illustration!
  const chairFill = item.zoneId === 'seating_wfh' ? 'charcoal' : 'white';
  item.seatPositions.forEach((sp) => {
    const ch = new THREE.Group();
    const sSeat = createArchBox(0.36, 0.045, 0.36, { fill: chairFill });
    sSeat.position.y = 0.44;
    ch.add(sSeat);
    const sBack = createArchBox(0.36, 0.34, 0.045, { fill: chairFill });
    sBack.position.set(0, 0.63, -0.16);
    ch.add(sBack);
    const sLeg = createArchBox(0.06, 0.43, 0.06, { fill: 'charcoal' });
    sLeg.position.y = 0.215;
    ch.add(sLeg);
    ch.position.set(sp.x - item.x, 0, sp.z - item.z);
    ch.rotation.y = sp.rot;
    g.add(ch);
  });

  return g;
}

/** Builds crisp B&W Architectural Line-Art Equipment Blocks (Counters, Espresso, Pastry Showcase, Backstage, WC, Stairs, Guard Booth) */
export function buildZoneEquipment(
  zone: ZoneRect,
  floorHeight = 3.2
): THREE.Group {
  const g = new THREE.Group();

  if (zone.id === 'pos') {
    const base = createArchBox(zone.w - 0.04, 0.94, zone.d - 0.04, { fill: 'white' });
    base.position.set(zone.x + zone.w / 2, 0.47, zone.z + zone.d / 2);
    g.add(base);

    const top = createArchBox(zone.w, 0.05, zone.d + 0.05, { fill: 'offwhite' });
    top.position.set(zone.x + zone.w / 2, 0.965, zone.z + zone.d / 2);
    g.add(top);

    // Glass Pastry Display Case with crisp wireframe edges (matches reference image!)
    const pastryW = Math.min(0.76, zone.w * 0.46);
    const showcase = createArchBox(pastryW, 0.48, zone.d * 0.78, { fill: 'glass' });
    showcase.position.set(zone.x + pastryW * 0.56, 1.23, zone.z + zone.d / 2);
    g.add(showcase);
    [1.11, 1.27].forEach((ty) => {
      const tray = createArchBox(pastryW * 0.82, 0.02, zone.d * 0.6, {
        fill: 'white',
        softEdge: true,
      });
      tray.position.set(zone.x + pastryW * 0.56, ty, zone.z + zone.d / 2);
      g.add(tray);
    });

    // Dual-screen POS Terminal + VietQR Standee
    const posX = zone.x + zone.w * 0.74;
    const posStand = createArchBox(0.26, 0.25, 0.14, { fill: 'charcoal' });
    posStand.position.set(posX, 1.13, zone.z + zone.d * 0.45);
    g.add(posStand);

    const qrBox = createArchBox(0.13, 0.19, 0.04, { fill: 'white' });
    qrBox.position.set(posX - 0.21, 1.09, zone.z + zone.d * 0.75);
    g.add(qrBox);
  } else if (zone.id === 'bar') {
    const cDepth = 0.72;
    const cZ = zone.z + zone.d - cDepth / 2;
    const base = createArchBox(zone.w - 0.04, 0.94, cDepth - 0.04, { fill: 'white' });
    base.position.set(zone.x + zone.w / 2, 0.47, cZ);
    g.add(base);

    const top = createArchBox(zone.w, 0.05, cDepth + 0.05, { fill: 'offwhite' });
    top.position.set(zone.x + zone.w / 2, 0.965, cZ);
    g.add(top);

    // 2-Group Espresso Machine + Grinder (Pure crisp B&W line art!)
    const espX = zone.x + zone.w * 0.32;
    const espBody = createArchBox(0.66, 0.42, 0.42, { fill: 'offwhite' });
    espBody.position.set(espX, 1.2, cZ);
    g.add(espBody);
    const espTop = createArchBox(0.68, 0.08, 0.44, { fill: 'charcoal' });
    espTop.position.set(espX, 1.42, cZ);
    g.add(espTop);

    const grinder = createArchCylinder(0.1, 0.085, 0.42, 10, 'white');
    grinder.position.set(espX + 0.46, 1.2, cZ);
    g.add(grinder);

    // Cold / Tea / Blender Station
    const coldX = zone.x + zone.w * 0.76;
    const blender = createArchBox(0.22, 0.36, 0.22, { fill: 'white' });
    blender.position.set(coldX, 1.18, cZ);
    g.add(blender);
    const teaUrn = createArchCylinder(0.11, 0.11, 0.34, 12, 'offwhite');
    teaUrn.position.set(coldX - 0.28, 1.16, cZ - 0.05);
    g.add(teaUrn);
  } else if (zone.id === 'pickup') {
    const base = createArchBox(zone.w - 0.04, 0.94, zone.d - 0.04, { fill: 'white' });
    base.position.set(zone.x + zone.w / 2, 0.47, zone.z + zone.d / 2);
    g.add(base);

    const top = createArchBox(zone.w, 0.05, zone.d + 0.05, { fill: 'offwhite' });
    top.position.set(zone.x + zone.w / 2, 0.965, zone.z + zone.d / 2);
    g.add(top);

    // Dedicated Delivery App Pickup Rack (Wireframe glass + dark cap)
    const rackW = Math.min(0.55, zone.w * 0.46);
    const rackX = zone.x + rackW * 0.56;
    const rackFrame = createArchBox(rackW, 0.52, 0.34, { fill: 'glass' });
    rackFrame.position.set(rackX, 1.25, zone.z + zone.d * 0.62);
    g.add(rackFrame);
    const rackCap = createArchBox(rackW + 0.02, 0.04, 0.36, { fill: 'charcoal' });
    rackCap.position.set(rackX, 1.52, zone.z + zone.d * 0.62);
    g.add(rackCap);
  } else if (zone.id === 'condiment') {
    const cab = createArchBox(zone.w, 0.9, zone.d, { fill: 'white' });
    cab.position.set(zone.x + zone.w / 2, 0.45, zone.z + zone.d / 2);
    g.add(cab);
    const top = createArchBox(zone.w + 0.04, 0.04, zone.d + 0.04, { fill: 'gray' });
    top.position.set(zone.x + zone.w / 2, 0.92, zone.z + zone.d / 2);
    g.add(top);
    const disp = createArchCylinder(0.14, 0.14, 0.36, 12, 'white');
    disp.position.set(zone.x + zone.w / 2, 1.12, zone.z + zone.d * 0.32);
    g.add(disp);
  } else if (zone.id === 'storage') {
    const backZ = zone.z + 0.34;
    // Industrial Fridge / Ice Machine
    const fridge = createArchBox(0.74, 1.72, 0.6, { fill: 'offwhite' });
    fridge.position.set(zone.x + 0.44, 0.86, backZ);
    g.add(fridge);

    // FIFO Dry Ingredient Shelf + B&W crates
    const rackX = zone.x + zone.w * 0.44;
    const rackW = Math.min(1.3, zone.w * 0.32);
    [0.35, 0.85, 1.35].forEach((sy) => {
      const shelf = createArchBox(rackW, 0.04, 0.48, { fill: 'gray' });
      shelf.position.set(rackX, sy, backZ);
      g.add(shelf);
      [-rackW * 0.25, rackW * 0.25].forEach((ox, idx) => {
        const crate = createArchBox(rackW * 0.35, 0.24, 0.34, {
          fill: idx === 0 ? 'white' : 'gray',
        });
        crate.position.set(rackX + ox, sy + 0.14, backZ);
        g.add(crate);
      });
    });

    // 3-Compartment Dishwashing Sink
    const sinkW = Math.min(1.2, zone.w * 0.28);
    const sinkX = zone.x + zone.w - sinkW * 0.56;
    const sink = createArchBox(sinkW, 0.88, 0.56, { fill: 'white' });
    sink.position.set(sinkX, 0.44, backZ);
    g.add(sink);
    const basin = createArchBox(sinkW * 0.82, 0.03, 0.4, { fill: 'gray' });
    basin.position.set(sinkX, 0.895, backZ);
    g.add(basin);

    // Cutaway Backstage Partition Wall WITH a real 1.05m open pass-through doorway on the right!
    const doorGap = 1.05;
    const partW = Math.max(0.4, zone.w - doorGap);
    const partWall = createArchBox(partW, 1.55, 0.08, { cutWallCap: true });
    partWall.position.set(zone.x + partW / 2, 0.775, zone.z + zone.d);
    g.add(partWall);
  } else if (zone.id === 'wc') {
    const wallH = 1.75;
    const wallT = 0.1;
    // Left & Front WC cutaway walls with gray pochée cap (exact reference image WC partition look!)
    const wSide = createArchBox(wallT, wallH, zone.d, { cutWallCap: true });
    wSide.position.set(zone.x, wallH / 2, zone.z + zone.d / 2);
    g.add(wSide);

    const wFront = createArchBox(zone.w * 0.62, wallH, wallT, { cutWallCap: true });
    wFront.position.set(zone.x + zone.w * 0.32, wallH / 2, zone.z + zone.d);
    g.add(wFront);

    // Privacy Louver Screen outside WC left corner
    const screen = createArchBox(0.08, 1.75, 0.62, { cutWallCap: true });
    screen.position.set(zone.x - 0.34, 0.875, zone.z + zone.d - 0.2);
    g.add(screen);

    // Porcelain WC fixtures (white with crisp ink outlines)
    const stalls = zone.d > 2.2 ? 2 : 1;
    for (let s = 0; s < stalls; s++) {
      const tx = zone.x + (zone.w / (stalls + 0.2)) * (s + 0.6);
      const toilet = createArchBox(0.38, 0.44, 0.5, { fill: 'white' });
      toilet.position.set(tx, 0.22, zone.z + 0.38);
      g.add(toilet);
    }
    const sink = createArchBox(Math.min(0.95, zone.w * 0.62), 0.78, 0.38, {
      fill: 'white',
    });
    sink.position.set(zone.x + zone.w * 0.5, 0.39, zone.z + zone.d - 0.32);
    g.add(sink);
  } else if (zone.id === 'stairs') {
    const steps = 10;
    const stepW = zone.w / steps;
    const stepH = (floorHeight * 0.64) / steps;
    for (let i = 0; i < steps; i++) {
      const h = (i + 1) * stepH;
      const tread = createArchBox(stepW + 0.01, h, zone.d - 0.14, {
        fill: i % 2 === 0 ? 'white' : 'offwhite',
      });
      tread.position.set(
        zone.x + i * stepW + stepW / 2,
        h / 2,
        zone.z + zone.d / 2
      );
      g.add(tread);
    }
    const rail = createArchBox(zone.w, 0.85, 0.06, { fill: 'glass' });
    rail.position.set(zone.x + zone.w / 2, 0.95, zone.z);
    g.add(rail);
  } else if (zone.id === 'parking') {
    // Architectural Guard Booth + White-Gray Canopy + Standee chữ A (strictly B&W!)
    const booth = createArchBox(0.72, 1.05, 0.62, { fill: 'white' });
    booth.position.set(zone.x + zone.w - 0.65, 0.525, zone.z + 0.55);
    g.add(booth);

    const roof = createArchBox(1.05, 0.07, 0.95, { fill: 'gray' });
    roof.position.set(zone.x + zone.w - 0.65, 2.02, zone.z + 0.55);
    g.add(roof);

    // Thin black posts holding guard canopy
    [
      [-0.44, -0.4],
      [0.44, -0.4],
      [-0.44, 0.4],
      [0.44, 0.4],
    ].forEach(([ox, oz]) => {
      const post = createArchBox(0.04, 1.98, 0.04, { fill: 'charcoal' });
      post.position.set(zone.x + zone.w - 0.65 + ox, 0.99, zone.z + 0.55 + oz);
      g.add(post);
    });

    const standee = createArchBox(0.46, 0.9, 0.12, { fill: 'offwhite' });
    standee.position.set(zone.x + zone.w * 0.62, 0.45, zone.z + 0.35);
    g.add(standee);
  }

  return g;
}
