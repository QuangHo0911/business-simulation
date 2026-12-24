import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  Box,
  CheckCircle2,
  Eye,
  EyeOff,
  Grid,
  Layers,
  Maximize2,
  Ruler,
  Scissors,
  Trash2,
  Upload,
} from 'lucide-react';

export interface PresetModel {
  id: string;
  label: string;
  sublabel: string;
  glbUrl: string;
  specUrl?: string;
  auditUrl?: string;
}

const BASE = import.meta.env.BASE_URL;

export const PRESET_MODELS: PresetModel[] = [
  {
    id: '49-pho-duc-chinh',
    label: '49 Phó Đức Chính',
    sublabel: '4,00 × 17,18 m · 4 tầng (sổ hồng 1996)',
    glbUrl: `${BASE}models/49-pho-duc-chinh/49-pho-duc-chinh.glb`,
    specUrl: `${BASE}models/49-pho-duc-chinh/house-spec.json`,
    auditUrl: `${BASE}models/49-pho-duc-chinh/audit.json`,
  },
  {
    id: '388-nguyen-cong-tru',
    label: '388 Nguyễn Công Trứ',
    sublabel: '4,00 × 17,00 m · Bán hầm + trệt + lửng + 6 lầu (LoD2.5+)',
    glbUrl: `${BASE}models/388-nguyen-cong-tru/388-nguyen-cong-tru.glb`,
    specUrl: `${BASE}models/388-nguyen-cong-tru/house-spec.json`,
    auditUrl: `${BASE}models/388-nguyen-cong-tru/audit.json`,
  },
  {
    id: 'demo-shophouse-2f',
    label: 'Nhà mẫu 2 tầng',
    sublabel: '5,00 × 12,00 m · Test pipeline chung',
    glbUrl: `${BASE}models/demo-shophouse-2f/demo-shophouse-2f.glb`,
    specUrl: `${BASE}models/demo-shophouse-2f/house-spec.json`,
    auditUrl: `${BASE}models/demo-shophouse-2f/audit.json`,
  },
];

type CameraPreset = 'iso' | 'front' | 'section' | 'top';
type LayerBucket = 'f1' | 'f2' | 'f3' | 'f4' | 'roof' | 'ghost' | 'context' | 'other';

interface HouseSpecFloor {
  id: string;
  label: string;
  z_base: number;
  gross_height: number;
  height_tag?: string;
  x_min: number;
  x_max: number;
  balcony_depth?: number;
}

interface HouseSpecData {
  project: string;
  source_basis?: { legal_plan?: string; facade_photo?: string };
  global: Record<string, { value: number; tag?: string; note?: string }>;
  floors: HouseSpecFloor[];
  post1996_renovation_ghost?: { enabled?: boolean; note?: string };
}

interface AuditData {
  blender_version: string;
  arch_object_count: number;
  total_verts: number;
  total_faces: number;
  non_manifold_objects: { object: string; non_manifold_edges: number }[];
  non_unit_scale_objects: string[];
  bbox_main_block_m: { size_xyz: [number, number, number] };
  expected_main_block_xy_m: [number, number];
  glb_verification: { bytes: number; version: number; mesh_count: number; material_count: number };
}

interface TrackedNode {
  obj: THREE.Object3D;
  bucket: LayerBucket;
  isNorthWall: boolean;
  baseY: number;
  explodeIndex: number;
}

interface MeasureResult {
  a: THREE.Vector3;
  b: THREE.Vector3;
  dist: number;
  dx: number;
  dy: number;
  dz: number;
}

function classifyNode(name: string): { bucket: LayerBucket; isNorthWall: boolean; explodeIndex: number } {
  const n = name.toLowerCase();
  const isNorthWall =
    n.includes('wall_north') ||
    n.endsWith('_wc_n') ||
    n.endsWith('parapet_n') ||
    n.includes('elev_wall_n');

  if (n.startsWith('ghost_')) return { bucket: 'ghost', isNorthWall: false, explodeIndex: 0 };
  if (n.startsWith('ctx_')) return { bucket: 'context', isNorthWall: false, explodeIndex: 0 };
  if (n.startsWith('roof_') || n.startsWith('sky_')) return { bucket: 'roof', isNorthWall, explodeIndex: 4 };
  if (n.startsWith('floor_1_') || n.startsWith('f1_')) return { bucket: 'f1', isNorthWall, explodeIndex: 0 };
  if (n.startsWith('floor_2_') || n.startsWith('f2_')) {
    return { bucket: 'f2', isNorthWall, explodeIndex: n.includes('terrace_parapet') ? 2 : 1 };
  }
  if (n.startsWith('floor_3_') || n.startsWith('f3_')) {
    return { bucket: 'f3', isNorthWall, explodeIndex: n.includes('terrace_parapet') ? 1 : 2 };
  }
  if (n.startsWith('floor_4_') || n.startsWith('f4_')) return { bucket: 'f4', isNorthWall, explodeIndex: 3 };
  return { bucket: 'other', isNorthWall, explodeIndex: 0 };
}

const TAG_STYLE: Record<string, { bg: string; label: string }> = {
  verified_plan: { bg: 'bg-emerald-50 text-emerald-800 border-emerald-200', label: 'Sổ hồng khớp' },
  measured_scan_pixel: { bg: 'bg-amber-50 text-amber-800 border-amber-200', label: 'Đo scan (±0.1m)' },
  estimated_svm_facade: { bg: 'bg-orange-50 text-orange-800 border-orange-200', label: 'SVM ảnh (±0.35m)' },
  estimated_assumption: { bg: 'bg-zinc-100 text-zinc-700 border-zinc-200', label: 'Giả định mặc định' },
};

export interface BuildingViewer3DProps {
  presetId?: string;
  onSelectPreset?: (id: string) => void;
}

export const BuildingViewer3D: React.FC<BuildingViewer3DProps> = ({ presetId, onSelectPreset }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedModel, setSelectedModel] = useState<PresetModel>(
    () => PRESET_MODELS.find((m) => m.id === presetId) ?? PRESET_MODELS[0]
  );
  const [customModel, setCustomModel] = useState<{ label: string; url: string } | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [spec, setSpec] = useState<HouseSpecData | null>(null);
  const [audit, setAudit] = useState<AuditData | null>(null);

  const [visibleBuckets, setVisibleBuckets] = useState<Record<LayerBucket, boolean>>({
    f1: true,
    f2: true,
    f3: true,
    f4: true,
    roof: true,
    ghost: true,
    context: true,
    other: true,
  });
  const [hideNorthWall, setHideNorthWall] = useState(false);
  const [wireframe, setWireframe] = useState(false);
  const [explode, setExplode] = useState(0);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('iso');

  const [measureMode, setMeasureMode] = useState(false);
  const [firstPt, setFirstPt] = useState<THREE.Vector3 | null>(null);
  const [measure, setMeasure] = useState<MeasureResult | null>(null);

  const [presentBuckets, setPresentBuckets] = useState<LayerBucket[]>([]);

  const stateRef = useRef({
    measureMode,
    firstPt,
    visibleBuckets,
    hideNorthWall,
    wireframe,
    explode,
  });
  stateRef.current = { measureMode, firstPt, visibleBuckets, hideNorthWall, wireframe, explode };

  const threeRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    modelRoot: THREE.Group;
    measureGroup: THREE.Group;
    tracked: TrackedNode[];
    meshes: THREE.Mesh[];
    modelCenter: THREE.Vector3;
    modelSize: THREE.Vector3;
    desiredPos: THREE.Vector3 | null;
    desiredTarget: THREE.Vector3 | null;
  } | null>(null);

  const activeGlbUrl = customModel ? customModel.url : selectedModel.glbUrl;

  const applyCameraPreset = (preset: CameraPreset) => {
    setCameraPreset(preset);
    const st = threeRef.current;
    if (!st) return;
    const c = st.modelCenter.clone();
    const s = st.modelSize;
    const span = Math.max(s.x, s.y, s.z, 8);
    if (preset === 'iso') {
      st.desiredTarget = c;
      st.desiredPos = c.clone().add(new THREE.Vector3(span * 1.42, span * 0.96, -span * 1.42));
    } else if (preset === 'front') {
      st.desiredTarget = c;
      st.desiredPos = c.clone().add(new THREE.Vector3(span * 1.7, 0.5, 0));
    } else if (preset === 'section') {
      st.desiredTarget = c;
      st.desiredPos = c.clone().add(new THREE.Vector3(0, 1.5, -span * 1.55));
    } else {
      st.desiredTarget = c;
      st.desiredPos = c.clone().add(new THREE.Vector3(0.01, span * 1.75, 0.01));
    }
  };

  // Setup Three.js scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#f7f7f6');

    const w = container.clientWidth || 900;
    const h = container.clientHeight || 620;
    const camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 250);
    camera.position.set(28, 20, -24);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI / 2.02;
    controls.minDistance = 2;
    controls.maxDistance = 90;

    // Clean studio daylight lighting
    scene.add(new THREE.AmbientLight(0xffffff, 1.5));
    const hemi = new THREE.HemisphereLight(0xf8fafc, 0xd6d3d1, 0.75);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfffcf5, 1.8);
    sun.position.set(22, 34, -18);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 90;
    const d = 22;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0005;
    scene.add(sun);

    const grid = new THREE.GridHelper(48, 48, 0xd4d4d8, 0xe4e4e7);
    grid.position.y = -0.29;
    scene.add(grid);

    const modelRoot = new THREE.Group();
    const measureGroup = new THREE.Group();
    scene.add(modelRoot);
    scene.add(measureGroup);

    threeRef.current = {
      scene,
      camera,
      renderer,
      controls,
      modelRoot,
      measureGroup,
      tracked: [],
      meshes: [],
      modelCenter: new THREE.Vector3(8, 6, -2),
      modelSize: new THREE.Vector3(18, 15, 4),
      desiredPos: null,
      desiredTarget: null,
    };

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const onDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };
    const onUp = (e: PointerEvent) => {
      if (!stateRef.current.measureMode) return;
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      const st = threeRef.current;
      if (!st) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, st.camera);
      const visibleMeshes = st.meshes.filter((m) => m.visible);
      const hits = raycaster.intersectObjects(visibleMeshes, false);
      if (hits.length === 0) return;
      const pt = hits[0].point.clone();
      if (!stateRef.current.firstPt) {
        setFirstPt(pt);
        setMeasure(null);
      } else {
        const a = stateRef.current.firstPt;
        setMeasure({
          a,
          b: pt,
          dist: a.distanceTo(pt),
          dx: Math.abs(pt.x - a.x),
          dy: Math.abs(pt.y - a.y),
          dz: Math.abs(pt.z - a.z),
        });
        setFirstPt(null);
      }
    };
    renderer.domElement.addEventListener('pointerdown', onDown);
    renderer.domElement.addEventListener('pointerup', onUp);

    const onStart = () => {
      if (threeRef.current) {
        threeRef.current.desiredPos = null;
        threeRef.current.desiredTarget = null;
      }
    };
    controls.addEventListener('start', onStart);

    const ro = new ResizeObserver(() => {
      const cw = container.clientWidth || 800;
      const ch = container.clientHeight || 600;
      camera.aspect = cw / ch;
      camera.updateProjectionMatrix();
      renderer.setSize(cw, ch);
    });
    ro.observe(container);

    let animId = 0;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      const st = threeRef.current;
      if (st?.desiredTarget && st?.desiredPos) {
        st.controls.target.lerp(st.desiredTarget, 0.12);
        st.camera.position.lerp(st.desiredPos, 0.12);
        if (st.controls.target.distanceTo(st.desiredTarget) < 0.05 && st.camera.position.distanceTo(st.desiredPos) < 0.08) {
          st.desiredTarget = null;
          st.desiredPos = null;
        }
      }
      controls.update();
      renderer.render(scene, camera);
    };
    animId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointerup', onUp);
      controls.removeEventListener('start', onStart);
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Load GLB + optional spec/audit JSON when active model changes
  useEffect(() => {
    const st = threeRef.current;
    if (!st) return;

    setLoading(true);
    setLoadError(null);
    setMeasure(null);
    setFirstPt(null);

    while (st.modelRoot.children.length > 0) {
      st.modelRoot.remove(st.modelRoot.children[0]);
    }
    st.tracked = [];
    st.meshes = [];

    const loader = new GLTFLoader();
    loader.load(
      activeGlbUrl,
      (gltf) => {
        const root = gltf.scene;
        const tracked: TrackedNode[] = [];
        const meshes: THREE.Mesh[] = [];
        const bucketSet = new Set<LayerBucket>();
        const archBox = new THREE.Box3();

        root.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            const info = classifyNode(obj.name);
            bucketSet.add(info.bucket);
            tracked.push({
              obj,
              bucket: info.bucket,
              isNorthWall: info.isNorthWall,
              baseY: obj.position.y,
              explodeIndex: info.explodeIndex,
            });
            meshes.push(obj);
            const isTransparent = info.bucket === 'ghost' || obj.name.toLowerCase().includes('glass');
            obj.castShadow = !isTransparent && info.bucket !== 'context';
            obj.receiveShadow = true;
            if (info.bucket === 'ghost' && obj.material instanceof THREE.MeshStandardMaterial) {
              obj.material = obj.material.clone();
              obj.material.transparent = true;
              obj.material.opacity = 0.16;
              obj.material.depthWrite = false;
            }
            if (info.bucket !== 'context' && info.bucket !== 'ghost') {
              archBox.expandByObject(obj);
            }
          }
        });

        st.modelRoot.add(root);
        st.tracked = tracked;
        st.meshes = meshes;
        setPresentBuckets(Array.from(bucketSet));

        if (!archBox.isEmpty()) {
          const center = new THREE.Vector3();
          const size = new THREE.Vector3();
          archBox.getCenter(center);
          archBox.getSize(size);
          st.modelCenter = center;
          st.modelSize = size;
          const span = Math.max(size.x, size.y, size.z, 8);
          st.controls.target.copy(center);
          st.camera.position.copy(center.clone().add(new THREE.Vector3(span * 1.42, span * 0.96, -span * 1.42)));
          st.controls.update();
        }
        setLoading(false);
      },
      undefined,
      (err) => {
        setLoadError(`Không tải được file GLB: ${String(err)}`);
        setLoading(false);
      }
    );

    if (!customModel && selectedModel.specUrl) {
      fetch(selectedModel.specUrl)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => setSpec(d))
        .catch(() => setSpec(null));
    } else {
      setSpec(null);
    }

    if (!customModel && selectedModel.auditUrl) {
      fetch(selectedModel.auditUrl)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => setAudit(d))
        .catch(() => setAudit(null));
    } else {
      setAudit(null);
    }
  }, [activeGlbUrl, customModel, selectedModel]);

  // Sync visibility, north-wall cutaway, wireframe & exploded-view offset
  useEffect(() => {
    const st = threeRef.current;
    if (!st) return;
    for (const item of st.tracked) {
      const bucketOn = visibleBuckets[item.bucket] ?? true;
      const wallHidden = hideNorthWall && item.isNorthWall;
      item.obj.visible = bucketOn && !wallHidden;
      item.obj.position.y = item.baseY + item.explodeIndex * explode;
      if (item.obj instanceof THREE.Mesh) {
        const mats = Array.isArray(item.obj.material) ? item.obj.material : [item.obj.material];
        for (const m of mats) {
          if ('wireframe' in m) {
            (m as THREE.MeshStandardMaterial).wireframe = wireframe;
          }
        }
      }
    }
  }, [visibleBuckets, hideNorthWall, wireframe, explode, presentBuckets]);

  // Sync 3D tape-measure visuals
  useEffect(() => {
    const st = threeRef.current;
    if (!st) return;
    while (st.measureGroup.children.length > 0) {
      st.measureGroup.remove(st.measureGroup.children[0]);
    }
    const dotGeo = new THREE.SphereGeometry(0.14, 16, 16);
    const dotMat = new THREE.MeshBasicMaterial({ color: 0xb83f0a, depthTest: false });
    if (firstPt) {
      const m = new THREE.Mesh(dotGeo, dotMat);
      m.position.copy(firstPt);
      m.renderOrder = 999;
      st.measureGroup.add(m);
    }
    if (measure) {
      const ma = new THREE.Mesh(dotGeo, dotMat);
      ma.position.copy(measure.a);
      ma.renderOrder = 999;
      const mb = new THREE.Mesh(dotGeo, dotMat);
      mb.position.copy(measure.b);
      mb.renderOrder = 999;
      const lineGeo = new THREE.BufferGeometry().setFromPoints([measure.a, measure.b]);
      const line = new THREE.Line(
        lineGeo,
        new THREE.LineBasicMaterial({ color: 0xb83f0a, depthTest: false })
      );
      line.renderOrder = 998;
      st.measureGroup.add(ma, mb, line);
    }
  }, [firstPt, measure]);

  const handleUploadGlb = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setCustomModel({ label: file.name, url });
    setExplode(0);
    setHideNorthWall(false);
    e.target.value = '';
  };

  const layerControls: { key: LayerBucket; label: string }[] = useMemo(() => {
    const ordered: { key: LayerBucket; label: string }[] = [
      { key: 'f1', label: 'Tầng I (Trệt)' },
      { key: 'f2', label: 'Tầng II (Lầu 1)' },
      { key: 'f3', label: 'Tầng III (Lầu 2)' },
      { key: 'f4', label: 'Tầng IV (Lầu 3)' },
      { key: 'roof', label: 'Mái & Giếng trời' },
      { key: 'ghost', label: 'Khối cải tạo sau 1996' },
      { key: 'context', label: 'Vỉa hè / Đường' },
    ];
    return ordered.filter((item) => presentBuckets.includes(item.key));
  }, [presentBuckets]);

  const toggleBucket = (key: LayerBucket) => {
    setVisibleBuckets((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="flex min-h-0 flex-1 overflow-hidden">
      {/* Left Control Sidebar */}
      <aside className="flex w-[290px] shrink-0 flex-col overflow-y-auto border-r border-zinc-200 bg-white p-4 gap-5">
        <div>
          <h2 className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
            Mô hình 3D (.glb)
          </h2>
          <div className="mt-2 flex flex-col gap-1.5">
            {PRESET_MODELS.map((m) => {
              const active = !customModel && selectedModel.id === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setCustomModel(null);
                    setSelectedModel(m);
                    setExplode(0);
                    setHideNorthWall(false);
                    onSelectPreset?.(m.id);
                  }}
                  className={`rounded-lg border p-2.5 text-left transition-colors ${
                    active
                      ? 'border-zinc-950 bg-zinc-950 text-white'
                      : 'border-zinc-200 bg-white text-zinc-800 hover:border-zinc-400'
                  }`}
                >
                  <div className="text-xs font-bold">{m.label}</div>
                  <div className={`text-[10.5px] ${active ? 'text-zinc-300' : 'text-zinc-500'}`}>
                    {m.sublabel}
                  </div>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="mt-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-zinc-300 bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-700 hover:border-zinc-950 hover:text-zinc-950"
            >
              <Upload className="h-3.5 w-3.5" />
              {customModel ? `Đang mở: ${customModel.label}` : 'Tải file .glb bất kỳ từ pipeline'}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".glb,.gltf"
              onChange={handleUploadGlb}
              className="hidden"
            />
          </div>
        </div>

        <div className="border-t border-zinc-100 pt-4">
          <h2 className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
            Lớp hiển thị từng tầng
          </h2>
          <div className="mt-2 flex flex-col gap-1">
            {layerControls.map((ly) => {
              const on = visibleBuckets[ly.key];
              return (
                <button
                  key={ly.key}
                  type="button"
                  onClick={() => toggleBucket(ly.key)}
                  className={`flex items-center justify-between rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    on
                      ? 'border-zinc-200 bg-zinc-50 text-zinc-900'
                      : 'border-zinc-100 bg-white text-zinc-400'
                  }`}
                >
                  <span>{ly.label}</span>
                  {on ? <Eye className="h-3.5 w-3.5 text-zinc-900" /> : <EyeOff className="h-3.5 w-3.5" />}
                </button>
              );
            })}
          </div>
        </div>

        <div className="border-t border-zinc-100 pt-4 flex flex-col gap-3">
          <h2 className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
            Cắt lớp & Kiểm tra
          </h2>
          <button
            type="button"
            onClick={() => setHideNorthWall((v) => !v)}
            className={`inline-flex items-center justify-between rounded-md border px-2.5 py-2 text-xs font-semibold transition-colors ${
              hideNorthWall
                ? 'border-[#b83f0a] bg-[#fff5ef] text-[#b83f0a]'
                : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400'
            }`}
          >
            <span className="inline-flex items-center gap-1.5">
              <Scissors className="h-3.5 w-3.5" /> Ẩn tường Bắc (cắt dọc)
            </span>
            <span className="text-[10px] font-bold">{hideNorthWall ? 'BẬT' : 'TẮT'}</span>
          </button>

          <button
            type="button"
            onClick={() => setWireframe((v) => !v)}
            className={`inline-flex items-center justify-between rounded-md border px-2.5 py-2 text-xs font-semibold transition-colors ${
              wireframe
                ? 'border-zinc-950 bg-zinc-950 text-white'
                : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400'
            }`}
          >
            <span className="inline-flex items-center gap-1.5">
              <Grid className="h-3.5 w-3.5" /> Wireframe lưới
            </span>
            <span className="text-[10px] font-bold">{wireframe ? 'BẬT' : 'TẮT'}</span>
          </button>

          <div>
            <div className="flex items-center justify-between text-xs font-medium text-zinc-700">
              <span>Tách tầng (Exploded view)</span>
              <span className="font-bold tabular-nums">{explode.toFixed(1)} m</span>
            </div>
            <input
              type="range"
              min={0}
              max={6}
              step={0.2}
              value={explode}
              onChange={(e) => setExplode(parseFloat(e.target.value))}
              className="mt-1.5 w-full accent-zinc-950"
            />
          </div>
        </div>

        <div className="border-t border-zinc-100 pt-4">
          <h2 className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
            Thước đo 3D trực tiếp
          </h2>
          <div className="mt-2 flex gap-1.5">
            <button
              type="button"
              onClick={() => {
                setMeasureMode((v) => !v);
                setFirstPt(null);
              }}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-md border px-2.5 py-2 text-xs font-semibold ${
                measureMode
                  ? 'border-[#b83f0a] bg-[#b83f0a] text-white'
                  : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-950'
              }`}
            >
              <Ruler className="h-3.5 w-3.5" />
              {measureMode ? 'Đang đo (chọn 2 điểm)' : 'Bật thước đo'}
            </button>
            {(measure || firstPt) && (
              <button
                type="button"
                onClick={() => {
                  setFirstPt(null);
                  setMeasure(null);
                }}
                className="inline-flex items-center justify-center rounded-md border border-zinc-200 bg-white px-2 text-zinc-600 hover:border-red-500 hover:text-red-600"
                title="Xóa số đo"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          {measure && (
            <div className="mt-2 rounded-lg border border-[#f2c4ae] bg-[#fff5ef] p-2.5 text-[11px] tabular-nums">
              <div className="text-sm font-bold text-[#b83f0a]">
                D = {measure.dist.toFixed(2)} m
              </div>
              <div className="mt-0.5 text-zinc-600">
                ΔX {measure.dx.toFixed(2)} m · ΔY (cao) {measure.dy.toFixed(2)} m · ΔZ {measure.dz.toFixed(2)} m
              </div>
            </div>
          )}
          {measureMode && !measure && (
            <p className="mt-1.5 text-[11px] text-zinc-500">
              {firstPt ? 'Đã chọn điểm A. Click điểm B trên mô hình...' : 'Click điểm A trên bất kỳ tường, sàn hoặc bậc thang nào.'}
            </p>
          )}
        </div>
      </aside>

      {/* Center 3D Viewport */}
      <main className="relative flex min-w-0 flex-1 flex-col bg-[#f7f7f6]">
        <div className="pointer-events-none absolute top-3 right-3 left-3 z-10 flex items-center justify-between gap-2">
          <div className="pointer-events-auto inline-flex items-center gap-0.5 rounded-lg border border-zinc-300/90 bg-white/95 p-0.5 shadow-sm backdrop-blur">
            {(
              [
                { id: 'iso', label: 'Iso 3/4', icon: Box },
                { id: 'front', label: 'Mặt đứng', icon: Maximize2 },
                { id: 'section', label: 'Mặt cắt', icon: Scissors },
                { id: 'top', label: 'Từ trên', icon: Layers },
              ] as { id: CameraPreset; label: string; icon: React.ElementType }[]
            ).map((cp) => {
              const Icon = cp.icon;
              return (
                <button
                  key={cp.id}
                  type="button"
                  onClick={() => {
                    if (cp.id === 'section') setHideNorthWall(true);
                    applyCameraPreset(cp.id);
                  }}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold ${
                    cameraPreset === cp.id
                      ? 'bg-zinc-950 text-white'
                      : 'text-zinc-600 hover:text-zinc-950'
                  }`}
                >
                  <Icon className="h-3 w-3" /> {cp.label}
                </button>
              );
            })}
          </div>

          <div className="pointer-events-auto rounded-lg border border-zinc-200 bg-white/95 px-2.5 py-1 text-[11px] font-medium text-zinc-600 shadow-sm backdrop-blur">
            Hệ tọa độ: <strong className="text-zinc-950">glTF 2.0 (+Y up · mét)</strong>
          </div>
        </div>

        <div
          ref={mountRef}
          className={`h-full w-full ${measureMode ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'}`}
        />

        {loading && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-white/60 text-sm font-semibold text-zinc-700">
            Đang nạp mô hình 3D (.glb)...
          </div>
        )}
        {loadError && (
          <div className="absolute inset-x-6 bottom-6 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-xs font-medium text-red-700">
            {loadError}
          </div>
        )}
      </main>

      {/* Right Provenance & Spec Audit Inspector */}
      <aside className="flex w-[340px] shrink-0 flex-col overflow-y-auto border-l border-zinc-200 bg-white p-4 gap-4">
        <div>
          <h2 className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
            Kiểm định Topology & Tỷ lệ
          </h2>
          {audit ? (
            <div className="mt-2 rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-xs flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  glTF 2.0 · Blender {audit.blender_version}
                </span>
                <span className="text-[11px] text-zinc-500 tabular-nums">
                  {(audit.glb_verification.bytes / 1024).toFixed(0)} KB
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1 text-[11px] tabular-nums">
                <div>
                  <span className="text-zinc-500">Khối chính (D×R×C)</span>
                  <div className="font-bold text-zinc-950">
                    {audit.bbox_main_block_m.size_xyz[0]} × {audit.bbox_main_block_m.size_xyz[1]} × {audit.bbox_main_block_m.size_xyz[2]} m
                  </div>
                </div>
                <div>
                  <span className="text-zinc-500">Lưới / Non-manifold</span>
                  <div className="font-bold text-zinc-950">
                    {audit.glb_verification.mesh_count} meshes · {audit.non_manifold_objects.length} lỗi
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <p className="mt-2 text-xs text-zinc-500">
              {customModel ? 'Đang xem file .glb tự tải (không có audit.json đính kèm).' : 'Chưa có audit.json.'}
            </p>
          )}
        </div>

        {spec && (
          <>
            <div className="border-t border-zinc-100 pt-4">
              <h2 className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                Thông số từng tầng & Nguồn gốc
              </h2>
              <div className="mt-2 flex flex-col gap-2">
                {spec.floors.map((fl) => {
                  const tagInfo = TAG_STYLE[fl.height_tag ?? 'estimated_assumption'] ?? TAG_STYLE.estimated_assumption;
                  return (
                    <div key={fl.id} className="rounded-lg border border-zinc-200 p-2.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-zinc-950">{fl.label}</span>
                        <span className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${tagInfo.bg}`}>
                          {tagInfo.label}
                        </span>
                      </div>
                      <div className="mt-1 text-[11px] text-zinc-600 tabular-nums">
                        Dài: {(fl.x_max - fl.x_min).toFixed(2)} m
                        {fl.balcony_depth ? ` + ban công ${fl.balcony_depth.toFixed(2)} m` : ''}
                        {' · '}Cao sàn–sàn: {fl.gross_height.toFixed(2)} m (Z={fl.z_base.toFixed(2)} m)
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-zinc-100 pt-4">
              <h2 className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                Chú thích độ tin cậy số đo
              </h2>
              <div className="mt-2 flex flex-col gap-1.5 text-[11px]">
                {Object.entries(spec.global)
                  .filter(([k]) => ['main_width_y', 'main_length_x', 'upper_length_x', 'balcony_depth_x', 'ext_wall_thickness', 'slab_thickness'].includes(k))
                  .map(([k, v]) => {
                    const tagInfo = TAG_STYLE[v.tag ?? 'estimated_assumption'] ?? TAG_STYLE.estimated_assumption;
                    return (
                      <div key={k} className="flex items-center justify-between gap-2 rounded border border-zinc-100 bg-zinc-50/70 px-2 py-1">
                        <span className="truncate font-mono text-[10.5px] text-zinc-700">{k}</span>
                        <span className="shrink-0 font-bold text-zinc-950 tabular-nums">{v.value} m</span>
                        <span className={`shrink-0 rounded border px-1 py-0.5 text-[9.5px] font-semibold ${tagInfo.bg}`}>
                          {tagInfo.label}
                        </span>
                      </div>
                    );
                  })}
              </div>
            </div>

            {spec.post1996_renovation_ghost?.enabled && (
              <div className="rounded-lg border border-orange-200 bg-orange-50/80 p-3 text-[11px] text-orange-950">
                <div className="font-bold">Lưu ý khối cam mờ (Post-1996 Ref)</div>
                <p className="mt-1 leading-relaxed text-orange-900">
                  {spec.post1996_renovation_ghost.note}
                </p>
              </div>
            )}
          </>
        )}

        <div className="mt-auto border-t border-zinc-100 pt-3 text-[10.5px] leading-relaxed text-zinc-500">
          Sinh bằng pipeline <code className="text-zinc-800">tools/floorplan-pipeline/run_pipeline.py</code> bám theo knowledge base{' '}
          <code className="text-zinc-800">knowledge/floorplan-to-3d/</code>.
        </div>
      </aside>
    </div>
  );
};
