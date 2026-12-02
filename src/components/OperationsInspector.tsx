import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Armchair,
  Bike,
  CheckCircle2,
  ClipboardList,
  Compass,
  Eye,
  EyeOff,
  MapPin,
  Package,
  Search,
  ShieldAlert,
  Users,
  X,
} from 'lucide-react';
import { BLUEPRINT_DATA } from '../data/blueprintData';
import type { SimSnapshot } from '../engine/cafeSimulation';
import type { LayoutPlan, TimeMode, ZoneId, ZoneRect } from '../types/simulation';

export type InspectorTab = 'proposal' | 'operations' | 'inventory';

interface OperationsInspectorProps {
  layout: LayoutPlan;
  snapshot: SimSnapshot;
  timeMode: TimeMode;
  activeTab: InspectorTab;
  onTabChange: (tab: InspectorTab) => void;
  selectedZone: ZoneRect | null;
  onClearZone: () => void;
  focusStageCode: string | null;
  onSelectStage: (code: string | null) => void;
  onFocusZoneId: (zoneId: ZoneId) => void;
}

const LAYER_BADGE: Record<
  string,
  { label: string; cls: string }
> = {
  customer: { label: 'Khách hàng', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  frontstage: { label: 'Frontstage', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  backstage: { label: 'Hậu trường', cls: 'bg-indigo-50 text-indigo-800 border-indigo-200' },
  support: { label: 'Hệ thống', cls: 'bg-slate-100 text-slate-700 border-slate-200' },
  recovery: { label: 'Recovery', cls: 'bg-red-50 text-red-700 border-red-200' },
};

const ZONE_LABEL_MAP: Record<string, string> = {
  parking: 'Bãi giữ xe',
  entrance: 'Cửa & Sảnh đệm',
  queue: 'Hàng chờ',
  pos: 'Quầy POS',
  bar: 'Quầy Bar mở',
  pickup: 'Pick-up & Delivery',
  condiment: 'Quầy Condiment',
  storage: 'Kho & Rửa ly',
  seating_casual: 'Khu ngồi Tầng trệt',
  seating_wfh: 'Khu WFH',
  seating_group: 'Khu Nhóm',
  stairs: 'Cầu thang',
  wc: 'Nhà vệ sinh',
};

export const OperationsInspector: React.FC<OperationsInspectorProps> = ({
  layout,
  snapshot,
  timeMode,
  activeTab,
  onTabChange,
  selectedZone,
  onClearZone,
  focusStageCode,
  onSelectStage,
  onFocusZoneId,
}) => {
  const [invSearch, setInvSearch] = useState('');
  const [invCat, setInvCat] = useState<string>('all');
  const [expandedStage, setExpandedStage] = useState<string>('S2');

  const activeStageCode = focusStageCode || expandedStage;

  const invCategories = useMemo(() => {
    const set = new Set(BLUEPRINT_DATA.inventoryCatalog.map((i) => i.cat));
    return ['all', ...Array.from(set)];
  }, []);

  const filteredInventory = useMemo(() => {
    const q = invSearch.trim().toLowerCase();
    return BLUEPRINT_DATA.inventoryCatalog.filter((it) => {
      if (invCat !== 'all' && it.cat !== invCat) return false;
      if (!q) return true;
      return (
        it.item.toLowerCase().includes(q) ||
        it.actor.toLowerCase().includes(q) ||
        it.stage.toLowerCase().includes(q)
      );
    });
  }, [invSearch, invCat]);

  const selectedZoneInventory = useMemo(() => {
    if (!selectedZone) return [];
    return BLUEPRINT_DATA.inventoryCatalog.filter(
      (i) => i.zoneId === selectedZone.id
    );
  }, [selectedZone]);

  return (
    <aside className="flex h-full w-full flex-col overflow-hidden border-l border-zinc-200 bg-white">
      {/* Crisp Editorial Tabs (UX001 <= 18 chars each, fits 360px with zero clipping) */}
      <div className="grid shrink-0 grid-cols-3 border-b border-zinc-200 px-1">
        {(
          [
            { id: 'proposal', label: 'Đề xuất', icon: Compass },
            { id: 'operations', label: 'Vận hành', icon: ClipboardList },
            { id: 'inventory', label: '33 Vật tư', icon: Package },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onTabChange(t.id)}
              className={`flex min-w-0 items-center justify-center gap-1 border-b-2 px-1.5 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                active
                  ? 'border-[#b83f0a] text-zinc-950'
                  : 'border-transparent text-zinc-500 hover:text-zinc-900'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Scrollable Inspector Body */}
      <div className="flex-1 overflow-y-auto p-4">
        {/* Selected 3D Zone Quick Card (shown on any tab when user clicks a 3D zone) */}
        {selectedZone && (
          <div className="mb-4 rounded-xl border border-zinc-900 bg-zinc-50 p-3.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex flex-col gap-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: selectedZone.accentHex }}
                  />
                  <span className="text-xs font-bold text-zinc-950">
                    {selectedZone.name}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="rounded bg-white px-1.5 py-0.5 font-semibold text-zinc-700 border border-zinc-200 tabular-nums">
                    {selectedZone.area} m² • Tầng {selectedZone.floor === 0 ? 'Trệt' : selectedZone.floor}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-semibold ${
                      selectedZone.layer === 'backstage'
                        ? 'border-indigo-200 bg-indigo-50 text-indigo-800'
                        : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    }`}
                  >
                    {selectedZone.layer === 'backstage' ? (
                      <>
                        <EyeOff className="h-3 w-3" /> Hậu trường
                      </>
                    ) : (
                      <>
                        <Eye className="h-3 w-3" /> Frontstage
                      </>
                    )}
                  </span>
                  {selectedZone.stages.map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => {
                        onSelectStage(st);
                        setExpandedStage(st);
                        onTabChange('operations');
                      }}
                      className="rounded bg-[#fff5ef] px-1.5 py-0.5 font-bold text-[#b83f0a] border border-[#f2c4ae]"
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={onClearZone}
                className="rounded p-1 text-zinc-500 hover:bg-zinc-200 hover:text-zinc-900"
                title="Đóng chi tiết khu vực"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="mt-2.5 text-xs text-zinc-700 leading-relaxed">
              <strong className="text-zinc-950">Lý do Outside-in: </strong>
              {selectedZone.outsideInReason}
            </p>
            {selectedZoneInventory.length > 0 && (
              <div className="mt-2.5 border-t border-zinc-200 pt-2">
                <div className="text-[11px] font-semibold text-zinc-500 mb-1">
                  Vật tư &amp; Thiết bị đặt tại đây ({selectedZoneInventory.length}):
                </div>
                <div className="flex flex-wrap gap-1">
                  {selectedZoneInventory.slice(0, 6).map((inv) => (
                    <span
                      key={inv.id}
                      className="rounded border border-zinc-200 bg-white px-1.5 py-0.5 text-[10px] font-medium text-zinc-700"
                    >
                      {inv.item.split('(')[0].trim()}
                    </span>
                  ))}
                  {selectedZoneInventory.length > 6 && (
                    <button
                      type="button"
                      onClick={() => onTabChange('inventory')}
                      className="text-[10px] font-semibold text-[#b83f0a] underline"
                    >
                      +{selectedZoneInventory.length - 6} mục khác
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 1: PROPOSAL, SEATING & STAFFING */}
        {activeTab === 'proposal' && (
          <div className="flex flex-col gap-5">
            {/* Capacity & Furniture Summary Grid */}
            <section className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold tracking-wide text-zinc-500 uppercase">
                  Đề xuất Bàn ghế &amp; Sức chứa
                </h3>
                <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-bold text-emerald-800 tabular-nums">
                  CX Score: {layout.summary.cxScore}/100
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-lg border border-zinc-200 bg-zinc-50/70 p-2.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-zinc-500">
                    <Armchair className="h-3.5 w-3.5 text-emerald-700" />
                    Tổng chỗ ngồi
                  </div>
                  <div className="mt-0.5 text-lg font-bold text-zinc-950 tabular-nums">
                    {layout.summary.totalSeats} ghế
                  </div>
                  <div className="text-[11px] text-zinc-600 tabular-nums">
                    {layout.summary.tableCount} cụm bàn · +{layout.summary.waitingSeats} ghế chờ
                  </div>
                </div>

                <div className="rounded-lg border border-zinc-200 bg-zinc-50/70 p-2.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-zinc-500">
                    <Bike className="h-3.5 w-3.5 text-orange-600" />
                    Bãi giữ xe (2 làn)
                  </div>
                  <div className="mt-0.5 text-lg font-bold text-zinc-950 tabular-nums">
                    {layout.summary.motorbikeSlots} xe máy
                  </div>
                  <div className="text-[11px] text-zinc-600 tabular-nums">
                    {layout.summary.takeawayMotoSlots} Take-away · {layout.summary.dineinMotoSlots} Dine-in
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-1.5 text-center">
                <div className="rounded-lg border border-zinc-200 bg-white px-2 py-2">
                  <div className="text-sm font-bold text-teal-700 tabular-nums">
                    {layout.summary.wfhSeats}
                  </div>
                  <div className="text-[10px] font-semibold text-zinc-500">
                    Ghế WFH / Ổ cắm
                  </div>
                </div>
                <div className="rounded-lg border border-zinc-200 bg-white px-2 py-2">
                  <div className="text-sm font-bold text-zinc-900 tabular-nums">
                    {layout.summary.casualSeats}
                  </div>
                  <div className="text-[10px] font-semibold text-zinc-500">
                    Ghế ngồi nhanh
                  </div>
                </div>
                <div className="rounded-lg border border-zinc-200 bg-white px-2 py-2">
                  <div className="text-sm font-bold text-emerald-700 tabular-nums">
                    {layout.summary.groupSeats}
                  </div>
                  <div className="text-[10px] font-semibold text-zinc-500">
                    Ghế nhóm / Sofa
                  </div>
                </div>
              </div>
            </section>

            {/* Zone Area Breakdown */}
            <section className="flex flex-col gap-2 border-t border-zinc-100 pt-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold tracking-wide text-zinc-500 uppercase">
                  Phân bổ Diện tích Khu vực
                </h3>
                <span className="text-[11px] font-semibold text-zinc-500 tabular-nums">
                  {layout.totalIndoorArea + layout.parkingArea} m² tổng
                </span>
              </div>
              {/* Stacked bar */}
              <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-zinc-100">
                {layout.summary.areaBreakdown.map((item) => (
                  <div
                    key={item.label}
                    style={{
                      width: `${Math.max(4, item.pct)}%`,
                      backgroundColor: item.color,
                    }}
                    title={`${item.label}: ${item.area} m² (${item.pct}%)`}
                  />
                ))}
              </div>
              <div className="flex flex-col gap-1.5 mt-1">
                {layout.summary.areaBreakdown.map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="truncate text-zinc-700 font-medium">
                        {item.label}
                      </span>
                    </div>
                    <span className="shrink-0 font-bold text-zinc-900 tabular-nums">
                      {item.area} m²{' '}
                      <span className="font-normal text-zinc-400">
                        ({item.pct}%)
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* Staffing Roster Recommendation */}
            <section className="flex flex-col gap-2.5 border-t border-zinc-100 pt-4">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-zinc-500 uppercase">
                  <Users className="h-3.5 w-3.5 text-[#b83f0a]" />
                  Nhân sự Đề xuất theo Ca
                </h3>
                <span className="rounded-full bg-[#fff5ef] border border-[#f2c4ae] px-2 py-0.5 text-[11px] font-bold text-[#b83f0a] tabular-nums">
                  {timeMode === 'peak'
                    ? `${layout.summary.totalStaffPeak} NV Cao điểm`
                    : `${layout.summary.totalStaffOffPeak} NV Giờ thường`}
                </span>
              </div>
              <p className="text-[11px] text-zinc-500">
                Công suất dự kiến cao điểm:{' '}
                <strong className="text-zinc-900 tabular-nums">
                  ~{layout.summary.peakHourlyCups} ly/giờ
                </strong>{' '}
                · Rủi ro tắc nghẽn:{' '}
                <strong
                  className={
                    layout.summary.bottleneckRisk === 'Thấp'
                      ? 'text-emerald-700'
                      : layout.summary.bottleneckRisk === 'Trung bình'
                        ? 'text-amber-700'
                        : 'text-red-700'
                  }
                >
                  {layout.summary.bottleneckRisk}
                </strong>
              </p>

              <div className="flex flex-col gap-2">
                {layout.staffing.map((st) => {
                  const activeCount =
                    timeMode === 'peak' ? st.peakCount : st.offPeakCount;
                  return (
                    <div
                      key={st.role}
                      className="rounded-lg border border-zinc-200 bg-white p-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: st.hex }}
                          />
                          <span className="text-xs font-bold text-zinc-950">
                            {st.label}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 tabular-nums">
                          <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[11px] font-semibold text-zinc-600">
                            Thường: {st.offPeakCount}
                          </span>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[11px] font-bold ${
                              timeMode === 'peak'
                                ? 'bg-zinc-950 text-white'
                                : 'bg-[#fff5ef] text-[#b83f0a]'
                            }`}
                          >
                            Cao điểm: {st.peakCount}
                          </span>
                        </div>
                      </div>
                      <div className="mt-1 flex items-center justify-between text-[11px] text-zinc-500">
                        <span>{st.zones}</span>
                        <span className="font-semibold text-emerald-700">
                          SLA: {st.slaTarget}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[11px] leading-relaxed text-zinc-600">
                        {activeCount === 0
                          ? 'Giờ thường quy mô gọn có thể kiêm nhiệm từ Thu ngân/Barista.'
                          : st.rationale}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Outside-in Design Rationale */}
            <section className="flex flex-col gap-2.5 border-t border-zinc-100 pt-4">
              <h3 className="text-xs font-bold tracking-wide text-zinc-500 uppercase">
                Tư duy Outside-in: Cảm xúc → Không gian
              </h3>
              <div className="flex flex-col gap-2">
                {layout.principles.map((pr) => (
                  <div
                    key={pr.id}
                    className="rounded-lg border border-zinc-200 bg-zinc-50/70 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-[#b83f0a]">
                        {pr.stageCode}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3 w-3" /> Đã tối ưu trên 3D
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-semibold text-zinc-900">
                      Cảm xúc khách: {pr.customerFeeling}
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-zinc-600">
                      <strong className="text-zinc-800">Bố trí đề xuất:</strong>{' '}
                      {pr.designDecision}
                    </p>
                    <div className="mt-1.5 rounded bg-white px-2 py-1 text-[11px] font-medium text-emerald-800 border border-emerald-200/80">
                      Hiệu quả: {pr.measurableImpact}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* TAB 2: LIVE OPERATIONS, FRONTSTAGE/BACKSTAGE & RECOVERY */}
        {activeTab === 'operations' && (
          <div className="flex flex-col gap-4">
            {/* Active Recovery Playbook Alert */}
            {snapshot.activeRecovery && (
              <div className="rounded-xl border border-red-300 bg-red-50/90 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-red-800">
                    <ShieldAlert className="h-4 w-4 shrink-0" />
                    Recovery đang kích hoạt
                  </span>
                  <span className="shrink-0 whitespace-nowrap rounded-full bg-red-700 px-2 py-0.5 text-[10px] font-bold text-white">
                    SLA {snapshot.activeRecovery.sla}
                  </span>
                </div>
                <div className="mt-1.5 text-xs font-bold text-red-950">
                  {snapshot.activeRecovery.stage}: {snapshot.activeRecovery.title}
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-red-900">
                  <strong>Hành động ({snapshot.activeRecovery.owner}):</strong>{' '}
                  {snapshot.activeRecovery.action}
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-red-800">
                  <strong>Bù đắp trải nghiệm:</strong>{' '}
                  {snapshot.activeRecovery.compensation}
                </p>
              </div>
            )}

            {/* Live 3D Operational Event Log */}
            <section className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold tracking-wide text-zinc-500 uppercase">
                  Nhật ký Vận hành 3D Trực tiếp
                </h3>
                <span className="text-[11px] font-bold text-zinc-800 tabular-nums">
                  {snapshot.timeStr}
                </span>
              </div>
              <div className="flex max-h-52 flex-col gap-1.5 overflow-y-auto rounded-lg border border-zinc-200 bg-zinc-50/80 p-2">
                {snapshot.events.map((ev) => {
                  const badge = LAYER_BADGE[ev.layer] || LAYER_BADGE.support;
                  return (
                    <div
                      key={ev.id}
                      className="rounded-md border border-zinc-200/80 bg-white px-2.5 py-1.5 text-[11px]"
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-[10px] font-semibold text-zinc-400">
                            {ev.timeStr}
                          </span>
                          <span className="font-bold text-zinc-900">
                            {ev.stage} · {ev.actor}
                          </span>
                        </div>
                        <span
                          className={`rounded border px-1.5 py-0.5 text-[9px] font-bold ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                      </div>
                      <p className="mt-0.5 text-zinc-700 leading-snug">
                        {ev.message}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Full 7-Stage Service Blueprint Explorer (Frontstage / Backstage / Recovery) */}
            <section className="flex flex-col gap-2 border-t border-zinc-100 pt-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold tracking-wide text-zinc-500 uppercase">
                  Chi tiết Frontstage · Hậu trường · Recovery
                </h3>
                {focusStageCode && (
                  <button
                    type="button"
                    onClick={() => onSelectStage(null)}
                    className="text-[11px] font-semibold text-[#b83f0a] hover:underline"
                  >
                    Bỏ lọc {focusStageCode}
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-1">
                {BLUEPRINT_DATA.stages.map((st) => {
                  const active = activeStageCode === st.code;
                  return (
                    <button
                      key={st.code}
                      type="button"
                      onClick={() => {
                        setExpandedStage(st.code);
                        onSelectStage(st.code);
                      }}
                      className={`rounded-md border px-2 py-1 text-[11px] font-bold transition-colors ${
                        active
                          ? 'border-zinc-950 bg-zinc-950 text-white'
                          : st.isBottleneck
                            ? 'border-amber-300 bg-amber-50 text-amber-900 hover:border-amber-500'
                            : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400'
                      }`}
                    >
                      {st.code}
                    </button>
                  );
                })}
              </div>

              {BLUEPRINT_DATA.stages.filter((s) => s.code === activeStageCode).map(
                (stage) => (
                  <div
                    key={stage.code}
                    className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-3.5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-sm font-bold text-zinc-950">
                          {stage.name}
                        </h4>
                        <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-bold text-zinc-700 tabular-nums">
                          {timeMode === 'peak' ? stage.timePeak : stage.timeOffPeak}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-zinc-600">{stage.goal}</p>
                      <div className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-[#fff5ef] border border-[#f2c4ae] px-2 py-0.5 text-[10px] font-bold text-[#b83f0a]">
                        {stage.peakEndTag} · Cảm xúc {stage.emotion}/5
                      </div>
                    </div>

                    {/* Frontstage */}
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-2.5">
                      <div className="text-[11px] font-bold text-emerald-900 uppercase mb-1.5">
                        Frontstage (Khách nhìn thấy)
                      </div>
                      <ul className="flex flex-col gap-1.5 text-xs text-zinc-800">
                        {stage.frontstageSteps.map((fs, i) => (
                          <li key={i} className="leading-snug">
                            <span className="font-bold text-emerald-800">
                              [{fs.actor}]
                            </span>{' '}
                            {fs.text}
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Backstage */}
                    <div className="rounded-lg border border-indigo-200 bg-indigo-50/50 p-2.5">
                      <div className="text-[11px] font-bold text-indigo-900 uppercase mb-1.5">
                        Hậu trường / Backstage (Sau Line of Visibility)
                      </div>
                      <ul className="flex flex-col gap-1.5 text-xs text-zinc-800">
                        {stage.backstageSteps.map((bs, i) => (
                          <li key={i} className="leading-snug">
                            <span className="font-bold text-indigo-800">
                              [{bs.actor}]
                            </span>{' '}
                            {bs.text}
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Support */}
                    <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-2.5">
                      <div className="text-[11px] font-bold text-zinc-600 uppercase mb-1">
                        Hệ thống Hỗ trợ (Support Process)
                      </div>
                      {stage.support.map((sp, i) => (
                        <p key={i} className="text-xs text-zinc-700 leading-snug">
                          {sp.text}
                        </p>
                      ))}
                    </div>

                    {/* Recovery & Fail Point */}
                    <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-2.5">
                      <div className="flex items-center gap-1 text-[11px] font-bold text-amber-900 uppercase mb-1">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        Điểm đứt gãy &amp; Recovery Playbook
                      </div>
                      <p className="text-xs text-amber-950 leading-snug">
                        <strong>Rủi ro:</strong> {stage.failPoint}
                      </p>
                      {stage.recoveryPlaybook ? (
                        <div className="mt-1.5 border-t border-amber-200/80 pt-1.5 text-xs text-zinc-800 flex flex-col gap-1">
                          <div>
                            <strong>Chủ trách nhiệm:</strong>{' '}
                            {stage.recoveryPlaybook.owner} (SLA:{' '}
                            <span className="font-bold text-[#b83f0a]">
                              {stage.recoveryPlaybook.sla}
                            </span>
                            )
                          </div>
                          <div>
                            <strong>Xử lý:</strong> {stage.recoveryPlaybook.action}
                          </div>
                          <div>
                            <strong>Bù đắp:</strong>{' '}
                            {stage.recoveryPlaybook.compensation}
                          </div>
                        </div>
                      ) : (
                        <p className="mt-1 text-xs text-zinc-700">
                          <strong>Phòng ngừa:</strong> {stage.mitigation}
                        </p>
                      )}
                    </div>
                  </div>
                )
              )}
            </section>
          </div>
        )}

        {/* TAB 3: 33 BLUEPRINT INVENTORY ITEMS MAPPED TO 3D ZONES */}
        {activeTab === 'inventory' && (
          <div className="flex flex-col gap-3">
            <p className="text-xs text-zinc-600">
              Toàn bộ 33 hạng mục từ Service Blueprint đã được gắn vị trí đặt tối ưu trên bản đồ 3D. Nhấn vào từng mục để định vị ngay trên mô hình.
            </p>
            <div className="relative">
              <Search className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-zinc-400" />
              <input
                type="search"
                value={invSearch}
                onChange={(e) => setInvSearch(e.target.value)}
                placeholder="Tìm máy pha, loa TingTing, thẻ rung..."
                className="w-full rounded-lg border border-zinc-300 bg-white py-2 pr-3 pl-8 text-xs font-medium text-zinc-900 focus:border-zinc-950 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-1">
              {invCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setInvCat(cat)}
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                    invCat === cat
                      ? 'border-zinc-950 bg-zinc-950 text-white'
                      : 'border-zinc-200 bg-zinc-50 text-zinc-600 hover:border-zinc-400'
                  }`}
                >
                  {cat === 'all' ? 'Tất cả (33)' : cat}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-2">
              {filteredInventory.map((inv) => (
                <button
                  key={inv.id}
                  type="button"
                  onClick={() => onFocusZoneId(inv.zoneId as ZoneId)}
                  className="flex flex-col gap-1 rounded-lg border border-zinc-200 bg-white p-2.5 text-left transition-colors hover:border-[#b83f0a] hover:bg-[#fff5ef]/40"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-bold text-zinc-900 leading-snug">
                      {inv.item}
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-bold text-zinc-700">
                      <MapPin className="h-2.5 w-2.5 text-[#b83f0a]" />
                      {ZONE_LABEL_MAP[inv.zoneId] || inv.zoneId}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-zinc-500">
                    <span className="font-semibold text-zinc-700">{inv.actor}</span>
                    <span>·</span>
                    <span>{inv.stage}</span>
                  </div>
                  <div className="text-[11px] text-zinc-600">
                    {inv.action} · <span className="text-zinc-400">{inv.cycle}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
