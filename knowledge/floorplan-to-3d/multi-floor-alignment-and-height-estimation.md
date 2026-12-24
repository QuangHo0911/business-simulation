---
id: "multi-floor-alignment-and-height-estimation"
title: "Multi-Floor Alignment, Z-Axis Recovery, and 3D/BIM Export"
object_type: "guide"
domain: "spatial-ai"
description: "How to stack multi-floor sheets along shared vertical shafts, recover missing storey heights from facade photos via Single View Metrology, and export accurately to IFC4 or glTF 2.0."
when:
  - "Reconstructing multi-storey houses from plan-only sheets lacking cross-sections or elevations"
  - "Mapping calibrated floors into IFC4 BIM entities or Y-up glTF/Three.js scenes without axis errors"
trust_tier: "draft"
version: "1.0.0"
source_attribution:
  - uri: "_evidence/floorplan-to-3d-261224/sources/mansion-2026.txt"
    sha256: "649ca37ff70a684982a188f0af002338893f945875063eadf841178881d3dc6a"
  - uri: "_evidence/floorplan-to-3d-261224/sources/criminisi-msr-2000.txt"
    sha256: "b3e9ef0a6e9d0e663030db21a52ab693d28fe390678efa84a0feb4124b6a5b11"
  - uri: "_evidence/floorplan-to-3d-261224/sources/plan2scene-2021.txt"
    sha256: "c75d21a1e5e15794134d858977510cb285e354eaa3406dbf76286f7f0572529f"
  - uri: "_evidence/floorplan-to-3d-261224/sources/ifc4-buildingstorey.txt"
    sha256: "13b6f157e7327462d74e20451a3291243721f9dc4f60e365005d87eb7a1a3b55"
  - uri: "_evidence/floorplan-to-3d-261224/sources/ifc4-wall.txt"
    sha256: "dbec2ccbc76b87773a27022ae43a7922ee51ce1b280b79ad3836c9babf004ef3"
  - uri: "_evidence/floorplan-to-3d-261224/sources/ifcopenshell-geom-creation.txt"
    sha256: "1a03d3290e1a62e7782cdf6c1f16d0e8c1e5b8f94094acb85979418abfaf6167"
  - uri: "_evidence/floorplan-to-3d-261224/sources/khronos-gltf2.txt"
    sha256: "b640b87bab1dce1bcc3dd3be519628099b6045c5aa160040ba2233b0b6dd370f"
  - uri: "_evidence/floorplan-to-3d-261224/sources/case-49-pho-duc-chinh.txt"
    sha256: "856588465f075d239efccafb72a9399e282f4530d97e5775b74b433031a03434"
link_types:
  - link_type: "cites"
    target_id: "case-49-pdc-upper-floor-axis-alignment"
  - link_type: "cites"
    target_id: "gltf2-iso-runtime-standard"
  - link_type: "cites"
    target_id: "ifc4-storey-elevation-datum"
  - link_type: "cites"
    target_id: "ifc4-wall-layerset-deprecation"
  - link_type: "cites"
    target_id: "ifcopenshell-bim-export"
  - link_type: "cites"
    target_id: "mansion-multifloor-vertical-constraints"
  - link_type: "cites"
    target_id: "plan2scene-mesh-texture-lift"
  - link_type: "cites"
    target_id: "single-view-metrology-height"
  - link_type: "about"
    target_id: "mansion"
  - link_type: "about"
    target_id: "single-view-metrology"
  - link_type: "about"
    target_id: "plan2scene"
  - link_type: "about"
    target_id: "ifcopenshell"
  - link_type: "about"
    target_id: "ifc4"
  - link_type: "about"
    target_id: "gltf2"
  - link_type: "about"
    target_id: "49-pho-duc-chinh"
  - link_type: "depends-on"
    target_id: "floorplan-to-3d-fundamentals"
---

## Purpose

Mô tả cách **chồng khít nhiều tầng** từ bản vẽ rời hoặc gộp chung 1 trang, cách **suy ngược cao độ Z** khi không có bản vẽ mặt cắt/mặt đứng (tận dụng ảnh chụp mặt tiền + chuẩn kiến trúc), và các quy ước bắt buộc khi xuất ra **IFC4 (Z-up)** hay **glTF 2.0 (Y-up)**.

## When to Use / When NOT

- **Nên dùng khi:** Ngôi nhà có từ 2 tầng trở lên, đặc biệt khi bản vẽ là dạng scan sổ hồng thiếu mặt cắt/mặt đứng (giống *49 Phó Đức Chính*) nhưng có ảnh chụp mặt tiền thật.
- **Không nên dùng khi:** Công trình chỉ có 1 tầng đơn giản đã được cung cấp đầy đủ cao độ trần, dầm và sàn từ bản vẽ mặt cắt.

## Core Knowledge Content

### 1. Căn trục dọc giữa các tầng (*vertical core & shaft alignment*)

Bản vẽ đa tầng chỉ tạo thành tòa nhà hợp lệ khi các lõi thẳng đứng (cầu thang, giếng trời/thông tầng, hộp kỹ thuật, tường biên chịu lực) khớp nhau giữa các mặt bằng. Trên **49 Phó Đức Chính**, tầng 3 và tầng 4 cùng có chiều sâu khối chính `1038 cm` (`338 + 205 + 495 cm`), ban công trước `95 cm` và **khóa thẳng hàng trục cầu thang & ô thông tầng `205 cm`** với tầng 2.
<!-- ease:claim id=case-49-pdc-upper-floor-axis-alignment -->

Ở cấp độ mô hình hóa đa tầng tự động, **MANSION** (Tsinghua / CVPR 2026) chứng minh việc mô hình hóa tường minh các **ràng buộc kết cấu dọc (*vertical structural constraints*)** là điều kiện tiên quyết để tạo ra tòa nhà nhiều tầng đi lại được và nhất quán giữa các sàn.
<!-- ease:claim id=mansion-multifloor-vertical-constraints -->

### 2. Khôi phục trục Z (cao độ tầng) từ ảnh chụp mặt tiền

Khi thiếu mặt cắt, bề rộng mặt tiền đã hiệu chuẩn từ mặt bằng (`W = 4,00 m`) trở thành cạnh chuẩn ngang. Áp dụng **Single View Metrology** (Criminisi et al., IJCV 2000), ta xác định 2 điểm tụ ngang (xác lập *vanishing line* của mặt phẳng chuẩn) và điểm tụ phương đứng (`v_z`) trên ảnh mặt tiền để giải **tỷ số chiều cao từng tầng / ban công / cửa cuốn** mà không cần thông số camera gốc, đồng thời tính sai số bậc nhất kèm độ bất định.
<!-- ease:claim id=single-view-metrology-height -->

Với nhu cầu gán vật liệu thực tế từ ảnh rời cho các bề mặt tường/sàn/trần bị khuất, **Plan2Scene** (CVPR 2021) nâng mặt bằng 2D lên lưới 3D (*3D mesh*), trích texture lặp được từ ảnh chụp chưa cân chỉnh và lan truyền sang các bề mặt chưa nhìn thấy bằng mạng đồ thị (GNN).
<!-- ease:claim id=plan2scene-mesh-texture-lift -->

### 3. Quy ước dữ liệu hình học khi xuất sang BIM (`IFC4`) và Web (`glTF 2.0`)

Trong chuẩn **IFC4** (buildingSMART International), cao độ mỗi tầng được neo bằng **`IfcBuildingStorey.Elevation`** (thường là mặt trên bản sàn kết cấu, tính tương đối theo `IfcBuilding.ElevationOfRefHeight`), tách biệt rõ `GrossHeight` (mặt trên sàn này đến mặt trên sàn trên) và `NetHeight` (chiều cao thông thủy).
<!-- ease:claim id=ifc4-storey-elevation-datum -->

Đối với tường có độ dày không đổi, **IFC4 đã deprecated `IfcWallStandardCase`** — phải xuất **`IfcWall` kèm `IfcMaterialLayerSetUsage`** và biểu diễn hình học `Axis` + `SweptSolid`.
<!-- ease:claim id=ifc4-wall-layerset-deprecation -->

Khi dùng **IfcOpenShell** để sinh file `.ifc`, phải khai báo đơn vị dự án (`project units`, ưu tiên mét hoặc mm) trước khi đặt `ObjectPlacement` trên hệ trục **Z-up** thuận tay phải.
<!-- ease:claim id=ifcopenshell-bim-export -->

Khi chuyển tiếp sang **glTF 2.0 / `.glb`** (ISO/IEC 12113:2022) để dựng cảnh trên Three.js/web, cần xoay chuyển đổi rõ ràng từ hệ **Z-up** (IFC/Blender) sang **Y-up** (glTF/WebGL) và kiểm tra giữ nguyên tỷ lệ `1 unit = 1 meter`.
<!-- ease:claim id=gltf2-iso-runtime-standard -->

## Failure Modes (Mandatory)

- **Nhầm `NetHeight` với `GrossHeight` khi chồng tầng:** Quên cộng chiều dày sàn kết cấu (thường `10–15 cm` với nhà phố BTCT) sẽ làm chiều cao toàn nhà bị hụt `30–60 cm` sau 3–4 tầng và làm lệch vị trí ban công khi chồng ảnh mặt tiền.
- **Sai hệ trục tọa độ / sai nhãn tầng do scan mờ:** Nếu bỏ qua bước đối chiếu trục cầu thang và không kiểm tra `Elevation` từng tầng độc lập, nhãn trùng nét kiểu `TẦNG II` lặp lại trên scan 1996 sẽ khiến mô hình 3D chồng đè hoặc thiếu hẳn 1 tầng.
- **Phóng đại chiều sâu suy luận từ 1 ảnh góc hẹp:** Ảnh chụp mặt tiền ở góc nghiêng gắt hoặc bị che bởi cây/dây điện/xe cộ làm điểm tụ không ổn định; cần báo cáo rõ biên sai số (*uncertainty interval*) cho từng cao độ suy ra từ ảnh.
