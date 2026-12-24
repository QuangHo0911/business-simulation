"""
Generalized headless Blender 5.3 parametric building generator.
Consumes ANY validated house-spec JSON (v1) and produces:
  - <slug>.blend  (METRIC units, per-floor collections)
  - <slug>.glb    (glTF 2.0 ISO/IEC 12113:2022, +Y up, meters, export_apply=True)
  - audit.json    (manifold topology, unit scale, metric bbox, GLB binary header)
  - renders/*.png (4 QA stills via Cycles CPU, unless --skip-renders)

Usage:
  blender --background --python build_from_spec.py --python-exit-code 1 -- \
    --spec /path/to/house-spec.json --out /path/to/out-dir [--slug my-house] [--skip-renders]
"""

import argparse
import json
import math
import re
import struct
import sys
from pathlib import Path

import bpy
import bmesh
from mathutils import Vector


def parse_args():
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1:]
    else:
        argv = []
    ap = argparse.ArgumentParser()
    ap.add_argument("--spec", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--slug", default=None)
    ap.add_argument("--skip-renders", action="store_true")
    ap.add_argument("--samples", type=int, default=32)
    return ap.parse_args(argv)


def slugify(text: str) -> str:
    s = re.sub(r"[^a-zA-Z0-9]+", "-", text.lower()).strip("-")
    return s[:48] or "building"


def main():
    args = parse_args()
    spec_path = Path(args.spec).resolve()
    out_dir = Path(args.out).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)
    renders_dir = out_dir / "renders"
    if not args.skip_renders:
        renders_dir.mkdir(parents=True, exist_ok=True)

    spec = json.loads(spec_path.read_text(encoding="utf-8"))
    slug = args.slug or slugify(spec.get("project", spec_path.stem))
    g = spec["global"]

    wt = float(g["ext_wall_thickness"]["value"])
    it = float(g["int_wall_thickness"]["value"])
    st_t = float(g["slab_thickness"]["value"])
    ph = float(g["parapet_height"]["value"])
    rh = float(g["railing_height"]["value"])
    dh = float(g["door_height"]["value"])
    w = float(g["main_width_y"]["value"])
    l_main = float(g["main_length_x"]["value"])

    # Clean scene & set METRIC units
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0
    scene.unit_settings.length_unit = "METERS"

    def make_mat(name, rgba, roughness=0.72, metallic=0.0, alpha=1.0):
        mat = bpy.data.materials.new(name=name)
        mat.use_nodes = True
        bsdf = mat.node_tree.nodes.get("Principled BSDF")
        bsdf.inputs["Base Color"].default_value = (rgba[0], rgba[1], rgba[2], 1.0)
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Metallic"].default_value = metallic
        if alpha < 1.0:
            bsdf.inputs["Alpha"].default_value = alpha
            if hasattr(mat, "blend_method"):
                mat.blend_method = "BLEND"
        return mat

    mat_ext = make_mat("ExtWall_Plaster", (0.87, 0.85, 0.81), roughness=0.82)
    mat_int = make_mat("IntWall_Plaster", (0.94, 0.93, 0.90), roughness=0.85)
    mat_slab = make_mat("Slab_Concrete", (0.68, 0.70, 0.72), roughness=0.78)
    mat_stair = make_mat("Stair_Oak", (0.62, 0.44, 0.28), roughness=0.58)
    mat_dark = make_mat("Facade_DarkMetal", (0.12, 0.13, 0.15), roughness=0.45, metallic=0.6)
    mat_steel = make_mat("Railing_Steel", (0.26, 0.28, 0.31), roughness=0.38, metallic=0.75)
    mat_glass = make_mat("Glazing_Clear", (0.60, 0.76, 0.86), roughness=0.08, metallic=0.05, alpha=0.32)
    mat_street = make_mat("Context_Street", (0.75, 0.73, 0.70), roughness=0.90)
    mat_sidewalk = make_mat("Context_Sidewalk", (0.81, 0.79, 0.75), roughness=0.88)
    mat_ghost = make_mat("Post1996_Ghost", (0.90, 0.45, 0.22), roughness=0.30, alpha=0.14)
    mat_void = make_mat("Accent_VoidEdge", (0.82, 0.35, 0.18), roughness=0.55)
    mat_inox = make_mat("Elevator_Inox", (0.58, 0.64, 0.72), roughness=0.30, metallic=0.55)
    mat_elev_shaft = make_mat("Elevator_ShaftGlass", (0.34, 0.56, 0.78), roughness=0.18, metallic=0.12, alpha=0.32)
    mat_elev_cab = make_mat("Elevator_CabSteel", (0.20, 0.35, 0.52), roughness=0.36, metallic=0.42)
    mat_pccc_red = make_mat("Accent_PCCCRed", (0.78, 0.14, 0.14), roughness=0.42)
    mat_teal = make_mat("Sign_TealSoffit", (0.06, 0.42, 0.47), roughness=0.55)
    mat_sign = make_mat("Sign_Charcoal", (0.20, 0.21, 0.23), roughness=0.52, metallic=0.25)
    mat_white_stone = make_mat("Stair_WhiteStone", (0.89, 0.86, 0.80), roughness=0.35)
    mat_wood_herr = make_mat("Floor_Herringbone", (0.58, 0.45, 0.32), roughness=0.48)
    mat_facade_white = make_mat("Facade_WhitePlaster", (0.95, 0.95, 0.94), roughness=0.72)

    is_white_facade = bool(spec.get("style_flags", {}).get("white_plaster_facade", False))
    wall_ext_mat = mat_facade_white if is_white_facade else mat_ext

    def get_col(name):
        if name in bpy.data.collections:
            return bpy.data.collections[name]
        col = bpy.data.collections.new(name)
        scene.collection.children.link(col)
        return col

    north_walls = []
    arch_objs = []
    ghost_objs = []

    def add_box(name, x0, x1, y0, y1, z0, z1, col, mat, is_arch=True, is_north=False, is_ghost=False):
        if x1 <= x0 + 1e-5 or y1 <= y0 + 1e-5 or z1 <= z0 + 1e-5:
            return None
        mesh = bpy.data.meshes.new(name)
        bm = bmesh.new()
        cx, cy, cz = 0.5 * (x0 + x1), 0.5 * (y0 + y1), 0.5 * (z0 + z1)
        sx, sy, sz = (x1 - x0), (y1 - y0), (z1 - z0)
        bmesh.ops.create_cube(bm, size=1.0)
        for v in bm.verts:
            v.co.x *= sx
            v.co.y *= sy
            v.co.z *= sz
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(mesh)
        bm.free()

        obj = bpy.data.objects.new(name, mesh)
        obj.location = (cx, cy, cz)
        obj.data.materials.append(mat)
        col.objects.link(obj)
        if is_arch:
            arch_objs.append(obj)
        if is_north:
            north_walls.append(obj)
        if is_ghost:
            ghost_objs.append(obj)
        return obj

    def bool_cut(target_obj, x0, x1, y0, y1, z0, z1, cname):
        cutter = add_box(cname, x0, x1, y0, y1, z0, z1, get_col("_Cutters_Tmp"), mat_dark, is_arch=False)
        mod = target_obj.modifiers.new(name=f"Cut_{cname}", type="BOOLEAN")
        mod.operation = "DIFFERENCE"
        mod.solver = "EXACT"
        mod.object = cutter
        bpy.context.view_layer.objects.active = target_obj
        bpy.ops.object.modifier_apply(modifier=mod.name)
        bpy.data.objects.remove(cutter, do_unlink=True)
        bm = bmesh.new()
        bm.from_mesh(target_obj.data)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(target_obj.data)
        bm.free()

    def add_railing(prefix, x0, x1, y0, y1, zb, height, col, bars=True):
        dx, dy = abs(x1 - x0), abs(y1 - y0)
        bt = 0.035
        add_box(f"{prefix}_top", x0, x1, y0, y1, zb + height - 0.04, zb + height, col, mat_steel)
        add_box(f"{prefix}_bot", x0, x1, y0, y1, zb + 0.08, zb + 0.11, col, mat_steel)
        if not bars:
            return
        if dy >= dx:
            n = max(2, int(dy / 0.14))
            cx = 0.5 * (x0 + x1)
            for i in range(n + 1):
                py = y0 + (y1 - y0) * (i / n)
                add_box(f"{prefix}_p{i}", cx - bt / 2, cx + bt / 2, py - bt / 2, py + bt / 2, zb, zb + height, col, mat_steel)
        else:
            n = max(2, int(dx / 0.14))
            cy = 0.5 * (y0 + y1)
            for i in range(n + 1):
                px = x0 + (x1 - x0) * (i / n)
                add_box(f"{prefix}_p{i}", px - bt / 2, px + bt / 2, cy - bt / 2, cy + bt / 2, zb, zb + height, col, mat_steel)

    def build_stair(name, x0, x1, y0, y1, z0, z1, steps, col, along="x", reverse=False):
        dz = (z1 - z0) / steps
        for i in range(steps):
            tz_top = z0 + (i + 1) * dz
            tz_bot = max(z0, tz_top - dz * 2.2)
            u0, u1 = (1.0 - (i + 1) / steps, 1.0 - i / steps) if reverse else (i / steps, (i + 1) / steps)
            if along == "x":
                add_box(f"{name}_s{i}", x0 + (x1 - x0) * u0, x0 + (x1 - x0) * u1, y0, y1, tz_bot, tz_top, col, mat_stair)
            else:
                add_box(f"{name}_s{i}", x0, x1, y0 + (y1 - y0) * u0, y0 + (y1 - y0) * u1, tz_bot, tz_top, col, mat_stair)

    floors = spec["floors"]
    has_basement = any(fl.get("floor_kind") in ("basement", "semi_basement") for fl in floors)
    prev_front_extent = None
    for idx, f in enumerate(floors):
        fid = f["id"]
        col = get_col(fid.title())
        zb = float(f["z_base"])
        gh = float(f["gross_height"])
        z_slab_top = zb + st_t
        z_wall_top = zb + gh
        x0, x1 = float(f["x_min"]), float(f["x_max"])
        bal_d = float(f.get("balcony_depth", 0.0))
        slab_x1 = x1 + bal_d

        slab_mat = mat_wood_herr if f.get("floor_finish") == "herringbone" else mat_slab
        slab = add_box(f"{fid}_slab", x0, slab_x1, 0.0, w, zb, z_slab_top, col, slab_mat)
        for cut in f.get("slab_cutouts", []):
            bool_cut(slab, cut["x0"], cut["x1"], cut["y0"], cut["y1"], zb - 0.05, z_slab_top + 0.05, f"{fid}_{cut['id']}")
            if "void" in cut["id"]:
                t = 0.04
                add_box(f"{fid}_void_rim_s", cut["x0"], cut["x1"], cut["y0"], cut["y0"] + t, zb, z_slab_top + 0.01, col, mat_void)
                add_box(f"{fid}_void_rim_n", cut["x0"], cut["x1"], cut["y1"] - t, cut["y1"], zb, z_slab_top + 0.01, col, mat_void)
                add_box(f"{fid}_void_rim_w", cut["x0"], cut["x0"] + t, cut["y0"], cut["y1"], zb, z_slab_top + 0.01, col, mat_void)
                add_box(f"{fid}_void_rim_e", cut["x1"] - t, cut["x1"], cut["y0"], cut["y1"], zb, z_slab_top + 0.01, col, mat_void)

        # Perimeter walls (start at z_slab_top -> zero z-fighting)
        add_box(f"{fid}_wall_south", x0, x1, 0.0, wt, z_slab_top, z_wall_top, col, wall_ext_mat)
        add_box(f"{fid}_wall_north", x0, x1, w - wt, w, z_slab_top, z_wall_top, col, wall_ext_mat, is_north=True)
        rear_w = add_box(f"{fid}_wall_rear", x0, x0 + wt, wt, w - wt, z_slab_top, z_wall_top, col, wall_ext_mat)
        front_w = add_box(f"{fid}_wall_front", x1 - wt, x1, wt, w - wt, z_slab_top, z_wall_top, col, wall_ext_mat)

        # Optional deep cantilevered recessed facade box (for asymmetric loggia bays like 388 NCT)
        fos = f.get("front_openings")
        if fos:
            for bi, bop in enumerate(fos):
                by0, by1 = float(bop["y0"]), float(bop["y1"])
                bz0, bz1 = float(bop["z0"]), float(bop["z1"])
                bool_cut(front_w, x1 - wt - 0.15, x1 + 0.15, by0, by1, bz0, bz1, f"{fid}_fop_{bi}")
                recess = float(bop.get("recess_depth", 0.0))
                if recess > 0.05:
                    # Loggia pocket interior ceiling/floor/side cheeks behind front wall
                    add_box(f"{fid}_loggia_bot_{bi}", x1 - recess, x1 - wt, by0, by1, max(z_slab_top, bz0 - 0.06), bz0, col, wall_ext_mat)
                    add_box(f"{fid}_loggia_top_{bi}", x1 - recess, x1 - wt, by0, by1, bz1, min(z_wall_top, bz1 + 0.08), col, wall_ext_mat)
                    add_box(f"{fid}_loggia_s_{bi}", x1 - recess, x1 - wt, by0 - 0.08, by0, bz0, bz1, col, wall_ext_mat)
                    add_box(f"{fid}_loggia_n_{bi}", x1 - recess, x1 - wt, by1, by1 + 0.08, bz0, bz1, col, wall_ext_mat)
                    add_box(f"{fid}_loggia_glass_{bi}", x1 - recess - 0.04, x1 - recess + 0.02, by0 + 0.04, by1 - 0.04, bz0 + 0.02, bz1 - 0.02, col, mat_glass)
                elif bop.get("glazing", True):
                    add_box(f"{fid}_fglass_{bi}", x1 - wt * 0.55, x1 - wt * 0.45, by0 + 0.02, by1 - 0.02, bz0 + 0.02, bz1 - 0.02, col, mat_glass)
                if bop.get("railing"):
                    add_railing(f"{fid}_bayrail_{bi}", x1 - wt * 0.45, x1 - wt * 0.15, by0 + 0.03, by1 - 0.03, bz0, min(rh, bz1 - bz0 - 0.15), col)
                if bop.get("open_void_glass_only"):
                    pass
                # Mullions for glazed doors/windows
                if bop.get("mullions", 0) > 0:
                    mc = int(bop["mullions"])
                    gx = (x1 - recess - 0.02) if recess > 0.05 else (x1 - wt * 0.5)
                    for m_i in range(mc + 1):
                        my = by0 + (by1 - by0) * (m_i / mc)
                        add_box(f"{fid}_fmul_{bi}_{m_i}", gx - 0.03, gx + 0.03, my - 0.025, my + 0.025, bz0, bz1, col, mat_dark)

        ro = f.get("rear_opening")
        if ro:
            bool_cut(rear_w, x0 - 0.1, x0 + wt + 0.1, ro["y0"], ro["y1"], ro["z0"], ro["z1"], f"{fid}_rear_op")
            if ro.get("type") == "window":
                add_box(f"{fid}_rear_glass", x0 + wt * 0.45, x0 + wt * 0.55, ro["y0"], ro["y1"], ro["z0"], ro["z1"], col, mat_glass)

        fo = f.get("front_opening")
        if fo:
            bool_cut(front_w, x1 - wt - 0.1, x1 + 0.1, fo["y0"], fo["y1"], fo["z0"], fo["z1"], f"{fid}_front_op")
            if fo.get("type") == "roller_shutter":
                add_box(f"{fid}_shutter", x1 - wt * 0.65, x1 - wt * 0.35, fo["y0"], fo["y1"], fo["z0"], fo["z1"], col, mat_dark)
                add_box(f"{fid}_canopy", x1, x1 + 0.55, 0.05, w - 0.05, max(zb + 2.8, z_wall_top - 0.7), max(zb + 2.94, z_wall_top - 0.56), col, mat_dark)
            else:
                add_box(f"{fid}_front_glass", x1 - wt * 0.55, x1 - wt * 0.45, fo["y0"], fo["y1"], fo["z0"], fo["z1"], col, mat_glass)
                for m in range(4):
                    my = fo["y0"] + (fo["y1"] - fo["y0"]) * (m / 3)
                    add_box(f"{fid}_fmull_{m}", x1 - wt * 0.72, x1 - wt * 0.28, my - 0.03, my + 0.03, fo["z0"], fo["z1"], col, mat_dark)

        for pt in f.get("partitions", []):
            pmat = mat_glass if pt.get("material") == "glass" else mat_int
            if pt["axis"] == "y":
                pw = add_box(pt["id"], pt["pos"] - it / 2, pt["pos"] + it / 2, pt["y0"], pt["y1"], z_slab_top, z_wall_top, col, pmat)
                if pt.get("door_y0") is not None:
                    bool_cut(pw, pt["pos"] - 0.2, pt["pos"] + 0.2, pt["door_y0"], pt["door_y1"], z_slab_top - 0.02, z_slab_top + dh, f"{pt['id']}_door")
            else:
                pw = add_box(pt["id"], pt["x0"], pt["x1"], pt["pos"] - it / 2, pt["pos"] + it / 2, z_slab_top, z_wall_top, col, pmat)
                if pt.get("door_x0") is not None:
                    bool_cut(pw, pt["door_x0"], pt["door_x1"], pt["pos"] - 0.2, pt["pos"] + 0.2, z_slab_top - 0.02, z_slab_top + dh, f"{pt['id']}_door")

        # Optional per-floor front interior overlook railing (e.g., mezzanine)
        for rl in f.get("railings", []):
            add_railing(rl["id"], rl["x0"], rl["x1"], rl["y0"], rl["y1"], z_slab_top, float(rl.get("height", rh)), col)

        # Optional signboard fascia box on front edge (anchored solidly with side cheeks if floor is recessed)
        sb = f.get("front_signboard")
        if sb:
            sx0, sx1 = float(sb["x0"]), float(sb["x1"])
            sy0, sy1 = float(sb["y0"]), float(sb["y1"])
            sz0, sz1 = float(sb["z0"]), float(sb["z1"])
            add_box(f"{fid}_sign_board", sx0, sx1, sy0, sy1, sz0 + 0.14, sz1, col, mat_sign)
            add_box(f"{fid}_sign_soffit", sx0 - 0.55, sx1, sy0, sy1, sz0, sz0 + 0.14, col, mat_teal)
            if x1 < sx0 - 0.05:
                # Extend white side walls forward across double-height foyer to hold signboard
                add_box(f"{fid}_foyer_s", x1, sx0, 0.0, wt, zb, z_wall_top, col, wall_ext_mat)
                add_box(f"{fid}_foyer_n", x1, sx0, w - wt, w, zb, z_wall_top, col, wall_ext_mat, is_north=True)

        # Optional rear WC projection
        if f.get("has_rear_wc") and "rear_wc_floor1" in spec:
            wc = spec["rear_wc_floor1"]
            wx0, wx1, wy0, wy1, wh = wc["x0"], wc["x1"], wc["y0"], wc["y1"], wc["height"]
            add_box(f"{fid}_rear_wc_slab", wx0, wx1, wy0, wy1, zb, zb + st_t, col, mat_slab)
            add_box(f"{fid}_rear_wc_roof", wx0, wx1, wy0, wy1, zb + wh, zb + wh + st_t, col, mat_slab)
            add_box(f"{fid}_rear_wc_s", wx0, wx1, wy0, wy0 + 0.15, zb + st_t, zb + wh, col, mat_ext)
            add_box(f"{fid}_rear_wc_n", wx0, wx1, wy1 - 0.15, wy1, zb + st_t, zb + wh, col, mat_ext, is_north=True)
            add_box(f"{fid}_rear_wc_w", wx0, wx0 + 0.15, wy0 + 0.15, wy1 - 0.15, zb + st_t, zb + wh, col, mat_ext)

        # Balcony railings
        if bal_d > 0:
            add_railing(f"{fid}_bal_rail_f", slab_x1 - 0.06, slab_x1, 0.02, w - 0.02, z_slab_top, rh, col)
            add_railing(f"{fid}_bal_rail_s", x1, slab_x1, 0.02, 0.06, z_slab_top, rh, col, bars=False)
            add_railing(f"{fid}_bal_rail_n", x1, slab_x1, w - 0.06, w - 0.02, z_slab_top, rh, col, bars=False)

        # Auto terrace parapet whenever floor sets back from previous floor!
        if prev_front_extent is not None and slab_x1 < prev_front_extent - 0.4 and not f.get("suppress_auto_parapet"):
            pm = mat_steel if f.get("terrace_railing") else wall_ext_mat
            if f.get("terrace_railing"):
                add_railing(f"{fid}_terrace_rail_f", prev_front_extent - 0.08, prev_front_extent, 0.02, w - 0.02, zb + st_t, rh, col)
            else:
                add_box(f"{fid}_terrace_parapet_f", prev_front_extent - 0.15, prev_front_extent, 0.0, w, zb + st_t, zb + st_t + 0.90, col, pm)
                add_box(f"{fid}_terrace_parapet_s", slab_x1, prev_front_extent - 0.15, 0.0, 0.15, zb + st_t, zb + st_t + 0.90, col, pm)
                add_box(f"{fid}_terrace_parapet_n", slab_x1, prev_front_extent - 0.15, w - 0.15, w, zb + st_t, zb + st_t + 0.90, col, pm, is_north=True)
        prev_front_extent = slab_x1

        # Optional exterior entry stair (e.g., sidewalk 0.00 -> raised ground +1.60)
        exst = f.get("exterior_stair")
        if exst:
            old_stair_mat = mat_stair
            if exst.get("white_stone"):
                mat_stair = mat_white_stone
            build_stair(f"{fid}_ext_stair", exst["x0"], exst["x1"], exst["y0"], exst["y1"],
                        float(exst["z0"]), float(exst["z1"]), int(exst["steps"]), col, along="x", reverse=bool(exst.get("reverse", True)))
            mat_stair = old_stair_mat

        # Optional sloped ramp down into semi-basement (wedge mesh)
        rmp = f.get("basement_ramp")
        if rmp:
            rx0_, rx1_, ry0_, ry1_ = float(rmp["x0"]), float(rmp["x1"]), float(rmp["y0"]), float(rmp["y1"])
            rz0_, rz1_ = float(rmp["z0"]), float(rmp["z1"])
            mesh = bpy.data.meshes.new(f"{fid}_ramp")
            bm = bmesh.new()
            v0 = bm.verts.new((rx0_, ry0_, rz0_))
            v1 = bm.verts.new((rx1_, ry0_, rz1_))
            v2 = bm.verts.new((rx1_, ry1_, rz1_))
            v3 = bm.verts.new((rx0_, ry1_, rz0_))
            v4 = bm.verts.new((rx0_, ry0_, rz0_ - 0.16))
            v5 = bm.verts.new((rx1_, ry0_, rz0_ - 0.16))
            v6 = bm.verts.new((rx1_, ry1_, rz0_ - 0.16))
            v7 = bm.verts.new((rx0_, ry1_, rz0_ - 0.16))
            for f_vs in [(v0,v1,v2,v3), (v7,v6,v5,v4), (v0,v4,v5,v1), (v2,v6,v7,v3), (v0,v3,v7,v4), (v1,v5,v6,v2)]:
                bm.faces.new(f_vs)
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
            bm.to_mesh(mesh)
            bm.free()
            ro_obj = bpy.data.objects.new(f"{fid}_ramp", mesh)
            ro_obj.data.materials.append(mat_slab)
            col.objects.link(ro_obj)
            arch_objs.append(ro_obj)

        # Stairs
        stair = f.get("stair_up")
        if stair:
            old_stair_mat = mat_stair
            if stair.get("white_stone"):
                mat_stair = mat_white_stone
            z_next = z_wall_top + st_t
            if stair["style"] == "straight":
                build_stair(f"{fid}_stair", stair["x0"], stair["x1"], stair["y0"], stair["y1"],
                            z_slab_top, z_next, stair["steps"], col, along="x", reverse=bool(stair.get("reverse", False)))
            elif stair["style"] == "l_shaped":
                sl, ml = stair["short_leg"], stair["main_leg"]
                total_steps = sl["steps"] + ml["steps"]
                z_land = z_slab_top + (z_next - z_slab_top) * (ml["steps"] / total_steps)
                build_stair(f"{fid}_stair_m", ml["x0"], ml["x1"], ml["y0"], ml["y1"],
                            z_slab_top, z_land, ml["steps"], col, along="x", reverse=True)
                add_box(f"{fid}_stair_landing", sl["x0"], sl["x1"], ml["y0"], sl["y0"], z_land - 0.14, z_land, col, mat_stair)
                build_stair(f"{fid}_stair_s", sl["x0"], sl["x1"], sl["y0"], sl["y1"],
                            z_land, z_next, sl["steps"], col, along="y", reverse=False)
            mat_stair = old_stair_mat

    # Roof slab & parapet
    top_fl = floors[-1]
    rf = spec.get("roof") or {
        "z_base": float(top_fl["z_base"]) + float(top_fl["gross_height"]),
        "x_min": float(top_fl["x_min"]),
        "x_max": float(top_fl["x_max"]),
    }
    col_roof = get_col("Roof_Parapet")
    rz = float(rf["z_base"])
    rx0, rx1 = float(rf["x_min"]), float(rf["x_max"])
    overhang = float(top_fl.get("balcony_depth", 0.0))
    roof_slab = add_box("roof_slab", rx0, rx1 + overhang, 0.0, w, rz, rz + st_t, col_roof, mat_slab)
    sc = rf.get("skylight_cutout")
    if sc:
        bool_cut(roof_slab, sc["x0"], sc["x1"], sc["y0"], sc["y1"], rz - 0.05, rz + st_t + 0.05, "roof_skylight_cut")
    add_box("roof_parapet_s", rx0, rx1, 0.0, 0.15, rz + st_t, rz + st_t + ph, col_roof, mat_ext)
    add_box("roof_parapet_n", rx0, rx1, w - 0.15, w, rz + st_t, rz + st_t + ph, col_roof, mat_ext, is_north=True)
    add_box("roof_parapet_w", rx0, rx0 + 0.15, 0.15, w - 0.15, rz + st_t, rz + st_t + ph, col_roof, mat_ext)
    add_box("roof_parapet_e", rx1 - 0.15, rx1, 0.15, w - 0.15, rz + st_t, rz + st_t + ph, col_roof, mat_ext)
    if sc:
        ct, ch = 0.12, 0.35
        add_box("sky_curb_s", sc["x0"] - ct, sc["x1"] + ct, sc["y0"] - ct, sc["y0"], rz + st_t, rz + st_t + ch, col_roof, mat_dark)
        add_box("sky_curb_n", sc["x0"] - ct, sc["x1"] + ct, sc["y1"], sc["y1"] + ct, rz + st_t, rz + st_t + ch, col_roof, mat_dark)
        add_box("sky_curb_w", sc["x0"] - ct, sc["x0"], sc["y0"], sc["y1"], rz + st_t, rz + st_t + ch, col_roof, mat_dark)
        add_box("sky_curb_e", sc["x1"], sc["x1"] + ct, sc["y0"], sc["y1"], rz + st_t, rz + st_t + ch, col_roof, mat_dark)
        add_box("sky_glass", sc["x0"] - ct, sc["x1"] + ct, sc["y0"] - ct, sc["y1"] + ct, rz + st_t + ch, rz + st_t + ch + 0.05, col_roof, mat_glass)

    # Optional post-1996 renovation ghost
    gh_spec = spec.get("post1996_renovation_ghost")
    if isinstance(gh_spec, dict) and gh_spec.get("enabled"):
        col_ghost = get_col("Post1996_Renovation_Ref")
        gx0, gx1, gz0, gz1 = gh_spec["x_start"], gh_spec["x_end"], gh_spec["z_start"], gh_spec["z_end"]
        add_box("ghost_slab_s", gx0, gx1, 0.0, 0.06, gz0, gz1, col_ghost, mat_ghost, is_arch=False, is_ghost=True)
        add_box("ghost_front", gx1 - 0.06, gx1, 0.0, w, gz0, gz1, col_ghost, mat_ghost, is_arch=False, is_ghost=True)
        add_box("ghost_top", gx0, gx1, 0.0, w, gz1 - 0.06, gz1, col_ghost, mat_ghost, is_arch=False, is_ghost=True)

    # Optional vertical elevator core (e.g., 388 NCT confirmed rear stainless-steel elevator)
    elev = spec.get("elevator_shaft")
    if isinstance(elev, dict):
        col_el = get_col("Elevator_Core")
        ex0, ex1, ey0, ey1 = float(elev["x0"]), float(elev["x1"]), float(elev["y0"]), float(elev["y1"])
        ez0, ez1 = float(elev["z0"]), float(elev["z1"])
        ew = 0.10
        # Steel corner guide rails so the shaft stays unmistakably legible from every angle
        add_box("elev_frame_sw", ex0, ex0 + 0.08, ey0, ey0 + 0.08, ez0, ez1, col_el, mat_dark)
        add_box("elev_frame_nw", ex0, ex0 + 0.08, ey1 - 0.08, ey1, ez0, ez1, col_el, mat_dark)
        add_box("elev_frame_se", ex1 - 0.08, ex1, ey0, ey0 + 0.08, ez0, ez1, col_el, mat_dark)
        add_box("elev_frame_ne", ex1 - 0.08, ex1, ey1 - 0.08, ey1, ez0, ez1, col_el, mat_dark)
        # Translucent shaft glazing on side/rear so elevator cab & doors remain clearly visible in cutaway
        add_box("elev_wall_w", ex0, ex0 + ew, ey0 + 0.08, ey1 - 0.08, ez0, ez1, col_el, mat_elev_shaft)
        add_box("elev_wall_s", ex0 + 0.08, ex1 - 0.08, ey0, ey0 + ew, ez0, ez1, col_el, mat_elev_shaft)
        add_box("elev_wall_n", ex0 + 0.08, ex1 - 0.08, ey1 - ew, ey1, ez0, ez1, col_el, mat_elev_shaft, is_north=True)
        # Extend front elevator wall stub slightly toward stair so red PCCC box is solidly anchored (C2Y 00:51)
        dy0, dy1 = float(elev["door_y0"]), float(elev["door_y1"])
        dmid = 0.5 * (dy0 + dy1)
        ey_front_max = min(w - wt, max(ey1 - 0.08, dy1 + 0.57))
        fe_wall = add_box("elev_wall_e", ex1 - ew, ex1, ey0 + 0.08, ey_front_max, ez0, ez1, col_el, mat_int)
        for df in elev.get("door_levels_z", []):
            fz = float(df)
            bool_cut(fe_wall, ex1 - 0.25, ex1 + 0.1, dy0, dy1, fz, fz + 2.10, f"elev_door_{df:.2f}")
            # Horizontal shaft collar ring at each stop so the vertical core reads across all floors in cutaway
            add_box(f"elev_collar_n_{df:.2f}", ex0 + 0.08, ex1 - 0.08, ey1 - 0.06, ey1, fz - 0.04, fz + 0.04, col_el, mat_dark)
            add_box(f"elev_collar_s_{df:.2f}", ex0 + 0.08, ex1 - 0.08, ey0, ey0 + 0.06, fz - 0.04, fz + 0.04, col_el, mat_dark)
            # Double stainless-steel doors with dark frame & center seam + call indicator panel
            add_box(f"elev_inox_l_{df:.2f}", ex1 - 0.08, ex1 - 0.02, dy0 + 0.02, dmid - 0.01, fz, fz + 2.08, col_el, mat_inox)
            add_box(f"elev_inox_r_{df:.2f}", ex1 - 0.08, ex1 - 0.02, dmid + 0.01, dy1 - 0.02, fz, fz + 2.08, col_el, mat_inox)
            add_box(f"elev_door_hdr_{df:.2f}", ex1 - 0.09, ex1 + 0.01, dy0 - 0.02, dy1 + 0.02, fz + 2.08, fz + 2.16, col_el, mat_dark)
            add_box(f"elev_panel_{df:.2f}", ex1 - 0.02, ex1 + 0.03, dy1 + 0.06, dy1 + 0.16, fz + 1.05, fz + 1.65, col_el, mat_dark)
            # Red PCCC fire-cabinet beside elevator (seen in C2Y 00:51)
            add_box(f"elev_pccc_{df:.2f}", ex1 - 0.02, ex1 + 0.06, dy1 + 0.22, dy1 + 0.55, fz + 1.15, fz + 1.75, col_el, mat_pccc_red)
        # Solid elevator cab parked at L1/L2 (z=10.28 mid-tower) + steel guide rails so it reads instantly inside the shaft!
        cab_z0 = float(elev.get("cab_z_base", 10.28 if ez1 > 16.0 else (7.30 if ez1 > 12.0 else ez0 + 0.20)))
        add_box("elev_cab_body", ex0 + 0.14, ex1 - 0.14, ey0 + 0.14, ey1 - 0.14, cab_z0, cab_z0 + 2.25, col_el, mat_elev_cab)
        add_box("elev_cab_floor", ex0 + 0.12, ex1 - 0.12, ey0 + 0.12, ey1 - 0.12, cab_z0 - 0.08, cab_z0, col_el, mat_dark)
        add_box("elev_cab_top", ex0 + 0.12, ex1 - 0.12, ey0 + 0.12, ey1 - 0.12, cab_z0 + 2.25, cab_z0 + 2.38, col_el, mat_dark)
        # Counterweight / hoist cable line from cab top up to roof machine room cap
        cx_el, cy_el = 0.5 * (ex0 + ex1), 0.5 * (ey0 + ey1)
        add_box("elev_cable_l", cx_el - 0.03, cx_el + 0.03, cy_el - 0.14, cy_el - 0.10, cab_z0 + 2.38, ez1, col_el, mat_dark)
        add_box("elev_cable_r", cx_el - 0.03, cx_el + 0.03, cy_el + 0.10, cy_el + 0.14, cab_z0 + 2.38, ez1, col_el, mat_dark)
        add_box("elev_cap", ex0, ex1, ey0, ey1, ez1 + st_t, ez1 + st_t + 0.22, col_el, mat_dark)

    # Street context
    col_ctx = get_col("Context_Street")
    add_box("ctx_sidewalk", l_main, l_main + 3.5, -3.0, w + 3.0, -0.18, 0.0, col_ctx, mat_sidewalk, is_arch=False)
    add_box("ctx_road", l_main + 3.5, l_main + 10.5, -3.0, w + 3.0, -0.28, -0.18, col_ctx, mat_street, is_arch=False)
    if not has_basement:
        add_box("ctx_ground", -3.0, l_main, -3.0, w + 3.0, -0.25, 0.0, col_ctx, mat_street, is_arch=False)
    else:
        # Leave cavity open beneath building footprint so semi-basement renders cleanly!
        add_box("ctx_ground_s", -3.0, l_main, -3.0, 0.0, -0.25, 0.0, col_ctx, mat_street, is_arch=False)
        add_box("ctx_ground_n", -3.0, l_main, w, w + 3.0, -0.25, 0.0, col_ctx, mat_street, is_arch=False)
        add_box("ctx_ground_r", -3.0, 0.0, 0.0, w, -0.25, 0.0, col_ctx, mat_street, is_arch=False)

    tmp_col = bpy.data.collections.get("_Cutters_Tmp")
    if tmp_col:
        bpy.data.collections.remove(tmp_col)

    # Topology & bounding-box audit
    bpy.context.view_layer.update()
    total_verts = 0
    total_faces = 0
    nm_issues = []
    scale_issues = []
    min_all = Vector((1e9, 1e9, 1e9))
    max_all = Vector((-1e9, -1e9, -1e9))
    min_main = Vector((1e9, 1e9, 1e9))
    max_main = Vector((-1e9, -1e9, -1e9))
    for obj in arch_objs:
        if tuple(round(s, 5) for s in obj.scale) != (1.0, 1.0, 1.0):
            scale_issues.append(obj.name)
        bm = bmesh.new()
        bm.from_mesh(obj.data)
        nm = sum(1 for e in bm.edges if not e.is_manifold)
        total_verts += len(bm.verts)
        total_faces += len(bm.faces)
        bm.free()
        if nm > 0:
            nm_issues.append({"object": obj.name, "non_manifold_edges": nm})
        for corner in obj.bound_box:
            wc = obj.matrix_world @ Vector(corner)
            for i in range(3):
                min_all[i] = min(min_all[i], wc[i])
                max_all[i] = max(max_all[i], wc[i])
            if "rear_wc" not in obj.name and "canopy" not in obj.name and "bal_rail" not in obj.name and "roof_slab" not in obj.name:
                for i in range(3):
                    min_main[i] = min(min_main[i], wc[i])
                    max_main[i] = max(max_main[i], wc[i])

    # Export .blend & .glb
    blend_path = out_dir / f"{slug}.blend"
    glb_path = out_dir / f"{slug}.glb"
    bpy.ops.wm.save_as_mainfile(filepath=str(blend_path))
    bpy.ops.export_scene.gltf(
        filepath=str(glb_path),
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_cameras=False,
        export_lights=False,
    )

    glb_bytes = glb_path.read_bytes()
    magic, version, _ = struct.unpack_from("<4sII", glb_bytes, 0)
    chunk_len, _ = struct.unpack_from("<I4s", glb_bytes, 12)
    gltf_json = json.loads(glb_bytes[20:20 + chunk_len].decode("utf-8"))

    rendered = []
    if not args.skip_renders:
        world = bpy.data.worlds.new("ArchWorld")
        scene.world = world
        world.use_nodes = True
        bg = world.node_tree.nodes.get("Background")
        bg.inputs["Color"].default_value = (0.95, 0.96, 0.97, 1.0)
        bg.inputs["Strength"].default_value = 1.05
        sun_d = bpy.data.lights.new("KeySun", type="SUN")
        sun_d.energy = 2.6
        sun = bpy.data.objects.new("KeySun", sun_d)
        sun.rotation_euler = (math.radians(50), math.radians(10), math.radians(-130))
        scene.collection.objects.link(sun)

        cam_d = bpy.data.cameras.new("QACam")
        cam = bpy.data.objects.new("QACam", cam_d)
        scene.collection.objects.link(cam)
        scene.camera = cam
        scene.render.engine = "CYCLES"
        scene.cycles.device = "CPU"
        scene.cycles.samples = args.samples
        scene.cycles.use_denoising = False
        scene.render.resolution_x = 1280
        scene.render.resolution_y = 820
        scene.render.image_settings.file_format = "PNG"

        total_h = max_main.z - min(0.0, min_main.z)
        cx = 0.5 * l_main
        cy = 0.5 * w
        cz = min_main.z + 0.48 * total_h
        diag = max(l_main, total_h) * 1.65

        def shot(fname, loc, target, ortho_scale, hide_north=False, hide_ghost=False):
            for o in north_walls:
                o.hide_render = hide_north
            for o in ghost_objs:
                o.hide_render = hide_ghost
            cam.location = loc
            cam.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
            cam.data.type = "ORTHO"
            cam.data.ortho_scale = ortho_scale
            scene.render.filepath = str(renders_dir / fname)
            bpy.ops.render.render(write_still=True)
            rendered.append(fname)

        shot("01_exterior_3quarter.png", (l_main + 16.0, w + 20.0, cz + 8.0), (cx, cy, cz), diag * 1.1)
        shot("02_facade_elevation.png", (l_main + 24.0, cy, cz), (cx, cy, cz), max(total_h * 1.48, w * 3.0), hide_ghost=True)
        shot("03_cutaway_interior.png", (cx, w + 26.0, cz + 5.0), (cx, cy - 0.5, cz), diag * 1.05, hide_north=True, hide_ghost=True)
        col_roof.hide_render = True
        shot("04_top_plan_cut.png", (cx, cy, max_main.z + 18.0), (cx, cy, 0.0), l_main * 1.4, hide_ghost=True)
        col_roof.hide_render = False

    max_floor_x = max(float(f["x_max"]) for f in floors)
    expected_x = max(l_main, max_floor_x)
    audit = {
        "project": spec.get("project"),
        "slug": slug,
        "blender_version": bpy.app.version_string,
        "unit_system": scene.unit_settings.system,
        "scale_length": scene.unit_settings.scale_length,
        "arch_object_count": len(arch_objs),
        "total_verts": total_verts,
        "total_faces": total_faces,
        "non_manifold_objects": nm_issues,
        "non_unit_scale_objects": scale_issues,
        "bbox_all_arch_m": {
            "min": [round(v, 3) for v in min_all],
            "max": [round(v, 3) for v in max_all],
            "size_xyz": [round(max_all[i] - min_all[i], 3) for i in range(3)],
        },
        "bbox_main_block_m": {
            "min": [round(v, 3) for v in min_main],
            "max": [round(v, 3) for v in max_main],
            "size_xyz": [round(max_main[i] - min_main[i], 3) for i in range(3)],
        },
        "footprint_lot_xy_m": [l_main, w],
        "expected_main_block_xy_m": [expected_x, w],
        "glb_verification": {
            "file": str(glb_path),
            "bytes": len(glb_bytes),
            "magic": magic.decode("ascii", errors="replace"),
            "version": version,
            "node_count": len(gltf_json.get("nodes", [])),
            "mesh_count": len(gltf_json.get("meshes", [])),
            "material_count": len(gltf_json.get("materials", [])),
        },
        "renders": rendered,
    }
    (out_dir / "audit.json").write_text(json.dumps(audit, indent=2, ensure_ascii=False), encoding="utf-8")
    print("PIPELINE AUDIT:", json.dumps(audit, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
