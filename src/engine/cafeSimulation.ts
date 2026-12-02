import type {
  LayoutPlan,
  RecoveryScenario,
  TimeMode,
} from '../types/simulation';
import { LayoutNavMesh } from './pathfinding';

export type CustomerPersona = 'takeaway' | 'wfh' | 'group' | 'shipper';

export type CustomerState =
  | 'arriving_bike'
  | 'entering'
  | 'queuing'
  | 'ordering'
  | 'waiting_drink'
  | 'picking_up'
  | 'condiment'
  | 'going_to_seat'
  | 'seated'
  | 'visiting_wc'
  | 'leaving'
  | 'leaving_bike'
  | 'done';

export interface SimPoint3D {
  x: number;
  z: number;
  floor: number;
}

export interface SimCustomer {
  id: string;
  persona: CustomerPersona;
  state: CustomerState;
  x: number;
  z: number;
  floor: number;
  yaw: number;
  walkPhase: number;
  path: SimPoint3D[];
  timer: number;
  maxTimer: number;
  slotId: string | null;
  seatId: string | null;
  seatPos: { x: number; z: number; rot: number; floor: number } | null;
  carryingDrink: boolean;
  carryingBag: boolean;
  pagerBuzzing: boolean;
  hasUmbrella: boolean;
  shirtHex: string;
  stageCode: string;
  label: string;
  orderStartSimMin: number;
  prepStartSimMin: number;
}

export interface SimStaff {
  id: string;
  role: 'Bảo vệ' | 'Thu ngân' | 'Barista' | 'Phục vụ' | 'Quản lý ca';
  subRole: string;
  hex: string;
  x: number;
  z: number;
  floor: number;
  yaw: number;
  walkPhase: number;
  path: SimPoint3D[];
  taskTimer: number;
  currentTask: string;
  layer: 'frontstage' | 'backstage' | 'recovery';
  stageCode: string;
  holdingItem: 'none' | 'umbrella' | 'tablet' | 'tray' | 'cleaning';
  activePulse: number;
}

export interface SimBike {
  slotId: string;
  x: number;
  z: number;
  rot: number;
  lane: 'takeaway' | 'dinein';
  colorHex: string;
  hasSunCover: boolean;
  ownerId: string | null;
}

export interface SimEventLog {
  id: number;
  timeStr: string;
  stage: string;
  layer: 'customer' | 'frontstage' | 'backstage' | 'support' | 'recovery';
  actor: string;
  message: string;
}

export interface SimPulseEffect {
  id: number;
  x: number;
  z: number;
  floor: number;
  color: string;
  label: string;
  age: number;
  maxAge: number;
}

export interface ActiveRecoveryInfo {
  scenario: RecoveryScenario;
  stage: string;
  title: string;
  owner: string;
  sla: string;
  action: string;
  compensation: string;
}

export interface SimSnapshot {
  simMinutes: number;
  timeStr: string;
  timeMode: TimeMode;
  scenario: RecoveryScenario;
  activeCustomers: number;
  takeawayCount: number;
  dineinCount: number;
  shipperCount: number;
  queueLength: number;
  barOrdersPending: number;
  occupiedSeats: number;
  totalSeats: number;
  parkedBikes: number;
  totalBikeSlots: number;
  cupsServed: number;
  avgOrderSec: number;
  avgPrepMin: number;
  wcCleanCountdownMin: number;
  activeRecovery: ActiveRecoveryInfo | null;
  events: SimEventLog[];
}

// Unified single signature color for ALL customers so every actor role has 1 unmistakable color!
export const CUSTOMER_COLOR_HEX = '#e11d48'; // Vivid Rose-Crimson

// Architectural B&W neutral shades for parked motorbikes (keeping space purely monochrome!)
const BIKE_COLORS = ['#f4f4f5', '#e4e4e7', '#d4d4d8', '#fafafa', '#e5e7eb', '#d1d5db'];

const RECOVERY_INFO: Record<Exclude<RecoveryScenario, 'normal'>, ActiveRecoveryInfo> = {
  rain_parking: {
    scenario: 'rain_parking',
    stage: 'S2 • Đón tiếp',
    title: 'Mưa lớn & Quá tải bãi xe giờ cao điểm',
    owner: 'Bảo vệ',
    sla: '<= 30 giây tại cổng',
    action:
      'Bật 3–4 ô lớn che liên tục từ xe vào cửa kính; tách xe Take-away sát mái hiên & điều hướng xe ở lâu sang bãi đối tác 40m.',
    compensation: 'Khăn giấy khô miễn phí tại sảnh + ưu tiên pha nhanh nếu khách ướt mưa.',
  },
  morning_queue: {
    scenario: 'morning_queue',
    stage: 'S3 • Order',
    title: 'Hàng chờ sáng vượt 5 khách (Dân văn phòng vội)',
    owner: 'Thu ngân & Quản lý ca',
    sla: '<= 45 giây tại quầy',
    action:
      'Cử Thu ngân #2 cầm Tablet nhận đơn dọc hàng chờ; kích hoạt làn Express Cold Brew / Trà ủ sẵn <60 giây.',
    compensation: 'Tặng thử ngụm nhỏ (tasting cup) hoặc nâng size miễn phí nếu phải đổi món.',
  },
  delivery_surge: {
    scenario: 'delivery_surge',
    stage: 'S5 • Pha chế (Bottleneck #1)',
    title: 'Bão 12+ đơn App Delivery (GrabFood / ShopeeFood)',
    owner: 'Barista & Hệ thống POS',
    sla: 'Giữ ETA tại chỗ <= 6 phút',
    action:
      'Tách 2 Barista (Nóng vs Lạnh/Delivery), POS tự động giới hạn đơn App mới & trả túi tại kệ Delivery riêng.',
    compensation: 'Nếu đơn tại quán vượt 8 phút, Barista pha ưu tiên + tặng voucher 20% lần sau.',
  },
  spill_wc: {
    scenario: 'spill_wc',
    stage: 'S6 • Ngồi lại',
    title: 'Khách làm đổ nước tại bàn & Cảnh báo lịch vệ sinh WC',
    owner: 'Phục vụ (Runner)',
    sla: '<= 2 phút tại bàn',
    action:
      'Phục vụ mang bộ lau khô xử lý tức thì, chuyển khách sang bàn yên tĩnh & chạy checklist vệ sinh WC định kỳ.',
    compensation: 'Barista pha bù miễn phí phần nước bị đổ không tính thêm phí.',
  },
};

export class CafeSimulation {
  layout: LayoutPlan;
  timeMode: TimeMode = 'peak';
  scenario: RecoveryScenario = 'normal';

  simMinutes = 8 * 60 + 5; // 08:05 AM
  customers: SimCustomer[] = [];
  staff: SimStaff[] = [];
  bikes: Map<string, SimBike> = new Map();
  events: SimEventLog[] = [];
  pulses: SimPulseEffect[] = [];

  private navMesh!: LayoutNavMesh;
  private occupiedSeats = new Set<string>();
  private seatLookup: {
    id: string;
    x: number;
    z: number;
    rot: number;
    floor: number;
    zoneId: string;
  }[] = [];

  private nextCustomerId = 1;
  private nextEventId = 1;
  private nextPulseId = 1;
  private spawnCooldown = 1.0;
  private shipperCooldown = 4.0;
  private cupsServed = 18;
  private wcTimerSec = 18;
  private orderSecSamples: number[] = [52, 65, 58, 70];
  private prepMinSamples: number[] = [3.8, 4.4, 4.9, 5.2];
  private dirtyTableSpot: SimPoint3D | null = null;
  spillAlertSpot: SimPoint3D | null = null;

  constructor(layout: LayoutPlan, timeMode: TimeMode = 'peak') {
    this.layout = layout;
    this.navMesh = new LayoutNavMesh(layout);
    this.timeMode = timeMode;
    this.rebuildFromLayout(layout, timeMode, 'normal');
  }

  rebuildFromLayout(
    layout: LayoutPlan,
    timeMode: TimeMode,
    scenario: RecoveryScenario
  ) {
    this.layout = layout;
    this.navMesh = new LayoutNavMesh(layout);
    this.timeMode = timeMode;
    this.scenario = scenario;
    this.simMinutes = timeMode === 'peak' ? 8 * 60 + 10 : 10 * 60 + 20;
    this.customers = [];
    this.bikes.clear();
    this.occupiedSeats.clear();
    this.events = [];
    this.pulses = [];
    this.spillAlertSpot = null;
    this.dirtyTableSpot = null;
    this.cupsServed = timeMode === 'peak' ? 24 : 9;
    this.wcTimerSec = 15;

    // Build flat seat registry
    this.seatLookup = [];
    for (const fl of layout.floors) {
      for (const furn of fl.furniture) {
        if (furn.type === 'waiting_bench') continue;
        furn.seatPositions.forEach((sp, idx) => {
          this.seatLookup.push({
            id: `${furn.id}-s${idx}`,
            x: sp.x,
            z: sp.z,
            rot: sp.rot,
            floor: fl.floor,
            zoneId: furn.zoneId,
          });
        });
      }
    }

    this.initStaff();
    this.seedInitialOccupancy();
    this.pushEvent(
      'S1',
      'support',
      'Hệ thống',
      `Khởi chạy mô phỏng ${timeMode === 'peak' ? 'Giờ cao điểm (7h30–9h30)' : 'Giờ thường'} • ${this.staff.length} nhân sự trực ca.`
    );

    if (scenario !== 'normal') {
      this.applyScenario(scenario);
    }
  }

  private initStaff() {
    this.staff = [];
    const wp = this.layout.waypoints;
    const isPeak = this.timeMode === 'peak';

    for (const roleRec of this.layout.staffing) {
      const count = isPeak ? roleRec.peakCount : roleRec.offPeakCount;
      for (let i = 0; i < count; i++) {
        const id = `staff-${roleRec.role}-${i + 1}`;
        let x = wp.managerDesk.x;
        let z = wp.managerDesk.z;
        let floor = 0;
        let subRole = roleRec.role;
        let task = 'Trực vận hành';
        let layer: 'frontstage' | 'backstage' | 'recovery' = 'frontstage';

        if (roleRec.role === 'Bảo vệ') {
          x = wp.guardPost.x + (i === 1 ? -1.4 : 0);
          z = wp.guardPost.z + (i === 1 ? 1.1 : 0);
          subRole = i === 0 ? 'Đón cổng & Thẻ xe' : 'Điều phối làn xe';
          task = 'Quan sát bãi xe & đón khách <= 5s';
        } else if (roleRec.role === 'Thu ngân') {
          x = i === 0 ? wp.posStaff.x : wp.posTabletSpot.x;
          z = i === 0 ? wp.posStaff.z : wp.posTabletSpot.z;
          subRole = i === 0 ? 'POS & VietQR' : 'Tablet dọc hàng';
          task =
            i === 0
              ? 'Tư vấn menu, POS & xác nhận loa TingTing'
              : 'Sẵn sàng chốt đơn di động khi hàng > 5 người';
        } else if (roleRec.role === 'Barista') {
          x = i === 0 ? wp.barHotStaff.x : wp.barColdStaff.x;
          z = i === 0 ? wp.barHotStaff.z : wp.barColdStaff.z;
          subRole =
            count >= 2
              ? i === 0
                ? 'Trạm Espresso Nóng'
                : 'Trạm Trà/Lạnh & Delivery'
              : 'Pha chế tổng hợp';
          task = 'Chiết xuất cà phê & đọc tem đơn tự động';
        } else if (roleRec.role === 'Phục vụ') {
          floor = i === 1 && this.layout.config.floors > 1 ? 1 : 0;
          x = floor === 0 ? wp.storageRefill.x : this.layout.floors[1].width * 0.5;
          z = floor === 0 ? wp.storageRefill.z + 0.5 : 2.5;
          subRole =
            floor === 1 ? 'Runner Tầng trên & WC' : 'Tiếp đá, Rửa ly & Dọn bàn';
          task = 'Châm đá hậu trường & đi tuần dọn ly rỗng';
          layer = 'backstage';
        } else {
          x = wp.managerDesk.x;
          z = wp.managerDesk.z;
          subRole = 'Giám sát & Recovery';
          task = 'Theo dõi Par-level tồn kho & hàng chờ POS';
          layer = 'backstage';
        }

        this.staff.push({
          id,
          role: roleRec.role as SimStaff['role'],
          subRole,
          hex: roleRec.hex,
          x,
          z,
          floor,
          yaw: 0,
          walkPhase: 0,
          path: [],
          taskTimer: 2 + Math.random() * 4,
          currentTask: task,
          layer,
          stageCode: 'S3',
          holdingItem: roleRec.role === 'Thu ngân' && i === 1 ? 'tablet' : 'none',
          activePulse: 0,
        });
      }
    }
  }

  private seedInitialOccupancy() {
    // Pre-seat realistic initial guests so the 3D scene immediately looks active on first frame!
    const targetSeated = Math.min(
      this.seatLookup.length,
      this.timeMode === 'peak'
        ? Math.max(6, Math.floor(this.seatLookup.length * 0.48))
        : Math.max(3, Math.floor(this.seatLookup.length * 0.25))
    );

    const shuffledSeats = [...this.seatLookup].sort(() => Math.random() - 0.5);
    const dineInSlots = this.layout.parkingSlots.filter((s) => s.lane === 'dinein');

    for (let i = 0; i < targetSeated; i++) {
      const seat = shuffledSeats[i];
      if (!seat) break;
      this.occupiedSeats.add(seat.id);
      const persona: CustomerPersona =
        seat.zoneId === 'seating_wfh' ? 'wfh' : 'group';
      const id = `cust-${this.nextCustomerId++}`;

      // Park a motorbike for ~70% of seated guests
      let slotId: string | null = null;
      const freeSlot = dineInSlots.find((sl) => !this.bikes.has(sl.id));
      if (freeSlot && Math.random() < 0.72) {
        slotId = freeSlot.id;
        this.bikes.set(freeSlot.id, {
          slotId: freeSlot.id,
          x: freeSlot.x,
          z: freeSlot.z,
          rot: freeSlot.rot,
          lane: freeSlot.lane,
          colorHex: BIKE_COLORS[i % BIKE_COLORS.length],
          hasSunCover: true,
          ownerId: id,
        });
      }

      this.customers.push({
        id,
        persona,
        state: 'seated',
        x: seat.x,
        z: seat.z,
        floor: seat.floor,
        yaw: seat.rot,
        walkPhase: 0,
        path: [],
        timer: 14 + Math.random() * 28,
        maxTimer: 40,
        slotId,
        seatId: seat.id,
        seatPos: { x: seat.x, z: seat.z, rot: seat.rot, floor: seat.floor },
        carryingDrink: true,
        carryingBag: false,
        pagerBuzzing: false,
        hasUmbrella: false,
        shirtHex: CUSTOMER_COLOR_HEX,
        stageCode: 'S6',
        label: persona === 'wfh' ? 'Khách WFH' : 'Khách nhóm',
        orderStartSimMin: this.simMinutes - 15,
        prepStartSimMin: this.simMinutes - 12,
      });
    }

    // Seed 2 customers actively in the queue / ordering flow right away
    this.spawnCustomer('takeaway', true);
    this.spawnCustomer(this.layout.config.floors > 1 ? 'wfh' : 'group', true);
  }

  setTimeMode(mode: TimeMode) {
    if (this.timeMode === mode) return;
    this.rebuildFromLayout(this.layout, mode, this.scenario);
  }

  applyScenario(scenario: RecoveryScenario) {
    this.scenario = scenario;
    this.spillAlertSpot = null;

    if (scenario === 'normal') {
      this.pushEvent(
        'S1',
        'support',
        'Hệ thống',
        'Trở lại chế độ vận hành tiêu chuẩn theo Service Blueprint.'
      );
      return;
    }

    const info = RECOVERY_INFO[scenario];
    this.pushEvent(
      info.stage.split(' ')[0],
      'recovery',
      info.owner,
      `KÍCH HOẠT RECOVERY (${info.sla}): ${info.title} → ${info.action}`
    );

    const wp = this.layout.waypoints;

    if (scenario === 'rain_parking') {
      // Spawn incoming bikes immediately & send Guard out with umbrella
      this.spawnCustomer('takeaway', false);
      this.spawnCustomer('wfh', false);
      const guard = this.staff.find((s) => s.role === 'Bảo vệ');
      if (guard) {
        guard.holdingItem = 'umbrella';
        guard.layer = 'recovery';
        guard.stageCode = 'S2';
        guard.currentTask = 'Che ô đưa khách từ bãi xe vào mái hiên (S2 Recovery)';
        guard.path = [
          ...this.buildPath(
            { x: guard.x, z: guard.z, floor: 0 },
            { x: wp.doorOutside.x, z: wp.doorOutside.z + 1.2, floor: 0 },
            true
          ),
          ...this.buildPath(
            { x: wp.doorOutside.x, z: wp.doorOutside.z + 1.2, floor: 0 },
            { x: wp.doorOutside.x, z: wp.doorOutside.z, floor: 0 },
            true
          ),
        ];
      }
      this.addPulse(wp.guardPost.x, wp.guardPost.z, 0, '#ea580c', 'Ô che mưa <=5s');
    } else if (scenario === 'morning_queue') {
      // Burst 4 takeaway customers directly into queue to trigger >5 queue recovery
      for (let i = 0; i < 4; i++) {
        this.spawnCustomer('takeaway', true);
      }
      const tabletCashier =
        this.staff.filter((s) => s.role === 'Thu ngân')[1] ||
        this.staff.find((s) => s.role === 'Quản lý ca');
      if (tabletCashier) {
        tabletCashier.holdingItem = 'tablet';
        tabletCashier.layer = 'recovery';
        tabletCashier.stageCode = 'S3';
        tabletCashier.currentTask =
          'Cầm Tablet chốt đơn dọc hàng & mở làn Express Cold Brew!';
        tabletCashier.path = this.buildPath(
          { x: tabletCashier.x, z: tabletCashier.z, floor: tabletCashier.floor },
          { x: wp.posTabletSpot.x, z: wp.posTabletSpot.z, floor: 0 },
          true
        );
      }
      this.addPulse(wp.posCustomer.x, wp.posCustomer.z + 0.8, 0, '#d97706', 'Tablet dọc hàng!');
    } else if (scenario === 'delivery_surge') {
      // Spawn 3 delivery shippers straight to Delivery shelf
      for (let i = 0; i < 3; i++) {
        this.spawnCustomer('shipper', false);
      }
      const baristas = this.staff.filter((s) => s.role === 'Barista');
      baristas.forEach((b, idx) => {
        b.layer = 'recovery';
        b.stageCode = 'S5';
        b.currentTask =
          idx === 0
            ? 'Ưu tiên Espresso tại chỗ giữ ETA <6p'
            : 'Tách luồng đơn Delivery App & Cold Brew!';
      });
      this.addPulse(wp.deliveryShelf.x, wp.deliveryShelf.z, 0, '#16a34a', 'Tách luồng Delivery!');
    } else if (scenario === 'spill_wc') {
      // Pick an occupied table for spill recovery
      const seated = this.customers.find((c) => c.state === 'seated' && c.seatPos);
      const target: SimPoint3D = seated?.seatPos
        ? { x: seated.seatPos.x, z: seated.seatPos.z, floor: seated.seatPos.floor }
        : { x: this.layout.config.width * 0.5, z: this.layout.config.depth * 0.58, floor: 0 };
      this.spillAlertSpot = target;
      const runner = this.staff.find((s) => s.role === 'Phục vụ');
      if (runner) {
        runner.holdingItem = 'cleaning';
        runner.layer = 'recovery';
        runner.stageCode = 'S6';
        runner.currentTask = 'Xử lý sự cố đổ nước tại bàn (SLA <= 2 phút) & kiểm tra WC';
        runner.path = this.buildPath(
          { x: runner.x, z: runner.z, floor: runner.floor },
          target,
          true
        );
      }
      this.addPulse(target.x, target.z, target.floor, '#dc2626', 'Recovery Đổ nước <=2p');
    }
  }

  private spawnCustomer(forcedPersona?: CustomerPersona, startInside = false) {
    if (this.customers.length > (this.timeMode === 'peak' ? 34 : 20)) return;
    const wp = this.layout.waypoints;

    let persona: CustomerPersona = forcedPersona || 'takeaway';
    if (!forcedPersona) {
      const r = Math.random() * 100;
      const taRatio = this.layout.config.takeawayRatio;
      if (r < taRatio) {
        persona = 'takeaway';
      } else if (r < taRatio + (100 - taRatio) * 0.58) {
        persona = 'wfh';
      } else {
        persona = 'group';
      }
    }

    const id = `cust-${this.nextCustomerId++}`;
    const shirtHex = CUSTOMER_COLOR_HEX;
    const labelMap: Record<CustomerPersona, string> = {
      takeaway: 'Khách Take-away',
      wfh: 'Khách WFH',
      group: 'Khách nhóm',
      shipper: 'Tài xế Delivery',
    };

    if (startInside) {
      const qIdx = this.customers.filter((c) => c.state === 'queuing').length;
      const startX = wp.doorInside.x + (Math.random() - 0.5) * 0.35;
      const startZ = wp.doorInside.z - 0.25;
      const qGoal = {
        x: wp.posCustomer.x,
        z: Math.min(this.layout.config.depth - 1.4, wp.posCustomer.z + 0.65 * qIdx),
        floor: 0,
      };
      this.customers.push({
        id,
        persona,
        state: 'entering',
        x: startX,
        z: startZ,
        floor: 0,
        yaw: Math.PI,
        walkPhase: 0,
        path: this.buildPath({ x: startX, z: startZ, floor: 0 }, qGoal, false),
        timer: 0,
        maxTimer: 0,
        slotId: null,
        seatId: null,
        seatPos: null,
        carryingDrink: false,
        carryingBag: false,
        pagerBuzzing: false,
        hasUmbrella: false,
        shirtHex,
        stageCode: 'S3',
        label: labelMap[persona],
        orderStartSimMin: this.simMinutes,
        prepStartSimMin: 0,
      });
      return;
    }

    // Spawn arriving via motorbike from street into appropriate Parking Lane!
    const preferredLane =
      persona === 'takeaway' || persona === 'shipper' ? 'takeaway' : 'dinein';
    const freeSlot =
      this.layout.parkingSlots.find(
        (s) => s.lane === preferredLane && !this.bikes.has(s.id)
      ) || this.layout.parkingSlots.find((s) => !this.bikes.has(s.id));

    if (!freeSlot) {
      // Parking overflow -> Partner lot 40m away (S2 Backstage / Recovery)
      this.pushEvent(
        'S2',
        'backstage',
        'Bảo vệ',
        'Bãi chính đầy: điều phối khách sang bãi đối tác miễn phí cách 40m.'
      );
      const startPt = { x: wp.partnerParking.x, z: wp.partnerParking.z, floor: 0 };
      this.customers.push({
        id,
        persona,
        state: 'entering',
        x: startPt.x,
        z: startPt.z,
        floor: 0,
        yaw: 0,
        walkPhase: 0,
        path: this.buildPath(
          startPt,
          { x: wp.doorInside.x, z: wp.doorInside.z, floor: 0 },
          false
        ),
        timer: 0,
        maxTimer: 0,
        slotId: null,
        seatId: null,
        seatPos: null,
        carryingDrink: false,
        carryingBag: false,
        pagerBuzzing: false,
        hasUmbrella: this.scenario === 'rain_parking',
        shirtHex,
        stageCode: 'S2',
        label: labelMap[persona],
        orderStartSimMin: this.simMinutes,
        prepStartSimMin: 0,
      });
      return;
    }

    // Reserve bike slot & drive in
    this.bikes.set(freeSlot.id, {
      slotId: freeSlot.id,
      x: freeSlot.x,
      z: freeSlot.z,
      rot: freeSlot.rot,
      lane: freeSlot.lane,
      colorHex: BIKE_COLORS[this.nextCustomerId % BIKE_COLORS.length],
      hasSunCover: persona !== 'shipper',
      ownerId: id,
    });

    // Dispatch Bảo vệ to greet <= 5s via collision-free path
    const guard = this.staff.find((s) => s.role === 'Bảo vệ');
    if (guard && guard.path.length === 0) {
      guard.layer = this.scenario === 'rain_parking' ? 'recovery' : 'frontstage';
      guard.stageCode = 'S2';
      guard.holdingItem = this.scenario === 'rain_parking' ? 'umbrella' : 'none';
      guard.currentTask =
        this.scenario === 'rain_parking'
          ? 'Che ô đón khách từ xe vào cửa kính (<=5s)'
          : `Đón ${labelMap[persona]}, phát thẻ & xếp làn ${freeSlot.lane === 'takeaway' ? 'Take-away' : 'Dine-in'}`;
      const greetPt = { x: freeSlot.x, z: freeSlot.z - 0.55, floor: 0 };
      guard.path = [
        ...this.buildPath({ x: guard.x, z: guard.z, floor: 0 }, greetPt, true),
        ...this.buildPath(greetPt, { x: wp.guardPost.x, z: wp.guardPost.z, floor: 0 }, true),
      ];
    }

    this.pushEvent(
      'S2',
      'frontstage',
      'Bảo vệ',
      `Đón ${labelMap[persona]} vào làn ${freeSlot.lane === 'takeaway' ? 'Take-away ngoài' : 'Dine-in trong'} & trao thẻ xe (4s).`
    );

    const slotPt = { x: freeSlot.x, z: freeSlot.z, floor: 0 };
    this.customers.push({
      id,
      persona,
      state: 'arriving_bike',
      x: freeSlot.x,
      z: freeSlot.z,
      floor: 0,
      yaw: Math.PI,
      walkPhase: 0,
      path: this.buildPath(
        slotPt,
        { x: wp.doorInside.x, z: wp.doorInside.z, floor: 0 },
        false
      ),
      timer: 1.4, // dismount & take ticket
      maxTimer: 1.4,
      slotId: freeSlot.id,
      seatId: null,
      seatPos: null,
      carryingDrink: false,
      carryingBag: false,
      pagerBuzzing: false,
      hasUmbrella: this.scenario === 'rain_parking',
      shirtHex,
      stageCode: 'S2',
      label: labelMap[persona],
      orderStartSimMin: this.simMinutes,
      prepStartSimMin: 0,
    });
  }

  /**
   * Computes a collision-free multi-floor path using 2D A* on each floor's obstacle grid.
   * Guarantees actors NEVER walk through tables, chairs, counters, walls, or WC partitions!
   */
  private buildPath(
    from: SimPoint3D,
    to: SimPoint3D,
    forStaff = false,
    snapExactEnd = false
  ): SimPoint3D[] {
    if (from.floor === to.floor) {
      return this.navMesh
        .findFloorPath(from.floor, from, to, forStaff, snapExactEnd)
        .map((p) => ({ x: p.x, z: p.z, floor: from.floor }));
    }
    const wp = this.layout.waypoints;
    if (from.floor === 0 && to.floor > 0) {
      const leg1 = this.navMesh
        .findFloorPath(0, from, wp.stairsBottom, forStaff, false)
        .map((p) => ({ x: p.x, z: p.z, floor: 0 }));
      const leg2 = this.navMesh
        .findFloorPath(to.floor, wp.stairsTop, to, forStaff, snapExactEnd)
        .map((p) => ({ x: p.x, z: p.z, floor: to.floor }));
      return [
        ...leg1,
        { x: wp.stairsTop.x, z: wp.stairsTop.z, floor: to.floor },
        ...leg2,
      ];
    }
    if (from.floor > 0 && to.floor === 0) {
      const leg1 = this.navMesh
        .findFloorPath(from.floor, from, wp.stairsTop, forStaff, false)
        .map((p) => ({ x: p.x, z: p.z, floor: from.floor }));
      const leg2 = this.navMesh
        .findFloorPath(0, wp.stairsBottom, to, forStaff, snapExactEnd)
        .map((p) => ({ x: p.x, z: p.z, floor: 0 }));
      return [
        ...leg1,
        { x: wp.stairsBottom.x, z: wp.stairsBottom.z, floor: 0 },
        ...leg2,
      ];
    }
    // Between upper floors
    const leg1 = this.navMesh
      .findFloorPath(from.floor, from, wp.stairsTop, forStaff, false)
      .map((p) => ({ x: p.x, z: p.z, floor: from.floor }));
    const leg2 = this.navMesh
      .findFloorPath(to.floor, wp.stairsTop, to, forStaff, snapExactEnd)
      .map((p) => ({ x: p.x, z: p.z, floor: to.floor }));
    return [
      ...leg1,
      { x: wp.stairsTop.x, z: wp.stairsTop.z, floor: to.floor },
      ...leg2,
    ];
  }

  private claimSeat(persona: CustomerPersona) {
    const preferUpper = persona === 'wfh' && this.layout.config.floors > 1;
    const candidates = this.seatLookup.filter((s) => !this.occupiedSeats.has(s.id));
    if (candidates.length === 0) return null;

    let chosen = candidates.find((s) =>
      preferUpper ? s.zoneId === 'seating_wfh' : s.floor === 0
    );
    if (!chosen) chosen = candidates[Math.floor(Math.random() * candidates.length)];
    this.occupiedSeats.add(chosen.id);
    return chosen;
  }

  private addPulse(
    x: number,
    z: number,
    floor: number,
    color: string,
    label: string
  ) {
    this.pulses.push({
      id: this.nextPulseId++,
      x,
      z,
      floor,
      color,
      label,
      age: 0,
      maxAge: 2.6,
    });
    if (this.pulses.length > 10) this.pulses.shift();
  }

  private pushEvent(
    stage: string,
    layer: SimEventLog['layer'],
    actor: string,
    message: string
  ) {
    this.events.unshift({
      id: this.nextEventId++,
      timeStr: this.formatSimTime(),
      stage,
      layer,
      actor,
      message,
    });
    if (this.events.length > 28) this.events.pop();
  }

  private formatSimTime(): string {
    const total = Math.floor(this.simMinutes) % (24 * 60);
    const hh = String(Math.floor(total / 60)).padStart(2, '0');
    const mm = String(total % 60).padStart(2, '0');
    return `${hh}:${mm}`;
  }

  step(dtRaw: number) {
    const dt = Math.min(dtRaw, 0.1);
    // 1 real second = 0.25 simulated minute (so 4s = 1 sim minute)
    this.simMinutes += dt * 0.25;

    // Age pulse effects
    for (let i = this.pulses.length - 1; i >= 0; i--) {
      this.pulses[i].age += dt;
      if (this.pulses[i].age >= this.pulses[i].maxAge) {
        this.pulses.splice(i, 1);
      }
    }

    // Spawn customers dynamically
    this.spawnCooldown -= dt;
    if (this.spawnCooldown <= 0) {
      this.spawnCustomer();
      const baseInterval = this.timeMode === 'peak' ? 4.2 : 8.5;
      this.spawnCooldown = baseInterval * (0.7 + Math.random() * 0.6);
    }

    // Spawn Delivery shippers according to deliveryLoad & scenario
    this.shipperCooldown -= dt;
    if (this.shipperCooldown <= 0) {
      this.spawnCustomer('shipper');
      const loadFactor =
        this.scenario === 'delivery_surge'
          ? 4.0
          : this.layout.config.deliveryLoad === 'high'
            ? 8.5
            : this.layout.config.deliveryLoad === 'medium'
              ? 14.0
              : 25.0;
      this.shipperCooldown = loadFactor * (0.75 + Math.random() * 0.5);
    }

    // Periodic WC hygiene checklist cycle
    this.wcTimerSec -= dt;
    if (this.wcTimerSec <= 0) {
      this.wcTimerSec = 28;
      const runner = this.staff.find((s) => s.role === 'Phục vụ');
      if (runner && runner.path.length === 0) {
        const wp = this.layout.waypoints;
        runner.layer = 'backstage';
        runner.stageCode = 'S6';
        runner.holdingItem = 'cleaning';
        runner.currentTask = 'Kiểm tra vệ sinh WC, bổ sung giấy/xà phòng (45p)';
        runner.path = this.buildPath(
          { x: runner.x, z: runner.z, floor: runner.floor },
          { x: wp.wcGroundDoor.x, z: wp.wcGroundDoor.z, floor: 0 },
          true
        );
        this.pushEvent(
          'S6',
          'backstage',
          'Phục vụ',
          'Thực hiện checklist vệ sinh WC định kỳ & châm xà phòng.'
        );
      }
    }

    this.updateCustomers(dt);
    this.updateStaff(dt);
  }

  private moveAlongPath(
    agent: {
      x: number;
      z: number;
      floor: number;
      yaw: number;
      walkPhase: number;
      path: SimPoint3D[];
    },
    speed: number,
    dt: number
  ): boolean {
    if (agent.path.length === 0) return true;
    const target = agent.path[0];
    // Handle floor jump at stair landing cleanly
    if (target.floor !== agent.floor) {
      const dx = target.x - agent.x;
      const dz = target.z - agent.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.25) {
        agent.floor = target.floor;
        agent.x = target.x;
        agent.z = target.z;
        agent.path.shift();
        return agent.path.length === 0;
      }
      agent.floor = target.floor;
    }
    const dx = target.x - agent.x;
    const dz = target.z - agent.z;
    const dist = Math.hypot(dx, dz);
    if (dist <= speed * dt + 0.04) {
      agent.x = target.x;
      agent.z = target.z;
      agent.path.shift();
      return agent.path.length === 0;
    }
    agent.x += (dx / dist) * speed * dt;
    agent.z += (dz / dist) * speed * dt;
    agent.yaw = Math.atan2(dx, dz);
    agent.walkPhase += dt * speed * 5.2;
    return false;
  }

  private updateCustomers(dt: number) {
    const wp = this.layout.waypoints;
    const queuingList = this.customers.filter(
      (c) => c.state === 'queuing' || c.state === 'ordering'
    );
    const hasOrdering = this.customers.some((c) => c.state === 'ordering');
    const baristas = this.staff.filter((s) => s.role === 'Barista');
    const cashierCount = this.staff.filter((s) => s.role === 'Thu ngân').length;

    for (let i = this.customers.length - 1; i >= 0; i--) {
      const c = this.customers[i];

      if (c.state === 'arriving_bike') {
        c.timer -= dt;
        if (c.timer <= 0) {
          c.state = 'entering';
        }
        continue;
      }

      if (c.state === 'entering') {
        const arrived = this.moveAlongPath(c, 1.45, dt);
        if (arrived) {
          c.hasUmbrella = false;
          if (c.persona === 'shipper') {
            // Shippers go straight to dedicated Delivery shelf (no POS congestion!)
            c.state = 'waiting_drink';
            c.stageCode = 'S5';
            c.timer = 2.6;
            c.path = this.buildPath(
              { x: c.x, z: c.z, floor: c.floor },
              { x: wp.deliveryShelf.x, z: wp.deliveryShelf.z, floor: 0 },
              false
            );
            this.pushEvent(
              'S5',
              'frontstage',
              'Hệ thống',
              'Tài xế Delivery đến Kệ tách biệt nhận đơn App — không chắn hàng chờ POS.'
            );
          } else {
            c.state = 'queuing';
            c.stageCode = 'S3';
            c.orderStartSimMin = this.simMinutes;
            const qPos = queuingList.length;
            c.path = this.buildPath(
              { x: c.x, z: c.z, floor: c.floor },
              {
                x: wp.posCustomer.x,
                z: Math.min(
                  this.layout.config.depth - 1.35,
                  wp.posCustomer.z + qPos * 0.62
                ),
                floor: 0,
              },
              false
            );
          }
        }
        continue;
      }

      if (c.state === 'queuing') {
        this.moveAlongPath(c, 1.25, dt);
        const qIndex = queuingList.indexOf(c);
        const targetZ = Math.min(
          this.layout.config.depth - 1.35,
          wp.posCustomer.z + Math.max(0, qIndex) * 0.62
        );
        if (Math.abs(c.z - targetZ) > 0.25 && c.path.length === 0) {
          c.path = this.buildPath(
            { x: c.x, z: c.z, floor: c.floor },
            { x: wp.posCustomer.x, z: targetZ, floor: 0 },
            false
          );
        }
        // Advance first in queue to POS ordering
        if (!hasOrdering && qIndex === 0 && c.path.length === 0) {
          c.state = 'ordering';
          c.stageCode = 'S4';
          c.timer =
            cashierCount >= 2 || this.scenario === 'morning_queue' ? 2.1 : 3.2;
          c.maxTimer = c.timer;
          c.yaw = Math.PI; // face counter
          const cashier = this.staff.find((s) => s.role === 'Thu ngân');
          if (cashier) {
            cashier.layer = 'frontstage';
            cashier.stageCode = 'S4';
            cashier.currentTask = `Nhận đơn ${c.label} • VietQR động & loa TingTing`;
            cashier.activePulse = 1.0;
          }
        }
        continue;
      }

      if (c.state === 'ordering') {
        c.timer -= dt;
        if (c.timer <= 0) {
          // Payment complete -> VietQR TingTing + Pager handed out + auto-print cup label at Bar!
          const orderSec = Math.round(
            Math.max(35, Math.min(130, (this.simMinutes - c.orderStartSimMin) * 60))
          );
          this.orderSecSamples.push(orderSec);
          if (this.orderSecSamples.length > 12) this.orderSecSamples.shift();

          this.addPulse(
            wp.posCustomer.x,
            wp.posCustomer.z - 0.55,
            0,
            '#2563eb',
            'TingTing VietQR!'
          );
          this.pushEvent(
            'S4',
            'frontstage',
            'Thu ngân',
            `Xác nhận VietQR loa TingTing, trao thẻ rung & in tem tự động xuống Bar (${orderSec}s).`
          );

          // Trigger Barista prep
          const chosenBarista =
            baristas.length >= 2 && c.persona === 'takeaway'
              ? baristas[1]
              : baristas[0];
          if (chosenBarista) {
            chosenBarista.layer = 'backstage';
            chosenBarista.stageCode = 'S5';
            chosenBarista.currentTask =
              chosenBarista.subRole.includes('Nóng')
                ? 'Chiết xuất Espresso & dán tem ly theo SOP'
                : 'Pha cốt trà lạnh / Cold Brew Express';
            chosenBarista.activePulse = 1.2;
          }

          c.state = 'waiting_drink';
          c.stageCode = 'S5';
          c.prepStartSimMin = this.simMinutes;
          const prepTime =
            this.timeMode === 'peak'
              ? baristas.length >= 2
                ? 4.4
                : 7.0
              : 3.4;
          c.timer = prepTime * (0.85 + Math.random() * 0.3);
          c.maxTimer = c.timer;
          // Take-away moves to Waiting bench; Dine-in waits near Pick-up (via A*!)
          const waitTarget =
            c.persona === 'takeaway'
              ? {
                  x: wp.waitingSpot.x + (Math.random() - 0.5) * 0.3,
                  z: wp.waitingSpot.z + (Math.random() - 0.5) * 0.5,
                  floor: 0,
                }
              : {
                  x: wp.pickupCustomer.x + (Math.random() - 0.5) * 0.5,
                  z: wp.pickupCustomer.z + 0.55,
                  floor: 0,
                };
          c.path = this.buildPath(
            { x: c.x, z: c.z, floor: c.floor },
            waitTarget,
            false
          );
        }
        continue;
      }

      if (c.state === 'waiting_drink') {
        this.moveAlongPath(c, 1.3, dt);
        c.timer -= dt;
        if (c.timer <= 0) {
          c.pagerBuzzing = c.persona !== 'shipper';
          c.state = 'picking_up';
          c.stageCode = 'S5';
          const target =
            c.persona === 'shipper'
              ? { x: wp.deliveryShelf.x, z: wp.deliveryShelf.z, floor: 0 }
              : { x: wp.pickupCustomer.x, z: wp.pickupCustomer.z, floor: 0 };
          c.path = this.buildPath(
            { x: c.x, z: c.z, floor: c.floor },
            target,
            false
          );
          c.timer = 1.0;
          if (c.persona !== 'shipper') {
            this.addPulse(
              wp.pickupCustomer.x,
              wp.pickupCustomer.z - 0.55,
              0,
              '#16a34a',
              'Thẻ rung gọi món!'
            );
          }
        }
        continue;
      }

      if (c.state === 'picking_up') {
        const arrived = this.moveAlongPath(c, 1.35, dt);
        if (arrived) {
          c.timer -= dt;
          if (c.timer <= 0) {
            c.pagerBuzzing = false;
            this.cupsServed++;
            if (c.persona !== 'shipper') {
              const prepMin = Math.max(
                2.5,
                Math.min(
                  11,
                  (this.simMinutes - c.prepStartSimMin) * 2.2
                )
              );
              this.prepMinSamples.push(prepMin);
              if (this.prepMinSamples.length > 12) this.prepMinSamples.shift();
              this.pushEvent(
                'S5',
                'frontstage',
                'Barista',
                `Thu lại thẻ rung, trao ${c.persona === 'takeaway' ? 'túi mang đi chống đổ' : 'khay đồ uống'} cho ${c.label}.`
              );
            }

            if (c.persona === 'shipper') {
              c.carryingBag = true;
              c.state = 'leaving';
              c.stageCode = 'S7';
              c.path = this.buildPath(
                { x: c.x, z: c.z, floor: c.floor },
                { x: wp.doorOutside.x, z: wp.doorOutside.z, floor: 0 },
                false
              );
            } else {
              c.carryingBag = c.persona === 'takeaway';
              c.carryingDrink = c.persona !== 'takeaway';
              c.state = 'condiment';
              c.path = this.buildPath(
                { x: c.x, z: c.z, floor: c.floor },
                { x: wp.condimentSpot.x, z: wp.condimentSpot.z, floor: 0 },
                false
              );
              c.timer = 1.1;
            }
          }
        }
        continue;
      }

      if (c.state === 'condiment') {
        const arrived = this.moveAlongPath(c, 1.35, dt);
        if (arrived) {
          c.timer -= dt;
          if (c.timer <= 0) {
            if (c.persona === 'takeaway') {
              // Skip S6 Stay -> exit directly to S7 via collision-free path!
              c.state = 'leaving';
              c.stageCode = 'S7';
              c.path = this.buildPath(
                { x: c.x, z: c.z, floor: c.floor },
                { x: wp.doorOutside.x, z: wp.doorOutside.z, floor: 0 },
                false
              );
            } else {
              const seat = this.claimSeat(c.persona);
              if (seat) {
                c.seatId = seat.id;
                c.seatPos = {
                  x: seat.x,
                  z: seat.z,
                  rot: seat.rot,
                  floor: seat.floor,
                };
                c.state = 'going_to_seat';
                c.stageCode = 'S4';
                c.path = this.buildPath(
                  { x: c.x, z: c.z, floor: c.floor },
                  { x: seat.x, z: seat.z, floor: seat.floor },
                  false,
                  true
                );
              } else {
                // Full seats -> switch to takeaway exit
                c.state = 'leaving';
                c.stageCode = 'S7';
                c.path = this.buildPath(
                  { x: c.x, z: c.z, floor: c.floor },
                  { x: wp.doorOutside.x, z: wp.doorOutside.z, floor: 0 },
                  false
                );
              }
            }
          }
        }
        continue;
      }

      if (c.state === 'going_to_seat') {
        const arrived = this.moveAlongPath(c, 1.35, dt);
        if (arrived && c.seatPos) {
          c.state = 'seated';
          c.stageCode = 'S6';
          c.yaw = c.seatPos.rot;
          c.timer =
            c.persona === 'wfh'
              ? 24 + Math.random() * 20
              : 15 + Math.random() * 14;
          c.maxTimer = c.timer;
          this.pushEvent(
            'S6',
            'customer',
            c.label,
            c.persona === 'wfh'
              ? `Ngồi Tầng ${c.floor}, cắm sạc laptop & kết nối Wi-Fi Mesh ổn định.`
              : `Thưởng thức đồ uống tại bàn Tầng ${c.floor}.`
          );
        }
        continue;
      }

      if (c.state === 'seated') {
        c.timer -= dt;
        // Small chance to visit WC mid-stay
        if (c.timer < c.maxTimer * 0.5 && c.timer > 8 && Math.random() < dt * 0.02) {
          c.state = 'visiting_wc';
          c.path = this.buildPath(
            { x: c.x, z: c.z, floor: c.floor },
            { x: wp.wcGroundDoor.x, z: wp.wcGroundDoor.z, floor: 0 }
          );
          c.timer = 2.0;
          continue;
        }
        if (c.timer <= 0) {
          if (c.seatId) this.occupiedSeats.delete(c.seatId);
          if (c.seatPos) {
            this.dirtyTableSpot = {
              x: c.seatPos.x,
              z: c.seatPos.z,
              floor: c.seatPos.floor,
            };
          }
          c.carryingDrink = false;
          c.state = 'leaving';
          c.stageCode = 'S7';
          c.path = this.buildPath(
            { x: c.x, z: c.z, floor: c.floor },
            { x: wp.doorOutside.x, z: wp.doorOutside.z, floor: 0 }
          );
          this.pushEvent(
            'S7',
            'frontstage',
            'Thu ngân',
            `Chào cảm ơn ${c.label} rời quán • Zalo OA tự động cộng điểm tích lũy.`
          );
        }
        continue;
      }

      if (c.state === 'visiting_wc') {
        const arrived = this.moveAlongPath(c, 1.3, dt);
        if (arrived) {
          c.timer -= dt;
          if (c.timer <= 0 && c.seatPos) {
            c.state = 'going_to_seat';
            c.path = this.buildPath(
              { x: c.x, z: c.z, floor: c.floor },
              {
                x: c.seatPos.x,
                z: c.seatPos.z,
                floor: c.seatPos.floor,
              },
              false,
              true
            );
          }
        }
        continue;
      }

      if (c.state === 'leaving') {
        const arrived = this.moveAlongPath(c, 1.45, dt);
        if (arrived) {
          if (c.slotId && this.bikes.has(c.slotId)) {
            const bike = this.bikes.get(c.slotId)!;
            c.state = 'leaving_bike';
            c.hasUmbrella = this.scenario === 'rain_parking';
            c.path = this.buildPath(
              { x: c.x, z: c.z, floor: 0 },
              { x: bike.x, z: bike.z, floor: 0 },
              false,
              true
            );
            c.timer = 1.2;
          } else {
            this.customers.splice(i, 1);
          }
        }
        continue;
      }

      if (c.state === 'leaving_bike') {
        const arrived = this.moveAlongPath(c, 1.4, dt);
        if (arrived) {
          c.timer -= dt;
          if (c.timer <= 0) {
            if (c.slotId) {
              this.bikes.delete(c.slotId);
              this.pushEvent(
                'S7',
                'frontstage',
                'Bảo vệ',
                `Thu thẻ giữ xe, quay đầu xe sẵn hướng đường ra cho ${c.label}.`
              );
            }
            this.customers.splice(i, 1);
          }
        }
      }
    }
  }

  private updateStaff(dt: number) {
    const wp = this.layout.waypoints;
    const queueCount = this.customers.filter(
      (c) => c.state === 'queuing' || c.state === 'ordering'
    ).length;

    for (const s of this.staff) {
      if (s.activePulse > 0) s.activePulse = Math.max(0, s.activePulse - dt);

      const idle = this.moveAlongPath(s, 1.55, dt);
      if (!idle) continue;

      s.taskTimer -= dt;
      if (s.taskTimer > 0) continue;

      if (s.role === 'Phục vụ') {
        // Priority 1: Clean spill recovery
        if (this.spillAlertSpot) {
          this.spillAlertSpot = null;
          s.holdingItem = 'none';
          s.layer = 'frontstage';
          s.currentTask = 'Đã lau khô bàn & đổi ly bù miễn phí (<2p)!';
          s.path = this.buildPath(
            { x: s.x, z: s.z, floor: s.floor },
            { x: wp.dishSink.x, z: wp.dishSink.z, floor: 0 },
            true
          );
          s.taskTimer = 3.0;
          continue;
        }
        // Priority 2: Clear recently vacated table -> bring to 3-compartment dish sink
        if (this.dirtyTableSpot) {
          const spot = this.dirtyTableSpot;
          this.dirtyTableSpot = null;
          s.holdingItem = 'tray';
          s.layer = 'backstage';
          s.stageCode = 'S7';
          s.currentTask = `Dọn ly & lau cồn bàn trống Tầng ${spot.floor} (<2p) → Rửa ly 3 ngăn`;
          s.path = [
            ...this.buildPath({ x: s.x, z: s.z, floor: s.floor }, spot, true),
            ...this.buildPath(spot, { x: wp.dishSink.x, z: wp.dishSink.z, floor: 0 }, true),
          ];
          this.pushEvent(
            'S7',
            'backstage',
            'Phục vụ',
            `Thu dọn khay bẩn Tầng ${spot.floor}, lau cồn mặt bàn & mang về bồn rửa 3 ngăn.`
          );
          s.taskTimer = 4.0;
          continue;
        }
        // Priority 3: Refill ice & cups backstage from Storage -> Bar -> Condiment (ALL collision-free!)
        s.holdingItem = 'tray';
        s.layer = 'backstage';
        s.stageCode = 'S5';
        s.currentTask = 'Châm đá viên tinh khiết & bổ sung ly/nắp từ Kho ra Bar';
        const pStorage = { x: wp.storageRefill.x, z: wp.storageRefill.z, floor: 0 };
        const pBar = { x: wp.barColdStaff.x, z: wp.barColdStaff.z - 0.15, floor: 0 };
        const pCond = { x: wp.condimentSpot.x, z: wp.condimentSpot.z, floor: 0 };
        s.path = [
          ...this.buildPath({ x: s.x, z: s.z, floor: s.floor }, pStorage, true),
          ...this.buildPath(pStorage, pBar, true),
          ...this.buildPath(pBar, pCond, true),
        ];
        s.taskTimer = 6.5;
      } else if (s.role === 'Quản lý ca') {
        s.taskTimer = 5.5;
        if (queueCount >= 4 || this.scenario === 'morning_queue') {
          s.layer = 'recovery';
          s.stageCode = 'S3';
          s.currentTask = 'Điều phối Tablet dọc hàng & giảm áp lực hàng chờ POS';
          s.path = this.buildPath(
            { x: s.x, z: s.z, floor: s.floor },
            { x: wp.posTabletSpot.x, z: wp.posTabletSpot.z + 0.3, floor: 0 },
            true
          );
        } else if (Math.random() < 0.5) {
          s.layer = 'backstage';
          s.stageCode = 'S5';
          s.currentTask = 'Kiểm tra Par-level đá/sữa & nhãn hạn dùng (Date sticker)';
          s.path = this.buildPath(
            { x: s.x, z: s.z, floor: s.floor },
            { x: wp.storageRefill.x + 0.4, z: wp.storageRefill.z, floor: 0 },
            true
          );
        } else {
          s.layer = 'frontstage';
          s.stageCode = 'S6';
          s.currentTask = 'Kiểm tra nhiệt độ điều hòa, Wi-Fi & chất lượng đồ uống';
          s.path = this.buildPath(
            { x: s.x, z: s.z, floor: s.floor },
            {
              x: wp.posCustomer.x,
              z: Math.min(this.layout.config.depth - 2.0, wp.posCustomer.z + 2.2),
              floor: 0,
            },
            true
          );
        }
      } else if (s.role === 'Barista') {
        s.taskTimer = 3.2;
        const homeX = s.subRole.includes('Nóng')
          ? wp.barHotStaff.x
          : wp.barColdStaff.x;
        const homeZ = s.subRole.includes('Nóng')
          ? wp.barHotStaff.z
          : wp.barColdStaff.z;
        // Step smoothly behind open bar aisle between station & pickup handoff
        const nextX =
          Math.abs(s.x - homeX) < 0.2 ? wp.pickupCustomer.x : homeX;
        s.path = this.buildPath(
          { x: s.x, z: s.z, floor: 0 },
          { x: nextX, z: homeZ, floor: 0 },
          true
        );
      } else if (s.role === 'Thu ngân' && s.subRole.includes('Tablet')) {
        s.taskTimer = 4.0;
        if (queueCount >= 3 || this.scenario === 'morning_queue') {
          s.holdingItem = 'tablet';
          s.layer = 'frontstage';
          s.stageCode = 'S3';
          s.currentTask = 'Cầm Tablet chốt đơn dọc hàng chờ giờ cao điểm';
          s.path = this.buildPath(
            { x: s.x, z: s.z, floor: s.floor },
            {
              x: wp.posTabletSpot.x,
              z: wp.posTabletSpot.z + (Math.random() - 0.5) * 0.7,
              floor: 0,
            },
            true
          );
        } else {
          s.path = this.buildPath(
            { x: s.x, z: s.z, floor: s.floor },
            { x: wp.posStaff.x - 0.35, z: wp.posStaff.z, floor: 0 },
            true
          );
        }
      } else {
        s.taskTimer = 4.0;
      }
    }
  }

  getSnapshot(): SimSnapshot {
    const queueLength = this.customers.filter(
      (c) => c.state === 'queuing' || c.state === 'ordering'
    ).length;
    const barOrdersPending = this.customers.filter(
      (c) => c.state === 'waiting_drink' || c.state === 'picking_up'
    ).length;
    const takeawayCount = this.customers.filter(
      (c) => c.persona === 'takeaway'
    ).length;
    const shipperCount = this.customers.filter(
      (c) => c.persona === 'shipper'
    ).length;
    const dineinCount = this.customers.length - takeawayCount - shipperCount;

    const avgOrderSec = Math.round(
      this.orderSecSamples.reduce((a, b) => a + b, 0) /
        Math.max(1, this.orderSecSamples.length)
    );
    const avgPrepMin =
      Math.round(
        (this.prepMinSamples.reduce((a, b) => a + b, 0) /
          Math.max(1, this.prepMinSamples.length)) *
          10
      ) / 10;

    return {
      simMinutes: this.simMinutes,
      timeStr: this.formatSimTime(),
      timeMode: this.timeMode,
      scenario: this.scenario,
      activeCustomers: this.customers.length,
      takeawayCount,
      dineinCount,
      shipperCount,
      queueLength,
      barOrdersPending,
      occupiedSeats: this.occupiedSeats.size,
      totalSeats: this.seatLookup.length,
      parkedBikes: this.bikes.size,
      totalBikeSlots: this.layout.parkingSlots.length,
      cupsServed: this.cupsServed,
      avgOrderSec,
      avgPrepMin,
      wcCleanCountdownMin: Math.max(1, Math.round(this.wcTimerSec * 1.5)),
      activeRecovery:
        this.scenario === 'normal' ? null : RECOVERY_INFO[this.scenario],
      events: this.events.slice(0, 14),
    };
  }
}
