# Floorplan-to-3D Reusable Pipeline

Pipeline tái sử dụng biến **bất kỳ hồ sơ bản vẽ nhà nào** thành mô hình 3D đúng tỷ lệ (`.blend`, `.glb` glTF 2.0 `Y-up` mét, `audit.json` và 4 ảnh render QA), dựa trên knowledge base [`knowledge/floorplan-to-3d/`](../../knowledge/floorplan-to-3d/).

## Luồng thực thi

1. **Từ ảnh bản vẽ → `house-spec.json`:**
   - Gán nhãn nguồn gốc cho mọi thông số (`verified_plan`, `measured_scan_pixel`, `estimated_svm_facade`, `estimated_assumption`).
   - Nếu thiếu mặt cắt nhưng có ảnh mặt tiền: chạy `svm_height_estimator.py <points.json>` (Criminisi Single View Metrology) để ước lượng chiều cao tầng kèm biên sai số `±`.
2. **Kiểm tra khép kín + Dựng Blender 5.3 + Xuất `.glb` + Audit:**
   ```sh
   python3 tools/floorplan-pipeline/run_pipeline.py \
     --spec models/49-pho-duc-chinh/house-spec.json \
     --out models/49-pho-duc-chinh \
     --slug 49-pho-duc-chinh \
     --publish-public
   ```
   Cờ `--publish-public` tự sao chép `<slug>.glb`, `house-spec.json`, `audit.json` sang `public/models/<slug>/` để viewer **Khảo sát Nhà 3D (.glb)** trong app `business-simulation` nạp ngay.
3. **Thử với căn nhà mẫu khác (`5×12 m`, 2 tầng):**
   ```sh
   python3 tools/floorplan-pipeline/run_pipeline.py \
     --spec tools/floorplan-pipeline/examples/shophouse-2f-5x12.json \
     --out models/demo-shophouse-2f \
     --slug demo-shophouse-2f \
     --skip-renders --publish-public
   ```
4. **Xem & đo kiểm trực tiếp:** Mở app `business-simulation` → chuyển tab **`Khảo sát Nhà 3D (.glb)`** ở header (hoặc bấm **Tải `.glb` bất kỳ** để mở file mới xuất).
