#!/usr/bin/env python3
"""
Deterministic schema validator & arithmetic closure checker for house-spec JSON (v1).
Enforces metric closure rules from the floorplan-to-3d knowledge base:
  - Chain-sum closure on X/Y zone splits
  - Main-block area closure (W x L == labeled_area)
  - Monotonic floor elevation stacking (z_base[i] + gross_height[i] == z_base[i+1])
  - Valid provenance tags (verified_plan / measured_scan_pixel / estimated_svm_facade / estimated_assumption)
"""

from __future__ import annotations

import json
import sys
from pathlib import Path
from typing import Any

VALID_TAGS = {
    "verified_plan",
    "measured_scan_pixel",
    "estimated_svm_facade",
    "estimated_assumption",
}

TOL = 0.02  # 2 cm tolerance for rounding in architectural drawings


def validate_spec(spec: dict[str, Any]) -> tuple[list[str], list[str], dict[str, Any]]:
    errors: list[str] = []
    warnings: list[str] = []

    for key in ("project", "units", "global", "floors"):
        if key not in spec:
            errors.append(f"Missing top-level field: {key}")
    if errors:
        return errors, warnings, {}

    if spec.get("units") != "meters":
        errors.append(f"units must be 'meters', got {spec.get('units')!r}")

    g = spec["global"]
    req_g = (
        "main_width_y",
        "main_length_x",
        "ext_wall_thickness",
        "int_wall_thickness",
        "slab_thickness",
        "parapet_height",
        "railing_height",
        "door_height",
    )
    for k in req_g:
        entry = g.get(k)
        if not isinstance(entry, dict) or not isinstance(entry.get("value"), (int, float)):
            errors.append(f"global.{k} must be {{value: number, tag: string}}")
            continue
        if entry["value"] <= 0:
            errors.append(f"global.{k}.value must be > 0, got {entry['value']}")
        tag = entry.get("tag")
        if tag not in VALID_TAGS:
            warnings.append(f"global.{k}.tag={tag!r} is not in {sorted(VALID_TAGS)}")

    if errors:
        return errors, warnings, {}

    w = float(g["main_width_y"]["value"])
    l_main = float(g["main_length_x"]["value"])
    area_computed = round(w * l_main, 2)

    # Optional explicit labeled_area closure check
    labeled_area = g.get("labeled_area_m2", {}).get("value") if isinstance(g.get("labeled_area_m2"), dict) else None
    if labeled_area is not None and abs(area_computed - float(labeled_area)) > 0.05:
        errors.append(
            f"Area closure failed: main_width_y ({w}) * main_length_x ({l_main}) = {area_computed} m² != labeled_area_m2 ({labeled_area} m²)"
        )

    # Optional chain-sum closure checks
    if "rear_zone_x" in g and "core_zone_x" in g and "front_zone_lower_x" in g:
        s_low = float(g["rear_zone_x"]["value"]) + float(g["core_zone_x"]["value"]) + float(g["front_zone_lower_x"]["value"])
        if abs(s_low - l_main) > TOL:
            errors.append(f"Lower chain-sum closure failed: rear+core+front_lower = {s_low:.3f} != main_length_x ({l_main:.3f})")
    if "upper_length_x" in g and "rear_zone_x" in g and "core_zone_x" in g and "front_zone_upper_x" in g:
        u_len = float(g["upper_length_x"]["value"])
        s_up = float(g["rear_zone_x"]["value"]) + float(g["core_zone_x"]["value"]) + float(g["front_zone_upper_x"]["value"])
        if abs(s_up - u_len) > TOL:
            errors.append(f"Upper chain-sum closure failed: rear+core+front_upper = {s_up:.3f} != upper_length_x ({u_len:.3f})")

    floors = spec["floors"]
    if not isinstance(floors, list) or len(floors) == 0:
        errors.append("floors must be a non-empty list")
        return errors, warnings, {}

    seen_ids: set[str] = set()
    prev_top = 0.0
    for idx, fl in enumerate(floors):
        fid = fl.get("id", f"floor_{idx}")
        if fid in seen_ids:
            errors.append(f"Duplicate floor id: {fid}")
        seen_ids.add(fid)

        zb = fl.get("z_base")
        gh = fl.get("gross_height")
        x0 = fl.get("x_min")
        x1 = fl.get("x_max")
        if not all(isinstance(v, (int, float)) for v in (zb, gh, x0, x1)):
            errors.append(f"Floor {fid} missing numeric z_base/gross_height/x_min/x_max")
            continue
        if idx == 0 and abs(zb) > TOL and fl.get("floor_kind") not in ("basement", "semi_basement"):
            warnings.append(f"Ground floor {fid} z_base={zb} (expected 0.00 sidewalk datum)")
        if idx == 0 and fl.get("floor_kind") in ("basement", "semi_basement") and zb >= 0:
            errors.append(f"Basement floor {fid} must have negative z_base, got {zb}")
        if idx > 0 and abs(zb - prev_top) > TOL:
            errors.append(f"Elevation gap/overlap at {fid}: z_base={zb:.3f} != previous top={prev_top:.3f}")
        if gh <= float(g["slab_thickness"]["value"]) + 1.8:
            errors.append(f"Floor {fid} gross_height={gh} too small for habitable floor")
        if x1 <= x0:
            errors.append(f"Floor {fid} invalid X span: [{x0}, {x1}]")
        prev_top = zb + gh

        # Tag check
        ht = fl.get("height_tag")
        if ht not in VALID_TAGS:
            warnings.append(f"Floor {fid} height_tag={ht!r} missing/non-standard")

        # Validate stair bounds
        st = fl.get("stair_up")
        if isinstance(st, dict):
            style = st.get("style")
            if style == "straight":
                if st["x1"] <= st["x0"] or st["y1"] <= st["y0"] or st.get("steps", 0) < 3:
                    errors.append(f"Floor {fid} invalid straight stair parameters")
            elif style == "l_shaped":
                for leg_name in ("short_leg", "main_leg"):
                    leg = st.get(leg_name, {})
                    if leg.get("x1", 0) <= leg.get("x0", 0) or leg.get("y1", 0) <= leg.get("y0", 0) or leg.get("steps", 0) < 2:
                        errors.append(f"Floor {fid} invalid l_shaped.{leg_name} parameters")
            else:
                errors.append(f"Floor {fid} unknown stair style: {style!r}")

    # Roof alignment check
    roof = spec.get("roof")
    if isinstance(roof, dict):
        if abs(float(roof["z_base"]) - prev_top) > TOL:
            errors.append(f"Roof z_base={roof['z_base']} != top floor top={prev_top:.3f}")

    # Count provenance coverage
    tag_counts = {t: 0 for t in sorted(VALID_TAGS)}
    for k, v in g.items():
        if isinstance(v, dict) and v.get("tag") in tag_counts:
            tag_counts[v["tag"]] += 1

    summary = {
        "project": spec["project"],
        "floors": len(floors),
        "main_footprint_m": [l_main, w],
        "main_area_m2": area_computed,
        "total_height_to_roof_slab_m": round(prev_top, 3),
        "global_tag_counts": tag_counts,
        "errors": len(errors),
        "warnings": len(warnings),
    }
    return errors, warnings, summary


def main() -> int:
    if len(sys.argv) < 2:
        print("Usage: python3 house_spec_schema.py <house-spec.json>", file=sys.stderr)
        return 2
    path = Path(sys.argv[1])
    spec = json.loads(path.read_text(encoding="utf-8"))
    errors, warnings, summary = validate_spec(spec)
    print(json.dumps(summary, indent=2, ensure_ascii=False))
    for w in warnings:
        print(f"[WARN] {w}")
    for e in errors:
        print(f"[ERROR] {e}", file=sys.stderr)
    if errors:
        return 1
    print("[OK] house-spec schema & arithmetic closure passed.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
