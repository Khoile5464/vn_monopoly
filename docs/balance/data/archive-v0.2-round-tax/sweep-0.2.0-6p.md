## Quét tham số — 6 người

120 cấu hình trong dải test × 2000 ván để sàng lọc; 15 cấu hình tốt nhất chạy lại 20000 ván với seed khác. Xếp theo số chỉ số đạt, rồi theo khoảng cách tới mục tiêu.

| Hạng | Thay đổi so với v0.2 | Đạt | 1 lệch (6p) | 1 lệch (4p) | 2 | 3 | 4 | 5 lật ngược | trung vị vòng |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `starting_cash`=1200, `pass_go_bonus`=150, `auction_min_bid_ratio`=0.3, `buyout_base`=1.5, `buyout_step`=0.25, `mortgage_ratio`=0.6, `land_tax_interval`=3, `land_tax_rate`=0.2 | 5/5 | 1.07 | 1.01 | 18.2% | 19.4% | 0.26 | 79.4% | 60 |
| 2 | `pass_go_bonus`=150, `auction_min_bid_ratio`=0.3, `buyout_base`=1.5, `buyout_step`=0, `hotel_blocks_buyout`=false, `max_rounds`=80, `land_tax_interval`=3, `land_tax_rate`=0.2 | 5/5 | 1.07 | 0.98 | 17.2% | 19.2% | 0.52 | 79.6% | 80 |
| 3 | `pass_go_bonus`=150, `auction_min_bid_ratio`=0.3, `buyout_base`=2.5, `buyout_step`=1, `hotel_blocks_buyout`=false, `max_rounds`=80, `land_tax_interval`=3, `land_tax_rate`=0.2 | 5/5 | 1.05 | 1.00 | 17.6% | 18.9% | 0.12 | 79.9% | 80 |
| 4 | `starting_cash`=1200, `auction_min_bid_ratio`=0.3, `buyout_step`=0.25, `hotel_blocks_buyout`=false, `land_tax_interval`=3, `land_tax_rate`=0.2 | 5/5 | 1.16 | 1.04 | 18.4% | 19.6% | 0.34 | 79.8% | 60 |
| 5 | `pass_go_bonus`=150, `auction_min_bid_ratio`=0, `buyout_base`=1.5, `mortgage_ratio`=0.3, `land_tax_interval`=3, `land_tax_rate`=0.2 | 4/5 | 1.26 | 1.10 | 17.4% | 19.7% | 0.28 | 78.9% | 60 |

Mặc định v0.2 trong vòng sàng lọc: đạt 3/5.
