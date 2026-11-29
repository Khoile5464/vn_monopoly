# Đề xuất E9-9: cơ chế khi mua đất

> Trạng thái: **chờ Game designer chọn phương án**. Soạn 2026-11-29.
> Quy trình sau khi chọn: thêm tham số vào luật (mặc định tắt) → mô phỏng so với v0.4 → Game designer chốt con số → luật v0.5 → lên bản thử nghiệm.

## Vấn đề cần giải

Số liệu v0.4 (20.000 ván bot):

| Chỉ số | 4 người | 6 người | Mục tiêu | Nghĩa là |
| --- | --- | --- | --- | --- |
| m2 nhiều đất nhất ở vòng 10 thắng | 35% | 34% | ≤ 24% | **Gom đất sớm gần như chắc thắng** |
| m1 người đi đầu ÷ người đi cuối | 1,34 | 1,79 | ≤ 1,15 / 1,25 | Đi trước thì gặp nhiều đất trống hơn, nên gom được nhiều hơn |
| m4 giành ngược về chủ cũ / ván | 2,6 | 4,9 | ≤ 1,5 | Một ô bị mua đi mua lại liên tục |

Cả ba có chung một gốc: **đất mua sớm quá rẻ so với giá trị của nó**. Mua đất gần như không có giá phải trả ngoài giá in trên ô. E9-9 thêm "giá phải trả" hoặc "lựa chọn" vào lúc mua.

Bạn đã loại hướng **bù theo thứ tự đi** (người ghế sau được ưu đãi). Các phương án dưới đây đều không dựa vào ghế ngồi.

## Phương án

Độ khó làm: **S** nửa ngày, **M** 1–2 ngày, **L** 3+ ngày.

| # | Tên | Luật | Trúng chỉ số | Cảm giác người chơi | Độ khó |
| --- | --- | --- | --- | --- | --- |
| **1** | **Thuế trước bạ lũy tiến** | Mua đất trả thêm 10% giá gốc cho mỗi ô bạn **đang có**. Ví dụ: có 4 ô thì ô thứ 5 đắt thêm 40% | m2, m1 (gom càng nhiều càng đắt) | Dễ hiểu, khớp chủ đề "Tư Bản" | S |
| **2** | **Sổ đỏ mới: bảo hộ 1 vòng** | Ô vừa mua (hoặc vừa mua lại) không bị ép mua lại cho tới hết vòng sau | m4 (chặn mua đi mua lại liền tay) | Mua xong yên tâm một chút | S |
| 3 | Ưu đãi người ít đất | Người đang có ít ô nhất bàn mua đất giảm 20% | m2 (người tụt lại gom được) | Dễ hiểu, nhưng có thể bị cố tình lợi dụng | S |
| 4 | Mua trả góp | Được chọn trả 50% ngay, 50% còn lại lúc qua Xuất phát lần tới. Không trả nổi thì ô về ngân hàng | Giúp người ít tiền mặt | Thêm quyết định, thêm rủi ro | M |
| 5 | Mua kèm xây | Lúc mua được chọn "mua + xây ngay 1 nhà" (giảm 20% giá nhà) | Không trúng chỉ số nào, chủ yếu tạo lựa chọn | Thú vị, nhưng có thể làm m2 tệ hơn | M |
| 6 | Giới hạn 1 ô mỗi vòng | Mỗi người chỉ mua tối đa 1 ô đất trống mỗi vòng (đấu giá không tính) | m2, m1 mạnh | Dễ gây ức chế ("dừng ở ô đẹp mà không được mua") | S |

## Đề xuất của đội kỹ thuật

- **Làm thử phương án 1 + 2**, vì mỗi cái nhắm đúng một vấn đề (1 → gom đất, 2 → mua đi mua lại) và đều dễ giải thích trong một câu.
- Cả hai làm dạng **tham số** (`land_purchase_tax_per_tile`, `buyout_protection_rounds`), mặc định tắt. Mô phỏng vài mức, ví dụ 5% / 10% / 15% cho phương án 1, rồi bạn chốt con số.
- Phương án 3–6 để vào backlog, chờ góp ý người chơi.
- Lưu ý: phương án 1 làm mua đất đắt lên, nên có thể đấu giá xảy ra nhiều hơn (người chơi từ chối mua rồi đấu giá). Cần xem cả chỉ số sức khoẻ, không chỉ 5 chỉ số của Cổng 1 (bài học "đạt giả" trong sổ tay mục 9).

## Cần Game designer quyết định

1. Chọn phương án nào để làm thử (đề xuất: 1 + 2).
2. Phương án 1 có tính cả **bến xe và công ty** vào "số ô đang có" không? Đề xuất: có, vì đều là bất động sản.
3. Đấu giá có chịu thuế trước bạ không? Đề xuất: **không**, để đấu giá vẫn là cách lách hợp lệ và có tính chiến thuật.
