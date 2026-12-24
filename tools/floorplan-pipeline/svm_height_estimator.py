#!/usr/bin/env python3
"""
Single View Metrology (Criminisi et al., IJCV 2000) height estimator for uncalibrated facade photos.
Given two horizontal facade lines (defining the vanishing line), two vertical edges (vertical VP),
and one known vertical reference segment (e.g., railing height or door height), computes rectified
floor-to-floor heights and first-order sensitivity intervals.

Usage:
  python3 svm_height_estimator.py <measurements.json>
"""

from __future__ import annotations

import json
import sys
from pathlib import Path
from typing import Any

import numpy as np


def line_from_pts(p1: list[float], p2: list[float]) -> np.ndarray:
    return np.cross([p1[0], p1[1], 1.0], [p2[0], p2[1], 1.0])


def intersect(l1: np.ndarray, l2: np.ndarray) -> np.ndarray:
    p = np.cross(l1, l2)
    if abs(p[2]) < 1e-9:
        return np.array([np.inf, np.inf])
    return p[:2] / p[2]


def cross_ratio_height(y_base: float, y_top: float, y_ref_top: float, y_vp_v: float, h_ref_m: float) -> float:
    if not np.isfinite(y_vp_v):
        return h_ref_m * (y_top - y_base) / (y_ref_top - y_base)
    return h_ref_m * ((y_top - y_base) * (y_vp_v - y_ref_top)) / ((y_ref_top - y_base) * (y_vp_v - y_top))


def estimate(cfg: dict[str, Any]) -> dict[str, Any]:
    v_left = line_from_pts(cfg["vertical_edges"][0][0], cfg["vertical_edges"][0][1])
    v_right = line_from_pts(cfg["vertical_edges"][1][0], cfg["vertical_edges"][1][1])
    vp_v = intersect(v_left, v_right)

    ref = cfg["reference"]
    h_nom = float(ref["height_m"])
    h_tol = float(ref.get("uncertainty_m", 0.05))

    results = {}
    for seg in cfg["segments"]:
        name = seg["name"]
        yb, yt = float(seg["y_base"]), float(seg["y_top"])
        est_nom = cross_ratio_height(ref["y_base"], yt, ref["y_top"], float(vp_v[1]), h_nom) - \
                  cross_ratio_height(ref["y_base"], yb, ref["y_top"], float(vp_v[1]), h_nom)
        est_lo = cross_ratio_height(ref["y_base"], yt, ref["y_top"], float(vp_v[1]), max(0.05, h_nom - h_tol)) - \
                 cross_ratio_height(ref["y_base"], yb, ref["y_top"], float(vp_v[1]), max(0.05, h_nom - h_tol))
        est_hi = cross_ratio_height(ref["y_base"], yt, ref["y_top"], float(vp_v[1]), h_nom + h_tol) - \
                 cross_ratio_height(ref["y_base"], yb, ref["y_top"], float(vp_v[1]), h_nom + h_tol)
        lo, hi = min(est_lo, est_hi), max(est_lo, est_hi)
        results[name] = {
            "height_m": round(abs(est_nom), 2),
            "range_m": [round(abs(lo), 2), round(abs(hi), 2)],
            "uncertainty_plus_minus_m": round(0.5 * abs(hi - lo), 2),
        }

    return {
        "vp_vertical_px": [round(float(vp_v[0]), 1) if np.isfinite(vp_v[0]) else None,
                           round(float(vp_v[1]), 1) if np.isfinite(vp_v[1]) else None],
        "reference_height_m": h_nom,
        "estimates": results,
    }


def main() -> int:
    if len(sys.argv) < 2:
        print("Usage: python3 svm_height_estimator.py <measurements.json>", file=sys.stderr)
        return 2
    cfg = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    print(json.dumps(estimate(cfg), indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
