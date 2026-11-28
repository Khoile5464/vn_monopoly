# Project brief — Cờ Tỷ Phú Địa Tô (v0.1)

> Bản tóm tắt cho người mới. Chi tiết và con số chính xác luôn lấy từ tài liệu thiết kế.

## 1. Sản phẩm

- Game cờ tỷ phú **bản web**, kết hợp luật Monopoly (bàn 40 ô, bộ màu, xây nhà) với luật Cờ tỷ phú Việt Nam (mua lại bắt buộc).
- **Vấn đề:** mô phỏng 288.000 ván cho thấy người đi đầu thắng gấp 2,3 lần người đi cuối (bàn 6 người).
- **Mục tiêu v0.1:** kéo lệch thứ tự đi xuống ≤ 1,25 và biến mua / bán / đấu giá thành chiến thuật thật.
- **Người chơi:** 18–35 tuổi, nhóm 3–6, ván 45–90 phút.
- **Thông điệp ẩn:** dạy địa tô, bong bóng tài sản, phân phối lại *qua cơ chế*, không qua lời giảng.

## 2. Ba thay đổi luật của v0.1 (chốt 2026-11-28)

| # | Cơ chế | Con số mặc định | Mã luật |
| --- | --- | --- | --- |
| 1 | Giá mua lại tăng dần (áp dụng cả bến xe, công ty) | giá gốc × 2 × (1 + 0,5 × k) + giá xây nhà ×1 → 2×, 3×, 4×… | R-07 |
| 2 | Từ chối mua → đấu giá úp (kín, đồng thời, trả giá mình ghi) | sàn 10% giá gốc | R-05 |
| 3 | Bỏ cầm cố; vỡ nợ → đấu giá bán tháo, sàn 50% giá gốc, không ai mua thì ngân hàng mua | `mortgage_ratio` 0,5 | R-12 |

**v0.2 (2026-11-29):** xây nhà khi dừng ở ô của mình, không cần đủ bộ (R-10); ô Thuế tài sản = 10% giá trị đất + nhà, ô Thuế thu nhập = 20% tiền nhận được từ lần qua Xuất phát gần nhất (R-11; bỏ thuế đất định kỳ R-15); chỉ số 5 đổi sang "lật ngược".

Đã bỏ: thuế chuyển nhượng (R-08), quỹ chung (R-09). Ý tưởng trích % ô thuế chia cho người khác: backlog E9-7. Tiền mặt công khai. Thông tin ẩn duy nhất: giá đấu úp trước khi lật. Tiền thuê luôn theo giá gốc → giá đất tăng mà thuê đứng yên = bong bóng.

## 3. Năm nguyên tắc thiết kế (dùng để phân xử tranh cãi)

1. Quyết định có trọng lượng. 2. Thứ tự đi không quyết định kết cục (kiểm bằng sim). 3. Kinh tế học nằm trong cơ chế. 4. Luật nằm trong cấu hình, không trong code. 5. Ít luật, sâu chiến thuật.

## 4. Sáu chỉ số cân bằng (≥ 20.000 ván/cấu hình)

| # | Chỉ số | Mục tiêu |
| --- | --- | --- |
| 1 | Lệch thứ tự đi (đầu ÷ cuối) | ≤ 1,25 (4 người ≤ 1,15) |
| 2 | Thắng của người nhiều đất nhất sau vòng 10 | ≤ 24% |
| 3 | Thắng của người đủ bộ màu đầu tiên | ≤ 40% |
| 4 | Số lần đất bị giành ngược mỗi ván | ≤ 1,5 |
| 5 | Độ dài ván | ≥ 60% kết thúc sớm; trung vị 30–50 vòng |
| 6 | Khoảng cách kỹ năng (chiến thuật tốt nhất − bot cơ bản, 4 người) | ≥ +5 điểm % — **quan trọng nhất** |

## 5. Cổng nghiệm thu

| Cổng | Khi | Điều kiện |
| --- | --- | --- |
| 1 | Cuối S0 | Simulator đạt chỉ số 1–5. Chỉ chỉnh tham số, không thêm luật |
| 2 | Cuối S4 (MVP) | Engine cuối MVP khớp báo cáo Cổng 1 ±1,5 điểm %; ≥ 10 ván playtest, TB ≤ 90 phút, ≥ 70% thấy đấu giá "phải suy nghĩ" |
| 3 | Cuối S7 | Chỉ số 6 đạt, hoặc người quen thắng người mới ≥ 2× tỷ lệ công bằng sau 10 ván |

Không qua cổng → sprint sau dành sửa, lịch lùi.

## 6. Lộ trình (~22 tuần đến hết GĐ3)

| GĐ | Sprint | Nội dung | Kết thúc |
| --- | --- | --- | --- |
| 0 | S0 | Repo, CI, engine + simulator TS, quét tham số, 3 ván giấy | Cổng 1 |
| 1 | S1–S4 | Engine R-01→R-14, web grey-box chuyển tay, bot `basic`, `sim-cli`, replay | Cổng 2 |
| 2 | S5–S7 | Online (mã mời, server authoritative, reconnect, đồng hồ), bot `bidder`, báo cáo kinh tế, hướng dẫn | Cổng 3 + 10 ván online 6 người |
| 3 | S8–S10 | Nhận diện, minh hoạ, hiệu ứng, âm thanh, mobile 375 px, a11y | 5 người mới, ≤ 3 câu hỏi luật/người; beta 1.0 |
| 4 | S11+ | Mở rộng E9, xen kẽ sprint tính năng / giao diện | Theo tính năng |

## 7. Epic

E1 Engine luật · E2 UI chuyển tay · E3 Bot & mô phỏng · E4 Nhật ký & xem lại · E5 Online · E6 Lớp giáo dục · E7 Giao diện hoàn thiện · E8 Hạ tầng & chất lượng · E9 Mở rộng.

## 8. Ngoài phạm vi v0.1

Tiền ẩn, trao đổi đất tự do, thắng nhanh "tam độc quyền", thẻ kỹ năng/nhân vật, IAP, xếp hạng, app native.

## 9. Rủi ro hàng đầu

1. Luật không qua Cổng 1 → S0 kiểm luật trước khi viết UI.
2. Mua lại 3× quá đắt → ít ai mua lại → quét `buyout_first` 2–4, `buyout_increment` 0–2.
3. Lộ giá đấu úp (S1) → E2E ở E2-3, E5-2 chạy trong CI.
4. Đấu giá chuyền máy chậm (> 60 s/lần ở 6 người) → đo ở S4.
5. Trùng thương hiệu → tên riêng, hình tự vẽ.

## 10. Việc cần chốt (trước/trong S0)

- [x] Công thức mua lại, nhà ×1, bỏ thuế + quỹ, bến xe/công ty mua lại được: chốt 2026-11-28.
- [ ] Web trước có đúng không.
- [ ] Tên game, bối cảnh bàn cờ.
- [ ] Quy mô đội thật (kế hoạch giả định 4–5 dev).
- [x] `sim.py` không có → simulator TS trên engine (ADR-004).
