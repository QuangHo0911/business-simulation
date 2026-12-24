import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Box,
  Clock,
  CloudRain,
  Coffee,
  Droplets,
  Eye,
  Flame,
  Image as ImageIcon,
  Layers,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Play,
  Route,
  Tag,
  Truck,
  Users,
  Wifi,
} from 'lucide-react';
import { BuildingViewer3D } from './components/BuildingViewer3D';
import {
  CafeScene3D,
  type CameraAngle,
  type FloorViewMode,
  type SceneLayers,
} from './components/CafeScene3D';
import {
  OperationsInspector,
  type InspectorTab,
} from './components/OperationsInspector';
import { SpaceInputPanel } from './components/SpaceInputPanel';
import { BLUEPRINT_DATA } from './data/blueprintData';
import {
  CafeSimulation,
  CUSTOMER_COLOR_HEX,
  type SimSnapshot,
} from './engine/cafeSimulation';
import { DEFAULT_CONFIG, generateOptimalLayout } from './engine/layoutOptimizer';
import type {
  RecoveryScenario,
  SpaceConfig,
  TimeMode,
  ZoneId,
  ZoneRect,
} from './types/simulation';

export function App() {
  const [workspaceMode, setWorkspaceMode] = useState<'simulation' | '49-pdc' | '388-nct'>('simulation');
  const [config, setConfig] = useState<SpaceConfig>(DEFAULT_CONFIG);
  const [timeMode, setTimeMode] = useState<TimeMode>('peak');
  const [scenario, setScenario] = useState<RecoveryScenario>('normal');
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState<1 | 2 | 4>(1);

  const [floorViewMode, setFloorViewMode] = useState<FloorViewMode>('side_by_side');
  const [cameraAngle, setCameraAngle] = useState<CameraAngle>('iso');
  const [layers, setLayers] = useState<SceneLayers>({
    showFlows: true,
    showVisibilityLine: true,
    showUnderlay: false,
    showWifiPower: false,
    showHeatmap: false,
    showLabels: true,
  });

  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('proposal');
  const [selectedZone, setSelectedZone] = useState<ZoneRect | null>(null);
  const [focusStageCode, setFocusStageCode] = useState<string | null>(null);
  const [highlightZoneId, setHighlightZoneId] = useState<ZoneId | null>(null);

  // Recompute optimal Outside-in layout whenever SpaceConfig changes
  const layout = useMemo(() => generateOptimalLayout(config), [config]);

  // Keep floorViewMode valid when floors count changes
  useEffect(() => {
    if (config.floors === 1 && floorViewMode !== 'floor_0') {
      setFloorViewMode('floor_0');
    } else if (config.floors === 2 && floorViewMode === 'floor_2') {
      setFloorViewMode('side_by_side');
    } else if (config.floors >= 2 && floorViewMode === 'floor_0') {
      setFloorViewMode('side_by_side');
    }
  }, [config.floors]);

  // Persistent discrete-event simulation instance
  const simRef = useRef<CafeSimulation>(new CafeSimulation(layout, timeMode));
  const [snapshot, setSnapshot] = useState<SimSnapshot>(() =>
    simRef.current.getSnapshot()
  );

  // Rebuild simulation whenever layout changes
  useEffect(() => {
    simRef.current.rebuildFromLayout(layout, timeMode, scenario);
    setSnapshot(simRef.current.getSnapshot());
    setSelectedZone(null);
  }, [layout]);

  // Sync timeMode changes
  const handleTimeModeChange = (mode: TimeMode) => {
    setTimeMode(mode);
    simRef.current.setTimeMode(mode);
    setSnapshot(simRef.current.getSnapshot());
  };

  // Trigger Recovery Scenarios
  const handleScenarioChange = (next: RecoveryScenario) => {
    setScenario(next);
    simRef.current.applyScenario(next);
    setSnapshot(simRef.current.getSnapshot());
    if (next !== 'normal') {
      const stageMap: Record<Exclude<RecoveryScenario, 'normal'>, string> = {
        rain_parking: 'S2',
        morning_queue: 'S3',
        delivery_surge: 'S5',
        spill_wc: 'S6',
      };
      setFocusStageCode(stageMap[next]);
      setInspectorTab('operations');
    }
  };

  // Poll simulation telemetry into React HUD at 4Hz (zero impact on 60fps Three.js loop)
  useEffect(() => {
    const id = window.setInterval(() => {
      setSnapshot(simRef.current.getSnapshot());
    }, 260);
    return () => window.clearInterval(id);
  }, []);

  const toggleLayer = (key: keyof SceneLayers) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSelectZone = (zone: ZoneRect) => {
    setSelectedZone(zone);
    setHighlightZoneId(zone.id);
    setRightOpen(true);
  };

  const handleFocusZoneId = (zoneId: ZoneId) => {
    setHighlightZoneId(zoneId);
    const match = layout.floors
      .flatMap((fl) => fl.zones)
      .find((z) => z.id === zoneId);
    if (match) {
      setSelectedZone(match);
    }
  };

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#fafafa] text-zinc-950">
      {/* Calm Editorial Topbar (matching Service Blueprint design language) */}
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-zinc-200 bg-white px-4 py-2.5">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setLeftOpen((v) => !v)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-zinc-200 bg-white text-zinc-700 hover:border-zinc-900"
            title={leftOpen ? 'Ẩn bảng thông số' : 'Mở bảng thông số'}
          >
            {leftOpen ? (
              <PanelLeftClose className="h-4 w-4" />
            ) : (
              <PanelLeftOpen className="h-4 w-4" />
            )}
          </button>
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-950 text-white">
              <Coffee className="h-4 w-4 text-[#f97316]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-sm font-bold tracking-tight text-zinc-950 sm:text-base">
                  CafeTwin 3D — Thiết kế Không gian Outside-in
                </h1>
                <span className="hidden rounded-full border border-[#f2c4ae] bg-[#fff5ef] px-2 py-0.5 text-[10px] font-bold text-[#b83f0a] md:inline-flex">
                  Đồng bộ Blueprint 7 Stages
                </span>
              </div>
              <p className="hidden truncate text-[11px] font-medium text-zinc-500 lg:block">
                {BLUEPRINT_DATA.experiencePromise.headline}
              </p>
            </div>
          </div>
        </div>

        {/* Borderless Typographic KPI Strip (CafeTwin simulation mode only) */}
        {workspaceMode === 'simulation' && (
        <div className="hidden items-center gap-5 xl:flex">
          <div className="flex flex-col">
            <span className="text-[10px] font-medium text-zinc-500">
              Diện tích sàn + Bãi xe
            </span>
            <span className="text-sm font-bold text-zinc-950 tabular-nums">
              {layout.totalIndoorArea} m²{' '}
              <span className="font-medium text-zinc-400">
                +{layout.parkingArea} m²
              </span>
            </span>
          </div>
          <div className="h-6 w-px bg-zinc-200" />
          <div className="flex flex-col">
            <span className="text-[10px] font-medium text-zinc-500">
              Bàn ghế đề xuất
            </span>
            <span className="text-sm font-bold text-zinc-950 tabular-nums">
              {layout.summary.tableCount} bàn · {layout.summary.totalSeats} ghế
            </span>
          </div>
          <div className="h-6 w-px bg-zinc-200" />
          <div className="flex flex-col">
            <span className="text-[10px] font-medium text-zinc-500">
              Nhân sự (Thường / Cao điểm)
            </span>
            <span className="text-sm font-bold text-[#b83f0a] tabular-nums">
              {layout.summary.totalStaffOffPeak} / {layout.summary.totalStaffPeak}{' '}
              nhân viên
            </span>
          </div>
        </div>
        )}

        {/* Right Controls: Workspace Mode Switcher + Time Mode + Right Drawer Toggle */}
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-zinc-200 bg-zinc-100 p-0.5">
            <button
              type="button"
              onClick={() => setWorkspaceMode('simulation')}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                workspaceMode === 'simulation'
                  ? 'bg-zinc-950 text-white'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              CafeTwin 3D
            </button>
            <button
              type="button"
              onClick={() => setWorkspaceMode('49-pdc')}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                workspaceMode === '49-pdc'
                  ? 'bg-[#b83f0a] text-white'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              49 PDC
            </button>
            <button
              type="button"
              onClick={() => setWorkspaceMode('388-nct')}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                workspaceMode === '388-nct'
                  ? 'bg-[#b83f0a] text-white'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              388 NCT
            </button>
          </div>

          {workspaceMode === 'simulation' && (
            <>
              <div className="inline-flex rounded-lg border border-zinc-200 bg-zinc-100 p-0.5">
                <button
                  type="button"
                  onClick={() => handleTimeModeChange('offpeak')}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                    timeMode === 'offpeak'
                      ? 'bg-zinc-950 text-white'
                      : 'text-zinc-600 hover:text-zinc-950'
                  }`}
                >
                  Giờ thường
                </button>
                <button
                  type="button"
                  onClick={() => handleTimeModeChange('peak')}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                    timeMode === 'peak'
                      ? 'bg-[#b83f0a] text-white'
                      : 'text-zinc-600 hover:text-zinc-950'
                  }`}
                >
                  Giờ cao điểm
                </button>
              </div>

              <button
                type="button"
                onClick={() => setRightOpen((v) => !v)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-zinc-200 bg-white text-zinc-700 hover:border-zinc-900"
                title={rightOpen ? 'Ẩn bảng phân tích' : 'Mở bảng phân tích'}
              >
                {rightOpen ? (
                  <PanelRightClose className="h-4 w-4" />
                ) : (
                  <PanelRightOpen className="h-4 w-4" />
                )}
              </button>
            </>
          )}
        </div>
      </header>

      {/* Main 3-Column Studio Workspace */}
      {workspaceMode !== 'simulation' ? (
        <BuildingViewer3D
          key={workspaceMode}
          presetId={workspaceMode === '388-nct' ? '388-nguyen-cong-tru' : '49-pho-duc-chinh'}
          onSelectPreset={(id) => {
            if (id === '388-nguyen-cong-tru') setWorkspaceMode('388-nct');
            else if (id === '49-pho-duc-chinh') setWorkspaceMode('49-pdc');
          }}
        />
      ) : (
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Left Input Panel */}
        {leftOpen && (
          <div className="w-[290px] shrink-0 overflow-hidden">
            <SpaceInputPanel
              config={config}
              totalIndoorArea={layout.totalIndoorArea}
              parkingArea={layout.parkingArea}
              onChange={setConfig}
              onEnableUnderlay={() =>
                setLayers((prev) => ({ ...prev, showUnderlay: true }))
              }
            />
          </div>
        )}

        {/* Center 3D Isometric Digital Twin Stage (Pure B&W Architectural Canvas!) */}
        <main className="relative flex min-w-0 flex-1 flex-col overflow-hidden bg-white">
          {/* Unified Top Floating Controls Stack (Zero overlap at any viewport width!) */}
          <div className="pointer-events-none absolute top-2.5 right-2.5 left-2.5 z-20 flex flex-col gap-1.5">
            {/* Row 1: Floor View, Camera Angle & Visual Layer Toggles */}
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <div className="pointer-events-auto flex flex-wrap items-center gap-1">
                <div className="inline-flex items-center rounded-lg border border-zinc-300/90 bg-white/95 p-0.5 shadow-sm backdrop-blur">
                  {config.floors >= 2 && (
                    <>
                      <button
                        type="button"
                        onClick={() => setFloorViewMode('side_by_side')}
                        className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                          floorViewMode === 'side_by_side'
                            ? 'bg-zinc-950 text-white'
                            : 'text-zinc-600 hover:text-zinc-950'
                        }`}
                      >
                        Song song
                      </button>
                      <button
                        type="button"
                        onClick={() => setFloorViewMode('stacked')}
                        className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                          floorViewMode === 'stacked'
                            ? 'bg-zinc-950 text-white'
                            : 'text-zinc-600 hover:text-zinc-950'
                        }`}
                      >
                        Xếp chồng 3D
                      </button>
                    </>
                  )}
                  {layout.floors.map((fl) => {
                    const m = `floor_${fl.floor}` as FloorViewMode;
                    return (
                      <button
                        key={fl.floor}
                        type="button"
                        onClick={() => setFloorViewMode(m)}
                        className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                          floorViewMode === m
                            ? 'bg-zinc-950 text-white'
                            : 'text-zinc-600 hover:text-zinc-950'
                        }`}
                      >
                        {fl.floor === 0 ? 'Trệt' : `T${fl.floor}`}
                      </button>
                    );
                  })}
                </div>

                <div className="inline-flex items-center rounded-lg border border-zinc-300/90 bg-white/95 p-0.5 shadow-sm backdrop-blur">
                  <button
                    type="button"
                    onClick={() => setCameraAngle('iso')}
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold ${
                      cameraAngle === 'iso'
                        ? 'bg-zinc-950 text-white'
                        : 'text-zinc-600 hover:text-zinc-950'
                    }`}
                  >
                    <Box className="h-3 w-3" /> Iso
                  </button>
                  <button
                    type="button"
                    onClick={() => setCameraAngle('top')}
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold ${
                      cameraAngle === 'top'
                        ? 'bg-zinc-950 text-white'
                        : 'text-zinc-600 hover:text-zinc-950'
                    }`}
                  >
                    <Layers className="h-3 w-3" /> Trên
                  </button>
                </div>
              </div>

              {/* Visual Layer Toggles */}
              <div className="pointer-events-auto flex flex-wrap items-center gap-0.5 rounded-lg border border-zinc-300/90 bg-white/95 p-0.5 shadow-sm backdrop-blur">
                {(
                  [
                    { key: 'showFlows', label: 'Luồng đi', icon: Route },
                    { key: 'showVisibilityLine', label: 'Front/Back', icon: Eye },
                    { key: 'showUnderlay', label: 'Bản vẽ gốc', icon: ImageIcon },
                    { key: 'showWifiPower', label: 'Wi-Fi', icon: Wifi },
                    { key: 'showHeatmap', label: 'Nghẽn', icon: Flame },
                    { key: 'showLabels', label: 'Nhãn', icon: Tag },
                  ] as { key: keyof SceneLayers; label: string; icon: React.ElementType }[]
                ).map((ly) => {
                  const Icon = ly.icon;
                  const on = layers[ly.key];
                  return (
                    <button
                      key={ly.key}
                      type="button"
                      onClick={() => toggleLayer(ly.key)}
                      className={`inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[10.5px] font-semibold transition-colors ${
                        on
                          ? 'bg-zinc-900 text-white'
                          : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950'
                      }`}
                    >
                      <Icon className="h-3 w-3" />
                      <span>{ly.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Row 2: Live Simulation Telemetry Strip (flows cleanly underneath Row 1) */}
            <div className="flex items-center">
              <div className="pointer-events-auto flex flex-wrap items-center gap-x-2.5 gap-y-0.5 rounded-lg border border-zinc-300/80 bg-white/92 px-2.5 py-1 text-[11px] shadow-sm backdrop-blur tabular-nums">
                <span className="inline-flex items-center gap-1 font-bold text-zinc-950">
                  <Clock className="h-3 w-3 text-[#b83f0a]" />
                  {snapshot.timeStr}
                </span>
                <span className="text-zinc-300">|</span>
                <span className="text-zinc-700">
                  Khách: <strong className="text-zinc-950">{snapshot.activeCustomers}</strong>
                </span>
                <span className="text-zinc-700">
                  Hàng POS:{' '}
                  <strong
                    className={
                      snapshot.queueLength >= 5 ? 'text-red-600' : 'text-zinc-950'
                    }
                  >
                    {snapshot.queueLength}
                  </strong>
                </span>
                <span className="text-zinc-700">
                  Đang pha: <strong className="text-emerald-700">{snapshot.barOrdersPending}</strong>
                </span>
                <span className="text-zinc-700">
                  Ghế:{' '}
                  <strong className="text-zinc-950">
                    {snapshot.occupiedSeats}/{snapshot.totalSeats}
                  </strong>
                </span>
                <span className="text-zinc-700">
                  Xe:{' '}
                  <strong className="text-zinc-950">
                    {snapshot.parkedBikes}/{snapshot.totalBikeSlots}
                  </strong>
                </span>
                <span className="hidden text-zinc-700 sm:inline">
                  Order: <strong className="text-zinc-950">{snapshot.avgOrderSec}s</strong>
                </span>
                <span className="hidden text-zinc-700 sm:inline">
                  ETA:{' '}
                  <strong
                    className={
                      snapshot.avgPrepMin > 6 ? 'text-amber-700' : 'text-emerald-700'
                    }
                  >
                    {snapshot.avgPrepMin}p
                  </strong>
                </span>
              </div>
            </div>
          </div>

          {/* 3D Isometric Digital Twin Canvas */}
          <div className="h-full w-full">
            <CafeScene3D
              layout={layout}
              simRef={simRef}
              isPlaying={isPlaying}
              speed={speed}
              floorViewMode={floorViewMode}
              cameraAngle={cameraAngle}
              layers={layers}
              selectedZoneKey={selectedZone?.uniqueKey ?? null}
              focusStageCode={focusStageCode}
              highlightZoneId={highlightZoneId}
              onSelectZone={handleSelectZone}
            />
          </div>

          {/* Unified Bottom Dock: Legend + Playback/Recovery + S1–S7 Rail (zero overlap!) */}
          <div className="pointer-events-none absolute right-2.5 bottom-2.5 left-2.5 z-20 flex flex-col gap-1.5">
            {/* Compact Actor Color Legend (Each role = 1 distinct signature color on B&W space!) */}
            <div className="hidden justify-end md:flex">
              <div className="pointer-events-auto flex flex-wrap items-center gap-2.5 rounded-lg border border-zinc-300/90 bg-white/95 px-3 py-1 text-[10.5px] font-semibold text-zinc-800 shadow-sm backdrop-blur">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 rounded-full ring-1 ring-zinc-900/20"
                    style={{ backgroundColor: CUSTOMER_COLOR_HEX }}
                  />
                  Khách hàng
                </span>
                <span className="text-zinc-300">|</span>
                {BLUEPRINT_DATA.actors.slice(0, 5).map((ac) => (
                  <span key={ac.name} className="inline-flex items-center gap-1.5">
                    <span
                      className="h-2.5 w-2.5 rounded-full ring-1 ring-zinc-900/20"
                      style={{ backgroundColor: ac.hex }}
                    />
                    {ac.name}
                  </span>
                ))}
              </div>
            </div>

            {/* Row 1: Playback + Stress-test Recovery Triggers */}
            <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-1.5 rounded-xl border border-zinc-300/90 bg-white/95 px-2.5 py-1.5 shadow-sm backdrop-blur">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setIsPlaying((p) => !p)}
                  className="inline-flex items-center gap-1 rounded-md bg-zinc-950 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-zinc-800"
                >
                  {isPlaying ? (
                    <>
                      <Pause className="h-3 w-3" /> Tạm dừng
                    </>
                  ) : (
                    <>
                      <Play className="h-3 w-3" /> Chạy tiếp
                    </>
                  )}
                </button>
                <div className="inline-flex rounded-md border border-zinc-200 bg-zinc-100 p-0.5">
                  {([1, 2, 4] as const).map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => setSpeed(sp)}
                      className={`rounded px-1.5 py-0.5 text-[11px] font-bold tabular-nums ${
                        speed === sp
                          ? 'bg-white text-zinc-950 shadow-xs'
                          : 'text-zinc-500 hover:text-zinc-900'
                      }`}
                    >
                      {sp}x
                    </button>
                  ))}
                </div>
              </div>

              {/* Recovery Stress-Test Scenarios */}
              <div className="flex flex-wrap items-center gap-1">
                {(
                  [
                    { id: 'normal', label: 'Chuẩn', icon: Activity },
                    { id: 'rain_parking', label: 'Mưa & Kẹt xe', icon: CloudRain },
                    { id: 'morning_queue', label: 'Hàng >5 khách', icon: Users },
                    { id: 'delivery_surge', label: 'Bão Delivery', icon: Truck },
                    { id: 'spill_wc', label: 'Đổ nước/WC', icon: Droplets },
                  ] as { id: RecoveryScenario; label: string; icon: React.ElementType }[]
                ).map((sc) => {
                  const Icon = sc.icon;
                  const active = scenario === sc.id;
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => handleScenarioChange(sc.id)}
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors ${
                        active
                          ? sc.id === 'normal'
                            ? 'border-zinc-950 bg-zinc-950 text-white'
                            : 'border-red-600 bg-red-600 text-white'
                          : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400'
                      }`}
                    >
                      <Icon className="h-3 w-3" />
                      <span>{sc.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Row 2: Interactive S1–S7 Customer Journey Camera Rail (All 8 pills fit without clipping!) */}
            <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-1 rounded-xl border border-zinc-300/90 bg-white/95 px-2 py-1.5 shadow-sm backdrop-blur">
              <button
                type="button"
                onClick={() => {
                  setFocusStageCode(null);
                  setHighlightZoneId(null);
                }}
                className={`shrink-0 rounded-md px-2 py-1 text-[11px] font-bold transition-colors ${
                  focusStageCode === null
                    ? 'bg-zinc-950 text-white'
                    : 'bg-zinc-100 text-zinc-600 hover:text-zinc-950'
                }`}
              >
                Toàn cảnh
              </button>
              {(
                [
                  { code: 'S1', short: 'Tìm quán', warn: false },
                  { code: 'S2', short: 'Gửi xe', warn: true },
                  { code: 'S3', short: 'Order', warn: true },
                  { code: 'S4', short: 'Thanh toán', warn: false },
                  { code: 'S5', short: 'Pha chế', warn: true },
                  { code: 'S6', short: 'Ngồi lại', warn: false },
                  { code: 'S7', short: 'Rời quán', warn: false },
                ] as const
              ).map((st) => {
                const active = focusStageCode === st.code;
                return (
                  <button
                    key={st.code}
                    type="button"
                    onClick={() => {
                      const next = active ? null : st.code;
                      setFocusStageCode(next);
                      setHighlightZoneId(null);
                      if (next) {
                        setInspectorTab('operations');
                      }
                    }}
                    className={`flex flex-1 items-center justify-center gap-1 rounded-md border px-1.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'border-[#b83f0a] bg-[#b83f0a] text-white'
                        : st.warn
                          ? 'border-amber-300 bg-amber-50/90 text-amber-950 hover:border-amber-500'
                          : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400'
                    }`}
                  >
                    <span className="font-bold">{st.code}</span>
                    <span className="hidden lg:inline">{st.short}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </main>

        {/* Right Operations & Proposal Inspector */}
        {rightOpen && (
          <div className="w-[360px] shrink-0 overflow-hidden">
            <OperationsInspector
              layout={layout}
              snapshot={snapshot}
              timeMode={timeMode}
              activeTab={inspectorTab}
              onTabChange={setInspectorTab}
              selectedZone={selectedZone}
              onClearZone={() => {
                setSelectedZone(null);
                setHighlightZoneId(null);
              }}
              focusStageCode={focusStageCode}
              onSelectStage={(code) => {
                setFocusStageCode(code);
                setHighlightZoneId(null);
              }}
              onFocusZoneId={handleFocusZoneId}
            />
          </div>
        )}
      </div>
      )}
    </div>
  );
}

export default App;
