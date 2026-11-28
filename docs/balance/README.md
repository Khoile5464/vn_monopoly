# Mô phỏng cân bằng — hướng dẫn cho Game designer

Bạn không cần sửa code. Đổi số trong `packages/rules-data/src/rules.v0_1.json` (hoặc tạo file JSON mới), rồi chạy lệnh.

## Ba lệnh

| Lệnh | Dùng khi | Ví dụ |
| --- | --- | --- |
| `run` | Đo 6 chỉ số của một bộ luật | `pnpm sim run --rules v0.1 --players 6 --games 20000` |
| `sweep` | Tìm bộ tham số tốt nhất trong dải test (E3-2) | `pnpm sim sweep --players 6 --samples 120 --screen 2000 --confirm 20000 --top 5` |
| `skill` | Đo chỉ số 6 (chơi giỏi có thắng nhiều hơn không) | `pnpm sim skill --rules v0.1 --players 4` |

Tham số chung:

- `--rules v0.1 | baseline | đường/dẫn/file.json`: bộ luật. `baseline` là luật cũ (mua lại cố định ×2, từ chối mua thì đất vẫn trống).
- `--set khoá=giá_trị`: đổi nhanh một tham số mà không sửa file, lặp được. Ví dụ `--set buyout_step=1 --set starting_cash=2000`.
- `--seed chuỗi`: cùng seed thì cùng kết quả. Đổi seed để kiểm lại.
- `--out docs/balance/data`: ghi kết quả `.json` (đầy đủ) và `.md` (bảng tóm tắt).

Tốc độ: khoảng 10.000 ván mỗi giây với 19 luồng. 20.000 ván mất khoảng 15 giây.

## Đọc kết quả

- **KTC 95%** là khoảng tin cậy. Chỉ số chỉ thật sự "đạt" khi cả khoảng nằm trong mục tiêu.
- **Lệch thứ tự đi** = tỷ lệ thắng ghế 1 ÷ ghế cuối, khi mọi bot giống nhau.
- **Giành ngược** = mua lại một ô mà mình từng sở hữu ngay trước người đang giữ (bot `basic` luôn trả đũa nếu đủ tiền).
- **Khoảng cách kỹ năng** = tỷ lệ thắng của chiến thuật tốt nhất trừ tỷ lệ công bằng (1/số người), khi chơi với các bot `basic`. Chiến thuật tốt nhất được chọn trên một bộ seed rồi đo lại trên bộ seed khác, để tránh thiên lệch do chọn.

## Giới hạn cần nhớ

Kết quả phụ thuộc cách bot chơi. Bot `basic` là heuristic đơn giản (xem `packages/bots/src/index.ts`, `DEFAULT_BASIC`). Người thật đoán ý nhau trong đấu giá úp, bot thì không. Chỉ số 6 thấp trên simulator chưa chắc nghĩa là game thiếu chiều sâu; Cổng 3 có nhánh đo bằng playtest.
