---
id: "vectorization-frameworks-comparison"
title: "Comparison of Floorplan Vectorization and Parsing Frameworks"
object_type: "comparison"
domain: "spatial-ai"
description: "Evidence-backed comparison across CNN+IP, optimization/DP, Transformer/Seq2Seq, point-based CAD symbol spotting, and VLM/agentic paradigms."
when:
  - "Selecting a 2D-to-vector backbone for raster scans, clean floor plans, or CAD/SVG drawings"
  - "Weighing end-to-end learning versus deterministic geometry and guarded agentic correction"
trust_tier: "draft"
version: "1.0.0"
source_attribution:
  - uri: "_evidence/floorplan-to-3d-261224/sources/raster-to-vector-repo.txt"
    sha256: "bdac0d1d2b085a8fce2ac88609cb624994d36d9c314d620d5cf050c73177a2c6"
  - uri: "_evidence/floorplan-to-3d-261224/sources/cubicasa5k-2019.txt"
    sha256: "530d756f916f8927d83ae6f8d9b4a986210454c56e4f99c440b9d88878c4acb6"
  - uri: "_evidence/floorplan-to-3d-261224/sources/floor-sp-2019.txt"
    sha256: "94e25d34bd54b91de5f04080e9800f926795e7c0d83569f3df03f19482cc2856"
  - uri: "_evidence/floorplan-to-3d-261224/sources/roomformer-2022.txt"
    sha256: "ca8ba0718a42a1548487e25cd126dca2e7d988c90ca8a135ae8c5bd10394b461"
  - uri: "_evidence/floorplan-to-3d-261224/sources/raster2seq-2026.txt"
    sha256: "e96ffc900834f66b25c36ca836d348e7f2252d26c73e6f8bea5f1ce1e3cd3350"
  - uri: "_evidence/floorplan-to-3d-261224/sources/floorplanvlm-2026.txt"
    sha256: "8430e7138b2fb7c05c2abf430294fc4e0f82e4a3a6fea1ccbe0a09938824922d"
  - uri: "_evidence/floorplan-to-3d-261224/sources/sympoint-2024.txt"
    sha256: "8639e5d4a6afce4c124538ac8346bd1c7ba4c3b62edfc3aecc1cd3ed79622847"
  - uri: "_evidence/floorplan-to-3d-261224/sources/cadspotting-2024.txt"
    sha256: "e549bb95e67d481f13d0bcf2537bcd3bf4ac4c0dc7370562ed0956bf1f1ff3bc"
  - uri: "_evidence/floorplan-to-3d-261224/sources/multi-unit-2024.txt"
    sha256: "4998fa4b67471f27f34fa088143cd853c5e0df3df33e7f819ea1d5d29e250abe"
  - uri: "_evidence/floorplan-to-3d-261224/sources/floorplan2guide-2025.txt"
    sha256: "65f79b97300e4a204e06dc215f4bcb276536fc2fa65673e9620cc7517505b63f"
link_types:
  - link_type: "cites"
    target_id: "cadspotting-lscad-3d-interior"
  - link_type: "cites"
    target_id: "cubicasa5k-multitask-cnn"
  - link_type: "cites"
    target_id: "floor-sp-roomwise-dp"
  - link_type: "cites"
    target_id: "floorplan-vlm-json-sft-grpo"
  - link_type: "cites"
    target_id: "floorplan2guide-graph-gain"
  - link_type: "cites"
    target_id: "multi-unit-cubicasa-f1"
  - link_type: "cites"
    target_id: "raster-to-vector-ip-recovery"
  - link_type: "cites"
    target_id: "raster2seq-polygon-seq"
  - link_type: "cites"
    target_id: "raster2seq-waffle-generalization"
  - link_type: "cites"
    target_id: "roomformer-two-level-queries"
  - link_type: "cites"
    target_id: "sympoint-point-cloud-cad"
  - link_type: "cites"
    target_id: "vlm-drawing-literacy-contradiction"
  - link_type: "about"
    target_id: "raster-to-vector"
  - link_type: "about"
    target_id: "floor-sp"
  - link_type: "about"
    target_id: "roomformer"
  - link_type: "about"
    target_id: "raster2seq"
  - link_type: "about"
    target_id: "sympoint"
  - link_type: "about"
    target_id: "cadspotting"
  - link_type: "about"
    target_id: "multi-unit-seg"
  - link_type: "about"
    target_id: "floorplanvlm"
  - link_type: "about"
    target_id: "floorplan2guide"
  - link_type: "about"
    target_id: "cubicasa5k"
  - link_type: "about"
    target_id: "waffle"
  - link_type: "about"
    target_id: "floorplancad"
  - link_type: "about"
    target_id: "aecv-bench"
  - link_type: "compares"
    target_id: "floorplan-to-3d-fundamentals"
  - link_type: "compares"
    target_id: "benchmarks-and-failure-modes"
---

## Purpose

So sánh trực diện các họ framework nghiên cứu đã thành công trong bài toán **nhận diện và vector hóa bản vẽ 2D** — từ CNN + tối ưu quy hoạch nguyên (2017–2019), Transformer/Seq2Seq (2022–2026), Point Cloud cho CAD (2024–2026), đến Multimodal VLM/LLM (2025–2026) — để chọn đúng xương sống hình học cho từng dạng bản vẽ nhà.

## When to Use / When NOT

- **Nên dùng khi:** Cần chọn mô hình/thuật toán vector hóa cho ảnh raster sạch, bản scan cũ hoặc file CAD/SVG; hoặc cần phản biện xem có nên giao toàn bộ bản vẽ cho VLM đa dụng hay không.
- **Không nên dùng khi:** Bản vẽ đã có tọa độ mét sạch cần hiệu chuẩn chi tiết OCR (xem `scale-calibration-and-dimension-constraints`) hoặc cần suy cao độ tầng từ ảnh mặt tiền (xem `multi-floor-alignment-and-height-estimation`).

## Core Knowledge Content

### 1. Bảng so sánh 5 họ phương pháp đã được kiểm chứng

| Họ phương pháp | Đại diện tiêu biểu | Đầu vào mạnh nhất | Cơ chế cốt lõi | Ưu / Hạn chế chính |
| --- | --- | --- | --- | --- |
| **CNN + Tối ưu hình học** | Raster-to-Vector (2017), CubiCasa5K (2019), Floor-SP (2019) | Ảnh raster mặt bằng căn hộ | Dự đoán junction/mask rồi ghép tường bằng Integer Programming hoặc Shortest Path DP | Ra đường nét Manhattan sạch; khó khi gặp nét vẽ tay/mờ/phi trực giao |
| **Pixel Segmentation + Vectorize** | MDA-Unet / MACU-Net (2024) | Mặt bằng đa căn hộ (raster) | Skip connection cải tiến + attention + bước hậu xử lý vector hóa | Dễ triển khai, đạt F1 tốt trên class tường/phòng; phụ thuộc hậu xử lý |
| **End-to-End Transformer / Seq2Seq** | RoomFormer (2023), Raster2Seq (2026) | Raster phức tạp nhiều phòng | Two-level query hoặc decoder tự hồi quy sinh chuỗi polygon có spatial anchors | Không cần heuristic đa tầng rời rạc; tổng quát tốt sang WAFFLE |
| **Point-Based CAD Symbol Spotting** | SymPoint (2024), CADSpotting (2024) | Vector CAD / SVG gốc | Biến primitive nét vẽ thành điểm 2D/3D để phân đoạn panoptic + SWA | Chính xác vượt trội trên bản vẽ CAD lớn; **không** thay thế được nếu chỉ có JPEG mờ |
| **Multimodal VLM / LLM Graph** | FloorplanVLM (2026), Floorplan2Guide (2025) | Raster đa dạng / điều hướng | Sinh thẳng chuỗi JSON (SFT + GRPO) hoặc chuyển sang spatial knowledge graph | Xử lý được tường xiên/cung cong; VLM đa dụng vẫn yếu khi đếm ký hiệu kiến trúc |
<!-- ease:claim id=raster-to-vector-ip-recovery -->
<!-- ease:claim id=multi-unit-cubicasa-f1 -->
<!-- ease:claim id=raster2seq-polygon-seq -->
<!-- ease:claim id=sympoint-point-cloud-cad -->
<!-- ease:claim id=floorplan-vlm-json-sft-grpo -->

### 2. Thế hệ nền tảng: Raster-to-Vector, CubiCasa5K và Floor-SP

**Raster-to-Vector** đặt nền móng cho hướng học sâu khi chuyển ảnh mặt bằng raster sang đồ họa vector có cấu trúc thay vì lọc Hough/morphological thủ công.
<!-- ease:claim id=raster-to-vector-ip-recovery -->

**CubiCasa5K** tiếp bước bằng mạng CNN đa nhiệm (*multi-task CNN*), thay thế các heuristic pixel giòn gãy bằng phân đoạn đồng thời vùng phòng, tường và đối tượng.
<!-- ease:claim id=cubicasa5k-multitask-cnn -->

**Floor-SP** chọn hướng tối ưu hóa ngược (*inverse CAD*): dùng *room-wise coordinate descent* và quy hoạch động (dynamic programming) để tối ưu đồ thị mặt bằng mà không cần ngưỡng dò góc/cạnh cứng nhắc.
<!-- ease:claim id=floor-sp-roomwise-dp -->

### 3. Thế hệ Transformer, Seq2Seq và Segmentation đa căn hộ

**RoomFormer** (ETH Zurich) bỏ hẳn các công đoạn trung gian thủ công bằng kiến trúc Transformer dự đoán song song các polygon phòng và đỉnh góc thông qua *two-level queries* huấn luyện end-to-end.
<!-- ease:claim id=roomformer-two-level-queries -->

**Raster2Seq** (Cornell University, 2026) đẩy hướng này thành bài toán *sequence-to-sequence* sinh chuỗi polygon có gắn nhãn (phòng, cửa sổ, cửa đi) bằng decoder tự hồi quy dẫn đường bởi *learnable spatial anchors*.
<!-- ease:claim id=raster2seq-polygon-seq -->

Nhờ cơ chế tự hồi quy linh hoạt về số đỉnh, Raster2Seq đạt SOTA trên Structure3D, CubiCasa5K, Raster2Graph và tổng quát hóa tốt sang tập dữ liệu phức tạp **WAFFLE**.
<!-- ease:claim id=raster2seq-waffle-generalization -->

Ở nhánh phân đoạn pixel cho mặt bằng đa căn hộ, pipeline **MDA-Unet / MACU-Net** (2024) đạt điểm **mean F1 = 0.86** trên 5 lớp của CubiCasa trước khi vector hóa lên 3D.
<!-- ease:claim id=multi-unit-cubicasa-f1 -->

### 4. Thế hệ Point Cloud cho bản vẽ CAD / SVG gốc

Khi có file CAD vector (không phải ảnh chụp), raster hóa lại sẽ làm mất độ sắc nét hình học. **SymPoint** (ICLR 2024) xử lý trực tiếp primitive đồ họa như tập điểm 2D có liên kết cục bộ, tăng tuyệt đối **+9.6% PQ và +10.4% RQ** so với GAT-CADNet trên FloorPlanCAD.
<!-- ease:claim id=sympoint-point-cloud-cad -->

**CADSpotting** (2024–2026) mở rộng cách tiếp cận point-cloud sang bản vẽ thương mại lớn nhờ Sliding Window Aggregation (SWA) trên tập LS-CAD (45 mặt bằng ~1.000 m² mỗi bản) và minh họa trực tiếp bước **dựng 3D nội thất tham số tự động từ CAD thô**.
<!-- ease:claim id=cadspotting-lscad-3d-interior -->

### 5. Thế hệ VLM & Đồ thị không gian (Knowledge Graph)

**FloorplanVLM** (Beike Research, 2026) định nghĩa mô hình *pixels-to-sequence* bằng SFT và GRPO để xuất trực tiếp chuỗi JSON toàn cục, xử lý được cả tường xiên và cung cong (*slanted walls and curved arcs*).
<!-- ease:claim id=floorplan-vlm-json-sft-grpo -->

Ở góc độ suy luận ngữ nghĩa bằng LLM, **Floorplan2Guide** (2025) cho thấy biểu diễn **đồ thị không gian (graph-based spatial structure)** nâng tỷ lệ thành công thêm **15.4%** so với để mô hình thị giác suy luận trực tiếp trên ảnh.
<!-- ease:claim id=floorplan2guide-graph-gain -->

## Failure Modes (Mandatory)

- **Mâu thuẫn năng lực VLM đa dụng vs mô hình chuyên biệt (Contradiction đã phân giải):** Dù FloorplanVLM (được fine-tune trên 2M bản vẽ + GRPO) xuất JSON tốt cho hình học phức tạp, benchmark độc lập **AECV-Bench** (2026) chỉ ra các VLM đa dụng hiện tại **thiếu năng lực đọc ký hiệu kiến trúc** (*drawing literacy*), vẫn cần biểu diễn chuyên biệt và quy trình có công cụ kiểm chứng cùng con người giám sát. Do đó, **không** dùng VLM zero-shot một mình để tự dựng bản vẽ 3D kỹ thuật; chỉ dùng VLM chuyên biệt/fine-tune hoặc bọc trong lớp kiểm tra tất định.
<!-- ease:claim id=vlm-drawing-literacy-contradiction -->
