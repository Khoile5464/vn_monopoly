## Quét tham số — 6 người

120 cấu hình trong dải test × 2000 ván để sàng lọc; 15 cấu hình tốt nhất chạy lại 20000 ván với seed khác. Xếp theo số chỉ số đạt, rồi theo khoảng cách tới mục tiêu.

| Hạng | Thay đổi so với 0.2.0 | Đạt | 1 lệch (6p) | 1 lệch (4p) | 2 | 3 | 4 | 5 lật ngược | trung vị vòng |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `starting_cash`=1200, `auction_min_bid_ratio`=0, `buyout_base`=3, `buyout_step`=1, `hotel_blocks_buyout`=false, `mortgage_ratio`=0.6, `max_rounds`=40, `asset_tax_rate`=0.15, `income_tax_rate`=0.1 | 3/5 | 1.83 | 1.34 | 30.7% | 23.1% | 1.48 | 56.6% | 40 |
| 2 | `starting_cash`=1200, `pass_go_bonus`=150, `auction_min_bid_ratio`=0.3, `buyout_base`=3, `buyout_step`=1, `hotel_blocks_buyout`=false, `mortgage_ratio`=0.6, `max_rounds`=40, `asset_tax_rate`=0.15 | 3/5 | 1.85 | 1.34 | 30.6% | 24.8% | 0.90 | 52.4% | 40 |
| 3 | `starting_cash`=1200, `auction_min_bid_ratio`=0.3, `buyout_base`=2.5, `buyout_step`=1, `hotel_blocks_buyout`=false, `max_rounds`=40, `asset_tax_rate`=0.2, `income_tax_rate`=0.3 | 2/5 | 1.82 | 1.31 | 30.7% | 23.0% | 1.77 | 54.4% | 40 |
| 4 | `starting_cash`=1200, `pass_go_bonus`=150, `auction_min_bid_ratio`=0, `buyout_base`=1.5, `buyout_step`=1, `hotel_blocks_buyout`=false, `mortgage_ratio`=0.3, `max_rounds`=40, `asset_tax_rate`=0.2 | 2/5 | 1.64 | 1.26 | 30.4% | 22.8% | 2.03 | 48.9% | 40 |
| 5 | `starting_cash`=1200, `buyout_base`=2.5, `max_rounds`=40 | 2/5 | 1.83 | 1.34 | 31.3% | 22.6% | 2.37 | 54.0% | 40 |

Mặc định 0.2.0 trong vòng sàng lọc: đạt 2/5.
