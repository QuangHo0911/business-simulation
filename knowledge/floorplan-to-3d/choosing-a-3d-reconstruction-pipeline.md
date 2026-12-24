---
id: "choosing-a-3d-reconstruction-pipeline"
title: "Decision Record: Choosing a 3D Reconstruction Pipeline by Input and Target"
object_type: "decision-record"
domain: "spatial-ai"
description: "Input-to-output decision matrix matching clean CAD/DXF, clean raster, and low-res legal scans (± facade photo) to the right vectorization, calibration, Z-lifting, and export stack."
when:
  - "Deciding which frameworks to combine for a specific house drawing packet"
  - "Applying the recommended hybrid recipe to Vietnamese sổ hồng multi-floor scans like 49 Phó Đức Chính"
trust_tier: "draft"
version: "1.0.0"
source_attribution:
  - uri: "_evidence/floorplan-to-3d-261224/sources/ec3-2026-dim-bim.txt"
    sha256: "9d1af7e102a9dd8e0c1f8f4c5e0d4715fb66869b4854f1da7f0a748e883076c0"
  - uri: "_evidence/floorplan-to-3d-261224/sources/guarded-agentic-plan2model-2026.txt"
    sha256: "8672c4da61c5c1df910c065eaab2d0c92f2245a0d4103406e2270c3c3cb3b8ac"
  - uri: "_evidence/floorplan-to-3d-261224/sources/raster2seq-2026.txt"
    sha256: "e96ffc900834f66b25c36ca836d348e7f2252d26c73e6f8bea5f1ce1e3cd3350"
  - uri: "_evidence/floorplan-to-3d-261224/sources/cadspotting-2024.txt"
    sha256: "e549bb95e67d481f13d0bcf2537bcd3bf4ac4c0dc7370562ed0956bf1f1ff3bc"
  - uri: "_evidence/floorplan-to-3d-261224/sources/criminisi-msr-2000.txt"
    sha256: "b3e9ef0a6e9d0e663030db21a52ab693d28fe390678efa84a0feb4124b6a5b11"
  - uri: "_evidence/floorplan-to-3d-261224/sources/ifcopenshell-geom-creation.txt"
    sha256: "1a03d3290e1a62e7782cdf6c1f16d0e8c1e5b8f94094acb85979418abfaf6167"
  - uri: "_evidence/floorplan-to-3d-261224/sources/khronos-gltf2.txt"
    sha256: "b640b87bab1dce1bcc3dd3be519628099b6045c5aa160040ba2233b0b6dd370f"
  - uri: "_evidence/floorplan-to-3d-261224/sources/aecv-bench-2026.txt"
    sha256: "8722be54c087442cf65d8aebeb5dbf83404111d57a34751f165c97033cb82e8a"
  - uri: "_evidence/floorplan-to-3d-261224/sources/case-49-pho-duc-chinh.txt"
    sha256: "856588465f075d239efccafb72a9399e282f4530d97e5775b74b433031a03434"
link_types:
  - link_type: "cites"
    target_id: "aecv-bench-symbol-counting-gap"
  - link_type: "cites"
    target_id: "cadspotting-lscad-3d-interior"
  - link_type: "cites"
    target_id: "case-49-pdc-ground-arithmetic-closure"
  - link_type: "cites"
    target_id: "dimension-aware-ocr-calibration"
  - link_type: "cites"
    target_id: "gltf2-iso-runtime-standard"
  - link_type: "cites"
    target_id: "guarded-agentic-deterministic-stage"
  - link_type: "cites"
    target_id: "ifcopenshell-bim-export"
  - link_type: "cites"
    target_id: "raster2seq-waffle-generalization"
  - link_type: "cites"
    target_id: "single-view-metrology-height"
  - link_type: "about"
    target_id: "raster2seq"
  - link_type: "about"
    target_id: "cadspotting"
  - link_type: "about"
    target_id: "ec3-dim-bim"
  - link_type: "about"
    target_id: "guarded-plan2model"
  - link_type: "about"
    target_id: "single-view-metrology"
  - link_type: "about"
    target_id: "ifcopenshell"
  - link_type: "about"
    target_id: "gltf2"
  - link_type: "about"
    target_id: "aecv-bench"
  - link_type: "about"
    target_id: "49-pho-duc-chinh"
  - link_type: "depends-on"
    target_id: "floorplan-to-3d-fundamentals"
  - link_type: "depends-on"
    target_id: "vectorization-frameworks-comparison"
  - link_type: "depends-on"
    target_id: "scale-calibration-and-dimension-constraints"
  - link_type: "depends-on"
    target_id: "multi-floor-alignment-and-height-estimation"
  - link_type: "depends-on"
    target_id: "benchmarks-and-failure-modes"
  - link_type: "cites"
    target_id: "case-49-pdc-lowres-scan-failure"
  - link_type: "cites"
    target_id: "case-49-pdc-upper-floor-axis-alignment"
  - link_type: "depends-on"
    target_id: "blender-architectural-3d-workflow"
---

## Purpose

Cung cấp **ma trận quyết định thực thi** để chọn tổ hợp framework phù hợp nhất theo **loại bản vẽ đầu vào** (CAD/DXF sạch, raster hiện đại, hay scan pháp lý mờ như sổ hồng *49 Phó Đức Chính* ± ảnh mặt tiền) và **đích 3D** (BIM `IFC4` vs Web/Blender `glTF 2.0`), tránh over-engineering hoặc tin mù quáng vào VLM.

## When to Use / When NOT

- **Nên dùng khi:** Bắt đầu một dự án dựng mô hình 3D nhà đúng tỷ lệ từ hồ sơ 2D cụ thể và cần khóa stack công nghệ trước khi viết code.
- **Không nên dùng khi:** Cần đi sâu công thức toán hiệu chuẩn từng đoạn hoặc chi tiết API xuất IFC (xem 2 tài liệu `guide` phụ thuộc).

## Core Knowledge Content

### 1. Ma trận quyết định theo 3 loại đầu vào thực tế

| Loại đầu vào | Stage 2 (Vectorize 2D) | Stage 3 (Khóa tỷ lệ mét) | Stage 4 (Trục Z / đa tầng) | Stage 5 (Xuất 3D) |
| --- | --- | --- | --- | --- |
| **A. Bản vẽ CAD / DXF / SVG sạch** | `CADSpotting` hoặc `SymPoint` (xử lý trực tiếp vector, không raster hóa) | Đọc layer/dimension gốc + `dimension-ratio consensus` | Đọc cao độ từ mặt cắt/elevation CAD | `IfcOpenShell` (`IFC4`) → convert `glTF 2.0` nếu lên web |
| **B. Ảnh raster mặt bằng sạch** (tin BĐS, bản in nét rõ) | `Raster2Seq` (tổng quát hóa tốt sang WAFFLE) | OCR + `EC³ 2026` cross-modal text–geometry grid + area check | Ghép lõi cầu thang/giếng trời; chuẩn tầng hoặc Single View Metrology nếu có ảnh | JSON mét trung gian → `IfcOpenShell` và/hoặc `glTF 2.0` |
| **C. Scan sổ hồng / ảnh chụp mờ đa tầng** (như *49 Phó Đức Chính*) | Cắt tách từng tầng + tiền xử lý + `Raster2Seq` / bán tự động có người xác nhận ký hiệu | **Bắt buộc** kiểm tra khép kín số học (`tổng đoạn = tổng dài`, `W×L = S`) + flag số mờ | Khóa đồng trục cầu thang/ô `X` + **Single View Metrology** từ ảnh mặt tiền (`W` làm mốc) | JSON tham số có `confidence` → Blender / Three.js (`glTF 2.0`) hoặc `IFC4` draft |
<!-- ease:claim id=cadspotting-lscad-3d-interior -->
<!-- ease:claim id=raster2seq-waffle-generalization -->
<!-- ease:claim id=dimension-aware-ocr-calibration -->
<!-- ease:claim id=single-view-metrology-height -->
<!-- ease:claim id=ifcopenshell-bim-export -->
<!-- ease:claim id=gltf2-iso-runtime-standard -->

### 2. Lý do chọn từng trụ cột trong kiến trúc khuyến nghị

- **Cho đầu vào CAD/SVG:** `CADSpotting` giữ nguyên hình học nét vẽ gốc và minh họa trực tiếp pipeline dựng 3D nội thất tham số từ CAD thô.
<!-- ease:claim id=cadspotting-lscad-3d-interior -->
- **Cho đầu vào raster in-the-wild:** `Raster2Seq` vượt trội nhờ khả năng sinh chuỗi polygon linh hoạt và tổng quát hóa sang tập đa dạng `WAFFLE`.
<!-- ease:claim id=raster2seq-waffle-generalization -->
- **Cho độ chính xác mét tuyệt đối:** Luôn kết hợp **EC³ 2026 cross-modal text–geometry alignment** để xây lưới mét từ chữ số kích thước.
<!-- ease:claim id=dimension-aware-ocr-calibration -->
- **Cho độ an toàn khi có AI tham gia sửa lỗi:** Bọc mô hình VLM bên trong mô hình **deterministic stage + guarded admission tests / fail-closed transactions** (Talebi-Kalaleh & Mei, 2026).
<!-- ease:claim id=guarded-agentic-deterministic-stage -->
- **Cho cao độ tầng khi thiếu mặt cắt:** Dùng **Single View Metrology** (Criminisi 2000) trên ảnh mặt tiền với bề rộng đã xác thực từ mặt bằng.
<!-- ease:claim id=single-view-metrology-height -->
- **Cho đích xuất 3D kép:** Xuất `IFC4` qua **IfcOpenShell** (khai báo đơn vị dự án, hệ Z-up) làm bản gốc kỹ thuật, và đóng gói **glTF 2.0 / `.glb`** (ISO/IEC 12113:2022, Y-up) làm bản trình diễn/web/simulation.
<!-- ease:claim id=ifcopenshell-bim-export -->
<!-- ease:claim id=gltf2-iso-runtime-standard -->

### 3. Công thức áp dụng ngay cho case *49 Phó Đức Chính*

1. Tách riêng 4 mặt bằng từ *Mục II c/ Sơ đồ* (1996) và giữ nguyên độ phân giải cắt gốc.
<!-- ease:claim id=case-49-pdc-lowres-scan-failure -->
2. Khóa kích thước tầng trệt bằng khép kín số học (`4,00 × 17,18 = 68,72 m²`, `543 + 1175 = 1718 cm`) làm hệ trục mét gốc; đánh dấu phần hậu `~135 cm` và bề rộng đường là `low_confidence`.
<!-- ease:claim id=case-49-pdc-ground-arithmetic-closure -->
3. Chồng tầng 2–4 theo trục cầu thang/ô thông tầng `205 cm` (`338 + 205 + 495 = 1038 cm` + ban công `95 cm`).
<!-- ease:claim id=case-49-pdc-upper-floor-axis-alignment -->
4. Dùng ảnh mặt tiền `mat_tien_49_pdc.jpg` (`W = 4,00 m`) áp dụng Single View Metrology để ước lượng cao độ `Trệt / Lầu 1 / Lầu 2 / Lầu 3`, ghi rõ biên sai số `±` trước khi xuất `.glb` hoặc `.ifc` draft.
<!-- ease:claim id=single-view-metrology-height -->

## Failure Modes (Mandatory)

- **Giao hoàn toàn bước đếm cửa/đọc ký hiệu cho VLM tự động:** Kết quả **AECV-Bench** (2026) chứng minh ngay cả model mạnh nhất vẫn chỉ đạt `0.40–0.55 accuracy` khi đếm cửa đi/cửa sổ. Bắt buộc phải có **human-in-the-loop gate** xác nhận lại bảng thống kê tường, số tầng, cửa, và các con số bị mờ trước khi xuất file 3D bàn giao cuối.
<!-- ease:claim id=aecv-bench-symbol-counting-gap -->
