---
id: "blender-architectural-3d-workflow"
title: "Blender 5.3 Parametric Architectural 3D Workflow (.blend & .glb)"
object_type: "guide"
domain: "spatial-ai"
description: "Practical execution guide turning a calibrated metric house JSON spec into clean manifold .blend/.glb models with walls, slab cutouts, stairs, balconies, automated bbox/topology audits, and headless QA renders."
when:
  - "Generating a scale-accurate 3D house model in headless Blender 5.3 from a calibrated floor-plan JSON spec"
  - "Exporting architectural geometry from Z-up Blender into Y-up meter-scale glTF 2.0 (.glb) for Three.js inspection"
trust_tier: "draft"
version: "1.0.0"
source_attribution:
  - uri: "_evidence/floorplan-to-3d-261224/sources/blender-units-api.txt"
    sha256: "4b1706d3bfe2bc5a4697db6626a51fa5a4a836aaa96cdaaa578ec2cb3bce6a9b"
  - uri: "_evidence/floorplan-to-3d-261224/sources/blender-boolean-api.txt"
    sha256: "720beaf23f21754ff2087ae9ad7e09e3aab6da66ade5276dba5d8c3c09ba73c8"
  - uri: "_evidence/floorplan-to-3d-261224/sources/blender-bmesh-api.txt"
    sha256: "0453175d5a365f0ea4ae72b100008e9960ddb179a46597b3ba81ddb9a4c547db"
  - uri: "_evidence/floorplan-to-3d-261224/sources/blender-export-gltf-api.txt"
    sha256: "20bdafdcb59024a51fa536aa44aee14fca4935d7fd59a214ace6376410045aa6"
  - uri: "_evidence/floorplan-to-3d-261224/sources/blender-render-api.txt"
    sha256: "8898ceb0ad4f262cf2a195a27a36edc6eba78da4aba66dba4652acf1da4c0432"
  - uri: "_evidence/floorplan-to-3d-261224/sources/khronos-gltf2-spec.txt"
    sha256: "c35dede617c1121c51dce931cf0e131e382b46a6b85bce8ca0c5fffba19f3061"
  - uri: "_evidence/floorplan-to-3d-261224/sources/ifc4-slab.txt"
    sha256: "f2a6e80ad9a311f96c067dce7b2ea00fa9ccc4c84c463ca4ee914eaa52a02f6d"
  - uri: "_evidence/floorplan-to-3d-261224/sources/ifc4-stair.txt"
    sha256: "e1ef0af7dcad24a49c14930b9945d0f7c6f73e9af1da5a30921cc6b13a6acb0b"
link_types:
  - link_type: "cites"
    target_id: "blender-bmesh-recalc-normals"
  - link_type: "cites"
    target_id: "blender-boolean-exact-solver"
  - link_type: "cites"
    target_id: "blender-boolean-solver-pitfall"
  - link_type: "cites"
    target_id: "blender-gltf-export-yup-apply"
  - link_type: "cites"
    target_id: "blender-headless-render-still"
  - link_type: "cites"
    target_id: "blender-unitsettings-metric"
  - link_type: "cites"
    target_id: "gltf2-spec-vertex-meters"
  - link_type: "cites"
    target_id: "gltf2-spec-yup-right-handed"
  - link_type: "cites"
    target_id: "ifc4-slab-floor-roof"
  - link_type: "cites"
    target_id: "ifc4-stair-vertical-passageway"
  - link_type: "about"
    target_id: "blender-bpy"
  - link_type: "about"
    target_id: "gltf2"
  - link_type: "about"
    target_id: "ifc4"
  - link_type: "about"
    target_id: "49-pho-duc-chinh"
  - link_type: "depends-on"
    target_id: "multi-floor-alignment-and-height-estimation"
---

## Purpose

Bổ sung **quy trình thi công 3D thực chiến trong Blender 5.3 (`bpy`)** mà 6 module đầu chưa đi sâu: biến một file JSON thông số mét đã hiệu chuẩn thành mô hình nhà `.blend` + `.glb` đúng tỷ lệ thật, tường/sàn/cầu thang kín lưới (manifold), xuất đúng trục `Y-up` cho Three.js và render ảnh kiểm chứng không cần mở GUI.

## When to Use / When NOT

- **Nên dùng khi:** Đã hoàn tất hiệu chuẩn X–Y (và ước lượng cao độ Z có nhãn `verified` vs `estimated`) và muốn sinh tự động mô hình 3D kiến trúc lặp lại được bằng Python headless (`blender --background --python build.py`).
- **Không nên dùng khi:** Cần bản vẽ kết cấu/MEP chuẩn pháp lý có ký duyệt kiến trúc sư, hoặc điêu khắc nghệ thuật thủ công không ràng buộc kích thước mét.

## Core Knowledge Content

### 1. Thiết lập hệ đơn vị mét & phân lớp bộ phận kiến trúc

Luôn khởi tạo scene Blender ở hệ đơn vị `'METRIC'` (`unit_settings.system = 'METRIC'`, `scale_length = 1.0`) để `1 Blender unit = 1 m` nhất quán từ script tới export.
<!-- ease:claim id=blender-unitsettings-metric -->

Tổ chức collection theo từng tầng (`Floor_1_Tret`, `Floor_2_Lau1`, `Floor_3_Lau2`, `Floor_4_Lau3`, `Roof_Parapet`, `Context_Street`) và tách rõ 2 nhóm đối tượng cấu trúc theo đúng ngữ nghĩa IFC4:
<!-- ease:claim id=ifc4-slab-floor-roof -->
<!-- ease:claim id=ifc4-stair-vertical-passageway -->

- **Bản sàn / mái (`IfcSlab`):** Là cấu kiện bao che theo phương đứng, làm sàn đỡ phía dưới hoặc mái phía trên — **phải khoét lỗ thông tầng `X` và hố cầu thang** xuyên qua sàn tương ứng thay vì phủ kín.
<!-- ease:claim id=ifc4-slab-floor-roof -->
- **Cầu thang (`IfcStair`):** Là lối đi thẳng đứng gồm chuỗi bậc và chiếu nghỉ kết nối giữa hai mặt sàn; dựng tham số theo `GrossHeight` mỗi tầng để số bậc, cổ bậc (*riser*) và mặt bậc (*tread*) khít nhau.
<!-- ease:claim id=ifc4-stair-vertical-passageway -->

### 2. Dựng tường có bề dày, khoét lỗ bằng Boolean & chuẩn hóa normal

Thay vì dùng mặt phẳng 1 lớp (dễ lỗi render 1 mặt trong Three.js), mọi tường biên, vách ngăn, sàn, bậu cửa và lan can đều tạo thành **khối hộp kín (manifold solid)** với bề dày thực tế. Khi khoét cửa đi, cửa cuốn, cửa sổ, hố cầu thang hoặc giếng trời `X`, dùng `BooleanModifier` với `operation = 'DIFFERENCE'` và chọn **solver `'EXACT'`** khi hai khối có mặt đồng phẳng (*coplanar faces*).
<!-- ease:claim id=blender-boolean-exact-solver -->

Trước khi xuất file, chạy `bmesh.ops.recalc_face_normals` trên từng mesh thủ công để bảo đảm toàn bộ vector pháp tuyến (*normals*) quay đúng hướng ra ngoài.
<!-- ease:claim id=blender-bmesh-recalc-normals -->

### 3. Quy ước trục tọa độ khi xuất `.glb` (Z-up → Y-up, mét)

Chuẩn **glTF 2.0 Section 3.4** bắt buộc hệ trục thuận tay phải với **`+Y` hướng lên**, `+Z` hướng tới trước, `-X` hướng sang phải và **mọi khoảng cách tuyến tính tính bằng mét**.
<!-- ease:claim id=gltf2-spec-yup-right-handed -->

Khi gọi `bpy.ops.export_scene.gltf`, bật tường minh **`export_yup=True`** (tự chuyển từ `Z-up` của Blender sang `+Y up` của glTF) và **`export_apply=True`** (nướng toàn bộ modifier Boolean/Bevel vào mesh trước khi xuất).
<!-- ease:claim id=blender-gltf-export-yup-apply -->

Nhờ quy ước của glTF 2.0 rằng vị trí đỉnh sau biến đổi toàn cục luôn mang đơn vị **mét**, script QA có thể đọc thẳng file `.glb` (hoặc bbox Blender sau export) để so sánh chính xác từng cm với kích thước mặt bằng gốc (`4,00 × 17,18 m`, `10,38 m + ban công`).
<!-- ease:claim id=gltf2-spec-vertex-meters -->

### 4. Render kiểm chứng đa góc headless (`Zero-Flop QA`)

Dùng `bpy.ops.render.render(write_still=True)` để kết xuất tự động ảnh tĩnh ở chế độ nền (không cần GUI): mặt tiền chính diện (đối chiếu với ảnh chụp thực tế), mặt cắt bằng orthographic từng tầng (đối chiếu với bản vẽ scan), axonometric 3/4 ngoại thất, và phối cảnh cắt lớp lộ lõi cầu thang/giếng trời.
<!-- ease:claim id=blender-headless-render-still -->

### 5. Giả định tạm thời cho nhà phố Việt Nam (chưa freeze văn bản gốc)

Khi thiếu bản vẽ mặt cắt của công trình nhà phố cũ (như *49 Phó Đức Chính*), script tham số ghi rõ nhãn **`estimated_assumption`** cho các thông số mặc định kỹ thuật (ví dụ: dày tường biên ~`0,20 m`, vách ngăn ~`0,10 m`, dày sàn BTCT ~`0,12–0,15 m`, chiều cao cổ bậc `0,15–0,18 m`, chiều cao lan can `0,90–1,10 m`) và tách biệt khỏi số liệu **`verified`** trên sổ hồng — lưu ý các cổng pháp lý `moc.gov.vn` / `luatvietnam.vn` / `thuvienphapluat.vn` trả lỗi `HTTP 403`/timeout khi fetch tự động nên chưa được freeze làm claim trong pack này (tuân thủ Rule R2).
<!-- ease:claim id=blender-unitsettings-metric -->

## Failure Modes (Mandatory)

- **Chọn sai Boolean solver (`FLOAT` hoặc `MANIFOLD` trên lưới lỗi):** Theo tài liệu API Blender, `FLOAT` không xử lý tốt hình học chồng lấn và `MANIFOLD` chỉ chạy đúng trên mesh kín (manifold). Luôn ưu tiên `'EXACT'` cho phép cắt tường–cửa đồng phẳng, sau đó chạy kiểm tra số cạnh `non-manifold` và thể tích > 0.
<!-- ease:claim id=blender-boolean-solver-pitfall -->
- **Chồng mặt gây *z-fighting* giữa sàn và tường:** Nếu mép trên sàn và đáy tường trùng hoặc lồng nhau mà không trừ độ dày sàn, mặt cắt trong Three.js/glTF sẽ nhấp nháy. Hãy định nghĩa tường tầng *i* bắt đầu từ `Elevation[i] + slab_thickness` (mặt sàn hoàn thiện) và kết thúc ở `Elevation[i+1]` (đáy sàn trên).
