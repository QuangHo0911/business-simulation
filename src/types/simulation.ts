export type FloorShape = 'corner_chamfer' | 'rectangle' | 'l_shape';
export type EntrancePos = 'right' | 'center' | 'left';
export type OptimizationStrategy = 'balanced' | 'takeaway_rush' | 'wfh_focus';
export type DeliveryLoad = 'low' | 'medium' | 'high';
export type TimeMode = 'offpeak' | 'peak';
export type RecoveryScenario =
  | 'normal'
  | 'rain_parking'
  | 'morning_queue'
  | 'delivery_surge'
  | 'spill_wc';

export interface SpaceConfig {
  presetId: 'sample_2f' | 'shophouse_1f' | 'corner_3f' | 'custom';
  width: number; // meters (frontage width)
  depth: number; // meters (building depth)
  floors: 1 | 2 | 3;
  shape: FloorShape;
  parkingDepth: number; // meters in front of building
  entrancePos: EntrancePos;
  strategy: OptimizationStrategy;
  takeawayRatio: number; // percentage 15 - 75
  deliveryLoad: DeliveryLoad;
  useSampleUnderlay: boolean;
  customFloorplanUrl: string | null;
}

export type ZoneId =
  | 'parking'
  | 'entrance'
  | 'queue'
  | 'pos'
  | 'bar'
  | 'pickup'
  | 'condiment'
  | 'storage'
  | 'seating_casual'
  | 'seating_wfh'
  | 'seating_group'
  | 'stairs'
  | 'wc';

export type VisibilityLayer = 'frontstage' | 'backstage' | 'transition';

export interface ZoneRect {
  id: ZoneId;
  uniqueKey: string;
  floor: number; // 0 = GF, 1 = F1, 2 = F2
  name: string;
  shortName: string;
  x: number;
  z: number;
  w: number;
  d: number;
  area: number;
  layer: VisibilityLayer;
  stages: string[]; // e.g. ["S3", "S4"]
  accentHex: string;
  outsideInReason: string;
  metricsLabel: string;
}

export interface FurnitureItem {
  id: string;
  floor: number;
  type:
    | 'table_2'
    | 'table_4'
    | 'table_6'
    | 'wfh_desk'
    | 'lounge_set'
    | 'bar_stool_row'
    | 'waiting_bench';
  x: number; // center x
  z: number; // center z
  w: number;
  d: number;
  rotation: number;
  seats: number;
  hasPower: boolean;
  zoneId: ZoneId;
  seatPositions: { x: number; z: number; rot: number }[];
}

export interface ParkingSlot {
  id: string;
  x: number;
  z: number;
  rot: number;
  lane: 'takeaway' | 'dinein';
}

export interface FlowPolyline {
  id: string;
  floor: number;
  type: 'takeaway' | 'dinein' | 'delivery' | 'backstage' | 'exit';
  color: string;
  points: { x: number; z: number }[];
}

export interface StaffRoleRecommendation {
  role: string;
  label: string;
  hex: string;
  offPeakCount: number;
  peakCount: number;
  zones: string;
  rationale: string;
  slaTarget: string;
}

export interface FloorLayout {
  floor: number;
  label: string;
  width: number;
  depth: number;
  area: number;
  zones: ZoneRect[];
  furniture: FurnitureItem[];
  flowPaths: FlowPolyline[];
  wifiNodes: { x: number; z: number }[];
  hasVoidCorner: boolean;
}

export interface OutsideInPrinciple {
  id: string;
  stageCode: string;
  customerFeeling: string;
  designDecision: string;
  measurableImpact: string;
}

export interface LayoutPlan {
  config: SpaceConfig;
  totalIndoorArea: number;
  parkingArea: number;
  floors: FloorLayout[];
  parkingSlots: ParkingSlot[];
  waypoints: {
    streetEntry: { x: number; z: number };
    streetExit: { x: number; z: number };
    partnerParking: { x: number; z: number };
    guardPost: { x: number; z: number };
    doorOutside: { x: number; z: number };
    doorInside: { x: number; z: number };
    queueStart: { x: number; z: number };
    posCustomer: { x: number; z: number };
    posStaff: { x: number; z: number };
    posTabletSpot: { x: number; z: number };
    barHotStaff: { x: number; z: number };
    barColdStaff: { x: number; z: number };
    pickupCustomer: { x: number; z: number };
    deliveryShelf: { x: number; z: number };
    condimentSpot: { x: number; z: number };
    waitingSpot: { x: number; z: number };
    storageRefill: { x: number; z: number };
    dishSink: { x: number; z: number };
    managerDesk: { x: number; z: number };
    wcGroundDoor: { x: number; z: number };
    stairsBottom: { x: number; z: number };
    stairsTop: { x: number; z: number };
  };
  summary: {
    totalSeats: number;
    wfhSeats: number;
    casualSeats: number;
    groupSeats: number;
    waitingSeats: number;
    tableCount: number;
    powerOutletSeats: number;
    motorbikeSlots: number;
    takeawayMotoSlots: number;
    dineinMotoSlots: number;
    totalStaffOffPeak: number;
    totalStaffPeak: number;
    peakHourlyCups: number;
    estOrderSecOff: number;
    estOrderSecPeak: number;
    estPrepMinOff: number;
    estPrepMinPeak: number;
    cxScore: number;
    bottleneckRisk: 'Thấp' | 'Trung bình' | 'Cao';
    areaBreakdown: {
      label: string;
      area: number;
      pct: number;
      color: string;
      layer: VisibilityLayer;
    }[];
  };
  staffing: StaffRoleRecommendation[];
  principles: OutsideInPrinciple[];
}
