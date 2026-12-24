---
id: "floorplan-to-3d-fundamentals"
title: "Floorplan-to-3D Fundamentals: Five-Stage Scale-Accurate Pipeline"
object_type: "concept"
domain: "spatial-ai"
description: "End-to-end architecture converting any house drawing (low-res scans, clean raster, CAD/DXF, plus optional facade photos) into a proportionally accurate 3D model."
when:
  - "Designing or auditing a 2D-drawing-to-3D reconstruction pipeline"
  - "Explaining why naive pixel-to-extrusion fails on real-world legal scans like 49 Phó Đức Chính"
trust_tier: "draft"
version: "1.0.0"
source_attribution:
  - uri: "_evidence/floorplan-to-3d-261224/sources/raster-to-vector-repo.txt"
    sha256: "bdac0d1d2b085a8fce2ac88609cb624994d36d9c314d620d5cf050c73177a2c6"
  - uri: "_evidence/floorplan-to-3d-261224/sources/ec3-2026-dim-bim.txt"
    sha256: "9d1af7e102a9dd8e0c1f8f4c5e0d4715fb66869b4854f1da7f0a748e883076c0"
  - uri: "_evidence/floorplan-to-3d-261224/sources/criminisi-msr-2000.txt"
    sha256: "b3e9ef0a6e9d0e663030db21a52ab693d28fe390678efa84a0feb4124b6a5b11"
  - uri: "_evidence/floorplan-to-3d-261224/sources/ifcopenshell-geom-creation.txt"
    sha256: "1a03d3290e1a62e7782cdf6c1f16d0e8c1e5b8f94094acb85979418abfaf6167"
  - uri: "_evidence/floorplan-to-3d-261224/sources/khronos-gltf2.txt"
    sha256: "b640b87bab1dce1bcc3dd3be519628099b6045c5aa160040ba2233b0b6dd370f"
  - uri: "_evidence/floorplan-to-3d-261224/sources/case-49-pho-duc-chinh.txt"
    sha256: "856588465f075d239efccafb72a9399e282f4530d97e5775b74b433031a03434"
link_types:
  - link_type: "cites"
    target_id: "case-49-pdc-lowres-scan-failure"
  - link_type: "cites"
    target_id: "dimension-aware-ocr-calibration"
  - link_type: "cites"
    target_id: "gltf2-iso-runtime-standard"
  - link_type: "cites"
    target_id: "heuristic-global-scaling-failure"
  - link_type: "cites"
    target_id: "ifcopenshell-bim-export"
  - link_type: "cites"
    target_id: "raster-to-vector-3d-popup"
  - link_type: "cites"
    target_id: "raster-to-vector-ip-recovery"
  - link_type: "cites"
    target_id: "single-view-metrology-height"
  - link_type: "about"
    target_id: "raster-to-vector"
  - link_type: "about"
    target_id: "ec3-dim-bim"
  - link_type: "about"
    target_id: "single-view-metrology"
  - link_type: "about"
    target_id: "ifcopenshell"
  - link_type: "about"
    target_id: "ifc4"
  - link_type: "about"
    target_id: "gltf2"
  - link_type: "about"
    target_id: "49-pho-duc-chinh"
---

## Purpose

Xác lập kiến trúc chuẩn **5 tầng** để chuyển bất kỳ hình bản vẽ nhà nào (bản scan sổ hồng độ phân giải thấp như *49 Phó Đức Chính*, ảnh mặt bằng raster sạch, hay file CAD/DXF kèm ảnh mặt tiền) thành mô hình 3D **đúng tỷ lệ mét thật** (*metric-accurate 3D*), thay vì chỉ extrude tường theo tọa độ pixel tương đối.

## When to Use / When NOT

- **Nên dùng khi:** Thiết kế kiến trúc pipeline 2D-to-3D từ đầu, rà soát vì sao mô hình 3D bị méo tỷ lệ/sai cao độ, hoặc định nghĩa contract đầu ra chung cho BIM (`IFC4`) và web/DCC (`glTF 2.0` / Blender / Three.js).
- **Không nên dùng khi:** Bản vẽ đã là file BIM/Revit/IFC 3D hoàn chỉnh có đủ mặt đứng–mặt cắt–cao độ chuẩn, hoặc chỉ cần mockup minh họa ý tưởng không yêu cầu đúng kích thước thật.

## Core Knowledge Content

### 1. Vì sao phải tách riêng Hình học 2D, Tỷ lệ mét và Trục cao độ Z

Một pipeline cổ điển như **Raster-to-Vector** (Liu et al., ICCV 2017) đã chứng minh có thể chuyển ảnh mặt bằng raster thành tập primitive vector (tường, cửa, icon phòng) để dựng mô hình 3D.
<!-- ease:claim id=raster-to-vector-ip-recovery -->

Cách dựng đó đi thẳng từ file vector kết xuất (`_popup.txt`) sang bộ sinh hình học 3D trong C++/Python (chỉ kéo thẳng theo chiều cao mặc định).
<!-- ease:claim id=raster-to-vector-3d-popup -->

Với bản vẽ nhà thực tế tại Việt Nam hay bản vẽ lưu trữ cũ, cách kéo thẳng pixel này **không đủ để bảo đảm tỷ lệ thật** — ta cần kiến trúc 5 tầng tách bạch rõ trách nhiệm:
<!-- ease:claim id=heuristic-global-scaling-failure -->

| Tầng | Đầu vào | Đầu ra chuẩn hóa | Thành phần nghiên cứu tiêu biểu |
| --- | --- | --- | --- |
| 1. Tiền xử lý & tách tầng | PDF / ảnh chụp đa tầng / DXF | Ảnh từng tầng khử nghiêng, bỏ watermark, gán nhãn tầng | Crop theo vùng, deskew, tách trục đứng |
| 2. Vector hóa (2D Geometry) | Ảnh từng tầng / SVG / DXF | Polygon phòng, tường, cửa, cầu thang, ô thông tầng (`JSON`/`SVG`) | Raster2Seq, RoomFormer, Floor-SP, SymPoint, CADSpotting |
| 3. Hiệu chuẩn tỷ lệ mét (X–Y) | Vector 2D + chuỗi số OCR + diện tích | Tọa độ mét tuyệt đối + báo cáo sai số khép kín | EC³ 2026 Cross-Modal Text–Geometry, Dimension-Ratio Consensus |
| 4. Căn trục đa tầng & suy trục Z | Nhiều tầng + ảnh mặt tiền (nếu có) | Cao độ từng tầng, vị trí lỗ cầu thang/giếng trời đồng trục | Single View Metrology (Criminisi 2000), MANSION |
| 5. Xuất mô hình 3D / BIM | Scene Graph mét đã kiểm chứng | `IFC4` (BIM, Z-up) hoặc `glTF 2.0`/`.glb` (Web/Blender, Y-up) | IfcOpenShell, Khronos glTF 2.0 |
<!-- ease:claim id=raster-to-vector-ip-recovery -->
<!-- ease:claim id=dimension-aware-ocr-calibration -->
<!-- ease:claim id=single-view-metrology-height -->
<!-- ease:claim id=ifcopenshell-bim-export -->
<!-- ease:claim id=gltf2-iso-runtime-standard -->

### 2. Khóa tỷ lệ mét bằng đối chiếu chữ số – hình học

Nghiên cứu **Automated Dimension-Aware 2D-To-BIM Reconstruction** (EC³ 2026, The University of Osaka) giải quyết chính lỗ hổng của các pipeline chỉ dùng *pixel IoU* bằng cách kết hợp OCR, khử nhiễu theo OCR, semantic segmentation và **căn chỉnh chéo chữ số – hình học** (*cross-modal text–geometry alignment*) để dựng lưới tham chiếu mét tuyệt đối.
<!-- ease:claim id=dimension-aware-ocr-calibration -->

### 3. Bổ sung trục Z bị thiếu khi không có bản vẽ mặt cắt

Mặt bằng sổ hồng hoặc tin đăng BĐS hiếm khi có mặt cắt dọc. **Single View Metrology** (Criminisi et al., IJCV 2000) cho phép khôi phục phép đo 3D affine và khoảng cách giữa các mặt phẳng song song từ **một ảnh chụp phối cảnh mặt tiền duy nhất** chỉ cần đường chân trời (vanishing line) của mặt phẳng chuẩn và điểm tụ (vanishing point) theo phương đứng, không cần biết tiêu cự hay vị trí camera.
<!-- ease:claim id=single-view-metrology-height -->

### 4. Hai đích xuất 3D chuẩn hóa cho sản xuất

Khi đích là BIM/kỹ thuật, **IfcOpenShell** lưu toàn bộ tọa độ theo đơn vị dự án (`project units`) đã khai báo trên hệ trục thuận tay phải **Z-up** (X Đông, Y Bắc, Z Lên).
<!-- ease:claim id=ifcopenshell-bim-export -->

Khi đích là web thời gian thực (Three.js), mobile hoặc hiển thị đa nền tảng, **glTF 2.0** (chuẩn quốc tế ISO/IEC 12113:2022) đóng gói đồ thị cảnh JSON cùng buffer nhị phân (`.glb`) để truyền tải và nạp nhẹ ở runtime.
<!-- ease:claim id=gltf2-iso-runtime-standard -->

## Failure Modes (Mandatory)

- **Dùng một hệ số scale phỏng đoán toàn cục (*heuristic global scaling*):** Các phương pháp cũ thường nhân toàn bản vẽ theo 1 tỷ lệ ước lượng thay vì bám chặt ràng buộc kích thước từng đoạn, dẫn đến sai lệch mét cục bộ không đạt yêu cầu kỹ thuật.
<!-- ease:claim id=heuristic-global-scaling-failure -->
- **Bản vẽ pháp lý công khai mờ và thiếu mặt đứng/mặt cắt:** Hồ sơ thực tế *49 Phó Đức Chính* chỉ có ảnh scan `737×422 px` từ năm 1996 kèm watermark, nét chữ La Mã nhãn tầng bị dính mực (trông như `II` lặp lại) và không có CAD hay mặt cắt công khai — mọi pipeline tự động không gắn cờ độ tin cậy và bước kiểm chứng người dùng sẽ dựng sai số tầng hoặc kích thước mờ.
<!-- ease:claim id=case-49-pdc-lowres-scan-failure -->
