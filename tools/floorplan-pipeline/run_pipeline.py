#!/usr/bin/env python3
"""
End-to-end reusable Floorplan-to-3D CLI runner:
  1. Validates house-spec JSON schema & arithmetic closure (fail-closed)
  2. Executes headless Blender 5.3 parametric builder (build_from_spec.py)
  3. Verifies audit.json (0 non-manifold, exact metric bbox, valid glTF 2.0 header)
  4. Optionally copies <slug>.glb, spec.json, and audit.json into public/models/ for the web viewer

Usage:
  python3 tools/floorplan-pipeline/run_pipeline.py \
    --spec models/49-pho-duc-chinh/house-spec.json \
    --out models/49-pho-duc-chinh \
    --slug 49-pho-duc-chinh \
    [--skip-renders] [--publish-public]
"""

from __future__ import annotations

import argparse
import json
import shutil
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parent.parent
BLENDER_BIN = "/Applications/Blender.app/Contents/MacOS/Blender"


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--spec", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--slug", required=True)
    ap.add_argument("--skip-renders", action="store_true")
    ap.add_argument("--samples", type=int, default=32)
    ap.add_argument("--publish-public", action="store_true")
    args = ap.parse_args()

    spec_path = Path(args.spec).resolve()
    out_dir = Path(args.out).resolve()

    # Step 1: Validate spec & arithmetic closure
    print("[1/3] Validating house-spec schema & arithmetic closure...")
    val = subprocess.run([sys.executable, str(HERE / "house_spec_schema.py"), str(spec_path)], check=False)
    if val.returncode != 0:
        print("FAILED schema validation — aborting before Blender (fail-closed).", file=sys.stderr)
        return 1

    # Step 2: Run headless Blender 5.3
    print("[2/3] Running headless Blender 5.3 parametric builder...")
    blender = shutil.which("blender") or BLENDER_BIN
    if not Path(blender).exists():
        print(f"Blender binary not found at {blender}", file=sys.stderr)
        return 2
    cmd = [
        blender, "--background",
        "--python", str(HERE / "build_from_spec.py"),
        "--python-exit-code", "1",
        "--",
        "--spec", str(spec_path),
        "--out", str(out_dir),
        "--slug", args.slug,
        "--samples", str(args.samples),
    ]
    if args.skip_renders:
        cmd.append("--skip-renders")
    bld = subprocess.run(cmd, check=False, stdout=subprocess.DEVNULL)
    if bld.returncode != 0:
        print("FAILED Blender build.", file=sys.stderr)
        return 1

    # Step 3: Verify audit.json tolerances
    print("[3/3] Checking audit.json tolerances...")
    audit_path = out_dir / "audit.json"
    audit = json.loads(audit_path.read_text(encoding="utf-8"))
    exp_x, exp_y = audit["expected_main_block_xy_m"]
    got_x, got_y, got_z = audit["bbox_main_block_m"]["size_xyz"]
    dx, dy = abs(got_x - exp_x), abs(got_y - exp_y)
    ok_nm = len(audit["non_manifold_objects"]) == 0
    ok_sc = len(audit["non_unit_scale_objects"]) == 0
    ok_glb = audit["glb_verification"]["magic"] == "glTF" and audit["glb_verification"]["version"] == 2
    ok_bbox = dx <= 0.005 and dy <= 0.005
    print(f"  bbox X/Y: {got_x:.3f} x {got_y:.3f} m (expected {exp_x:.3f} x {exp_y:.3f} m, err={dx:.4f}/{dy:.4f}) -> {'OK' if ok_bbox else 'FAIL'}")
    print(f"  height Z: {got_z:.3f} m | non-manifold: {len(audit['non_manifold_objects'])} | non-unit scale: {len(audit['non_unit_scale_objects'])}")
    print(f"  glb: {audit['glb_verification']['bytes']} bytes, v{audit['glb_verification']['version']}, {audit['glb_verification']['mesh_count']} meshes -> {'OK' if ok_glb else 'FAIL'}")
    if not (ok_nm and ok_sc and ok_glb and ok_bbox):
        return 1

    if args.publish_public:
        pub = REPO / "public" / "models" / args.slug
        pub.mkdir(parents=True, exist_ok=True)
        shutil.copy2(out_dir / f"{args.slug}.glb", pub / f"{args.slug}.glb")
        shutil.copy2(spec_path, pub / "house-spec.json")
        shutil.copy2(audit_path, pub / "audit.json")
        print(f"  published to {pub}")

    print("[DONE] Pipeline succeeded cleanly.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
