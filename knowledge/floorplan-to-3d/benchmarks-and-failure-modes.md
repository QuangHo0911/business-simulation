---
id: "benchmarks-and-failure-modes"
title: "Datasets, Evaluation Metrics, and Verified Failure Modes"
object_type: "concept"
domain: "spatial-ai"
description: "Overview of major floorplan/CAD/AEC benchmarks, performance metrics, dataset maintenance risks, and empirical VLM drawing-literacy gaps."
when:
  - "Benchmarking a floorplan reconstruction model or avoiding dataset/metric blind spots"
  - "Understanding failure modes on low-res scans, non-apartment townhouses, and synthetic-only evaluations"
trust_tier: "draft"
version: "1.0.0"
source_attribution:
  - uri: "_evidence/floorplan-to-3d-261224/sources/cubicasa5k-2019.txt"
    sha256: "530d756f916f8927d83ae6f8d9b4a986210454c56e4f99c440b9d88878c4acb6"
  - uri: "_evidence/floorplan-to-3d-261224/sources/floorplancad-2021.txt"
    sha256: "8e96be7ca3daefb56cd1810d37b1e9a015fdffb6db8227433a920bb65d4b83cc"
  - uri: "_evidence/floorplan-to-3d-261224/sources/waffle-2024.txt"
    sha256: "f878822ca2539c6b3876338c4eaa79e9f3360025783037057d1c070101c92dce"
  - uri: "_evidence/floorplan-to-3d-261224/sources/resplan-2025.txt"
    sha256: "c5908c445bc68deb944e8a426f9118ccde3e71598f40718311a2a97b90aa72f2"
  - uri: "_evidence/floorplan-to-3d-261224/sources/aecv-bench-2026.txt"
    sha256: "8722be54c087442cf65d8aebeb5dbf83404111d57a34751f165c97033cb82e8a"
  - uri: "_evidence/floorplan-to-3d-261224/sources/drawingvqa-2026.txt"
    sha256: "5976b695482362c473098fc9a9b53484114af4375d04fad38507318533e6f9a3"
  - uri: "_evidence/floorplan-to-3d-261224/sources/guarded-agentic-plan2model-2026.txt"
    sha256: "8672c4da61c5c1df910c065eaab2d0c92f2245a0d4103406e2270c3c3cb3b8ac"
  - uri: "_evidence/floorplan-to-3d-261224/sources/case-49-pho-duc-chinh.txt"
    sha256: "856588465f075d239efccafb72a9399e282f4530d97e5775b74b433031a03434"
link_types:
  - link_type: "cites"
    target_id: "aecv-bench-symbol-counting-gap"
  - link_type: "cites"
    target_id: "case-49-pdc-lowres-scan-failure"
  - link_type: "cites"
    target_id: "cubicasa5k-5000-polygons"
  - link_type: "cites"
    target_id: "drawingvqa-multidepth-complexity"
  - link_type: "cites"
    target_id: "floorplan-vlm-fpbench-iou"
  - link_type: "cites"
    target_id: "floorplancad-15k-svg-benchmark"
  - link_type: "cites"
    target_id: "floorplancad-shutdown-risk"
  - link_type: "cites"
    target_id: "resplan-17k-metric-graphs"
  - link_type: "cites"
    target_id: "single-region-dataset-bias"
  - link_type: "cites"
    target_id: "synthetic-benchmark-generalization-gap"
  - link_type: "cites"
    target_id: "waffle-20k-in-the-wild"
  - link_type: "about"
    target_id: "cubicasa5k"
  - link_type: "about"
    target_id: "floorplancad"
  - link_type: "about"
    target_id: "waffle"
  - link_type: "about"
    target_id: "resplan"
  - link_type: "about"
    target_id: "floorplanvlm"
  - link_type: "about"
    target_id: "aecv-bench"
  - link_type: "about"
    target_id: "drawingvqa"
  - link_type: "about"
    target_id: "guarded-plan2model"
  - link_type: "about"
    target_id: "49-pho-duc-chinh"
---

## Purpose

Tổng hợp các bộ dữ liệu (**datasets**), thước đo (**metrics**) và các **failure modes đã được công bố thực nghiệm** trong bài toán chuyển bản vẽ nhà 2D sang vector/3D, giúp đội kỹ thuật không bị đánh lừa bởi điểm IoU đẹp trên benchmark hẹp.

## When to Use / When NOT

- **Nên dùng khi:** Chọn dataset huấn luyện/đánh giá, kiểm chứng claim tiếp thị của các mô hình VLM đọc bản vẽ, hoặc thiết kế bộ test hồi quy cho pipeline 2D-to-3D.
- **Không nên dùng khi:** Tìm hướng dẫn từng bước để hiệu chuẩn tỷ lệ OCR (`scale-calibration-and-dimension-constraints`) hoặc dựng trục Z (`multi-floor-alignment-and-height-estimation`).

## Core Knowledge Content

### 1. Các dataset benchmark trụ cột

| Dataset | Quy mô & định dạng | Đặc điểm nổi bật | Hạn chế cần lưu ý |
| --- | --- | --- | --- |
| **CubiCasa5K** (2019) | 5.000 ảnh raster, polygon >80 lớp | Chuẩn đối sánh phổ biến nhất cho raster-to-vector | Thiên về căn hộ châu Âu/Bắc Âu, ít nhà ống |
| **FloorPlanCAD** (2021) | >15.000 bản vẽ CAD dạng SVG | Panoptic symbol spotting (cửa, tường, lan can, nội thất) | Dự án gốc ngừng hoạt động từ đầu 2022 |
| **WAFFLE** (WACV 2025) | ~20.000 ảnh + metadata từ Internet | Đa dạng quốc gia, loại công trình, định dạng nhiễu | Chú thích trích tự động bằng LLM/VLM |
| **ResPlan** (2025) | 17.000 mặt bằng vector + graph | Có sẵn **tọa độ mét** + 4 loại cạnh kết nối phòng | Quy mô chủ yếu cấp căn hộ/biệt thự đơn lập |
| **Floorplan-2M / FPBench-2K** (2026) | 2M (300K HQ), test 2K | Kiểm tra cả tường xiên và cung cong phi Manhattan | Gắn với hệ dữ liệu nội bộ Beike Research |
<!-- ease:claim id=cubicasa5k-5000-polygons -->
<!-- ease:claim id=floorplancad-15k-svg-benchmark -->
<!-- ease:claim id=waffle-20k-in-the-wild -->
<!-- ease:claim id=resplan-17k-metric-graphs -->
<!-- ease:claim id=floorplan-vlm-fpbench-iou -->

**CubiCasa5K** là bộ dữ liệu hình ảnh nền tảng gồm **5.000 mẫu** gán nhãn polygon dày đặc cho **hơn 80 hạng mục** đối tượng trên mặt bằng.
<!-- ease:claim id=cubicasa5k-5000-polygons -->

**FloorPlanCAD** đóng góp **hơn 15.000 bản vẽ CAD thực tế** (nhà ở đến thương mại) ở định dạng SVG kèm chú thích cấp nét vẽ cho bài toán panoptic symbol spotting.
<!-- ease:claim id=floorplancad-15k-svg-benchmark -->

**WAFFLE** mở rộng độ phủ sang gần **20.000 ảnh mặt bằng** và metadata nhiễu thu thập từ Internet qua nhiều vùng địa lý và định dạng khác nhau.
<!-- ease:claim id=waffle-20k-in-the-wild -->

**ResPlan** bổ sung mảnh ghép tỷ lệ thật với **17.000 mặt bằng nhà ở** kèm đồ thị liên thông phòng có định kiểu và **polygon lưu ở cả pixel lẫn mét**.
<!-- ease:claim id=resplan-17k-metric-graphs -->

Trên **FPBench-2K**, **FloorplanVLM** báo cáo đạt **92.52% external-wall IoU** và tổng quát hóa qua kiến trúc phi Manhattan.
<!-- ease:claim id=floorplan-vlm-fpbench-iou -->

### 2. Khoảng trống năng lực của VLM trên bản vẽ kỹ thuật thực tế

**AECV-Bench** (UNSW / AECFoundry, 2026) chứng minh độ dốc năng lực rõ rệt: các mô hình đa phương thức mạnh ở OCR/QA văn bản (tới **0.95 accuracy**), trung bình ở suy luận không gian, nhưng **đếm ký hiệu cửa đi/cửa sổ vẫn chỉ đạt 0.40–0.55 accuracy** với sai số tỷ lệ lớn.
<!-- ease:claim id=aecv-bench-symbol-counting-gap -->

**DrawingVQA** (CVPR Findings, 2026) lý giải gốc rễ: bản vẽ thi công thật (*Issued for Construction*) trộn lẫn hình học trừu tượng, ký hiệu quy ước, bảng biểu, ghi chú và văn bản chuyên ngành đòi hỏi 3 tầng suy luận (tri giác, ngữ cảnh, và chuyên gia kỹ thuật).
<!-- ease:claim id=drawingvqa-multidepth-complexity -->

## Failure Modes (Mandatory)

- **Rủi ro ngừng bảo trì dataset (`FloorPlanCAD`):** Trang chủ chính thức thông báo dự án đã **ngừng hoạt động từ đầu năm 2022** và phần lớn thành viên đã rời công ty — phụ thuộc cứng vào link tải gốc mà không lưu bản sao nội bộ có thể làm gãy pipeline nghiên cứu.
<!-- ease:claim id=floorplancad-shutdown-risk -->
- **Thiên lệch đơn vùng / đơn loại hình (*single-region dataset bias*):** WAFFLE chỉ ra đa số bộ dữ liệu trước đây chỉ tập trung 1 nhóm ngữ nghĩa và 1 quốc gia (vd. căn hộ chung cư), dẫn tới giảm mạnh độ chính xác trên nhà phố/nhà ống nhiều tầng đặc thù như Việt Nam.
<!-- ease:claim id=single-region-dataset-bias -->
- **Bẫy kiểm thử trên dữ liệu sinh cùng generator:** Nghiên cứu Talebi-Kalaleh & Mei (2026) thẳng thắn lưu ý hai nửa train/test dùng chung một trình sinh bản vẽ nên **không** chứng minh được độ bền trên bản vẽ độc lập, ảnh scan raster, hay kiểm định kết cấu thực tế.
<!-- ease:claim id=synthetic-benchmark-generalization-gap -->
- **Suy thoái ảnh scan pháp lý thực địa:** Hồ sơ *49 Phó Đức Chính* minh họa đủ lỗi thực tế: độ phân giải `737×422 px`, watermark phủ nét tường, chữ La Mã bị dính mực (`II` lặp lại) và hoàn toàn thiếu bản vẽ CAD/mặt cắt/hoàn công công khai.
<!-- ease:claim id=case-49-pdc-lowres-scan-failure -->
