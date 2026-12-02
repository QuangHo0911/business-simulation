import type {
  FloorLayout,
  FlowPolyline,
  FurnitureItem,
  LayoutPlan,
  OutsideInPrinciple,
  ParkingSlot,
  SpaceConfig,
  StaffRoleRecommendation,
  ZoneRect,
} from '../types/simulation';

export const DEFAULT_CONFIG: SpaceConfig = {
  presetId: 'sample_2f',
  width: 6.3,
  depth: 10.6,
  floors: 2,
  shape: 'corner_chamfer',
  parkingDepth: 3.6,
  entrancePos: 'right',
  strategy: 'balanced',
  takeawayRatio: 40,
  deliveryLoad: 'medium',
  useSampleUnderlay: true,
  customFloorplanUrl: null,
};

export const SPACE_PRESETS: Record<
  'sample_2f' | 'shophouse_1f' | 'corner_3f',
  { name: string; subtitle: string; patch: Partial<SpaceConfig> }
> = {
  sample_2f: {
    name: 'Mặt bằng mẫu 2 tầng (6.3×10.6m)',
    subtitle: 'Khớp bản vẽ kiến trúc góc vát 2 mặt tiền',
    patch: {
      presetId: 'sample_2f',
      width: 6.3,
      depth: 10.6,
      floors: 2,
      shape: 'corner_chamfer',
      parkingDepth: 3.6,
      entrancePos: 'right',
      useSampleUnderlay: true,
    },
  },
  shophouse_1f: {
    name: 'Nhà phố 1 tầng gọn (5.5×12m)',
    subtitle: 'Tập trung Take-away sáng & ngồi nhanh',
    patch: {
      presetId: 'shophouse_1f',
      width: 5.5,
      depth: 12.0,
      floors: 1,
      shape: 'rectangle',
      parkingDepth: 3.2,
      entrancePos: 'right',
      strategy: 'takeaway_rush',
      takeawayRatio: 55,
      useSampleUnderlay: false,
    },
  },
  corner_3f: {
    name: 'Quán flagship 3 tầng (8.0×12.5m)',
    subtitle: 'Đa phân khu WFH, Nhóm & Bar mở lớn',
    patch: {
      presetId: 'corner_3f',
      width: 8.0,
      depth: 12.5,
      floors: 3,
      shape: 'corner_chamfer',
      parkingDepth: 4.2,
      entrancePos: 'right',
      strategy: 'wfh_focus',
      takeawayRatio: 35,
      useSampleUnderlay: false,
    },
  },
};

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function round1(v: number) {
  return Math.round(v * 10) / 10;
}

interface Box2D {
  x: number;
  z: number;
  w: number;
  d: number;
}

function overlaps(a: Box2D, b: Box2D, pad = 0.08): boolean {
  return !(
    a.x + a.w + pad <= b.x ||
    b.x + b.w + pad <= a.x ||
    a.z + a.d + pad <= b.z ||
    b.z + b.d + pad <= a.z
  );
}

/**
 * Generates an Outside-in spatial layout, furniture arrangement, painted operational lanes,
 * staffing recommendation, and CX evaluation directly driven by service-blueprint-cafe-vn-en.html.
 */
export function generateOptimalLayout(config: SpaceConfig): LayoutPlan {
  const W = clamp(config.width, 4.5, 18);
  const D = clamp(config.depth, 7.0, 22);
  const parkingDepth = clamp(config.parkingDepth, 2.0, 6.0);
  const numFloors = config.floors;
  const mirrored = config.entrancePos === 'left';

  // Core architectural metrics scaled parametrically to the floor footprint
  const wcW = clamp(W * 0.27, 1.55, 2.15);
  const wcD = clamp(D * 0.17, 1.65, 2.25);

  // Rear storage + bar band
  const storageD = clamp(D * 0.145, 1.35, 1.9);
  const barAisleD = config.strategy === 'takeaway_rush' ? 1.05 : 0.95;
  const counterD = 0.72;
  const barTotalD = storageD + barAisleD + counterD; // ~3.0 - 3.6m from rear wall
  const barFrontZ = 0.15 + barTotalD;

  // Bar spans across left-to-wc leaving a real 0.85m Staff Service Passage between Counter & WC!
  const wcX = mirrored ? 0.15 : W - wcW - 0.15;
  const barStartX = mirrored ? wcW + 0.98 : 0.2;
  const barEndX = mirrored ? W - 0.2 : W - wcW - 0.98;
  const barSpanW = Math.max(2.6, barEndX - barStartX);

  // Stairs (if > 1 floor), positioned opposite entrance corner
  const stairW = numFloors > 1 ? clamp(W * 0.44, 2.3, 3.5) : 0;
  const stairD = numFloors > 1 ? 1.35 : 0;
  const stairX = mirrored ? W - stairW - 0.15 : 0.15;
  const stairZ = D - stairD - 0.15;

  // Entrance anchor
  const entranceCenterX =
    config.entrancePos === 'center'
      ? W * 0.5
      : config.entrancePos === 'right'
        ? W * 0.76
        : W * 0.24;

  // Split bar into POS (closest to entrance), Open Bar (center), Pick-up + Delivery (far side)
  const posRatio = config.strategy === 'takeaway_rush' ? 0.34 : 0.30;
  const pickupRatio = config.strategy === 'takeaway_rush' ? 0.28 : 0.24;
  const barCenterRatio = 1 - posRatio - pickupRatio;

  const posW = barSpanW * posRatio;
  const pickupW = barSpanW * pickupRatio;
  const brewW = barSpanW * barCenterRatio;

  let posX: number;
  let brewX: number;
  let pickupX: number;

  if (!mirrored) {
    // Entrance on right -> POS on right side of bar, Brew center, Pickup on left
    pickupX = barStartX;
    brewX = pickupX + pickupW;
    posX = brewX + brewW;
  } else {
    // Entrance on left -> POS on left side of bar, Brew center, Pickup on right
    posX = barStartX;
    brewX = posX + posW;
    pickupX = brewX + brewW;
  }

  // Ground floor zones
  const gfZones: ZoneRect[] = [];

  // 1. Parking zone (outside z = D .. D + parkingDepth)
  const parkingArea = round1(W * parkingDepth);
  gfZones.push({
    id: 'parking',
    uniqueKey: 'parking-0',
    floor: 0,
    name: 'Bãi giữ xe (Tách làn Take-away & Dine-in)',
    shortName: 'Bãi giữ xe',
    x: 0,
    z: D + 0.15,
    w: W,
    d: parkingDepth - 0.15,
    area: parkingArea,
    layer: 'transition',
    stages: ['S1', 'S2', 'S7'],
    accentHex: '#ea580c',
    outsideInReason:
      'Tách làn Take-away ra rìa ngoài giúp khách vội lấy xe <30s, bốt bảo vệ áp sát mái hiên đón ô <=5s (Peak #1).',
    metricsLabel: `${Math.max(6, Math.floor((W * parkingDepth) / 1.9))} xe máy`,
  });

  // 2. Entrance & Decompression zone
  const entW = clamp(W * 0.38, 2.0, 3.2);
  const entD = 1.85;
  const entX = clamp(entranceCenterX - entW / 2, 0.2, W - entW - 0.2);
  const entZ = D - entD - 0.1;
  gfZones.push({
    id: 'entrance',
    uniqueKey: 'entrance-0',
    floor: 0,
    name: 'Sảnh đệm & Đón tiếp (Cửa ra vào)',
    shortName: 'Cửa & Sảnh đệm',
    x: entX,
    z: entZ,
    w: entW,
    d: entD,
    area: round1(entW * entD),
    layer: 'frontstage',
    stages: ['S1', 'S2', 'S7'],
    accentHex: '#b83f0a',
    outsideInReason:
      'Vùng đệm trống >=1.8m ngăn va chạm ngay cửa kính, đặt kệ áo mưa ướt & tạo tầm nhìn thẳng lên Menu bảng đèn.',
    metricsLabel: `Cửa ${config.shape === 'corner_chamfer' ? 'vát 3.05m' : 'rộng 2.4m'}`,
  });

  // 3. Backstage Storage, Ice/RO & 3-Compartment Dishwashing
  gfZones.push({
    id: 'storage',
    uniqueKey: 'storage-0',
    floor: 0,
    name: 'Kho nguyên liệu, Tủ đá & Khu rửa ly (Hậu trường)',
    shortName: 'Kho & Rửa ly',
    x: barStartX,
    z: 0.15,
    w: barSpanW,
    d: storageD,
    area: round1(barSpanW * storageD),
    layer: 'backstage',
    stages: ['S5', 'S6', 'S7'],
    accentHex: '#475569',
    outsideInReason:
      'Đặt ẩn hoàn toàn sau Line of Visibility ngay lưng quầy Bar: tiếp đá/sữa/ly sạch trong 2 bước chân, không cắt ngang luồng khách.',
    metricsLabel: `${round1(barSpanW * storageD)} m² • Hậu trường`,
  });

  // 4. POS / Cashier Counter
  gfZones.push({
    id: 'pos',
    uniqueKey: 'pos-0',
    floor: 0,
    name: 'Quầy Order, Tủ bánh & Thanh toán VietQR',
    shortName: 'Thu ngân / POS',
    x: posX,
    z: barFrontZ - counterD,
    w: posW,
    d: counterD,
    area: round1(posW * (counterD + barAisleD)),
    layer: 'frontstage',
    stages: ['S3', 'S4'],
    accentHex: '#2563eb',
    outsideInReason:
      'Nằm đúng điểm chạm đầu tiên từ cửa vào; tích hợp Tủ bánh upsell, màn hình phụ kiểm đơn & loa TingTing xác nhận 1–2s.',
    metricsLabel: `Mục tiêu <90s/đơn`,
  });

  // 5. Open Bar (Dual-station Hot Espresso / Cold Tea)
  gfZones.push({
    id: 'bar',
    uniqueKey: 'bar-0',
    floor: 0,
    name: 'Quầy Bar mở (Tách trạm Nóng Espresso & Lạnh/Trà)',
    shortName: 'Quầy Bar mở',
    x: brewX,
    z: barFrontZ - counterD - barAisleD,
    w: brewW,
    d: counterD + barAisleD,
    area: round1(brewW * (counterD + barAisleD)),
    layer: 'frontstage',
    stages: ['S5'],
    accentHex: '#15803d',
    outsideInReason:
      'Bar mở trực quan biến 3–5 phút chờ thành trải nghiệm Barista Craft (Peak #2), tách 2 trạm nóng/lạnh chống nghẽn Bottleneck #1.',
    metricsLabel: `2 trạm Nóng/Lạnh`,
  });

  // 6. Pick-up & Dedicated Delivery App Shelf
  gfZones.push({
    id: 'pickup',
    uniqueKey: 'pickup-0',
    floor: 0,
    name: 'Quầy Pick-up & Kệ App giao hàng tách biệt',
    shortName: 'Pick-up & Delivery',
    x: pickupX,
    z: barFrontZ - counterD,
    w: pickupW,
    d: counterD,
    area: round1(pickupW * (counterD + barAisleD)),
    layer: 'frontstage',
    stages: ['S5'],
    accentHex: '#0f766e',
    outsideInReason:
      'Tách riêng kệ GrabFood/ShopeeFood khỏi điểm trả khay khách tại quán để shipper không đứng chắn hàng chờ.',
    metricsLabel: `ETA <6p tại chỗ`,
  });

  // 7. Queue Corridor & Take-away Waiting Strip right in front of POS/Pickup
  const queueD = config.strategy === 'takeaway_rush' ? 1.55 : 1.3;
  gfZones.push({
    id: 'queue',
    uniqueKey: 'queue-0',
    floor: 0,
    name: 'Hành lang xếp hàng Order & Chờ Take-away',
    shortName: 'Hàng chờ & Đợi',
    x: barStartX,
    z: barFrontZ + 0.05,
    w: barSpanW,
    d: queueD,
    area: round1(barSpanW * queueD),
    layer: 'frontstage',
    stages: ['S3', 'S4', 'S5'],
    accentHex: '#d97706',
    outsideInReason:
      'Đủ rộng cho 6–8 khách đứng thẳng hàng + làn Express Cold Brew mà không che khuất lối đi xuống khu bàn hoặc cầu thang.',
    metricsLabel: `Tải 6–8 khách xếp hàng`,
  });

  // 8. Condiment & Self-service Water / Tray Return Station
  const condW = 0.7;
  const condD = 1.35;
  const condX = mirrored ? W - condW - 0.18 : 0.18;
  const condZ = barFrontZ + queueD + 0.15;
  gfZones.push({
    id: 'condiment',
    uniqueKey: 'condiment-0',
    floor: 0,
    name: 'Quầy Tự phục vụ (Ống hút, Trà đá) & Thu gom khay',
    shortName: 'Condiment & Khay',
    x: condX,
    z: condZ,
    w: condW,
    d: condD,
    area: round1(condW * condD),
    layer: 'frontstage',
    stages: ['S5', 'S6', 'S7'],
    accentHex: '#0284c7',
    outsideInReason:
      'Đặt liền kề Pick-up trên trục ra cửa: khách tự lấy ống hút/khăn giấy/trà đá và trả khay 1 bước không làm kẹt quầy Bar.',
    metricsLabel: `Tự phục vụ 1 chạm`,
  });

  // 9. Ground Floor WC with Privacy Buffer
  gfZones.push({
    id: 'wc',
    uniqueKey: 'wc-0',
    floor: 0,
    name: 'Nhà vệ sinh Tầng trệt (Có vách đệm kín đáo)',
    shortName: 'WC Tầng trệt',
    x: wcX,
    z: 0.15,
    w: wcW,
    d: wcD,
    area: round1(wcW * wcD),
    layer: 'transition',
    stages: ['S6'],
    accentHex: '#6366f1',
    outsideInReason:
      'Góc khuất cuối nhà có vách lam chắn tầm nhìn từ khu bàn uống nước; nằm gần hành lang để Phục vụ kiểm tra vệ sinh mỗi 45–60p.',
    metricsLabel: `1 buồng + Lavabo`,
  });

  // 10. Ground Floor Stairs (if multi-floor)
  if (numFloors > 1) {
    gfZones.push({
      id: 'stairs',
      uniqueKey: 'stairs-0',
      floor: 0,
      name: 'Cầu thang kết nối Tầng trên',
      shortName: 'Cầu thang',
      x: stairX,
      z: stairZ,
      w: stairW,
      d: stairD,
      area: round1(stairW * stairD),
      layer: 'transition',
      stages: ['S4', 'S6', 'S7'],
      accentHex: '#64748b',
      outsideInReason:
        'Đặt tách góc trái dưới đối diện cửa chính, dẫn khách WFH lên lầu êm ái mà không đi cắt ngang hàng chờ thu ngân.',
      metricsLabel: `Lên ${numFloors - 1} tầng trên`,
    });
  }

  // Build Parking Slots (Split Take-away outer lane vs Dine-in inner lane)
  const parkingSlots: ParkingSlot[] = [];
  const bikeW = 0.88;
  const usableParkW = W - 0.5;
  const colsPerRow = Math.max(4, Math.floor(usableParkW / bikeW));
  const numRows = parkingDepth >= 3.4 ? 2 : 1;
  const guardX = mirrored ? 0.6 : W - 0.75;
  const guardZ = D + 0.75;

  let slotIdx = 0;
  for (let row = 0; row < numRows; row++) {
    // Row 0 = inner row (closer to building, Dine-in); Row 1 = outer row (closer to street, Take-away)
    const zPos =
      numRows === 2
        ? row === 0
          ? D + 1.05
          : D + parkingDepth - 0.75
        : D + parkingDepth * 0.55;
    for (let c = 0; c < colsPerRow; c++) {
      const xPos = 0.45 + c * ((W - 0.9) / Math.max(1, colsPerRow - 1));
      // Leave clear pedestrian path straight into entrance door!
      if (Math.abs(xPos - entranceCenterX) < 1.05) continue;
      // Leave space for guard booth on inner row
      if (row === 0 && Math.abs(xPos - guardX) < 0.85) continue;

      const isTakeawayLane =
        numRows === 2
          ? row === 1
          : c / colsPerRow < config.takeawayRatio / 100;

      parkingSlots.push({
        id: `moto-${slotIdx++}`,
        x: xPos,
        z: zPos,
        rot: row === 1 ? Math.PI * 0.92 : Math.PI * 0.08,
        lane: isTakeawayLane ? 'takeaway' : 'dinein',
      });
    }
  }

  // Ground Floor Obstacles & Furniture Placement
  // Keep a lean, authentic circulation lane from Entrance -> POS -> Pick-up without wasting seating bays!
  const spineX = mirrored
    ? clamp(posX + posW * 0.45 - 0.5, 0.35, W - 1.35)
    : clamp(posX + posW * 0.5 - 0.5, 0.35, W - 1.35);

  const gfObstacles: Box2D[] = [
    // Rear bar + storage + queue clearance
    { x: 0, z: 0, w: W, d: barFrontZ + queueD + 0.05 },
    // WC vestibule clearance
    { x: wcX - 0.25, z: 0, w: wcW + 0.35, d: wcD + 0.85 },
    // Condiment station
    { x: condX - 0.06, z: condZ - 0.06, w: condW + 0.4, d: condD + 0.12 },
    // Entrance decompression zone
    { x: entX - 0.1, z: entZ - 0.1, w: entW + 0.2, d: entD + 0.2 },
    // Main 1.05m walking corridor connecting Entrance up to POS
    {
      x: spineX,
      z: barFrontZ,
      w: 1.05,
      d: D - barFrontZ - 0.5,
    },
  ];
  if (numFloors > 1) {
    gfObstacles.push({
      x: stairX - 0.1,
      z: stairZ - 0.55,
      w: stairW + 0.3,
      d: stairD + 0.65,
    });
  }
  if (config.shape === 'corner_chamfer') {
    gfObstacles.push({ x: W - 1.95, z: D - 1.85, w: 2.0, d: 1.9 });
  }

  const gfFurniture: FurnitureItem[] = [];
  let furnSeq = 0;

  // 1. Add Take-away Waiting Bench near Pick-up / Condiment side
  const waitX = mirrored ? W - 0.42 : 0.42;
  const waitZ = condZ + condD + 0.62;
  const waitBox: Box2D = { x: waitX - 0.28, z: waitZ - 0.55, w: 0.56, d: 1.1 };
  if (
    waitZ + 0.55 < D - (numFloors > 1 ? stairD + 0.3 : 0.8) &&
    !gfObstacles.some((o) => overlaps(waitBox, o, 0.02))
  ) {
    gfFurniture.push({
      id: `furn-${furnSeq++}`,
      floor: 0,
      type: 'waiting_bench',
      x: waitX,
      z: waitZ,
      w: 0.46,
      d: 1.1,
      rotation: mirrored ? -Math.PI / 2 : Math.PI / 2,
      seats: 3,
      hasPower: false,
      zoneId: 'queue',
      seatPositions: [
        { x: waitX, z: waitZ - 0.34, rot: mirrored ? -Math.PI / 2 : Math.PI / 2 },
        { x: waitX, z: waitZ, rot: mirrored ? -Math.PI / 2 : Math.PI / 2 },
        { x: waitX, z: waitZ + 0.34, rot: mirrored ? -Math.PI / 2 : Math.PI / 2 },
      ],
    });
    gfObstacles.push(waitBox);
  }

  // 2. Add Ground Floor Wall Bar-Stool Row (Solo Quick-Sit / Laptop Stop along left wall like CAD!)
  const barRowX = mirrored ? W - 0.42 : 0.42;
  const barRowStartZ = waitZ + 0.72;
  const barRowEndZ = numFloors > 1 && !mirrored ? stairZ - 0.45 : D - 1.0;
  if (barRowEndZ - barRowStartZ >= 1.25) {
    const rowLen = Math.min(2.45, barRowEndZ - barRowStartZ);
    const rowCenterZ = barRowStartZ + rowLen / 2;
    const stoolCount = Math.max(2, Math.floor(rowLen / 0.58));
    const stoolBox: Box2D = {
      x: barRowX - 0.36,
      z: rowCenterZ - rowLen / 2,
      w: 0.78,
      d: rowLen,
    };
    if (!gfObstacles.some((o) => overlaps(stoolBox, o, 0.02))) {
      const seatPositions = Array.from({ length: stoolCount }, (_, i) => ({
        x: mirrored ? barRowX - 0.28 : barRowX + 0.28,
        z: rowCenterZ - rowLen / 2 + (rowLen / stoolCount) * (i + 0.5),
        rot: mirrored ? Math.PI / 2 : -Math.PI / 2,
      }));
      gfFurniture.push({
        id: `furn-${furnSeq++}`,
        floor: 0,
        type: 'bar_stool_row',
        x: barRowX,
        z: rowCenterZ,
        w: 0.42,
        d: rowLen,
        rotation: 0,
        seats: stoolCount,
        hasPower: true,
        zoneId: 'seating_casual',
        seatPositions,
      });
      gfObstacles.push(stoolBox);
    }
  }

  // 3. Populate Ground Floor interior seating cleanly matching CAD layout
  const gfSeatMinZ = barFrontZ + queueD + 0.35;
  const gfSeatMaxZ = D - (numFloors > 1 ? stairD + 0.45 : 1.15);

  // Place a central 4-top or 6-top social table in the left-center bay (away from right entrance spine)
  const centralTableX = mirrored ? W * 0.64 : Math.min(spineX - 0.85, W * 0.36);
  const centralTableZ = clamp(gfSeatMaxZ - 0.65, gfSeatMinZ + 0.8, gfSeatMaxZ - 0.45);
  if (
    config.strategy !== 'takeaway_rush' &&
    W >= 5.2 &&
    centralTableX >= 1.45 &&
    gfSeatMaxZ - gfSeatMinZ >= 2.0
  ) {
    const isSix = W >= 6.1 && centralTableX >= 1.65;
    const tW = isSix ? 1.35 : 1.1;
    const tD = 1.15;
    const box: Box2D = {
      x: centralTableX - tW / 2,
      z: centralTableZ - tD / 2,
      w: tW,
      d: tD,
    };
    if (!gfObstacles.some((o) => overlaps(box, o, 0.04))) {
      const seats = isSix ? 6 : 4;
      const seatPositions = isSix
        ? [
            { x: centralTableX - 0.44, z: centralTableZ - 0.54, rot: 0 },
            { x: centralTableX, z: centralTableZ - 0.54, rot: 0 },
            { x: centralTableX + 0.44, z: centralTableZ - 0.54, rot: 0 },
            { x: centralTableX - 0.44, z: centralTableZ + 0.54, rot: Math.PI },
            { x: centralTableX, z: centralTableZ + 0.54, rot: Math.PI },
            { x: centralTableX + 0.44, z: centralTableZ + 0.54, rot: Math.PI },
          ]
        : [
            { x: centralTableX - 0.32, z: centralTableZ - 0.54, rot: 0 },
            { x: centralTableX + 0.32, z: centralTableZ - 0.54, rot: 0 },
            { x: centralTableX - 0.32, z: centralTableZ + 0.54, rot: Math.PI },
            { x: centralTableX + 0.32, z: centralTableZ + 0.54, rot: Math.PI },
          ];
      gfFurniture.push({
        id: `furn-${furnSeq++}`,
        floor: 0,
        type: isSix ? 'table_6' : 'table_4',
        x: centralTableX,
        z: centralTableZ,
        w: isSix ? 1.4 : 1.15,
        d: 0.68,
        rotation: 0,
        seats,
        hasPower: false,
        zoneId: 'seating_group',
        seatPositions,
      });
      gfObstacles.push(box);
    }
  }

  // Place nimble 2-top casual tables along BOTH center-left bay and right wall bench (matching CAD!)
  const candidateCols: number[] = [];
  if (!mirrored) {
    candidateCols.push(2.05, W - 0.92);
    if (W >= 8.0) candidateCols.push(3.55);
  } else {
    candidateCols.push(0.92, W - 2.05);
    if (W >= 8.0) candidateCols.push(W - 3.55);
  }
  for (let z = gfSeatMinZ + 0.38; z <= gfSeatMaxZ - 0.15; z += 1.38) {
    for (const x of candidateCols) {
      if (x < 0.7 || x > W - 0.7) continue;
      const box: Box2D = { x: x - 0.58, z: z - 0.46, w: 1.16, d: 0.92 };
      if (gfObstacles.some((o) => overlaps(box, o, 0.04))) continue;
      const nearWall = x < 1.3 || x > W - 1.3;
      gfFurniture.push({
        id: `furn-${furnSeq++}`,
        floor: 0,
        type: 'table_2',
        x,
        z,
        w: 0.64,
        d: 0.64,
        rotation: 0,
        seats: 2,
        hasPower: nearWall,
        zoneId: 'seating_casual',
        // Orient chairs North/South when near side walls so nobody is ever pinched behind a table!
        seatPositions: nearWall
          ? [
              { x, z: z - 0.48, rot: 0 },
              { x, z: z + 0.48, rot: Math.PI },
            ]
          : [
              { x: x - 0.48, z, rot: Math.PI / 2 },
              { x: x + 0.48, z, rot: -Math.PI / 2 },
            ],
      });
      gfObstacles.push(box);
    }
  }

  // Add Ground Floor Seating Zone bounding card
  const gfSeatingArea = round1(
    Math.max(8, W * (gfSeatMaxZ - gfSeatMinZ + 0.6) - (numFloors > 1 ? stairW * 0.4 : 0))
  );
  const gfSeatedCount = gfFurniture
    .filter((f) => f.type !== 'waiting_bench')
    .reduce((acc, f) => acc + f.seats, 0);
  gfZones.push({
    id: 'seating_casual',
    uniqueKey: 'seating_casual-0',
    floor: 0,
    name:
      numFloors === 1
        ? 'Khu ngồi chính (Kết hợp WFH ven tường & Nhóm)'
        : 'Khu ngồi Tầng trệt (Ngồi nhanh & Nhóm tiện bưng khay)',
    shortName: 'Khu ngồi Tầng trệt',
    x: 0.3,
    z: gfSeatMinZ - 0.1,
    w: W - 0.6,
    d: Math.max(2.0, gfSeatMaxZ - gfSeatMinZ + 0.4),
    area: gfSeatingArea,
    layer: 'frontstage',
    stages: ['S4', 'S6'],
    accentHex: '#059669',
    outsideInReason:
      numFloors > 1
        ? 'Dành cho khách ngồi nhanh (30–60p), nhóm lớn tuổi hoặc xe đẩy dễ lấy khay không cần leo cầu thang.'
        : 'Bố trí bàn đơn có ổ cắm áp tường yên tĩnh, bàn nhóm giữa sảnh với hành lang rộng >=1.2m.',
    metricsLabel: `${gfSeatedCount} chỗ ngồi`,
  });

  // Ground floor painted operational flow lines (Image 2 signature visual!)
  const posCustomerPt = {
    x: posX + posW * 0.5,
    z: barFrontZ + 0.65,
  };
  const pickupCustomerPt = {
    x: pickupX + pickupW * 0.5,
    z: barFrontZ + 0.65,
  };
  const doorOutPt = { x: entranceCenterX, z: D + 0.55 };
  const doorInPt = { x: entranceCenterX, z: D - 0.75 };
  const condimentPt = { x: condX + condW + 0.42, z: condZ + condD * 0.5 };
  const stairsBottomPt = {
    x: mirrored ? stairX - 0.35 : stairX + stairW + 0.35,
    z: stairZ + stairD * 0.4,
  };
  const stairsTopPt = {
    x: mirrored ? stairX + 0.55 : stairX + stairW - 0.55,
    z: stairZ - 0.55,
  };

  const gfFlowPaths: FlowPolyline[] = [
    // Take-away express loop (Amber-Yellow like Image 2 floor safety paths!)
    {
      id: 'flow-takeaway-gf',
      floor: 0,
      type: 'takeaway',
      color: '#eab308',
      points: [
        { x: entranceCenterX, z: D + parkingDepth - 0.4 },
        doorOutPt,
        doorInPt,
        { x: posCustomerPt.x, z: D - 1.8 },
        posCustomerPt,
        pickupCustomerPt,
        condimentPt,
        { x: entranceCenterX - (mirrored ? -0.55 : 0.55), z: D - 1.2 },
        doorOutPt,
      ],
    },
    // Dine-in path (Emerald-Teal)
    {
      id: 'flow-dinein-gf',
      floor: 0,
      type: 'dinein',
      color: '#10b981',
      points:
        numFloors > 1
          ? [
              doorInPt,
              posCustomerPt,
              pickupCustomerPt,
              { x: pickupCustomerPt.x, z: stairsBottomPt.z - 0.4 },
              stairsBottomPt,
            ]
          : [
              doorInPt,
              posCustomerPt,
              pickupCustomerPt,
              { x: W * 0.5, z: (gfSeatMinZ + gfSeatMaxZ) * 0.5 },
            ],
    },
    // Backstage Staff Refill & Dishwashing loop (Slate-Violet dashed)
    {
      id: 'flow-backstage-gf',
      floor: 0,
      type: 'backstage',
      color: '#6366f1',
      points: [
        { x: barStartX + 0.5, z: 0.85 },
        { x: barStartX + barSpanW - 0.5, z: 0.85 },
        { x: brewX + brewW * 0.5, z: barFrontZ - counterD - barAisleD * 0.5 },
        { x: pickupX + pickupW * 0.5, z: barFrontZ - counterD - barAisleD * 0.5 },
      ],
    },
  ];

  const floors: FloorLayout[] = [
    {
      floor: 0,
      label: 'Tầng trệt (Vận hành chính & Bãi xe)',
      width: W,
      depth: D,
      area: round1(W * D * (config.shape === 'corner_chamfer' ? 0.94 : 1)),
      zones: gfZones,
      furniture: gfFurniture,
      flowPaths: gfFlowPaths,
      wifiNodes: [{ x: W * 0.5, z: barFrontZ + 1.0 }],
      hasVoidCorner: false,
    },
  ];

  // Build Upper Floors (Floor 1 & optional Floor 2)
  for (let f = 1; f < numFloors; f++) {
    // Upper floor slightly cantilevered on sample_2f (6.82m vs 6.3m in user's CAD!)
    const fW = config.presetId === 'sample_2f' ? round1(W + 0.5) : W;
    const fD = D;
    const fZones: ZoneRect[] = [];
    const fFurniture: FurnitureItem[] = [];
    const fWcW = clamp(fW * 0.27, 1.7, 2.25);
    const fWcD = clamp(fD * 0.25, 2.1, 2.85);
    const fWcX = mirrored ? 0.15 : fW - fWcW - 0.15;
    const fStairX = mirrored ? fW - stairW - 0.15 : 0.15;
    const fStairZ = fD - stairD - 0.2;
    const hasVoid = config.shape === 'corner_chamfer' && f === 1 && fW >= 6.0;

    // 1. Upper Staircase Landing
    fZones.push({
      id: 'stairs',
      uniqueKey: `stairs-${f}`,
      floor: f,
      name: `Sảnh cầu thang Tầng ${f}`,
      shortName: 'Cầu thang',
      x: fStairX,
      z: fStairZ,
      w: stairW,
      d: stairD + 0.1,
      area: round1(stairW * (stairD + 0.1)),
      layer: 'transition',
      stages: ['S4', 'S6', 'S7'],
      accentHex: '#64748b',
      outsideInReason:
        'Lan can kính bảo vệ khoảng mở cầu thang; đặt trạm trà đá & khay thu hồi ngay gần lối xuống giúp Phục vụ dọn bàn <2p.',
      metricsLabel: `Kết nối Tầng ${f}`,
    });

    // 2. Dual WC stacked directly over Ground Floor plumbing riser
    fZones.push({
      id: 'wc',
      uniqueKey: `wc-${f}`,
      floor: f,
      name: `Khu WC đôi Tầng ${f} (Trục kỹ thuật đồng trục)`,
      shortName: `WC đôi T${f}`,
      x: fWcX,
      z: 0.15,
      w: fWcW,
      d: fWcD,
      area: round1(fWcW * fWcD),
      layer: 'transition',
      stages: ['S6'],
      accentHex: '#6366f1',
      outsideInReason:
        'Xếp đồng trục cấp thoát nước với WC trệt để tiết kiệm MEP; 2 buồng riêng giải tỏa chờ đợi giờ cao điểm khách ngồi 2–3h.',
      metricsLabel: `2 buồng + 2 Lavabo`,
    });

    // 3. Floor Runner Service & Free Iced Tea Station
    const srvW = 1.1;
    const srvD = 0.55;
    const srvX = mirrored ? fWcX + fWcW + 0.35 : fWcX - srvW - 0.35;
    const srvZ = 0.25;
    fZones.push({
      id: 'condiment',
      uniqueKey: `condiment-${f}`,
      floor: f,
      name: `Trạm Trà đá miễn phí & Thu gom khay Tầng ${f}`,
      shortName: `Trạm Trà đá T${f}`,
      x: srvX,
      z: srvZ,
      w: srvW,
      d: srvD,
      area: round1(srvW * srvD),
      layer: 'frontstage',
      stages: ['S6', 'S7'],
      accentHex: '#0284c7',
      outsideInReason:
        'Khách WFH tự rót trà đá/nước lọc mát ngay tại tầng, giảm 60% quãng đường leo thang cho Phục vụ.',
      metricsLabel: `Trà đá + Thu gom khay`,
    });

    const fObs: Box2D[] = [
      // Stairs + landing clearance
      { x: fStairX - 0.15, z: fStairZ - 0.95, w: stairW + 0.4, d: stairD + 1.1 },
      // WC + door swing clearance
      { x: fWcX - 0.3, z: 0, w: fWcW + 0.45, d: fWcD + 0.85 },
      // Service station
      { x: srvX - 0.2, z: 0, w: srvW + 0.4, d: srvD + 0.9 },
      // Central aisle spine connecting stairs to WFH & Lounge & WC
      { x: fW * 0.44, z: 0.9, w: 1.15, d: fD - 1.8 },
    ];
    if (hasVoid) {
      fObs.push({ x: fW - 2.75, z: fD - 2.65, w: 2.8, d: 2.7 });
    }

    // 4. Left Wall WFH Quiet Focus Zone (chairs oriented cleanly on open aisle/N-S sides — zero trapped spots!)
    const wfhSideX = mirrored ? fW - 0.72 : 0.72;
    const wfhEndZ = fStairZ - 1.1;
    let wfhZ = 1.15;
    const wfhStep = config.strategy === 'wfh_focus' ? 1.65 : 1.85;
    let floorWfhSeats = 0;

    while (wfhZ <= wfhEndZ) {
      const box: Box2D = { x: wfhSideX - 0.52, z: wfhZ - 0.72, w: 1.35, d: 1.44 };
      if (!fObs.some((o) => overlaps(box, o, 0.08))) {
        fFurniture.push({
          id: `furn-${furnSeq++}`,
          floor: f,
          type: 'wfh_desk',
          x: wfhSideX,
          z: wfhZ,
          w: 0.68,
          d: 0.72,
          rotation: 0,
          seats: 2,
          hasPower: true,
          zoneId: 'seating_wfh',
          seatPositions: [
            { x: wfhSideX, z: wfhZ - 0.54, rot: 0 },
            { x: wfhSideX, z: wfhZ + 0.54, rot: Math.PI },
          ],
        });
        floorWfhSeats += 2;
        fObs.push(box);
      }
      wfhZ += wfhStep;
    }

    // Add Rear Quiet Focus Bar/Counter (top-left beside service station)
    const rearWfhX = mirrored ? fW - 1.5 : 1.5;
    const rearBox: Box2D = { x: rearWfhX - 0.85, z: 0.25, w: 1.7, d: 1.0 };
    if (!fObs.some((o) => overlaps(rearBox, o, 0.06))) {
      fFurniture.push({
        id: `furn-${furnSeq++}`,
        floor: f,
        type: 'wfh_desk',
        x: rearWfhX,
        z: 0.65,
        w: 1.45,
        d: 0.55,
        rotation: 0,
        seats: 2,
        hasPower: true,
        zoneId: 'seating_wfh',
        seatPositions: [
          { x: rearWfhX - 0.38, z: 1.02, rot: Math.PI },
          { x: rearWfhX + 0.38, z: 1.02, rot: Math.PI },
        ],
      });
      floorWfhSeats += 2;
      fObs.push(rearBox);
    }

    // Center high-table / laptop island (just like user's Floor 1 CAD!)
    const islandX = mirrored ? fW * 0.58 : fW * 0.42;
    const islandZ = clamp(fD * 0.43, 3.0, fD - 3.6);
    const islandLen = clamp(fD * 0.24, 1.8, 2.8);
    const islandBox: Box2D = {
      x: islandX - 0.62,
      z: islandZ - islandLen / 2,
      w: 1.24,
      d: islandLen,
    };
    if (fW >= 6.0) {
      // Place slightly shifted left of center spine to keep 1.1m right walkway clear
      const adjX = mirrored ? fW * 0.61 : fW * 0.38;
      const adjBox: Box2D = {
        x: adjX - 0.48,
        z: islandZ - islandLen / 2,
        w: 0.96,
        d: islandLen,
      };
      if (!fObs.filter((_, idx) => idx !== 3).some((o) => overlaps(adjBox, o, 0.1))) {
        const sCount = Math.max(3, Math.floor(islandLen / 0.62));
        fFurniture.push({
          id: `furn-${furnSeq++}`,
          floor: f,
          type: 'bar_stool_row',
          x: adjX,
          z: islandZ,
          w: 0.52,
          d: islandLen,
          rotation: 0,
          seats: sCount,
          hasPower: true,
          zoneId: 'seating_wfh',
          seatPositions: Array.from({ length: sCount }, (_, i) => ({
            x: mirrored ? adjX + 0.38 : adjX - 0.38,
            z: islandZ - islandLen / 2 + (islandLen / sCount) * (i + 0.5),
            rot: mirrored ? -Math.PI / 2 : Math.PI / 2,
          })),
        });
        floorWfhSeats += sCount;
        fObs.push(adjBox);
      }
    } else if (!fObs.some((o) => overlaps(islandBox, o, 0.1))) {
      fObs.push(islandBox);
    }

    // 5. Right Side Group / Lounge Sofa Clusters (matching user's Floor 1 CAD!)
    const loungeSideX = mirrored ? 1.3 : fW - 1.3;
    const loungeStartZ = fWcD + 1.15;
    const loungeEndZ = hasVoid ? fD - 2.95 : fD - 1.25;
    let loungeZ = loungeStartZ;
    let floorGroupSeats = 0;

    while (loungeZ <= loungeEndZ) {
      const box: Box2D = {
        x: loungeSideX - 0.88,
        z: loungeZ - 0.78,
        w: 1.76,
        d: 1.56,
      };
      if (!fObs.some((o) => overlaps(box, o, 0.04))) {
        fFurniture.push({
          id: `furn-${furnSeq++}`,
          floor: f,
          type: 'lounge_set',
          x: loungeSideX,
          z: loungeZ,
          w: 1.6,
          d: 1.38,
          rotation: 0,
          seats: 4,
          hasPower: true,
          zoneId: 'seating_group',
          seatPositions: [
            { x: loungeSideX - 0.4, z: loungeZ - 0.52, rot: 0 },
            { x: loungeSideX + 0.4, z: loungeZ - 0.52, rot: 0 },
            { x: loungeSideX - 0.4, z: loungeZ + 0.52, rot: Math.PI },
            { x: loungeSideX + 0.4, z: loungeZ + 0.52, rot: Math.PI },
          ],
        });
        floorGroupSeats += 4;
        fObs.push(box);
      }
      loungeZ += 2.05;
    }

    // Register WFH & Group zones on upper floor
    const wfhZoneW = fW * 0.48;
    const wfhZoneD = fStairZ - 0.5;
    fZones.push({
      id: 'seating_wfh',
      uniqueKey: `seating_wfh-${f}`,
      floor: f,
      name: `Khu Làm việc Tập trung / WFH Tầng ${f}`,
      shortName: `Khu WFH T${f}`,
      x: mirrored ? fW - wfhZoneW - 0.2 : 0.2,
      z: 0.3,
      w: wfhZoneW,
      d: Math.max(3, wfhZoneD),
      area: round1(wfhZoneW * Math.max(3, wfhZoneD)),
      layer: 'frontstage',
      stages: ['S4', 'S6'],
      accentHex: '#0f766e',
      outsideInReason:
        'Bố trí dọc tường cửa sổ cách xa tiếng máy xay Espresso & cửa WC; 100% bàn có ổ cắm điện âm tường & phủ Wi-Fi Mesh.',
      metricsLabel: `${floorWfhSeats} ghế WFH • 100% ổ cắm`,
    });

    const grpZoneW = fW * 0.4;
    const grpZoneD = Math.max(2.6, loungeEndZ - fWcD + 0.7);
    fZones.push({
      id: 'seating_group',
      uniqueKey: `seating_group-${f}`,
      floor: f,
      name: `Khu Nhóm & Sofa Trò chuyện Tầng ${f}`,
      shortName: `Khu Nhóm T${f}`,
      x: mirrored ? 0.25 : fW - grpZoneW - 0.2,
      z: fWcD + 0.45,
      w: grpZoneW,
      d: grpZoneD,
      area: round1(grpZoneW * grpZoneD),
      layer: 'frontstage',
      stages: ['S4', 'S6'],
      accentHex: '#059669',
      outsideInReason:
        'Tách riêng bằng đảo bàn cao ở giữa để tiếng trò chuyện nhóm không ảnh hưởng vùng tập trung WFH bên cạnh.',
      metricsLabel: `${floorGroupSeats} chỗ nhóm/sofa`,
    });

    const fFlowPaths: FlowPolyline[] = [
      {
        id: `flow-dinein-f${f}`,
        floor: f,
        type: 'dinein',
        color: '#10b981',
        points: [
          { x: fStairX + stairW * 0.5, z: fStairZ - 0.55 },
          { x: fW * 0.5, z: fStairZ - 0.9 },
          { x: fW * 0.5, z: fWcD + 1.0 },
          { x: srvX + srvW * 0.5, z: srvZ + srvD + 0.45 },
        ],
      },
    ];

    floors.push({
      floor: f,
      label:
        f === 1
          ? 'Tầng 1 (Khu WFH yên tĩnh & Lounge nhóm)'
          : `Tầng ${f} (Mở rộng WFH & Phòng nhóm)`,
      width: fW,
      depth: fD,
      area: round1(fW * fD * (hasVoid ? 0.9 : 1)),
      zones: fZones,
      furniture: fFurniture,
      flowPaths: fFlowPaths,
      wifiNodes: [
        { x: fW * 0.3, z: fD * 0.35 },
        { x: fW * 0.72, z: fD * 0.62 },
      ],
      hasVoidCorner: hasVoid,
    });
  }

  // Aggregate Furniture & Seat Totals
  const allFurniture = floors.flatMap((fl) => fl.furniture);
  const wfhSeats = allFurniture
    .filter((f) => f.zoneId === 'seating_wfh')
    .reduce((s, f) => s + f.seats, 0);
  const casualSeats = allFurniture
    .filter((f) => f.zoneId === 'seating_casual')
    .reduce((s, f) => s + f.seats, 0);
  const groupSeats = allFurniture
    .filter((f) => f.zoneId === 'seating_group')
    .reduce((s, f) => s + f.seats, 0);
  const waitingSeats = allFurniture
    .filter((f) => f.type === 'waiting_bench')
    .reduce((s, f) => s + f.seats, 0);
  const totalSeats = wfhSeats + casualSeats + groupSeats;
  const tableCount = allFurniture.filter((f) => f.type !== 'waiting_bench').length;
  const powerOutletSeats = allFurniture
    .filter((f) => f.hasPower)
    .reduce((s, f) => s + f.seats, 0);

  const motorbikeSlots = parkingSlots.length;
  const takeawayMotoSlots = parkingSlots.filter((s) => s.lane === 'takeaway').length;
  const dineinMotoSlots = parkingSlots.filter((s) => s.lane === 'dinein').length;
  const totalIndoorArea = round1(floors.reduce((s, fl) => s + fl.area, 0));

  // Demand & Staffing Engine (tied directly to Blueprint S1–S7 SLAs)
  const deliveryBoost =
    config.deliveryLoad === 'high' ? 22 : config.deliveryLoad === 'medium' ? 12 : 4;
  const dineInHourlyPeak = Math.round(totalSeats * 0.58);
  const takeawayHourlyPeak = Math.round(
    (dineInHourlyPeak * config.takeawayRatio) / Math.max(20, 100 - config.takeawayRatio)
  );
  const peakHourlyCups = Math.max(
    18,
    dineInHourlyPeak + takeawayHourlyPeak + deliveryBoost
  );

  // Role-by-role Headcount Calculation
  const guardOff = motorbikeSlots >= 5 ? 1 : 0;
  const guardPeak = motorbikeSlots >= 18 || peakHourlyCups >= 65 ? 2 : 1;

  const cashierOff = 1;
  const cashierPeak =
    peakHourlyCups >= 48 || config.strategy === 'takeaway_rush' ? 2 : 1;

  const baristaOff = totalIndoorArea > 140 ? 2 : 1;
  const baristaPeak =
    peakHourlyCups >= 78 ? 3 : peakHourlyCups >= 30 || config.deliveryLoad !== 'low' ? 2 : 1;

  const runnerOff = numFloors >= 2 || totalSeats >= 32 ? 1 : 0;
  const runnerPeak = Math.max(
    1,
    numFloors >= 3 ? 2 : numFloors === 2 && totalSeats >= 46 ? 2 : 1
  );

  const managerOff = 1;
  const managerPeak = 1;

  const staffing: StaffRoleRecommendation[] = [
    {
      role: 'Bảo vệ',
      label: 'Bảo vệ / Giữ xe',
      hex: '#ea580c',
      offPeakCount: guardOff,
      peakCount: guardPeak,
      zones: 'Bãi giữ xe & Sảnh đón (S2, S7)',
      slaTarget: 'Đón xe <= 5 giây',
      rationale:
        guardPeak >= 2
          ? `Cao điểm ${motorbikeSlots} vị trí xe: 1 người đón & phát thẻ tại cổng, 1 người tách làn Take-away và điều phối bãi dự phòng.`
          : `1 Bảo vệ trực bốt sát cửa đón xe <=5s, che ô khi mưa & quay đầu xe sẵn khi khách rời quán.`,
    },
    {
      role: 'Thu ngân',
      label: 'Thu ngân / Order',
      hex: '#2563eb',
      offPeakCount: cashierOff,
      peakCount: cashierPeak,
      zones: 'Quầy POS & Hành lang chờ (S3, S4)',
      slaTarget: 'Order < 90 giây',
      rationale:
        cashierPeak >= 2
          ? `Cao điểm ~${peakHourlyCups} ly/giờ: 1 Thu ngân đứng POS + VietQR, 1 nhân sự cầm Tablet nhận đơn dọc hàng khi >5 người (S3 To-Be).`
          : `1 Thu ngân xử lý POS màn hình phụ + loa TingTing xác nhận VietQR trong 1–2s.`,
    },
    {
      role: 'Barista',
      label: 'Barista / Pha chế',
      hex: '#16a34a',
      offPeakCount: baristaOff,
      peakCount: baristaPeak,
      zones: 'Quầy Bar mở & Pick-up (S5)',
      slaTarget: 'ETA < 6 phút',
      rationale:
        baristaPeak >= 2
          ? `Tách ${baristaPeak} Barista (Trạm Espresso Nóng riêng & Trạm Trà/Đá xay/Delivery riêng) triệt tiêu Bottleneck #1 khi có đơn App giao hàng.`
          : `1 Barista phụ trách toàn bộ quầy pha chế gọn với kho đá/sữa nằm ngay sau lưng.`,
    },
    {
      role: 'Phục vụ',
      label: 'Phục vụ / Runner',
      hex: '#0891b2',
      offPeakCount: runnerOff,
      peakCount: runnerPeak,
      zones: `Khu bàn ${numFloors} tầng, Kho rửa & WC (S5–S7)`,
      slaTarget: 'Dọn bàn < 2p • WC 45p',
      rationale:
        runnerPeak >= 2
          ? `${numFloors} tầng với ${totalSeats} chỗ ngồi: phân 1 Runner trực tầng trên (dọn bàn/trà đá/WC) & 1 người tiếp đá kho/rửa ly trệt.`
          : `Đi tuần ${numFloors} tầng, châm trà đá, rửa ly bồn 3 ngăn & kiểm tra checklist WC mỗi 45–60 phút.`,
    },
    {
      role: 'Quản lý ca',
      label: 'Quản lý ca',
      hex: '#7c3aed',
      offPeakCount: managerOff,
      peakCount: managerPeak,
      zones: 'Giám sát toàn sàn & Hậu trường (S1–S7)',
      slaTarget: 'Recovery <= 60 giây',
      rationale:
        'Giám sát cảnh báo tồn kho Par-level trên POS, tự động giới hạn đơn Delivery khi quá tải & kích hoạt Recovery Playbook ngay tại chỗ.',
    },
  ];

  const totalStaffOffPeak = staffing.reduce((s, r) => s + r.offPeakCount, 0);
  const totalStaffPeak = staffing.reduce((s, r) => s + r.peakCount, 0);

  // Area Breakdown across all floors + parking
  const allZones = floors.flatMap((fl) => fl.zones);
  const sumZone = (ids: string[]) =>
    round1(allZones.filter((z) => ids.includes(z.id)).reduce((s, z) => s + z.area, 0));

  const barOpsArea = sumZone(['pos', 'bar', 'pickup', 'condiment']);
  const storageArea = sumZone(['storage']);
  const wcArea = sumZone(['wc']);
  const seatingAreaTotal = sumZone(['seating_casual', 'seating_wfh', 'seating_group']);
  const circulationArea = round1(
    Math.max(6, totalIndoorArea - barOpsArea - storageArea - wcArea - seatingAreaTotal)
  );
  const grandTotal = totalIndoorArea + parkingArea;

  const areaBreakdown = [
    {
      label: 'Khu ngồi khách (Dine-in & WFH)',
      area: seatingAreaTotal,
      pct: Math.round((seatingAreaTotal / grandTotal) * 100),
      color: '#15803d',
      layer: 'frontstage' as const,
    },
    {
      label: 'Bãi giữ xe (2 làn)',
      area: parkingArea,
      pct: Math.round((parkingArea / grandTotal) * 100),
      color: '#ea580c',
      layer: 'transition' as const,
    },
    {
      label: 'Quầy Bar, POS & Pick-up',
      area: barOpsArea,
      pct: Math.round((barOpsArea / grandTotal) * 100),
      color: '#2563eb',
      layer: 'frontstage' as const,
    },
    {
      label: 'Giao thông, Sảnh đệm & Cầu thang',
      area: circulationArea,
      pct: Math.round((circulationArea / grandTotal) * 100),
      color: '#d97706',
      layer: 'transition' as const,
    },
    {
      label: 'Kho nguyên liệu & Rửa ly',
      area: storageArea,
      pct: Math.round((storageArea / grandTotal) * 100),
      color: '#475569',
      layer: 'backstage' as const,
    },
    {
      label: 'Nhà vệ sinh (WC)',
      area: wcArea,
      pct: Math.round((wcArea / grandTotal) * 100),
      color: '#6366f1',
      layer: 'transition' as const,
    },
  ];

  // Outside-in CX Scoring
  let cxScore = 84;
  if (parkingDepth >= 3.2) cxScore += 4;
  if (numFloors >= 2) cxScore += 4; // Acoustic separation between Bar and WFH floor
  if (barSpanW >= 3.5) cxScore += 3; // True dual-station Hot/Cold Bar
  if (powerOutletSeats / Math.max(1, totalSeats) >= 0.45) cxScore += 3;
  if (config.deliveryLoad === 'high' && config.strategy !== 'takeaway_rush') cxScore -= 3;
  cxScore = clamp(cxScore, 70, 98);

  const estOrderSecOff = 48;
  const estOrderSecPeak = cashierPeak >= 2 ? 72 : 105;
  const estPrepMinOff = 3.2;
  const estPrepMinPeak =
    baristaPeak >= 2 ? (config.deliveryLoad === 'high' ? 6.2 : 5.1) : 8.5;

  const bottleneckRisk: 'Thấp' | 'Trung bình' | 'Cao' =
    estPrepMinPeak <= 5.5 && estOrderSecPeak <= 85
      ? 'Thấp'
      : estPrepMinPeak <= 7.0
        ? 'Trung bình'
        : 'Cao';

  // Outside-in Design Rationales personalized to the user's space
  const principles: OutsideInPrinciple[] = [
    {
      id: 'oi-1',
      stageCode: 'S2 • Đón tiếp',
      customerFeeling: 'Ngại nắng mưa, sợ kẹt xe khi ghé vội buổi sáng.',
      designDecision: `Tách bãi xe ${parkingDepth.toFixed(1)}m thành ${takeawayMotoSlots} chỗ Take-away rìa ngoài & ${dineinMotoSlots} chỗ Dine-in phía trong, đặt bốt bảo vệ + ô che mưa cách cửa chỉ 1.2m.`,
      measurableImpact: 'Giảm tỷ lệ quay đầu ở cổng < 2%, thời gian nhận xe <= 5 giây.',
    },
    {
      id: 'oi-2',
      stageCode: 'S3–S4 • Order',
      customerFeeling: 'Bối rối khi cửa vào chật, xếp hàng mù mờ không biết chờ bao lâu.',
      designDecision: `Tạo sảnh đệm trống ${entD.toFixed(1)}m sau cửa ${config.shape === 'corner_chamfer' ? 'góc vát' : 'chính'}, đẩy luồng đi 1 chiều: Cửa → POS/VietQR (bên ${mirrored ? 'trái' : 'phải'}) → Bar mở → Pick-up (bên ${mirrored ? 'phải' : 'trái'}).`,
      measurableImpact: `Order hoàn tất ~${estOrderSecPeak}s giờ cao điểm, triệt tiêu va chạm dòng người ra/vào.`,
    },
    {
      id: 'oi-3',
      stageCode: 'S5 • Pha chế',
      customerFeeling: 'Sốt ruột chờ nước vì bị kẹt chung với 10–15 đơn GrabFood/ShopeeFood.',
      designDecision: `Quầy Bar dài ${barSpanW.toFixed(1)}m tách 2 trạm Nóng/Lạnh, bố trí kệ Delivery riêng ở đầu Pick-up & đặt Kho đá/Rửa ly ${storageArea}m² ẩn ngay sau lưng Bar.`,
      measurableImpact: `Giữ ETA tại quán ~${estPrepMinPeak} phút, hậu trường tiếp đá không cắt ngang khu khách.`,
    },
    {
      id: 'oi-4',
      stageCode: 'S6 • Ngồi lại',
      customerFeeling: 'Khách WFH cần yên tĩnh 2–3h, có ổ cắm & WC sạch không gần bàn ngồi.',
      designDecision:
        numFloors >= 2
          ? `Đưa ${wfhSeats} chỗ WFH có ổ cắm lên Tầng trên tách khỏi tiếng máy xay tầng trệt; WC xếp đồng trục góc khuất có vách lam chắn tầm nhìn.`
          : `Đẩy bàn đơn có ổ cắm áp dọc tường yên tĩnh xa cửa ra vào; đặt vách đệm chắn tầm nhìn WC & trạm trà đá tự phục vụ.`,
      measurableImpact: `${Math.round((powerOutletSeats / Math.max(1, totalSeats)) * 100)}% ghế tiếp cận ổ cắm, chu kỳ vệ sinh WC 45p.`,
    },
  ];

  return {
    config,
    totalIndoorArea,
    parkingArea,
    floors,
    parkingSlots,
    waypoints: {
      streetEntry: { x: mirrored ? W - 0.6 : 0.6, z: D + parkingDepth + 0.8 },
      streetExit: { x: mirrored ? 0.6 : W - 0.6, z: D + parkingDepth + 0.8 },
      partnerParking: { x: mirrored ? -1.8 : W + 1.8, z: D + parkingDepth * 0.7 },
      guardPost: { x: guardX, z: guardZ },
      doorOutside: doorOutPt,
      doorInside: doorInPt,
      queueStart: { x: posCustomerPt.x, z: Math.min(D - 1.6, barFrontZ + 2.3) },
      posCustomer: posCustomerPt,
      posStaff: { x: posX + posW * 0.5, z: barFrontZ - counterD - 0.45 },
      posTabletSpot: { x: posCustomerPt.x + (mirrored ? 0.75 : -0.75), z: barFrontZ + 1.65 },
      barHotStaff: { x: brewX + brewW * 0.3, z: barFrontZ - counterD - 0.48 },
      barColdStaff: { x: brewX + brewW * 0.75, z: barFrontZ - counterD - 0.48 },
      pickupCustomer: pickupCustomerPt,
      deliveryShelf: { x: pickupX + 0.4, z: barFrontZ + 0.55 },
      condimentSpot: condimentPt,
      waitingSpot: { x: waitX + (mirrored ? -0.55 : 0.55), z: waitZ },
      storageRefill: { x: barStartX + barSpanW * 0.35, z: 0.9 },
      dishSink: { x: barStartX + barSpanW * 0.78, z: 0.85 },
      managerDesk: { x: barStartX + barSpanW * 0.55, z: 1.05 },
      wcGroundDoor: { x: mirrored ? wcX + wcW + 0.3 : wcX - 0.3, z: wcD + 0.45 },
      stairsBottom: stairsBottomPt,
      stairsTop: stairsTopPt,
    },
    summary: {
      totalSeats,
      wfhSeats,
      casualSeats,
      groupSeats,
      waitingSeats,
      tableCount,
      powerOutletSeats,
      motorbikeSlots,
      takeawayMotoSlots,
      dineinMotoSlots,
      totalStaffOffPeak,
      totalStaffPeak,
      peakHourlyCups,
      estOrderSecOff,
      estOrderSecPeak,
      estPrepMinOff,
      estPrepMinPeak,
      cxScore,
      bottleneckRisk,
      areaBreakdown,
    },
    staffing,
    principles,
  };
}
