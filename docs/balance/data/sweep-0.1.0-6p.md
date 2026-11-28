## Quét tham số — 6 người

120 cấu hình trong dải test × 2000 ván để sàng lọc; 15 cấu hình tốt nhất chạy lại 20000 ván với seed khác. Xếp theo số chỉ số đạt, rồi theo khoảng cách tới mục tiêu.

| Hạng | Thay đổi so với v0.1 | Đạt | 1 lệch (6p) | 1 lệch (4p) | 2 | 3 | 4 | 5 sớm | 5 trung vị |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `auction_min_bid_ratio`=0, `buyout_base`=3, `buyout_step`=1, `mortgage_ratio`=0.6, `max_rounds`=40 | 1/5 | 1.64 | 1.35 | 35.5% | 56.5% | 1.49 | 3.6% | 40 |
| 2 | `starting_cash`=1200, `pass_go_bonus`=150, `buyout_base`=3, `max_rounds`=40 | 1/5 | 1.62 | 1.26 | 37.1% | 55.7% | 0.94 | 3.2% | 40 |
| 3 | `starting_cash`=1200, `pass_go_bonus`=150, `buyout_base`=3, `buyout_step`=0, `mortgage_ratio`=0.6, `max_rounds`=40 | 1/5 | 1.64 | 1.24 | 37.6% | 54.8% | 1.30 | 2.9% | 40 |
| 4 | `starting_cash`=1200, `auction_min_bid_ratio`=0.3, `buyout_base`=2.5, `buyout_step`=1, `hotel_blocks_buyout`=false, `max_rounds`=40 | 0/5 | 1.55 | 1.26 | 35.6% | 50.9% | 1.51 | 3.5% | 40 |
| 5 | `pass_go_bonus`=150, `buyout_step`=1, `mortgage_ratio`=0.3, `max_rounds`=40 | 0/5 | 1.54 | 1.25 | 34.7% | 54.9% | 1.74 | 5.2% | 40 |

Mặc định v0.1 trong vòng sàng lọc: đạt 0/5.
