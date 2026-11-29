# D-001: Đưa MVP tới người chơi thật trước, cân bằng bằng phản hồi thực tế

**Ngày:** 2026-11-29 · **Người quyết định:** Khôi (PO + Game designer) · **Trạng thái:** Đã chốt

## Bối cảnh

- Cổng 1 (kiểm luật bằng mô phỏng) chưa qua. Luật v0.3 (nháp) đạt 3/6 chỉ số. Các chỉ số còn trượt (thứ tự đi, gom đất sớm, giành ngược) phụ thuộc nhiều vào cách bot chơi.
- Theo kế hoạch gốc, chưa qua Cổng 1 thì chưa sang Giai đoạn 1.

## Quyết định

1. **Tạm hoãn Cổng 1.** Không tiếp tục tinh chỉnh tham số bằng mô phỏng ở giai đoạn này.
2. **Ưu tiên MVP chơi được và triển khai** (web tĩnh, chơi chung một máy và với bot) để **người chơi mới** cho phản hồi. Phản hồi người thật là nguồn cân bằng chính từ đây.
3. **Hướng cân bằng tiếp theo là mở rộng cơ chế**, không chỉnh số: cơ chế khi mua đất, và thẻ Cơ hội / Khí vận phong phú hơn, tạo cảm giác tò mò, chờ phần thưởng. Đưa vào backlog E9 (E9-8, E9-9).
4. Simulator và 6 chỉ số vẫn giữ để **kiểm tra nhanh** mỗi cơ chế mới (không làm game tệ đi), không còn là cổng chặn.

## Hệ quả

- Luật mặc định của bản triển khai: **v0.3 (nháp)**.
- Giai đoạn 1 tập trung: chống lỗi (E2E, ván mẫu), trải nghiệm người mới (hướng dẫn, lưu ván, gửi góp ý), triển khai tự động.
- Rủi ro chấp nhận: người chơi đầu tiên gặp luật chưa cân bằng. Giảm bằng cách ghi rõ "bản thử nghiệm" và có nút góp ý kèm seed.
- Trước khi công khai rộng cần xử lý rủi ro tên/thương hiệu (tài liệu thiết kế, mục Rủi ro): không dùng chữ "Monopoly" hay "Cờ tỷ phú" trên sản phẩm công khai.
