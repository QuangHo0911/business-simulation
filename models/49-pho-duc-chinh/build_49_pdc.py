"""
Headless Blender 5.3 parametric architectural generator for 49 Pho Duc Chinh (1996 sô hồng).

Implements the exact workflow documented in:
  /Users/apple/business-simulation/knowledge/floorplan-to-3d/blender-architectural-3d-workflow.md
  - METRIC unit system (1 BU = 1 m)
  - Manifold solid walls/slabs with exact thickness (zero z-fighting: wall starts at z_base + slab_t)
  - BooleanModifier (operation='DIFFERENCE', solver='EXACT') for doors/windows/slab cutouts
  - bmesh.ops.recalc_face_normals on every generated mesh
  - Automated topology & metric bounding-box audit -> audit.json
  - glTF 2.0 (.glb) export with export_yup=True, export_apply=True + binary header check
  - Headless Cycles CPU multi-view QA renders -> renders/*.png
"""

import json
import math
import struct
import sys
from pathlib import Path

import bpy
import bmesh
from mathutils import Vector

OUT_DIR = Path("/Users/apple/business-simulation/models/49-pho-duc-chinh")
SPEC_PATH = OUT_DIR / "house-spec.json"
RENDERS_DIR = OUT_DIR / "renders"
RENDERS_DIR.mkdir(parents=True, exist_ok=True)

SPEC = json.loads(SPEC_PATH.read_text(encoding="utf-8"))
G = SPEC["global"]
WT = G["ext_wall_thickness"]["value"]   # 0.20 m
IT = G["int_wall_thickness"]["value"]   # 0.10 m
ST = G["slab_thickness"]["value"]       # 0.15 m
PH = G["parapet_height"]["value"]       # 0.45 m
RH = G["railing_height"]["value"]       # 0.95 m
DH = G["door_height"]["value"]          # 2.20 m
W = G["main_width_y"]["value"]          # 4.00 m

# ---------------------------------------------------------------------------
# Scene reset & METRIC unit setup
# ---------------------------------------------------------------------------
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = "METRIC"
scene.unit_settings.scale_length = 1.0
scene.unit_settings.length_unit = "METERS"

# ---------------------------------------------------------------------------
# Materials (clean architectural maquette palette inspired by DESIGN:OS)
# ---------------------------------------------------------------------------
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

MAT_EXT_WALL = make_mat("ExtWall_Plaster", (0.87, 0.85, 0.81), roughness=0.82)
MAT_INT_WALL = make_mat("IntWall_Plaster", (0.94, 0.93, 0.90), roughness=0.85)
MAT_SLAB     = make_mat("Slab_Concrete",   (0.68, 0.70, 0.72), roughness=0.78)
MAT_STAIR    = make_mat("Stair_Oak",       (0.62, 0.44, 0.28), roughness=0.58)
MAT_DARK     = make_mat("Facade_DarkMetal",(0.12, 0.13, 0.15), roughness=0.45, metallic=0.6)
MAT_STEEL    = make_mat("Railing_Steel",   (0.26, 0.28, 0.31), roughness=0.38, metallic=0.75)
MAT_GLASS    = make_mat("Glazing_Clear",   (0.60, 0.76, 0.86), roughness=0.08, metallic=0.05, alpha=0.32)
MAT_STREET   = make_mat("Context_Street",  (0.75, 0.73, 0.70), roughness=0.90)
MAT_SIDEWALK = make_mat("Context_Sidewalk",(0.81, 0.79, 0.75), roughness=0.88)
MAT_GHOST    = make_mat("Post1996_Ghost",  (0.90, 0.45, 0.22), roughness=0.30, alpha=0.14)
MAT_CUT_RED  = make_mat("Accent_VoidEdge", (0.82, 0.35, 0.18), roughness=0.55)

# ---------------------------------------------------------------------------
# Collections
# ---------------------------------------------------------------------------
def get_col(name):
    if name in bpy.data.collections:
        return bpy.data.collections[name]
    col = bpy.data.collections.new(name)
    scene.collection.children.link(col)
    return col

COL_NORTH_WALLS = []   # tracked to hide ONLY during cutaway showcase renders
ALL_ARCH_OBJS = []     # tracked for topology audit
GHOST_OBJS = []        # excluded from solid 1996 bbox check
CONTEXT_OBJS = []      # street/sidewalk context

# ---------------------------------------------------------------------------
# BMesh box helper + Boolean EXACT cutter
# ---------------------------------------------------------------------------
def add_box(name, x0, x1, y0, y1, z0, z1, col, mat, is_arch=True, is_north=False, is_ghost=False, is_context=False):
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
        ALL_ARCH_OBJS.append(obj)
    if is_north:
        COL_NORTH_WALLS.append(obj)
    if is_ghost:
        GHOST_OBJS.append(obj)
    if is_context:
        CONTEXT_OBJS.append(obj)
    return obj

def bool_cut(target_obj, x0, x1, y0, y1, z0, z1, cutter_name):
    cutter = add_box(cutter_name, x0, x1, y0, y1, z0, z1, get_col("_Cutters_Tmp"), MAT_DARK, is_arch=False)
    mod = target_obj.modifiers.new(name=f"Cut_{cutter_name}", type="BOOLEAN")
    mod.operation = "DIFFERENCE"
    mod.solver = "EXACT"
    mod.object = cutter
    bpy.context.view_layer.objects.active = target_obj
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.data.objects.remove(cutter, do_unlink=True)
    # Recalc normals after boolean
    bm = bmesh.new()
    bm.from_mesh(target_obj.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(target_obj.data)
    bm.free()

def add_railing(prefix, x0, x1, y0, y1, z_base, height, col, bars=True):
    # Top rail + bottom rail + vertical pickets along the longer edge
    dx, dy = abs(x1 - x0), abs(y1 - y0)
    bar_t = 0.035
    add_box(f"{prefix}_top", x0, x1, y0, y1, z_base + height - 0.04, z_base + height, col, MAT_STEEL)
    add_box(f"{prefix}_bot", x0, x1, y0, y1, z_base + 0.08, z_base + 0.11, col, MAT_STEEL)
    if not bars:
        return
    if dy >= dx:
        n = max(2, int(dy / 0.14))
        cx = 0.5 * (x0 + x1)
        for i in range(n + 1):
            py = y0 + (y1 - y0) * (i / n)
            add_box(f"{prefix}_p{i}", cx - bar_t / 2, cx + bar_t / 2, py - bar_t / 2, py + bar_t / 2,
                    z_base, z_base + height, col, MAT_STEEL)
    else:
        n = max(2, int(dx / 0.14))
        cy = 0.5 * (y0 + y1)
        for i in range(n + 1):
            px = x0 + (x1 - x0) * (i / n)
            add_box(f"{prefix}_p{i}", px - bar_t / 2, px + bar_t / 2, cy - bar_t / 2, cy + bar_t / 2,
                    z_base, z_base + height, col, MAT_STEEL)

def build_straight_stair(name, x0, x1, y0, y1, z0, z1, steps, col, along="x", reverse=False):
    # Solid stepped wedge block-per-tread so geometry stays clean and manifold
    dz = (z1 - z0) / steps
    for i in range(steps):
        tz_top = z0 + (i + 1) * dz
        tz_bot = max(z0, tz_top - dz * 2.2)
        u0, u1 = (1.0 - (i + 1) / steps, 1.0 - i / steps) if reverse else (i / steps, (i + 1) / steps)
        if along == "x":
            sx0 = x0 + (x1 - x0) * u0
            sx1 = x0 + (x1 - x0) * u1
            add_box(f"{name}_s{i}", sx0, sx1, y0, y1, tz_bot, tz_top, col, MAT_STAIR)
        else:
            sy0 = y0 + (y1 - y0) * u0
            sy1 = y0 + (y1 - y0) * u1
            add_box(f"{name}_s{i}", x0, x1, sy0, sy1, tz_bot, tz_top, col, MAT_STAIR)

# ---------------------------------------------------------------------------
# Build each floor from house-spec.json
# ---------------------------------------------------------------------------
for f in SPEC["floors"]:
    fid = f["id"]
    col = get_col(fid.title().replace("_", "_"))
    zb = f["z_base"]
    gh = f["gross_height"]
    z_slab_top = zb + ST
    z_wall_top = zb + gh
    x0, x1 = f["x_min"], f["x_max"]
    bal_d = f.get("balcony_depth", 0.0)

    # 1. Floor slab (exact footprint + balcony if any), with Boolean EXACT cutouts
    slab_x1 = x1 + bal_d
    slab = add_box(f"{fid}_slab", x0, slab_x1, 0.0, W, zb, z_slab_top, col, MAT_SLAB)
    for cut in f.get("slab_cutouts", []):
        bool_cut(slab, cut["x0"], cut["x1"], cut["y0"], cut["y1"], zb - 0.05, z_slab_top + 0.05, f"{fid}_{cut['id']}")

    # Highlight void X collar trim (subtle orange architectural line on interior void lip)
    for cut in f.get("slab_cutouts", []):
        if "void" in cut["id"]:
            t = 0.04
            add_box(f"{fid}_void_rim_s", cut["x0"], cut["x1"], cut["y0"], cut["y0"] + t, zb, z_slab_top + 0.01, col, MAT_CUT_RED)
            add_box(f"{fid}_void_rim_n", cut["x0"], cut["x1"], cut["y1"] - t, cut["y1"], zb, z_slab_top + 0.01, col, MAT_CUT_RED)
            add_box(f"{fid}_void_rim_w", cut["x0"], cut["x0"] + t, cut["y0"], cut["y1"], zb, z_slab_top + 0.01, col, MAT_CUT_RED)
            add_box(f"{fid}_void_rim_e", cut["x1"] - t, cut["x1"], cut["y0"], cut["y1"], zb, z_slab_top + 0.01, col, MAT_CUT_RED)

    # 2. Perimeter structural walls (south, north, rear, front) starting cleanly at z_slab_top (zero z-fighting!)
    add_box(f"{fid}_wall_south", x0, x1, 0.0, WT, z_slab_top, z_wall_top, col, MAT_EXT_WALL)
    add_box(f"{fid}_wall_north", x0, x1, W - WT, W, z_slab_top, z_wall_top, col, MAT_EXT_WALL, is_north=True)
    rear_w = add_box(f"{fid}_wall_rear", x0, x0 + WT, WT, W - WT, z_slab_top, z_wall_top, col, MAT_EXT_WALL)
    front_w = add_box(f"{fid}_wall_front", x1 - WT, x1, WT, W - WT, z_slab_top, z_wall_top, col, MAT_EXT_WALL)

    # Boolean cutouts for rear & front openings
    ro = f.get("rear_opening")
    if ro:
        bool_cut(rear_w, x0 - 0.1, x0 + WT + 0.1, ro["y0"], ro["y1"], ro["z0"], ro["z1"], f"{fid}_rear_op")
        if ro["type"] == "window":
            add_box(f"{fid}_rear_glass", x0 + WT * 0.45, x0 + WT * 0.55, ro["y0"], ro["y1"], ro["z0"], ro["z1"], col, MAT_GLASS)
    fo = f.get("front_opening")
    if fo:
        bool_cut(front_w, x1 - WT - 0.1, x1 + 0.1, fo["y0"], fo["y1"], fo["z0"], fo["z1"], f"{fid}_front_op")
        if fo["type"] == "roller_shutter":
            add_box(f"{fid}_shutter", x1 - WT * 0.65, x1 - WT * 0.35, fo["y0"], fo["y1"], fo["z0"], fo["z1"], col, MAT_DARK)
            # Ground-floor canopy eave strip seen in facade photo
            add_box(f"{fid}_canopy", x1, x1 + 0.55, 0.05, W - 0.05, 3.30, 3.44, col, MAT_DARK)
        else:
            # Glass double doors + dark frame mullions
            add_box(f"{fid}_front_glass", x1 - WT * 0.55, x1 - WT * 0.45, fo["y0"], fo["y1"], fo["z0"], fo["z1"], col, MAT_GLASS)
            for m in range(4):
                my = fo["y0"] + (fo["y1"] - fo["y0"]) * (m / 3)
                add_box(f"{fid}_fmull_{m}", x1 - WT * 0.72, x1 - WT * 0.28, my - 0.03, my + 0.03, fo["z0"], fo["z1"], col, MAT_DARK)

    # 3. Interior partition walls
    for pt in f.get("partitions", []):
        if pt["axis"] == "y":
            pw = add_box(pt["id"], pt["pos"] - IT / 2, pt["pos"] + IT / 2, pt["y0"], pt["y1"], z_slab_top, z_wall_top, col, MAT_INT_WALL)
            if pt.get("door_y0") is not None:
                bool_cut(pw, pt["pos"] - 0.2, pt["pos"] + 0.2, pt["door_y0"], pt["door_y1"], z_slab_top - 0.02, z_slab_top + DH, f"{pt['id']}_door")
        else:
            pw = add_box(pt["id"], pt["x0"], pt["x1"], pt["pos"] - IT / 2, pt["pos"] + IT / 2, z_slab_top, z_wall_top, col, MAT_INT_WALL)
            if pt.get("door_x0") is not None:
                bool_cut(pw, pt["door_x0"], pt["door_x1"], pt["pos"] - 0.2, pt["pos"] + 0.2, z_slab_top - 0.02, z_slab_top + DH, f"{pt['id']}_door")

    # 4. Rear WC projection on Ground Floor (135 cm deep x ~308 cm wide, flush south wall)
    if f.get("has_rear_wc"):
        wc = SPEC["rear_wc_floor1"]
        wx0, wx1, wy0, wy1, wh = wc["x0"], wc["x1"], wc["y0"], wc["y1"], wc["height"]
        add_box("f1_rear_wc_slab", wx0, wx1, wy0, wy1, 0.0, ST, col, MAT_SLAB)
        add_box("f1_rear_wc_roof", wx0, wx1, wy0, wy1, wh, wh + ST, col, MAT_SLAB)
        add_box("f1_rear_wc_s", wx0, wx1, wy0, wy0 + 0.15, ST, wh, col, MAT_EXT_WALL)
        add_box("f1_rear_wc_n", wx0, wx1, wy1 - 0.15, wy1, ST, wh, col, MAT_EXT_WALL, is_north=True)
        add_box("f1_rear_wc_w", wx0, wx0 + 0.15, wy0 + 0.15, wy1 - 0.15, ST, wh, col, MAT_EXT_WALL)

    # 5. Balcony railings (Floors 3 & 4) + front terrace parapet (on top of Floor 2 slab edge)
    if bal_d > 0:
        add_railing(f"{fid}_bal_rail_f", slab_x1 - 0.06, slab_x1, 0.02, W - 0.02, z_slab_top, RH, col)
        add_railing(f"{fid}_bal_rail_s", x1, slab_x1, 0.02, 0.06, z_slab_top, RH, col, bars=False)
        add_railing(f"{fid}_bal_rail_n", x1, slab_x1, W - 0.06, W - 0.02, z_slab_top, RH, col, bars=False)

    # Open terrace parapet on Floor 3 base (x = 11.33 .. 17.18, roof of Floor 2 front section!)
    if fid == "floor_3_lau2":
        add_box("f2_terrace_parapet_f", 17.03, 17.18, 0.0, W, zb + ST, zb + ST + 0.90, col, MAT_EXT_WALL)
        add_box("f2_terrace_parapet_s", 11.33, 17.03, 0.0, 0.15, zb + ST, zb + ST + 0.90, col, MAT_EXT_WALL)
        add_box("f2_terrace_parapet_n", 11.33, 17.03, W - 0.15, W, zb + ST, zb + ST + 0.90, col, MAT_EXT_WALL, is_north=True)

    # 6. Staircase connecting z_slab_top -> next floor z_base + ST
    st = f.get("stair_up")
    if st:
        z_next = z_wall_top + ST
        if st["style"] == "straight":
            build_straight_stair(f"{fid}_stair", st["x0"], st["x1"], st["y0"], st["y1"],
                                 z_slab_top, z_next, st["steps"], col, along="x")
        elif st["style"] == "l_shaped":
            sl, ml = st["short_leg"], st["main_leg"]
            total_steps = sl["steps"] + ml["steps"]
            z_land = z_slab_top + (z_next - z_slab_top) * (ml["steps"] / total_steps)
            # Climb front (ml.x1) -> rear landing (ml.x0), turn north along short_leg -> next slab
            build_straight_stair(f"{fid}_stair_m", ml["x0"], ml["x1"], ml["y0"], ml["y1"],
                                 z_slab_top, z_land, ml["steps"], col, along="x", reverse=True)
            add_box(f"{fid}_stair_landing", sl["x0"], sl["x1"], ml["y0"], sl["y0"], z_land - 0.14, z_land, col, MAT_STAIR)
            build_straight_stair(f"{fid}_stair_s", sl["x0"], sl["x1"], sl["y0"], sl["y1"],
                                 z_land, z_next, sl["steps"], col, along="y", reverse=False)

# ---------------------------------------------------------------------------
# Roof slab, parapet, skylight curb & glazing
# ---------------------------------------------------------------------------
rf = SPEC["roof"]
col_roof = get_col("Roof_Parapet")
rz = rf["z_base"]
roof_slab = add_box("roof_slab", rf["x_min"], rf["x_max"] + 0.95, 0.0, W, rz, rz + ST, col_roof, MAT_SLAB)
sc = rf["skylight_cutout"]
bool_cut(roof_slab, sc["x0"], sc["x1"], sc["y0"], sc["y1"], rz - 0.05, rz + ST + 0.05, "roof_skylight_cut")

# Roof parapet walls
add_box("roof_parapet_s", 0.0, rf["x_max"], 0.0, 0.15, rz + ST, rz + ST + PH, col_roof, MAT_EXT_WALL)
add_box("roof_parapet_n", 0.0, rf["x_max"], W - 0.15, W, rz + ST, rz + ST + PH, col_roof, MAT_EXT_WALL, is_north=True)
add_box("roof_parapet_w", 0.0, 0.15, 0.15, W - 0.15, rz + ST, rz + ST + PH, col_roof, MAT_EXT_WALL)
add_box("roof_parapet_e", rf["x_max"] - 0.15, rf["x_max"], 0.15, W - 0.15, rz + ST, rz + ST + PH, col_roof, MAT_EXT_WALL)

# Skylight curb + glass cap over void X shaft
ct = 0.12
ch = 0.35
add_box("sky_curb_s", sc["x0"] - ct, sc["x1"] + ct, sc["y0"] - ct, sc["y0"], rz + ST, rz + ST + ch, col_roof, MAT_DARK)
add_box("sky_curb_n", sc["x0"] - ct, sc["x1"] + ct, sc["y1"], sc["y1"] + ct, rz + ST, rz + ST + ch, col_roof, MAT_DARK)
add_box("sky_curb_w", sc["x0"] - ct, sc["x0"], sc["y0"], sc["y1"], rz + ST, rz + ST + ch, col_roof, MAT_DARK)
add_box("sky_curb_e", sc["x1"], sc["x1"] + ct, sc["y0"], sc["y1"], rz + ST, rz + ST + ch, col_roof, MAT_DARK)
add_box("sky_glass",  sc["x0"] - ct, sc["x1"] + ct, sc["y0"] - ct, sc["y1"] + ct, rz + ST + ch, rz + ST + ch + 0.05, col_roof, MAT_GLASS)

# ---------------------------------------------------------------------------
# Post-1996 Renovation Ghost Envelope (2026 facade photo discrepancy ref!)
# ---------------------------------------------------------------------------
gh_spec = SPEC["post1996_renovation_ghost"]
col_ghost = get_col("Post1996_Renovation_Ref")
if gh_spec["enabled"]:
    # Thin translucent edge bars + light veil showing front flush envelope seen in 2026 photo
    gx0, gx1, gz0, gz1 = gh_spec["x_start"], gh_spec["x_end"], gh_spec["z_start"], gh_spec["z_end"]
    add_box("ghost_f3_f4_slab_s", gx0, gx1, 0.0, 0.06, gz0, gz1, col_ghost, MAT_GHOST, is_arch=False, is_ghost=True)
    add_box("ghost_f3_f4_front",  gx1 - 0.06, gx1, 0.0, W, gz0, gz1, col_ghost, MAT_GHOST, is_arch=False, is_ghost=True)
    add_box("ghost_f3_f4_top",    gx0, gx1, 0.0, W, gz1 - 0.06, gz1, col_ghost, MAT_GHOST, is_arch=False, is_ghost=True)

# ---------------------------------------------------------------------------
# Street & Sidewalk Context (Phó Đức Chính frontage, muted base)
# ---------------------------------------------------------------------------
col_ctx = get_col("Context_Street")
add_box("ctx_sidewalk", 17.18, 20.68, -4.0, W + 4.0, -0.18, 0.0, col_ctx, MAT_SIDEWALK, is_arch=False, is_context=True)
add_box("ctx_road",     20.68, 28.68, -4.0, W + 4.0, -0.28, -0.18, col_ctx, MAT_STREET, is_arch=False, is_context=True)
add_box("ctx_ground",   -4.0,  17.18, -4.0, W + 4.0, -0.25, 0.0, col_ctx, MAT_STREET, is_arch=False, is_context=True)

# Remove empty temporary cutter collection
tmp_col = bpy.data.collections.get("_Cutters_Tmp")
if tmp_col:
    bpy.data.collections.remove(tmp_col)

# ---------------------------------------------------------------------------
# Audit topology & metric bounding boxes (before export)
# ---------------------------------------------------------------------------
bpy.context.view_layer.update()
total_verts = 0
total_faces = 0
non_manifold_issues = []
scale_issues = []
min_all = Vector((1e9, 1e9, 1e9))
max_all = Vector((-1e9, -1e9, -1e9))
min_main = Vector((1e9, 1e9, 1e9))
max_main = Vector((-1e9, -1e9, -1e9))

for obj in ALL_ARCH_OBJS:
    if obj.type != "MESH":
        continue
    if tuple(round(s, 5) for s in obj.scale) != (1.0, 1.0, 1.0):
        scale_issues.append(obj.name)
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    nm_edges = sum(1 for e in bm.edges if not e.is_manifold)
    total_verts += len(bm.verts)
    total_faces += len(bm.faces)
    bm.free()
    if nm_edges > 0:
        non_manifold_issues.append({"object": obj.name, "non_manifold_edges": nm_edges})
    for corner in obj.bound_box:
        wc = obj.matrix_world @ Vector(corner)
        for i in range(3):
            min_all[i] = min(min_all[i], wc[i])
            max_all[i] = max(max_all[i], wc[i])
        if "rear_wc" not in obj.name and "canopy" not in obj.name and "bal_rail" not in obj.name and "roof_slab" not in obj.name:
            for i in range(3):
                min_main[i] = min(min_main[i], wc[i])
                max_main[i] = max(max_main[i], wc[i])

# ---------------------------------------------------------------------------
# Lighting & Camera helper
# ---------------------------------------------------------------------------
def setup_world_and_lights():
    world = bpy.data.worlds.new("ArchWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0.95, 0.96, 0.97, 1.0)
    bg.inputs["Strength"].default_value = 1.05

    sun_data = bpy.data.lights.new("KeySun", type="SUN")
    sun_data.energy = 2.6
    sun_data.angle = math.radians(4.0)
    sun = bpy.data.objects.new("KeySun", sun_data)
    sun.rotation_euler = (math.radians(50), math.radians(10), math.radians(-130))
    scene.collection.objects.link(sun)

    fill_data = bpy.data.lights.new("FillArea", type="AREA")
    fill_data.energy = 900.0
    fill_data.size = 18.0
    fill = bpy.data.objects.new("FillArea", fill_data)
    fill.location = (9.0, 14.0, 18.0)
    fill.rotation_euler = (math.radians(-42), 0.0, math.radians(180))
    scene.collection.objects.link(fill)

def aim_camera(cam_obj, loc, target, lens=32, ortho_scale=None):
    cam_obj.location = loc
    direction = Vector(target) - Vector(loc)
    rot_quat = direction.to_track_quat("-Z", "Y")
    cam_obj.rotation_euler = rot_quat.to_euler()
    if ortho_scale is not None:
        cam_obj.data.type = "ORTHO"
        cam_obj.data.ortho_scale = ortho_scale
    else:
        cam_obj.data.type = "PERSP"
        cam_obj.data.lens = lens

setup_world_and_lights()
cam_data = bpy.data.cameras.new("QACam")
cam = bpy.data.objects.new("QACam", cam_data)
scene.collection.objects.link(cam)
scene.camera = cam

# ---------------------------------------------------------------------------
# Save .blend and export .glb (exclude temporary ghost? Keep ghost in separate glTF node!)
# ---------------------------------------------------------------------------
blend_path = OUT_DIR / "49-pho-duc-chinh.blend"
glb_path = OUT_DIR / "49-pho-duc-chinh.glb"
bpy.ops.wm.save_as_mainfile(filepath=str(blend_path))

bpy.ops.export_scene.gltf(
    filepath=str(glb_path),
    export_format="GLB",
    export_yup=True,
    export_apply=True,
    export_cameras=False,
    export_lights=False,
)

# Verify GLB binary header + JSON chunk metadata
glb_bytes = glb_path.read_bytes()
magic, version, total_len = struct.unpack_from("<4sII", glb_bytes, 0)
chunk_len, chunk_type = struct.unpack_from("<I4s", glb_bytes, 12)
gltf_json = json.loads(glb_bytes[20:20 + chunk_len].decode("utf-8"))

# Compute global Y-up bbox from exported GLB mesh accessors (for Floor 1..Roof arch nodes!)
# ---------------------------------------------------------------------------
# Render 4 headless QA stills via Cycles CPU
# ---------------------------------------------------------------------------
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = 40
scene.cycles.use_denoising = False
scene.render.resolution_x = 1280
scene.render.resolution_y = 820
scene.render.image_settings.file_format = "PNG"

def render_shot(filename, loc, target, lens=32, ortho_scale=None, hide_north=False, hide_ghost=False):
    for o in COL_NORTH_WALLS:
        o.hide_render = hide_north
    for o in GHOST_OBJS:
        o.hide_render = hide_ghost
    aim_camera(cam, loc, target, lens=lens, ortho_scale=ortho_scale)
    scene.render.filepath = str(RENDERS_DIR / filename)
    bpy.ops.render.render(write_still=True)

# 1. Exterior 3/4 axonometric (solid 1996 + subtle translucent post-1996 ghost!)
render_shot("01_exterior_3quarter.png", (30.5, 22.0, 21.0), (8.6, 2.0, 6.8), ortho_scale=33.5, hide_north=False, hide_ghost=False)

# 2. Street Facade elevation (ortho facing front +X -> -X, matching mat_tien_49_pdc.jpg viewpoint!)
render_shot("02_facade_elevation.png", (30.0, 2.0, 7.3), (10.0, 2.0, 7.3), ortho_scale=25.5, hide_north=False, hide_ghost=True)

# 3. Cutaway 3/4 (north party wall hidden so all 4 floor slabs, stairs, void X shaft, rear WC shine!)
render_shot("03_cutaway_interior.png", (8.5, 28.0, 14.5), (7.8, 1.5, 7.0), ortho_scale=29.0, hide_north=True, hide_ghost=True)

# 4. Top Orthographic Floor Plan Verification (hide roof slab & ghost, looking straight down!)
col_roof.hide_render = True
render_shot("04_top_plan_cut.png", (8.2, 2.0, 32.0), (8.2, 2.0, 0.0), ortho_scale=24.0, hide_north=False, hide_ghost=True)
col_roof.hide_render = False

# Restore north wall visibility in saved audit record
for o in COL_NORTH_WALLS:
    o.hide_render = False
for o in GHOST_OBJS:
    o.hide_render = False

audit = {
    "blender_version": bpy.app.version_string,
    "unit_system": scene.unit_settings.system,
    "scale_length": scene.unit_settings.scale_length,
    "arch_object_count": len(ALL_ARCH_OBJS),
    "total_verts": total_verts,
    "total_faces": total_faces,
    "non_manifold_objects": non_manifold_issues,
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
    "expected_main_block_xy_m": [17.18, 4.00],
    "glb_verification": {
        "file": str(glb_path),
        "bytes": len(glb_bytes),
        "magic": magic.decode("ascii", errors="replace"),
        "version": version,
        "node_count": len(gltf_json.get("nodes", [])),
        "mesh_count": len(gltf_json.get("meshes", [])),
        "material_count": len(gltf_json.get("materials", [])),
    },
    "renders": sorted(p.name for p in RENDERS_DIR.glob("*.png")),
}
(OUT_DIR / "audit.json").write_text(json.dumps(audit, indent=2, ensure_ascii=False), encoding="utf-8")
print("AUDIT SUMMARY:", json.dumps(audit, indent=2, ensure_ascii=False))
