import React, { useRef } from 'react';
import {
  Building2,
  Compass,
  ImagePlus,
  Layers,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { DEFAULT_CONFIG, SPACE_PRESETS } from '../engine/layoutOptimizer';
import type {
  DeliveryLoad,
  EntrancePos,
  FloorShape,
  OptimizationStrategy,
  SpaceConfig,
} from '../types/simulation';

interface SpaceInputPanelProps {
  config: SpaceConfig;
  totalIndoorArea: number;
  parkingArea: number;
  onChange: (next: SpaceConfig) => void;
  onEnableUnderlay: () => void;
}

export const SpaceInputPanel: React.FC<SpaceInputPanelProps> = ({
  config,
  totalIndoorArea,
  parkingArea,
  onChange,
  onEnableUnderlay,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);

  const patch = (p: Partial<SpaceConfig>) => {
    onChange({ ...config, ...p });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    onChange({
      ...config,
      presetId: 'custom',
      customFloorplanUrl: url,
      useSampleUnderlay: false,
    });
    onEnableUnderlay();
  };

  const clearCustomImage = () => {
    if (config.customFloorplanUrl) {
      URL.revokeObjectURL(config.customFloorplanUrl);
    }
    patch({
      customFloorplanUrl: null,
      useSampleUnderlay: config.presetId === 'sample_2f',
    });
  };

  const previewImg =
    config.customFloorplanUrl ||
    (config.useSampleUnderlay
      ? `${import.meta.env.BASE_URL}floorplans/sample-full.jpg`
      : null);

  return (
    <aside className="flex h-full w-full flex-col overflow-y-auto border-r border-zinc-200 bg-white">
      <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-3">
        <div className="flex items-center gap-2">
          <Building2 className="h-4 w-4 text-[#b83f0a]" />
          <h2 className="text-sm font-bold tracking-tight text-zinc-950">
            Thông số Mặt bằng
          </h2>
        </div>
        <button
          type="button"
          onClick={() => onChange(DEFAULT_CONFIG)}
          title="Khôi phục bản vẽ mẫu 2 tầng"
          className="inline-flex items-center gap-1 rounded-md border border-zinc-200 px-2 py-1 text-xs font-medium text-zinc-600 transition-colors hover:border-zinc-400 hover:text-zinc-950"
        >
          <RotateCcw className="h-3 w-3" />
          Mặc định
        </button>
      </div>

      <div className="flex flex-col gap-5 p-4">
        {/* 1. Floorplan Upload & Sample Presets */}
        <section className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold tracking-wide text-zinc-500 uppercase">
              1. Bản vẽ &amp; Mẫu mặt bằng
            </span>
          </div>

          <div className="rounded-lg border border-dashed border-zinc-300 bg-zinc-50/70 p-2.5">
            {previewImg ? (
              <div className="flex flex-col gap-2">
                <div className="relative overflow-hidden rounded-md border border-zinc-200 bg-white">
                  <img
                    src={previewImg}
                    alt="Bản vẽ mặt bằng quán cà phê"
                    className="h-24 w-full object-contain p-1"
                  />
                  <span className="absolute top-1.5 left-1.5 rounded bg-zinc-900/80 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                    {config.customFloorplanUrl ? 'Bản vẽ đã tải' : 'Bản vẽ mẫu 2 tầng'}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-zinc-800 hover:border-zinc-900"
                  >
                    <ImagePlus className="h-3.5 w-3.5" />
                    Đổi bản vẽ
                  </button>
                  {config.customFloorplanUrl && (
                    <button
                      type="button"
                      onClick={clearCustomImage}
                      className="inline-flex items-center justify-center rounded-md border border-zinc-300 bg-white p-1.5 text-zinc-600 hover:border-red-500 hover:text-red-600"
                      title="Gỡ ảnh bản vẽ"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex w-full flex-col items-center justify-center gap-1 py-3 text-center text-xs text-zinc-600 hover:text-zinc-950"
              >
                <ImagePlus className="h-5 w-5 text-zinc-400" />
                <span className="font-semibold text-zinc-800">Tải bản vẽ lên</span>
                <span className="text-[11px] text-zinc-500">
                  PNG, JPG — chiếu trực tiếp dưới sàn 3D
                </span>
              </button>
            )}
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              className="hidden"
            />
          </div>

          <div className="grid grid-cols-1 gap-1.5">
            {(
              Object.keys(SPACE_PRESETS) as Array<keyof typeof SPACE_PRESETS>
            ).map((key) => {
              const p = SPACE_PRESETS[key];
              const active = config.presetId === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() =>
                    onChange({
                      ...config,
                      ...p.patch,
                      customFloorplanUrl: null,
                    })
                  }
                  className={`flex flex-col rounded-lg border px-2.5 py-2 text-left transition-colors ${
                    active
                      ? 'border-[#b83f0a] bg-[#fff5ef] text-zinc-950'
                      : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400'
                  }`}
                >
                  <span className="text-xs font-semibold leading-snug">
                    {p.name}
                  </span>
                  <span className="text-[11px] text-zinc-500">{p.subtitle}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* 2. Physical Dimensions */}
        <section className="flex flex-col gap-3 border-t border-zinc-100 pt-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold tracking-wide text-zinc-500 uppercase">
              2. Kích thước &amp; Số tầng
            </span>
            <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] font-bold text-zinc-800 tabular-nums">
              {totalIndoorArea} m² sàn
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-zinc-600">
                Mặt tiền (m)
              </span>
              <input
                type="number"
                min={4.5}
                max={18}
                step={0.1}
                value={config.width}
                onChange={(e) =>
                  patch({
                    presetId: 'custom',
                    width: Math.max(4.5, Math.min(18, Number(e.target.value) || 6.3)),
                  })
                }
                className="rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-sm font-semibold text-zinc-950 tabular-nums focus:border-zinc-900 focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-zinc-600">
                Chiều sâu (m)
              </span>
              <input
                type="number"
                min={7}
                max={22}
                step={0.1}
                value={config.depth}
                onChange={(e) =>
                  patch({
                    presetId: 'custom',
                    depth: Math.max(7, Math.min(22, Number(e.target.value) || 10.6)),
                  })
                }
                className="rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-sm font-semibold text-zinc-950 tabular-nums focus:border-zinc-900 focus:outline-none"
              />
            </label>
          </div>

          {/* Floor count selector */}
          <div className="flex flex-col gap-1">
            <span className="flex items-center gap-1 text-[11px] font-medium text-zinc-600">
              <Layers className="h-3 w-3" /> Số tầng sử dụng
            </span>
            <div className="grid grid-cols-3 gap-1 rounded-lg border border-zinc-200 bg-zinc-100 p-1">
              {([1, 2, 3] as const).map((fl) => (
                <button
                  key={fl}
                  type="button"
                  onClick={() => patch({ floors: fl })}
                  className={`rounded-md py-1.5 text-xs font-semibold transition-colors ${
                    config.floors === fl
                      ? 'bg-zinc-950 text-white'
                      : 'text-zinc-600 hover:text-zinc-950'
                  }`}
                >
                  {fl} tầng
                </button>
              ))}
            </div>
          </div>

          {/* Shape & Entrance */}
          <div className="flex flex-col gap-1">
            <span className="text-[11px] font-medium text-zinc-600">
              Hình dạng khuôn đất
            </span>
            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  { id: 'corner_chamfer', label: 'Góc vát' },
                  { id: 'rectangle', label: 'Chữ nhật' },
                  { id: 'l_shape', label: 'Chữ L' },
                ] as { id: FloorShape; label: string }[]
              ).map((sh) => (
                <button
                  key={sh.id}
                  type="button"
                  onClick={() => patch({ shape: sh.id })}
                  className={`rounded-md border px-2 py-1.5 text-xs font-semibold transition-colors ${
                    config.shape === sh.id
                      ? 'border-zinc-950 bg-zinc-950 text-white'
                      : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400'
                  }`}
                >
                  {sh.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-medium text-zinc-600">
                Sâu bãi giữ xe trước quán
              </span>
              <span className="font-bold text-zinc-900 tabular-nums">
                {config.parkingDepth.toFixed(1)} m ({parkingArea} m²)
              </span>
            </div>
            <input
              type="range"
              min={2.0}
              max={5.5}
              step={0.2}
              value={config.parkingDepth}
              onChange={(e) => patch({ parkingDepth: Number(e.target.value) })}
              className="h-1.5 w-full cursor-pointer accent-[#b83f0a]"
            />
          </div>

          <div className="flex flex-col gap-1">
            <span className="flex items-center gap-1 text-[11px] font-medium text-zinc-600">
              <Compass className="h-3 w-3" /> Hướng cửa ra vào
            </span>
            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  { id: 'left', label: 'Bên trái' },
                  { id: 'center', label: 'Chính giữa' },
                  { id: 'right', label: 'Bên phải' },
                ] as { id: EntrancePos; label: string }[]
              ).map((ep) => (
                <button
                  key={ep.id}
                  type="button"
                  onClick={() => patch({ entrancePos: ep.id })}
                  className={`rounded-md border px-2 py-1 text-xs font-semibold transition-colors ${
                    config.entrancePos === ep.id
                      ? 'border-zinc-950 bg-zinc-950 text-white'
                      : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400'
                  }`}
                >
                  {ep.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* 3. Outside-in Customer Mix & Strategy */}
        <section className="flex flex-col gap-3 border-t border-zinc-100 pt-4">
          <div className="flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-[#b83f0a]" />
            <span className="text-xs font-bold tracking-wide text-zinc-500 uppercase">
              3. Chiến lược Outside-in
            </span>
          </div>

          <div className="flex flex-col gap-1.5">
            {(
              [
                {
                  id: 'balanced',
                  title: 'Cân bằng Dine-in & Take-away',
                  desc: 'Theo chuẩn Blueprint: 2 đỉnh trải nghiệm & WFH',
                },
                {
                  id: 'takeaway_rush',
                  title: 'Tối ưu cao điểm Take-away',
                  desc: 'Mở rộng hàng chờ, làn Express & kệ Delivery',
                },
                {
                  id: 'wfh_focus',
                  title: 'Ưu tiên WFH & Ngồi lâu',
                  desc: 'Tối đa bàn đơn có ổ cắm & cách âm tầng trên',
                },
              ] as { id: OptimizationStrategy; title: string; desc: string }[]
            ).map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => patch({ strategy: st.id })}
                className={`flex flex-col rounded-lg border px-2.5 py-2 text-left transition-colors ${
                  config.strategy === st.id
                    ? 'border-[#b83f0a] bg-[#fff5ef]'
                    : 'border-zinc-200 bg-white hover:border-zinc-400'
                }`}
              >
                <span className="text-xs font-bold text-zinc-900">
                  {st.title}
                </span>
                <span className="text-[11px] text-zinc-600">{st.desc}</span>
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-medium text-zinc-600">
                Tỷ lệ khách Mang đi (Take-away)
              </span>
              <span className="font-bold text-zinc-900 tabular-nums">
                {config.takeawayRatio}% / {100 - config.takeawayRatio}% tại chỗ
              </span>
            </div>
            <input
              type="range"
              min={15}
              max={75}
              step={5}
              value={config.takeawayRatio}
              onChange={(e) => patch({ takeawayRatio: Number(e.target.value) })}
              className="h-1.5 w-full cursor-pointer accent-[#b83f0a]"
            />
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-[11px] font-medium text-zinc-600">
              Áp lực đơn App giao hàng (Grab / ShopeeFood)
            </span>
            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  { id: 'low', label: 'Thấp' },
                  { id: 'medium', label: 'Trung bình' },
                  { id: 'high', label: 'Cao' },
                ] as { id: DeliveryLoad; label: string }[]
              ).map((dl) => (
                <button
                  key={dl.id}
                  type="button"
                  onClick={() => patch({ deliveryLoad: dl.id })}
                  className={`rounded-md border px-2 py-1 text-xs font-semibold transition-colors ${
                    config.deliveryLoad === dl.id
                      ? 'border-zinc-950 bg-zinc-950 text-white'
                      : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400'
                  }`}
                >
                  {dl.label}
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>
    </aside>
  );
};
