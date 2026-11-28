## Quét tham số — 6 người

120 cấu hình trong dải test × 2000 ván để sàng lọc; 15 cấu hình tốt nhất chạy lại 20000 ván với seed khác. Xếp theo số chỉ số đạt, rồi theo khoảng cách tới mục tiêu.

| Hạng | Thay đổi so với v0.2 | Đạt | 1 lệch (6p) | 1 lệch (4p) | 2 | 3 | 4 | 5 lật ngược | trung vị vòng |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `starting_cash`=1200, `pass_go_bonus`=150, `auction_min_bid_ratio`=0.3, `buyout_base`=1.5, `buyout_step`=0.25, `mortgage_ratio`=0.6, `land_tax_go_passes`=2, `land_tax_rate`=0.2 | 4/5 | 1.26 | 1.13 | 23.9% | 30.5% | 1.50 | 50.2% | 60 |
| 2 | `pass_go_bonus`=150, `auction_min_bid_ratio`=0.3, `buyout_base`=2.5, `buyout_step`=1, `hotel_blocks_buyout`=false, `max_rounds`=80, `land_tax_go_passes`=2, `land_tax_rate`=0.2 | 4/5 | 1.40 | 1.10 | 21.8% | 26.6% | 1.29 | 59.5% | 80 |
| 3 | `starting_cash`=1200, `pass_go_bonus`=150, `auction_min_bid_ratio`=0.3, `buyout_base`=3, `buyout_step`=1, `hotel_blocks_buyout`=false, `mortgage_ratio`=0.6, `max_rounds`=40, `land_tax_go_passes`=3 | 3/5 | 1.75 | 1.28 | 31.0% | 28.5% | 0.50 | 47.0% | 40 |
| 4 | `starting_cash`=1200, `auction_min_bid_ratio`=0.3, `buyout_base`=2.5, `buyout_step`=1, `hotel_blocks_buyout`=false, `max_rounds`=40, `land_tax_go_passes`=8, `land_tax_rate`=0.2 | 3/5 | 1.80 | 1.29 | 31.4% | 23.9% | 1.50 | 53.4% | 40 |
| 5 | `starting_cash`=1200, `auction_min_bid_ratio`=0, `buyout_base`=3, `buyout_step`=1, `hotel_blocks_buyout`=false, `mortgage_ratio`=0.6, `max_rounds`=40, `land_tax_rate`=0.05 | 3/5 | 1.82 | 1.37 | 32.7% | 24.8% | 1.16 | 53.2% | 40 |

Mặc định 0.2.0 trong vòng sàng lọc: đạt 2/5.
