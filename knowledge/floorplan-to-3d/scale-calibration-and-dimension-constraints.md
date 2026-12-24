---
id: "scale-calibration-and-dimension-constraints"
title: "Metric Scale Calibration and Dimension-Constraint Optimization"
object_type: "guide"
domain: "spatial-ai"
description: "Practical guide to recovering true metric scale from annotated drawings via OCR-guided text-geometry matching, dimension-ratio consensus, and arithmetic closure checks."
when:
  - "Calibrating drawings with explicit dimension strings (cm/mm/m) and labeled areas"
  - "Reconciling conflicting or blurred annotations between legal plans and real-estate listings"
trust_tier: "draft"
version: "1.0.0"
source_attribution:
  - uri: "_evidence/floorplan-to-3d-261224/sources/ec3-2026-dim-bim.txt"
    sha256: "9d1af7e102a9dd8e0c1f8f4c5e0d4715fb66869b4854f1da7f0a748e883076c0"
  - uri: "_evidence/floorplan-to-3d-261224/sources/guarded-agentic-plan2model-2026.txt"
    sha256: "8672c4da61c5c1df910c065eaab2d0c92f2245a0d4103406e2270c3c3cb3b8ac"
  - uri: "_evidence/floorplan-to-3d-261224/sources/resplan-2025.txt"
    sha256: "c5908c445bc68deb944e8a426f9118ccde3e71598f40718311a2a97b90aa72f2"
  - uri: "_evidence/floorplan-to-3d-261224/sources/case-49-pho-duc-chinh.txt"
    sha256: "856588465f075d239efccafb72a9399e282f4530d97e5775b74b433031a03434"
link_types:
  - link_type: "cites"
    target_id: "case-49-pdc-area-listing-contradiction"
  - link_type: "cites"
    target_id: "case-49-pdc-ground-arithmetic-closure"
  - link_type: "cites"
    target_id: "dimension-aware-ocr-calibration"
  - link_type: "cites"
    target_id: "guarded-agentic-deterministic-stage"
  - link_type: "cites"
    target_id: "guarded-agentic-scale-precision"
  - link_type: "cites"
    target_id: "heuristic-global-scaling-failure"
  - link_type: "cites"
    target_id: "resplan-17k-metric-graphs"
  - link_type: "about"
    target_id: "ec3-dim-bim"
  - link_type: "about"
    target_id: "guarded-plan2model"
  - link_type: "about"
    target_id: "resplan"
  - link_type: "about"
    target_id: "49-pho-duc-chinh"
  - link_type: "depends-on"
    target_id: "floorplan-to-3d-fundamentals"
---

## Purpose

Hướng dẫn cơ chế biến tọa độ hình học tương đối (pixel / SVG / JSON thô) thành **kích thước mét tuyệt đối đáng tin cậy** (*engineering metric fidelity*) bằng tối ưu hóa chéo OCR – hình học, *dimension-ratio consensus*, và kiểm chứng khép kín số học trên case thực tế *49 Phó Đức Chính*.

## When to Use / When NOT

- **Nên dùng khi:** Bản vẽ có đường kích thước (cm/mm/m), ghi chú diện tích sàn (`m²`), hoặc cần đối chiếu mâu thuẫn số đo giữa sổ hồng, tin rao BĐS và hiện trạng cải tạo.
- **Không nên dùng khi:** Bản vẽ phác tay hoàn toàn không có bất kỳ con số kích thước hay vật chuẩn đã biết nào (khi đó phải gắn nhãn *"unscaled / relative only"* thay vì bịa kích thước).

## Core Knowledge Content

### 1. Chuyển từ scale toàn cục sang ràng buộc cục bộ (Cross-Modal Text–Geometry)

Khung **Automated Dimension-Aware 2D-To-BIM Reconstruction** (EC³ 2026) biến các con số kích thước đọc được bằng OCR thành **ràng buộc mét cục bộ**, xây dựng lưới tham chiếu mét (*metric reference grid*) và ánh xạ chúng vào đúng đoạn tường/nhịp hình học thông qua *cross-modal text–geometry alignment*.
<!-- ease:claim id=dimension-aware-ocr-calibration -->

### 2. Kiến trúc Hybrid: Giai đoạn tất định + VLM có rào chắn (Guarded Agentic)

Nghiên cứu của Talebi-Kalaleh & Mei (University of Alberta, 2026) cho thấy công thức rất bền vững cho bản vẽ kỹ thuật không cần huấn luyện detector riêng: giai đoạn tất định (*deterministic stage*) rút trích primitive hình học, **ước lượng tỷ lệ bằng đồng thuận tỷ số kích thước (*dimension-ratio consensus*)**, và nhận diện thực thể theo văn phạm bản vẽ; tầng agentic VLM phía sau chỉ được phép đề xuất chỉnh sửa qua bài test chấp nhận (*admission tests*) và giao dịch *fail-closed*.
<!-- ease:claim id=guarded-agentic-deterministic-stage -->

Trên tập kiểm thử giữ lại (50 bản vẽ sinh độc lập theo seed), đồng thuận tỷ số kích thước đạt sai số scale **≤ 0.1%** trên toàn bộ bản vẽ và độ chính xác tường **1.000/1.000**.
<!-- ease:claim id=guarded-agentic-scale-precision -->

### 3. Quy trình kiểm chứng khép kín 4 bước áp dụng cho mọi bản vẽ nhà

1. **Chuẩn hóa đơn vị & trích xuất OCR:** Ghi rõ đơn vị gốc (`cm`, `mm`, `m`) trên từng đường kích thước; lưu kèm `confidence` và cờ `blurred` nếu ảnh mờ.
<!-- ease:claim id=dimension-aware-ocr-calibration -->
2. **Kiểm tra cộng chuỗi đoạn (*chain-sum closure*):** Với mỗi cạnh nhà hoặc trục dọc, kiểm tra tổng các đoạn con bằng tổng chiều dài ghi ngoài cùng (vd. `543 + 1175 = 1718 cm`, `338 + 205 + 495 = 1038 cm`).
<!-- ease:claim id=case-49-pdc-ground-arithmetic-closure -->
3. **Kiểm tra diện tích (*area closure*):** Đối chiếu tích `Rộng × Dài` với diện tích ghi trên bản vẽ. Trên hồ sơ **49 Phó Đức Chính**, tầng trệt thỏa mãn tuyệt đối: `4,00 × 17,18 = 68,72 m²`.
<!-- ease:claim id=case-49-pdc-ground-arithmetic-closure -->
4. **Dùng dữ liệu tọa độ mét để huấn luyện/so chuẩn:** Khi phát triển pipeline học máy hoặc kiểm tra đồ thị phòng, tập **ResPlan** (17.000 mặt bằng) cung cấp sẵn polygon theo **cả tọa độ pixel lẫn tọa độ mét**.
<!-- ease:claim id=resplan-17k-metric-graphs -->

## Failure Modes (Mandatory)

- **Scale phỏng đoán toàn cục (*heuristic global scaling*):** Áp dụng một hệ số px/m duy nhất đo ở cạnh bị méo phối cảnh hoặc cắt mất lề sẽ nhân sai số lên toàn bộ chiều dài nhà và diện tích sàn.
<!-- ease:claim id=heuristic-global-scaling-failure -->
- **Mâu thuẫn diện tích giữa nguồn thương mại và bản vẽ pháp lý (Contradiction đã phân giải):** Tin rao BĐS 2026 ghi *49 Phó Đức Chính* có diện tích `4m × 20m` (80 m²), mâu thuẫn với sơ đồ sổ hồng 1996 ghi khối chính `4,00 × 17,18 m = 68,72 m²` (+ phần hậu khoảng `1,35 m`). Khi dựng 3D đúng tỷ lệ, **phải lấy bản vẽ pháp lý làm gốc dựng hình** (`68,72 m²` + ghi riêng phần hậu mờ là *pending field survey*), tuyệt đối không tự kéo dài khối nhà lên `20 m` theo tin rao.
<!-- ease:claim id=case-49-pdc-area-listing-contradiction -->
