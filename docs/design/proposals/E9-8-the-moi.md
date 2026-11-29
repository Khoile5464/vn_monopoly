# Đề xuất E9-8: thẻ Cơ hội / Khí vận mới

> Trạng thái: **đợt 1 đã duyệt và đã làm** (2026-11-29, luật v0.4 nháp, `cards.v0_2.json`). Đợt 2 chờ góp ý người chơi. Chữ trên thẻ sẽ viết lại theo giọng riêng của game sau.
> Quy trình sau khi duyệt: viết luật vào engine → chạy mô phỏng nhanh (không làm tệ 6 chỉ số) → đưa lên bản thử nghiệm → đọc góp ý.

## Vì sao làm

- **Tạo tò mò và chờ đợi:** bộ thẻ hiện tại phần lớn chỉ là "nhận / trả N tiền", rút xong là quên.
- **Cân bằng bằng cơ chế (D-001):** ba chỉ số đang trượt đều do **người dẫn đầu khó bị đuổi kịp**: m1 (người đi trước lợi thế), m2 (ai nhiều đất ở vòng 10 thì thắng), m4 (mua đi mua lại). Thẻ có thể tạo cơ hội lật ngược mà không cần sửa luật lõi.
- **Bớt giống bản gốc:** 32 thẻ hiện tại gần như dịch nguyên từ bộ thẻ Monopoly ("ngân hàng tính nhầm", "sửa đường"…). Thay bằng thẻ riêng của game là bước cần làm trước khi phát hành rộng.

## Danh sách đề xuất

Độ khó làm: **S** dùng lại loại hiệu ứng có sẵn (nửa ngày), **M** hiệu ứng mới chạy một lần (1 ngày), **L** thẻ giữ lại dùng sau, hoặc hiệu ứng kéo dài nhiều lượt (2–3 ngày, cần thêm nút trên giao diện).

### Nhóm A: đuổi kịp (giúp người đang thua)

| # | Tên thẻ | Hiệu ứng | Mục đích | Độ khó |
| --- | --- | --- | --- | --- |
| A1 | Quỹ hỗ trợ khởi nghiệp | Người có tài sản ròng **thấp nhất** nhận 150 từ ngân hàng (không phải người rút thẻ) | Đuổi kịp, ai rút cũng hồi hộp | M |
| A2 | Thuế đại gia | Người tài sản ròng **cao nhất** nộp 10% tiền mặt, chia đều cho những người còn lại | Hãm người dẫn đầu (m2) | M |
| A3 | Vốn vay ưu đãi | Nếu bạn đứng **nửa dưới** bảng xếp hạng: nhận 200. Nếu không: nhận 50 | Đuổi kịp nhẹ, không phạt ai | M |

### Nhóm B: mua lại và đất (gắn với luật riêng của game)

| # | Tên thẻ | Hiệu ứng | Mục đích | Độ khó |
| --- | --- | --- | --- | --- |
| B1 | Sổ đỏ bảo hộ | **Giữ lại.** Dùng khi bị ép mua lại: chặn lần mua lại đó (người mua không mất tiền) | Tò mò, giữ bài; giảm vòng mua đi mua lại (m4) | L |
| B2 | Phiếu ưu đãi mua lại | **Giữ lại.** Lần ép mua lại tiếp theo của bạn được giảm 30% | Thưởng chủ động, tạo kịch tính | L |
| B3 | Đấu giá khẩn | Ô đất trống **rẻ nhất** trên bàn được đem ra đấu giá úp ngay, mọi người cùng ra giá | Thêm đấu giá (hiện ít xảy ra), ai cũng có cơ hội | M |
| B4 | Đất vàng giá mềm | Đi tới ô đất trống gần nhất phía trước; được mua với giá giảm 25% | Liên quan E9-9 (cơ chế khi mua đất) | M |
| B5 | Xây nhà miễn phí | Xây thêm 1 nhà miễn phí ở một ô của bạn (chọn ô; chưa có đất thì nhận 100) | Phần thưởng có lựa chọn | M |

### Nhóm C: sự kiện thị trường (ảnh hưởng cả bàn)

| # | Tên thẻ | Hiệu ứng | Mục đích | Độ khó |
| --- | --- | --- | --- | --- |
| C1 | Sốt đất | Tới hết vòng sau, mọi tiền thuê ×1,5 | Tình huống đáng nhớ | L |
| C2 | Đóng băng thị trường | Tới hết vòng sau, không ai được ép mua lại | Nghỉ thở, bảo vệ người vừa mua | L |
| C3 | Lãi suất tăng | Mọi người nộp 5% tiền mặt cho ngân hàng | Bóp người giữ nhiều tiền | S/M |
| C4 | Kích cầu | Mọi người nhận 50 | Bơm tiền, ván sôi động hơn | S |

### Nhóm D: may rủi (giữ cảm giác "bốc thăm")

| # | Tên thẻ | Hiệu ứng | Mục đích | Độ khó |
| --- | --- | --- | --- | --- |
| D1 | Vé số | Gieo 2 xúc xắc: ra đôi nhận 300, không thì nhận 0 | Cảm giác mở thưởng | M |
| D2 | Đầu tư mạo hiểm | Chọn: nhận 50 chắc chắn, hoặc gieo xúc xắc: ≥ 8 nhận 200, < 8 mất 50 | Có quyết định, không chỉ nhận tiền | M |

## Đề xuất của đội kỹ thuật

- **Đợt 1** (khoảng 1 tuần): A1, A2, B3, B4, C3, C4, D1. Phần lớn độ khó S/M, và trúng đúng các chỉ số đang trượt.
- **Đợt 2**, sau góp ý đầu tiên: B1, B2, C1, C2. Đây là các thẻ giữ lại hoặc kéo dài nhiều lượt, cần thêm giao diện "thẻ đang giữ" và "sự kiện đang diễn ra".
- Thẻ mới **thay** thẻ chỉ nhận/trả tiền nhàm chán, không cộng thêm, để mỗi bộ vẫn là 16 thẻ và tỉ lệ thẻ "đi tới ô X" không đổi.
- Mọi con số (150, 10%, 25%…) đặt trong `cards.json` để bạn chỉnh được, không viết cứng trong code.

## Cần Game designer quyết định

1. Chọn những thẻ nào cho đợt 1 (hoặc đồng ý danh sách đề xuất ở trên).
2. Thẻ nào bỏ, con số nào muốn đổi.
3. Có muốn đổi luôn chữ trên các thẻ cũ cho bớt giống bản gốc không.
