import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { CafeSimulation } from '../engine/cafeSimulation';
import {
  buildZoneEquipment,
  createActorRig,
  createArchBox,
  createArchitecturalFloorTexture,
  createFlowRibbonMesh,
  createFurnitureMesh,
  createMotorbikeMesh,
  type ActorRig,
} from '../scene/meshBuilders';
import type { LayoutPlan, ZoneId, ZoneRect } from '../types/simulation';

export type FloorViewMode = 'side_by_side' | 'stacked' | 'floor_0' | 'floor_1' | 'floor_2';
export type CameraAngle = 'iso' | 'top';

export interface SceneLayers {
  showFlows: boolean;
  showVisibilityLine: boolean;
  showUnderlay: boolean;
  showWifiPower: boolean;
  showHeatmap: boolean;
  showLabels: boolean;
}

interface CafeScene3DProps {
  layout: LayoutPlan;
  simRef: React.MutableRefObject<CafeSimulation>;
  isPlaying: boolean;
  speed: number;
  floorViewMode: FloorViewMode;
  cameraAngle: CameraAngle;
  layers: SceneLayers;
  selectedZoneKey: string | null;
  focusStageCode: string | null;
  highlightZoneId: ZoneId | null;
  onSelectZone: (zone: ZoneRect) => void;
}

interface ProjectedLabel {
  key: string;
  text: string;
  sub: string;
  accent: string;
  x: number;
  y: number;
  visible: boolean;
  isSelected: boolean;
  isBackstage: boolean;
}

interface ProjectedPulse {
  id: number;
  text: string;
  color: string;
  x: number;
  y: number;
  opacity: number;
}

function getFloorTransform(
  floor: number,
  layout: LayoutPlan,
  mode: FloorViewMode
): { ox: number; oy: number; oz: number; visible: boolean } {
  const numFloors = layout.floors.length;
  const maxW = Math.max(...layout.floors.map((fl) => fl.width));
  const spacingX = maxW + 2.6;

  if (mode === 'floor_0') {
    return { ox: -layout.floors[0].width / 2, oy: 0, oz: -layout.config.depth / 2, visible: floor === 0 };
  }
  if (mode === 'floor_1') {
    const fw = layout.floors[1]?.width ?? maxW;
    return { ox: -fw / 2, oy: 0, oz: -layout.config.depth / 2, visible: floor === 1 };
  }
  if (mode === 'floor_2') {
    const fw = layout.floors[2]?.width ?? maxW;
    return { ox: -fw / 2, oy: 0, oz: -layout.config.depth / 2, visible: floor === 2 };
  }
  if (mode === 'stacked') {
    const fw = layout.floors[floor]?.width ?? maxW;
    return {
      ox: -fw / 2,
      oy: floor * 4.35,
      oz: -layout.config.depth / 2,
      visible: true,
    };
  }
  // side_by_side
  const totalSpan = (numFloors - 1) * spacingX + maxW;
  return {
    ox: -totalSpan / 2 + floor * spacingX,
    oy: 0,
    oz: -layout.config.depth / 2,
    visible: true,
  };
}

export const CafeScene3D: React.FC<CafeScene3DProps> = ({
  layout,
  simRef,
  isPlaying,
  speed,
  floorViewMode,
  cameraAngle,
  layers,
  selectedZoneKey,
  focusStageCode,
  highlightZoneId,
  onSelectZone,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [labels, setLabels] = useState<ProjectedLabel[]>([]);
  const [pulses, setPulses] = useState<ProjectedPulse[]>([]);

  // Refs synced to props so animation loop stays lock-free at 60fps
  const propsRef = useRef({
    layout,
    isPlaying,
    speed,
    floorViewMode,
    cameraAngle,
    layers,
    selectedZoneKey,
    focusStageCode,
    highlightZoneId,
    onSelectZone,
  });
  propsRef.current = {
    layout,
    isPlaying,
    speed,
    floorViewMode,
    cameraAngle,
    layers,
    selectedZoneKey,
    focusStageCode,
    highlightZoneId,
    onSelectZone,
  };

  // Three.js scene objects kept in refs for rebuilds without remounting WebGLRenderer
  const threeRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.OrthographicCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    worldGroup: THREE.Group;
    flowGroup: THREE.Group;
    visGroup: THREE.Group;
    underlayGroup: THREE.Group;
    wifiGroup: THREE.Group;
    heatGroup: THREE.Group;
    dynamicGroup: THREE.Group;
    rainSystem: THREE.Points | null;
    zoneHitMeshes: { mesh: THREE.Mesh; zone: ZoneRect; highlightMat: THREE.MeshBasicMaterial }[];
    customerRigs: Map<string, ActorRig>;
    staffRigs: Map<string, ActorRig>;
    bikeMeshes: Map<string, THREE.Group>;
    spillBeacon: THREE.Mesh | null;
    desiredTarget: THREE.Vector3 | null;
    desiredZoom: number | null;
    desiredPosOffset: THREE.Vector3 | null;
  } | null>(null);

  // Initialize WebGLRenderer, Lights, Studio Ground & Animation Loop once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#ffffff');

    const w = container.clientWidth || 900;
    const h = container.clientHeight || 620;
    const aspect = w / h;
    const frustum = 14;
    const camera = new THREE.OrthographicCamera(
      (-frustum * aspect) / 2,
      (frustum * aspect) / 2,
      frustum / 2,
      -frustum / 2,
      -80,
      200
    );
    camera.position.set(22, 23, 24);
    camera.lookAt(0, 0, 1);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minZoom = 0.45;
    controls.maxZoom = 3.2;
    controls.maxPolarAngle = Math.PI / 2.15;
    controls.target.set(0, 0, 1.2);
    controls.update();

    // High-key Architectural Axonometric Lighting (Three.js r155+ physical units: ~PI total for pure crisp #ffffff paper white!)
    const ambient = new THREE.AmbientLight(0xffffff, 2.5);
    scene.add(ambient);

    const sun = new THREE.DirectionalLight(0xffffff, 0.9);
    sun.position.set(16, 30, 14);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 85;
    const d = 24;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0004;
    scene.add(sun);

    const fill = new THREE.DirectionalLight(0xffffff, 0.35);
    fill.position.set(-18, 16, -12);
    scene.add(fill);

    // Pure white architectural illustration ground receiving subtle gray wash shadow
    const shadowCatcher = new THREE.Mesh(
      new THREE.PlaneGeometry(160, 160),
      new THREE.ShadowMaterial({ opacity: 0.09 })
    );
    shadowCatcher.rotation.x = -Math.PI / 2;
    shadowCatcher.position.y = -0.17;
    shadowCatcher.receiveShadow = true;
    scene.add(shadowCatcher);

    const worldGroup = new THREE.Group();
    const flowGroup = new THREE.Group();
    const visGroup = new THREE.Group();
    const underlayGroup = new THREE.Group();
    const wifiGroup = new THREE.Group();
    const heatGroup = new THREE.Group();
    const dynamicGroup = new THREE.Group();

    scene.add(worldGroup);
    scene.add(flowGroup);
    scene.add(visGroup);
    scene.add(underlayGroup);
    scene.add(wifiGroup);
    scene.add(heatGroup);
    scene.add(dynamicGroup);

    // Rain particle system (activated in rain_parking recovery scenario!)
    const rainCount = 420;
    const rainPos = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      rainPos[i * 3] = (Math.random() - 0.5) * 14;
      rainPos[i * 3 + 1] = Math.random() * 6;
      rainPos[i * 3 + 2] = 3 + Math.random() * 9;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    const rainMat = new THREE.PointsMaterial({
      color: 0x3b82f6,
      size: 0.12,
      transparent: true,
      opacity: 0.72,
    });
    const rainSystem = new THREE.Points(rainGeo, rainMat);
    rainSystem.visible = false;
    scene.add(rainSystem);

    // Spill / WC recovery pulsing beacon
    const spillGeo = new THREE.RingGeometry(0.28, 0.52, 24);
    spillGeo.rotateX(-Math.PI / 2);
    const spillBeacon = new THREE.Mesh(
      spillGeo,
      new THREE.MeshBasicMaterial({
        color: 0xdc2626,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
      })
    );
    spillBeacon.visible = false;
    scene.add(spillBeacon);

    threeRef.current = {
      scene,
      camera,
      renderer,
      controls,
      worldGroup,
      flowGroup,
      visGroup,
      underlayGroup,
      wifiGroup,
      heatGroup,
      dynamicGroup,
      rainSystem,
      zoneHitMeshes: [],
      customerRigs: new Map(),
      staffRigs: new Map(),
      bikeMeshes: new Map(),
      spillBeacon,
      desiredTarget: null,
      desiredZoom: null,
      desiredPosOffset: null,
    };

    // Click Raycasting on Zones
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const handlePointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      const st = threeRef.current;
      if (!st) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, st.camera);
      const meshes = st.zoneHitMeshes.map((z) => z.mesh);
      const hits = raycaster.intersectObjects(meshes, false);
      if (hits.length > 0) {
        const match = st.zoneHitMeshes.find((z) => z.mesh === hits[0].object);
        if (match) {
          propsRef.current.onSelectZone(match.zone);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    // Resize Observer
    const ro = new ResizeObserver(() => {
      const cw = container.clientWidth || 800;
      const ch = container.clientHeight || 600;
      const asp = cw / ch;
      camera.left = (-frustum * asp) / 2;
      camera.right = (frustum * asp) / 2;
      camera.top = frustum / 2;
      camera.bottom = -frustum / 2;
      camera.updateProjectionMatrix();
      renderer.setSize(cw, ch);
    });
    ro.observe(container);

    // Cancel camera tween if user drags manually
    const onControlStart = () => {
      if (threeRef.current) {
        threeRef.current.desiredTarget = null;
        threeRef.current.desiredZoom = null;
        threeRef.current.desiredPosOffset = null;
      }
    };
    controls.addEventListener('start', onControlStart);

    // 60FPS Render + Discrete-Event Sync Loop
    let animId = 0;
    let lastTime = performance.now();
    let labelAccum = 0;
    const tempVec = new THREE.Vector3();

    const animate = (now: number) => {
      animId = requestAnimationFrame(animate);
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      const st = threeRef.current;
      if (!st) return;
      const p = propsRef.current;
      const sim = simRef.current;

      // Step simulation
      if (p.isPlaying) {
        sim.step(dt * p.speed);
      }

      // Smooth camera transition if requested
      if (st.desiredTarget) {
        st.controls.target.lerp(st.desiredTarget, 0.1);
        if (st.desiredPosOffset) {
          const goalPos = st.desiredTarget.clone().add(st.desiredPosOffset);
          st.camera.position.lerp(goalPos, 0.1);
        }
        if (st.desiredZoom !== null) {
          st.camera.zoom = THREE.MathUtils.lerp(st.camera.zoom, st.desiredZoom, 0.1);
          st.camera.updateProjectionMatrix();
        }
        if (
          st.controls.target.distanceTo(st.desiredTarget) < 0.06 &&
          (st.desiredZoom === null || Math.abs(st.camera.zoom - st.desiredZoom) < 0.02)
        ) {
          st.desiredTarget = null;
          st.desiredZoom = null;
          st.desiredPosOffset = null;
        }
      }

      // Sync Customers in 3D
      const activeCustIds = new Set<string>();
      for (const c of sim.customers) {
        activeCustIds.add(c.id);
        let rig = st.customerRigs.get(c.id);
        if (!rig) {
          rig = createActorRig(c.shirtHex, false);
          st.customerRigs.set(c.id, rig);
          st.dynamicGroup.add(rig.root);
        }
        const ft = getFloorTransform(c.floor, p.layout, p.floorViewMode);
        rig.root.visible = ft.visible;
        rig.root.position.set(ft.ox + c.x, ft.oy, ft.oz + c.z);
        rig.root.rotation.y = c.yaw;

        // Walk gait vs Seated posture
        if (c.state === 'seated') {
          rig.bodyGroup.position.y = -0.24;
          rig.leftLeg.rotation.x = -1.25;
          rig.rightLeg.rotation.x = -1.25;
          rig.leftArm.rotation.x = -0.65;
          rig.rightArm.rotation.x = -0.65;
        } else {
          rig.bodyGroup.position.y = 0;
          const moving = c.path.length > 0;
          const swing = moving ? Math.sin(c.walkPhase) * 0.55 : 0;
          rig.leftLeg.rotation.x = swing;
          rig.rightLeg.rotation.x = -swing;
          rig.leftArm.rotation.x = c.carryingDrink ? -0.9 : -swing * 0.7;
          rig.rightArm.rotation.x = c.carryingDrink ? -0.9 : swing * 0.7;
        }

        rig.trayMesh.visible = c.carryingDrink && c.state !== 'seated';
        rig.bagMesh.visible = c.carryingBag;
        rig.umbrellaGroup.visible = c.hasUmbrella;
        rig.pagerRing.visible = c.pagerBuzzing;
        if (c.pagerBuzzing) {
          const s = 1 + Math.sin(now * 0.015) * 0.28;
          rig.pagerRing.scale.set(s, s, 1);
        }
      }
      for (const [id, rig] of st.customerRigs.entries()) {
        if (!activeCustIds.has(id)) {
          st.dynamicGroup.remove(rig.root);
          st.customerRigs.delete(id);
        }
      }

      // Sync Staff in 3D (each staff role = 1 crisp signature color!)
      const activeStaffIds = new Set<string>();
      for (const sf of sim.staff) {
        activeStaffIds.add(sf.id);
        let rig = st.staffRigs.get(sf.id);
        if (!rig) {
          rig = createActorRig(sf.hex, true);
          st.staffRigs.set(sf.id, rig);
          st.dynamicGroup.add(rig.root);
        }
        const ft = getFloorTransform(sf.floor, p.layout, p.floorViewMode);
        rig.root.visible = ft.visible;
        rig.root.position.set(ft.ox + sf.x, ft.oy, ft.oz + sf.z);
        rig.root.rotation.y = sf.yaw;
        const moving = sf.path.length > 0;
        const swing = moving ? Math.sin(sf.walkPhase) * 0.55 : 0;
        rig.leftLeg.rotation.x = swing;
        rig.rightLeg.rotation.x = -swing;
        rig.leftArm.rotation.x = sf.holdingItem === 'tray' || sf.holdingItem === 'tablet' ? -0.85 : -swing * 0.7;
        rig.rightArm.rotation.x = sf.holdingItem === 'tray' || sf.holdingItem === 'tablet' ? -0.85 : swing * 0.7;
        rig.umbrellaGroup.visible = sf.holdingItem === 'umbrella';
        rig.tabletMesh.visible = sf.holdingItem === 'tablet';
        rig.trayMesh.visible = sf.holdingItem === 'tray';
        rig.cleanKit.visible = sf.holdingItem === 'cleaning';
      }
      for (const [id, rig] of st.staffRigs.entries()) {
        if (!activeStaffIds.has(id)) {
          st.dynamicGroup.remove(rig.root);
          st.staffRigs.delete(id);
        }
      }

      // Sync Motorbikes in Parking
      const ft0 = getFloorTransform(0, p.layout, p.floorViewMode);
      const activeBikeIds = new Set<string>();
      for (const [slotId, bike] of sim.bikes.entries()) {
        activeBikeIds.add(slotId);
        let bm = st.bikeMeshes.get(slotId);
        if (!bm) {
          bm = createMotorbikeMesh(bike.colorHex, bike.hasSunCover);
          st.bikeMeshes.set(slotId, bm);
          st.dynamicGroup.add(bm);
        }
        bm.visible = ft0.visible;
        bm.position.set(ft0.ox + bike.x, ft0.oy, ft0.oz + bike.z);
        bm.rotation.y = bike.rot;
      }
      for (const [slotId, bm] of st.bikeMeshes.entries()) {
        if (!activeBikeIds.has(slotId)) {
          st.dynamicGroup.remove(bm);
          st.bikeMeshes.delete(slotId);
        }
      }

      // Rain animation in rain_parking scenario
      if (st.rainSystem) {
        const isRaining = sim.scenario === 'rain_parking' && ft0.visible;
        st.rainSystem.visible = isRaining;
        if (isRaining) {
          st.rainSystem.position.set(ft0.ox + p.layout.config.width / 2, ft0.oy, ft0.oz + p.layout.config.depth * 0.5);
          const posAttr = st.rainSystem.geometry.getAttribute('position') as THREE.BufferAttribute;
          for (let i = 0; i < posAttr.count; i++) {
            let py = posAttr.getY(i) - dt * 9.5;
            if (py < 0) py = 6;
            posAttr.setY(i, py);
          }
          posAttr.needsUpdate = true;
        }
      }

      // Spill Recovery Beacon
      if (st.spillBeacon) {
        const sp = sim.spillAlertSpot;
        if (sp) {
          const sft = getFloorTransform(sp.floor, p.layout, p.floorViewMode);
          st.spillBeacon.visible = sft.visible;
          st.spillBeacon.position.set(sft.ox + sp.x, sft.oy + 0.06, sft.oz + sp.z);
          const pulse = 1 + Math.sin(now * 0.012) * 0.35;
          st.spillBeacon.scale.set(pulse, pulse, 1);
        } else {
          st.spillBeacon.visible = false;
        }
      }

      // Highlight selected or stage-focused zone pads (subtle monochrome architectural wash!)
      for (const item of st.zoneHitMeshes) {
        const isSel = item.zone.uniqueKey === p.selectedZoneKey;
        const isHi = item.zone.id === p.highlightZoneId;
        const isStageMatch =
          p.focusStageCode !== null && item.zone.stages.includes(p.focusStageCode);
        if (isSel || isHi) {
          item.highlightMat.opacity = 0.14 + Math.sin(now * 0.008) * 0.04;
        } else if (isStageMatch) {
          item.highlightMat.opacity = 0.1;
        } else {
          item.highlightMat.opacity = 0.0;
        }
      }

      // Layer visibility toggles
      st.flowGroup.visible = p.layers.showFlows;
      st.visGroup.visible = p.layers.showVisibilityLine;
      st.underlayGroup.visible = p.layers.showUnderlay;
      st.wifiGroup.visible = p.layers.showWifiPower;
      st.heatGroup.visible = p.layers.showHeatmap;

      // Update live Heatmap opacity based on current queue/parking pressure
      if (p.layers.showHeatmap) {
        const qLen = sim.customers.filter((c) => c.state === 'queuing' || c.state === 'ordering').length;
        const heatScale = Math.min(1.6, 0.65 + qLen * 0.16);
        st.heatGroup.children.forEach((ch) => {
          if (ch.name === 'queue-heat') {
            ch.scale.set(heatScale, 1, heatScale);
          }
        });
      }

      controls.update();
      renderer.render(scene, camera);

      // Update projected HTML callout labels & pulse chips at ~15fps to keep React silky fast
      labelAccum += dt;
      if (labelAccum >= 0.065) {
        labelAccum = 0;
        const cw = renderer.domElement.clientWidth;
        const ch = renderer.domElement.clientHeight;

        if (p.layers.showLabels) {
          const nextLabels: ProjectedLabel[] = [];
          for (const fl of p.layout.floors) {
            const ft = getFloorTransform(fl.floor, p.layout, p.floorViewMode);
            if (!ft.visible) continue;
            for (const z of fl.zones) {
              // Skip low-priority labels when viewing stacked or overview to keep 3D spotless
              if (z.id === 'queue' && p.focusStageCode !== 'S3') continue;
              if (p.floorViewMode === 'stacked' && z.id === 'stairs') continue;
              const yPin =
                z.id === 'pos' || z.id === 'bar' || z.id === 'pickup'
                  ? 1.85
                  : z.id === 'storage' || z.id === 'wc'
                    ? 2.05
                    : 1.25;
              tempVec.set(ft.ox + z.x + z.w / 2, ft.oy + yPin, ft.oz + z.z + z.d / 2);
              tempVec.project(camera);
              const rawX = (tempVec.x * 0.5 + 0.5) * cw;
              const rawY = (-tempVec.y * 0.5 + 0.5) * ch;
              const visible =
                tempVec.z < 1 &&
                rawX > 10 &&
                rawX < cw - 10 &&
                rawY > 75 &&
                rawY < ch - 110;
              const isSelected =
                z.uniqueKey === p.selectedZoneKey ||
                z.id === p.highlightZoneId ||
                (p.focusStageCode !== null && z.stages.includes(p.focusStageCode));
              nextLabels.push({
                key: z.uniqueKey,
                text: z.shortName,
                sub: z.metricsLabel,
                accent: z.accentHex,
                x: Math.max(74, Math.min(cw - 74, rawX)),
                y: Math.max(96, Math.min(ch - 125, rawY)),
                visible,
                isSelected,
                isBackstage: z.layer === 'backstage',
              });
            }
          }

          // Fast 2D repulsion pass to eliminate label overlap around Bar / POS / Storage
          const vis = nextLabels.filter((l) => l.visible);
          for (let pass = 0; pass < 3; pass++) {
            for (let i = 0; i < vis.length; i++) {
              for (let j = i + 1; j < vis.length; j++) {
                const a = vis[i];
                const b = vis[j];
                const dx = Math.abs(a.x - b.x);
                const dy = b.y - a.y;
                if (dx < 96 && Math.abs(dy) < 23) {
                  const push = (23 - Math.abs(dy)) * 0.55;
                  if (dy >= 0) {
                    a.y = Math.max(96, a.y - push);
                    b.y = Math.min(ch - 125, b.y + push);
                  } else {
                    a.y = Math.min(ch - 125, a.y + push);
                    b.y = Math.max(96, b.y - push);
                  }
                }
              }
            }
          }
          setLabels(nextLabels);
        } else {
          setLabels([]);
        }

        // Projected live event pulses (VietQR TingTing, Pager Buzz, Recovery!)
        const nextPulses: ProjectedPulse[] = [];
        for (const pl of sim.pulses) {
          const ft = getFloorTransform(pl.floor, p.layout, p.floorViewMode);
          if (!ft.visible) continue;
          const progress = pl.age / pl.maxAge;
          tempVec.set(
            ft.ox + pl.x,
            ft.oy + 2.55 + progress * 0.9,
            ft.oz + pl.z
          );
          tempVec.project(camera);
          const sx = Math.max(76, Math.min(cw - 76, (tempVec.x * 0.5 + 0.5) * cw));
          const sy = Math.max(98, Math.min(ch - 135, (-tempVec.y * 0.5 + 0.5) * ch));
          nextPulses.push({
            id: pl.id,
            text: pl.label,
            color: pl.color,
            x: sx,
            y: sy,
            opacity: Math.max(0, 1 - progress * progress),
          });
        }
        setPulses(nextPulses);
      }
    };

    animId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      controls.removeEventListener('start', onControlStart);
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [simRef]);

  // Rebuild static architectural meshes whenever layout or floorViewMode changes
  useEffect(() => {
    const st = threeRef.current;
    if (!st) return;

    const clearGroup = (grp: THREE.Group) => {
      while (grp.children.length > 0) {
        grp.remove(grp.children[0]);
      }
    };

    clearGroup(st.worldGroup);
    clearGroup(st.flowGroup);
    clearGroup(st.visGroup);
    clearGroup(st.underlayGroup);
    clearGroup(st.wifiGroup);
    clearGroup(st.heatGroup);
    st.zoneHitMeshes = [];

    const texLoader = new THREE.TextureLoader();

    const slabSideMat = new THREE.MeshLambertMaterial({ color: 0xe4e4e7 });
    const inkMat = new THREE.LineBasicMaterial({ color: 0x18181b });
    const softInkMat = new THREE.LineBasicMaterial({ color: 0x71717a });

    for (const fl of layout.floors) {
      const ft = getFloorTransform(fl.floor, layout, floorViewMode);
      if (!ft.visible) continue;

      const fGroup = new THREE.Group();
      fGroup.position.set(ft.ox, ft.oy, ft.oz);
      st.worldGroup.add(fGroup);

      // 1. Pure White Architectural Floor Slab with Bold Black Ink Perimeter
      const floorTex = createArchitecturalFloorTexture(fl.width, fl.depth, false);
      const slabTopMat = new THREE.MeshLambertMaterial({
        map: floorTex,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1,
      });
      const slabGeo = new THREE.BoxGeometry(fl.width, 0.16, fl.depth);
      const slab = new THREE.Mesh(slabGeo, [
        slabSideMat,
        slabSideMat,
        slabTopMat,
        slabSideMat,
        slabSideMat,
        slabSideMat,
      ]);
      slab.position.set(fl.width / 2, -0.08, fl.depth / 2);
      slab.receiveShadow = true;
      fGroup.add(slab);
      const slabOutline = new THREE.LineSegments(new THREE.EdgesGeometry(slabGeo), inkMat);
      slabOutline.position.copy(slab.position);
      fGroup.add(slabOutline);

      // Optional CAD Floorplan Underlay Plane right on top of the white slab!
      const base = import.meta.env.BASE_URL;
      const underlaySrc =
        layout.config.customFloorplanUrl ||
        (layout.config.useSampleUnderlay
          ? fl.floor === 0
            ? `${base}floorplans/sample-gf.jpg`
            : `${base}floorplans/sample-f1.jpg`
          : null);
      if (underlaySrc) {
        const uTex = texLoader.load(underlaySrc);
        uTex.colorSpace = THREE.SRGBColorSpace;
        const uPlane = new THREE.Mesh(
          new THREE.PlaneGeometry(fl.width, fl.depth),
          new THREE.MeshBasicMaterial({
            map: uTex,
            transparent: true,
            opacity: 0.34,
            depthWrite: false,
          })
        );
        uPlane.rotation.x = -Math.PI / 2;
        uPlane.position.set(ft.ox + fl.width / 2, ft.oy + 0.012, ft.oz + fl.depth / 2);
        st.underlayGroup.add(uPlane);
      }

      // 2. B&W Architectural Cutaway Perimeter Walls with Medium-Gray Pochée Top Cap (Reference Image Style!)
      const wallT = 0.16;
      const rearH = 2.0;
      const lowH = 0.56;

      // Rear wall (z = 0)
      const rearWall = createArchBox(fl.width, rearH, wallT, { cutWallCap: true });
      rearWall.position.set(fl.width / 2, rearH / 2, wallT / 2);
      fGroup.add(rearWall);

      // Left wall (x = 0) — White cutaway base + Black-ink architectural storefront window mullions!
      const leftWallLower = createArchBox(wallT, 0.72, fl.depth, { cutWallCap: true });
      leftWallLower.position.set(wallT / 2, 0.36, fl.depth / 2);
      fGroup.add(leftWallLower);

      // Architectural window frame & vertical mullions along left wall
      const leftTopBeam = createArchBox(wallT, 0.14, fl.depth, { cutWallCap: true });
      leftTopBeam.position.set(wallT / 2, 1.93, fl.depth / 2);
      fGroup.add(leftTopBeam);
      const mullionCount = Math.max(4, Math.floor(fl.depth / 1.5));
      for (let m = 0; m <= mullionCount; m++) {
        const mz = 0.15 + (m / mullionCount) * (fl.depth - 0.3);
        const mullion = createArchBox(0.05, 1.16, 0.05, { fill: 'charcoal' });
        mullion.position.set(wallT / 2, 1.3, mz);
        fGroup.add(mullion);
      }

      // Right cutaway wall (x = fl.width)
      const rightLen = fl.depth - (layout.config.shape === 'corner_chamfer' ? 1.75 : 0);
      const rightLow = createArchBox(wallT, lowH, rightLen, { cutWallCap: true });
      rightLow.position.set(fl.width - wallT / 2, lowH / 2, rightLen / 2);
      fGroup.add(rightLow);

      // Front facade wall with EXACT open entrance doorway on Ground Floor matching A* NavGrid!
      if (fl.floor === 0) {
        const doorX = layout.waypoints.doorOutside.x;
        const doorHalfW = 1.15;
        const leftSegW = Math.max(0.2, doorX - doorHalfW);
        const leftFront = createArchBox(leftSegW, lowH, wallT, { cutWallCap: true });
        leftFront.position.set(leftSegW / 2, lowH / 2, fl.depth - wallT / 2);
        fGroup.add(leftFront);

        // Glass mullion strip above left storefront sill
        const sfPostCount = Math.max(2, Math.floor(leftSegW / 1.2));
        for (let m = 0; m <= sfPostCount; m++) {
          const mx = 0.12 + (m / sfPostCount) * (leftSegW - 0.24);
          const post = createArchBox(0.05, 0.85, 0.05, { fill: 'charcoal' });
          post.position.set(mx, lowH + 0.425, fl.depth - wallT / 2);
          fGroup.add(post);
        }

        const rightSegStart = doorX + doorHalfW;
        const rightSegW = fl.width - rightSegStart;
        if (rightSegW > 0.35 && layout.config.shape !== 'corner_chamfer') {
          const rightFront = createArchBox(rightSegW, lowH, wallT, { cutWallCap: true });
          rightFront.position.set(
            rightSegStart + rightSegW / 2,
            lowH / 2,
            fl.depth - wallT / 2
          );
          fGroup.add(rightFront);
        }
      } else {
        // Upper floor solid front cutaway wall
        const frontW = fl.hasVoidCorner ? fl.width - 2.35 : fl.width;
        const frontWall = createArchBox(frontW, lowH, wallT, { cutWallCap: true });
        frontWall.position.set(frontW / 2, lowH / 2, fl.depth - wallT / 2);
        fGroup.add(frontWall);
      }

      // Diagonal corner entrance threshold line (matches 3047mm corner facade in B&W!)
      if (layout.config.shape === 'corner_chamfer') {
        const diagLen = 2.65;
        const diagBar = createArchBox(
          diagLen,
          fl.floor === 0 ? 0.04 : 0.65,
          0.06,
          { fill: fl.floor === 0 ? 'charcoal' : 'glass' }
        );
        diagBar.position.set(fl.width - 1.15, fl.floor === 0 ? 0.02 : 0.34, fl.depth - 0.85);
        diagBar.rotation.y = 0.58;
        fGroup.add(diagBar);
      }

      // Upper floor void balcony cutout with B&W architectural glass railing
      if (fl.hasVoidCorner) {
        const voidPlate = new THREE.Mesh(
          new THREE.PlaneGeometry(2.3, 2.1),
          new THREE.MeshBasicMaterial({ color: 0xffffff })
        );
        voidPlate.rotation.x = -Math.PI / 2;
        voidPlate.position.set(fl.width - 1.25, 0.015, fl.depth - 1.15);
        fGroup.add(voidPlate);
        const rail1 = createArchBox(2.3, 0.9, 0.05, { fill: 'glass' });
        rail1.position.set(fl.width - 1.25, 0.45, fl.depth - 2.2);
        fGroup.add(rail1);
        const rail2 = createArchBox(0.05, 0.9, 2.1, { fill: 'glass' });
        rail2.position.set(fl.width - 2.4, 0.45, fl.depth - 1.15);
        fGroup.add(rail2);
      }

      // 3. Outdoor Parking Apron & Crisp Black-Ink Motorbike Bays (Ground Floor Only)
      if (fl.floor === 0) {
        const pDepth = layout.config.parkingDepth;
        const parkTex = createArchitecturalFloorTexture(fl.width, pDepth, true);
        const parkGeo = new THREE.BoxGeometry(fl.width, 0.12, pDepth);
        const parkSlab = new THREE.Mesh(parkGeo, [
          slabSideMat,
          slabSideMat,
          new THREE.MeshLambertMaterial({ map: parkTex }),
          slabSideMat,
          slabSideMat,
          slabSideMat,
        ]);
        parkSlab.position.set(fl.width / 2, -0.09, fl.depth + pDepth / 2);
        parkSlab.receiveShadow = true;
        fGroup.add(parkSlab);
        const parkOutline = new THREE.LineSegments(new THREE.EdgesGeometry(parkGeo), inkMat);
        parkOutline.position.copy(parkSlab.position);
        fGroup.add(parkOutline);

        // Architectural white-and-black sidewalk curb & street columns (like reference image!)
        const curb = createArchBox(fl.width, 0.06, 0.14, { fill: 'gray' });
        curb.position.set(fl.width / 2, 0.01, fl.depth + pDepth - 0.07);
        fGroup.add(curb);

        // Two architectural corner street bollards/columns like the reference drawing!
        [0.2, fl.width - 0.2].forEach((px) => {
          const col = createArchBox(0.28, 1.35, 0.28, { cutWallCap: true });
          col.position.set(px, 0.675, fl.depth + pDepth - 0.22);
          fGroup.add(col);
        });

        for (const slot of layout.parkingSlots) {
          const bayEdge = new THREE.EdgesGeometry(new THREE.PlaneGeometry(0.76, 1.32));
          const bayLine = new THREE.LineSegments(
            bayEdge,
            slot.lane === 'takeaway' ? inkMat : softInkMat
          );
          bayLine.rotation.x = -Math.PI / 2;
          bayLine.position.set(slot.x, 0.016, slot.z);
          fGroup.add(bayLine);
        }
      }

      // 4. Functional Zone Pads (Clickable — purely monochrome ink border!) + Equipment Meshes
      for (const z of fl.zones) {
        const padMat = new THREE.MeshBasicMaterial({
          color: 0x18181b,
          transparent: true,
          opacity: 0.0,
          depthWrite: false,
        });
        const pad = new THREE.Mesh(new THREE.PlaneGeometry(z.w, z.d), padMat);
        pad.rotation.x = -Math.PI / 2;
        pad.position.set(ft.ox + z.x + z.w / 2, ft.oy + 0.018, ft.oz + z.z + z.d / 2);
        st.worldGroup.add(pad);
        st.zoneHitMeshes.push({ mesh: pad, zone: z, highlightMat: padMat });

        // Crisp subtle hairline architectural zone perimeter
        const border = new THREE.LineSegments(
          new THREE.EdgesGeometry(new THREE.PlaneGeometry(z.w, z.d)),
          new THREE.LineBasicMaterial({
            color: 0x71717a,
            transparent: true,
            opacity: 0.26,
          })
        );
        border.rotation.x = -Math.PI / 2;
        border.position.set(z.x + z.w / 2, 0.017, z.z + z.d / 2);
        fGroup.add(border);

        // B&W Line-Art 3D Equipment Blocks inside each zone
        const equip = buildZoneEquipment(z);
        fGroup.add(equip);

        // Frontstage vs Backstage Visibility Layer overlay (clean architectural gray wash + dashed ink line!)
        if (z.layer === 'backstage') {
          const backPad = new THREE.Mesh(
            new THREE.PlaneGeometry(z.w, z.d),
            new THREE.MeshBasicMaterial({
              color: 0x18181b,
              transparent: true,
              opacity: 0.08,
              depthWrite: false,
            })
          );
          backPad.rotation.x = -Math.PI / 2;
          backPad.position.set(ft.ox + z.x + z.w / 2, ft.oy + 0.02, ft.oz + z.z + z.d / 2);
          st.visGroup.add(backPad);

          const lovLine = createFlowRibbonMesh(
            [
              { x: z.x, z: z.z + z.d + 0.04 },
              { x: z.x + z.w, z: z.z + z.d + 0.04 },
            ],
            'backstage',
            0.028
          );
          lovLine.position.set(ft.ox, ft.oy, ft.oz);
          st.visGroup.add(lovLine);
        }
      }

      // 5. Crisp B&W Architectural Furniture Items
      for (const furn of fl.furniture) {
        const fMesh = createFurnitureMesh(furn);
        fMesh.position.set(furn.x, 0, furn.z);
        fMesh.rotation.y = furn.rotation;
        fGroup.add(fMesh);

        // Wall Power Outlet markers for Wifi/Power layer
        if (furn.hasPower) {
          const plugRing = new THREE.Mesh(
            new THREE.RingGeometry(0.14, 0.22, 16),
            new THREE.MeshBasicMaterial({
              color: 0x18181b,
              transparent: true,
              opacity: 0.55,
              side: THREE.DoubleSide,
            })
          );
          plugRing.rotation.x = -Math.PI / 2;
          plugRing.position.set(ft.ox + furn.x, ft.oy + 0.028, ft.oz + furn.z);
          st.wifiGroup.add(plugRing);
        }
      }

      // 6. Crisp Monochrome Technical Flow Lines on Floor
      for (const fp of fl.flowPaths) {
        const ribbon = createFlowRibbonMesh(fp.points, fp.type, 0.024);
        ribbon.position.set(ft.ox, ft.oy, ft.oz);
        st.flowGroup.add(ribbon);
      }

      // 7. Wi-Fi Mesh Coverage Rings (clean monochrome technical rings)
      for (const node of fl.wifiNodes) {
        [1.8, 3.2].forEach((rad, i) => {
          const wRing = new THREE.Mesh(
            new THREE.RingGeometry(rad - 0.04, rad, 36),
            new THREE.MeshBasicMaterial({
              color: 0x3f3f46,
              transparent: true,
              opacity: i === 0 ? 0.35 : 0.18,
              side: THREE.DoubleSide,
              depthWrite: false,
            })
          );
          wRing.rotation.x = -Math.PI / 2;
          wRing.position.set(ft.ox + node.x, ft.oy + 0.03, ft.oz + node.z);
          st.wifiGroup.add(wRing);
        });
      }

      // 8. Bottleneck Heatmap Rings on Ground Floor
      if (fl.floor === 0) {
        const hotspots = [
          { name: 'queue-heat', pt: layout.waypoints.posCustomer, color: 0x18181b, r: 1.1 },
          { name: 'pickup-heat', pt: layout.waypoints.pickupCustomer, color: 0x52525b, r: 0.9 },
          { name: 'park-heat', pt: layout.waypoints.doorOutside, color: 0x3f3f46, r: 1.05 },
        ];
        for (const hs of hotspots) {
          const disk = new THREE.Mesh(
            new THREE.CircleGeometry(hs.r, 28),
            new THREE.MeshBasicMaterial({
              color: hs.color,
              transparent: true,
              opacity: 0.14,
              depthWrite: false,
            })
          );
          disk.name = hs.name;
          disk.rotation.x = -Math.PI / 2;
          disk.position.set(ft.ox + hs.pt.x, ft.oy + 0.032, ft.oz + hs.pt.z);
          st.heatGroup.add(disk);
        }
      }
    }

    // Add Stair-Connector Arc between Floor 0 and Floor 1 in side_by_side mode
    if (floorViewMode === 'side_by_side' && layout.floors.length >= 2) {
      const ft0 = getFloorTransform(0, layout, floorViewMode);
      const ft1 = getFloorTransform(1, layout, floorViewMode);
      const pStart = new THREE.Vector3(
        ft0.ox + layout.waypoints.stairsBottom.x,
        0.5,
        ft0.oz + layout.waypoints.stairsBottom.z
      );
      const pEnd = new THREE.Vector3(
        ft1.ox + layout.waypoints.stairsTop.x,
        0.5,
        ft1.oz + layout.waypoints.stairsTop.z
      );
      const pMid = pStart.clone().lerp(pEnd, 0.5);
      pMid.y = 2.6;
      const curve = new THREE.QuadraticBezierCurve3(pStart, pMid, pEnd);
      const curveGeo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(28));
      const line = new THREE.Line(
        curveGeo,
        new THREE.LineDashedMaterial({
          color: 0x52525b,
          dashSize: 0.35,
          gapSize: 0.2,
        })
      );
      line.computeLineDistances();
      st.worldGroup.add(line);
    }

    // Re-frame camera cleanly when floor layout or view mode changes
    const numVisible =
      floorViewMode === 'side_by_side' ? layout.floors.length : 1;
    const desiredZoom =
      floorViewMode === 'side_by_side' && numVisible >= 2
        ? numVisible === 3
          ? 0.52
          : 0.72
        : floorViewMode === 'stacked' && layout.floors.length >= 2
          ? 0.76
          : 0.96;

    const targetY =
      floorViewMode === 'stacked' ? (layout.floors.length - 1) * 1.9 : 0.2;
    st.desiredTarget = new THREE.Vector3(0, targetY, 1.0);
    st.desiredZoom = desiredZoom;
    st.desiredPosOffset =
      cameraAngle === 'top'
        ? new THREE.Vector3(0.01, 32, 0.01)
        : new THREE.Vector3(22, 23, 24);
  }, [layout, floorViewMode, cameraAngle]);

  // Smooth camera glide when focusing a Stage (S1..S7) or highlighting a specific Zone from Inventory
  useEffect(() => {
    const st = threeRef.current;
    if (!st) return;

    if (!highlightZoneId && !focusStageCode) {
      const numVisible =
        floorViewMode === 'side_by_side' ? layout.floors.length : 1;
      const desiredZoom =
        floorViewMode === 'side_by_side' && numVisible >= 2
          ? numVisible === 3
            ? 0.52
            : 0.72
          : floorViewMode === 'stacked' && layout.floors.length >= 2
            ? 0.76
            : 0.96;
      const targetY =
        floorViewMode === 'stacked' ? (layout.floors.length - 1) * 1.9 : 0.2;
      st.desiredTarget = new THREE.Vector3(0, targetY, 1.0);
      st.desiredZoom = desiredZoom;
      return;
    }

    let targetZone: ZoneRect | undefined;
    if (highlightZoneId) {
      targetZone = layout.floors
        .flatMap((fl) => fl.zones)
        .find((z) => z.id === highlightZoneId);
    } else if (focusStageCode) {
      const stageZonePref: Record<string, ZoneId> = {
        S1: 'entrance',
        S2: 'parking',
        S3: 'pos',
        S4: 'pos',
        S5: 'bar',
        S6: layout.floors.length > 1 ? 'seating_wfh' : 'seating_casual',
        S7: 'parking',
      };
      const prefId = stageZonePref[focusStageCode];
      targetZone = layout.floors
        .flatMap((fl) => fl.zones)
        .find((z) => z.id === prefId);
    }

    if (!targetZone) return;
    const ft = getFloorTransform(targetZone.floor, layout, floorViewMode);
    if (!ft.visible) return;
    st.desiredTarget = new THREE.Vector3(
      ft.ox + targetZone.x + targetZone.w / 2,
      ft.oy + 0.6,
      ft.oz + targetZone.z + targetZone.d / 2
    );
    st.desiredZoom = 1.32;
  }, [focusStageCode, highlightZoneId, layout, floorViewMode]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-white select-none">
      <div ref={mountRef} className="h-full w-full cursor-grab active:cursor-grabbing" />

      {/* Projected 3D Zone Labels (Clean B&W Architectural Callouts!) */}
      {layers.showLabels && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {labels.map((lb) =>
            lb.visible ? (
              <div
                key={lb.key}
                style={{
                  transform: `translate(-50%, -100%) translate(${lb.x}px, ${lb.y}px)`,
                }}
                className={`absolute top-0 left-0 flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10.5px] font-semibold whitespace-nowrap transition-opacity ${
                  lb.isSelected
                    ? 'z-20 border-zinc-950 bg-zinc-950 text-white shadow-sm'
                    : lb.isBackstage
                      ? 'z-10 border-zinc-900 bg-zinc-100/95 text-zinc-900'
                      : 'z-10 border-zinc-300 bg-white/95 text-zinc-900'
                }`}
              >
                <span
                  className={`inline-block h-1.5 w-1.5 shrink-0 rounded-full ${
                    lb.isSelected ? 'bg-white' : lb.isBackstage ? 'bg-zinc-600' : 'bg-zinc-900'
                  }`}
                />
                <span>{lb.text}</span>
                {lb.isSelected && (
                  <span className="text-[10px] font-medium text-zinc-300">
                    · {lb.sub}
                  </span>
                )}
              </div>
            ) : null
          )}
        </div>
      )}

      {/* Projected Live Operational Pulses (VietQR TingTing, Thẻ rung, Recovery) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {pulses.map((pl) => (
          <div
            key={pl.id}
            style={{
              transform: `translate(-50%, -100%) translate(${pl.x}px, ${pl.y}px)`,
              opacity: pl.opacity,
              backgroundColor: pl.color,
            }}
            className="absolute top-0 left-0 z-30 rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white shadow-sm whitespace-nowrap"
          >
            {pl.text}
          </div>
        ))}
      </div>
    </div>
  );
};
