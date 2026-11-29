# Cờ Tỷ Phú Địa Tô — Tài liệu thiết kế game & kế hoạch Agile (v0.1)

Nov 28, 2026 · @Khoi Le

> **Lịch sử sửa đổi**
> - 2026-11-28 (bản 1): bản nháp đầu.
> - 2026-11-28 (bản 2, chốt câu hỏi mở với Game designer): công thức mua lại = giá gốc × 2 × (1 + 0,5 × k), lần đầu = 2 × giá gốc; nhà trên ô tính ×1 giá xây; **bỏ thuế chuyển nhượng (R-08) và quỹ chung (R-09)**; bến xe và công ty bị mua lại bắt buộc được; ý tưởng trích % ô thuế chia cho người chơi khác đưa vào backlog E9. Simulator viết bằng TypeScript trên chính engine (ADR-004), thay cho `sim.py`.
> - 2026-11-29 (bản 3, luật **v0.2.0**, Game designer duyệt): (1) **xây nhà khi dừng ở ô của mình**, không cần đủ bộ màu (R-10, `build_mode` = `on_landing`); (2) **thuế đất mỗi khi một người qua ô Xuất phát đủ N lần** (R-15 mới; Game designer chỉnh lại 2026-11-29: đếm theo từng người qua Xuất phát, không theo vòng); (3) chỉ số 5 đổi từ "kết thúc sớm" sang "lật ngược", vì ván dài không phải vấn đề, có giới hạn số vòng rồi tính tài sản ròng. Giao diện thử nghiệm khối xám được làm sớm (xem phần Kế hoạch sprint). v0.1 vẫn chạy được để so sánh (`rules.v0_1.json`).
> - 2026-11-29 (bản 4, Game designer chốt): **bỏ thuế đất định kỳ R-15** (giữ tham số, mặc định tắt). Thay bằng **hai ô thuế tính theo phần trăm** (R-11): ô Thuế tài sản = 10% giá trị đất + nhà; ô Thuế thu nhập = 20% mọi khoản tiền đã nhận kể từ lần qua Xuất phát gần nhất.
> - 2026-11-29 (bản 5, Game designer chốt): trong giá mua lại, **phần nhà nhân cùng hệ số với phần đất** (`buyout_houses_scaled` = true ở v0.2). Lý do: khi ô nào cũng xây được, nhà tính ×1 khiến mua lại ô có nhà quá hời.
> - 2026-11-29 (đang thử, chưa chốt): **v0.3 nháp** = v0.2 + giá mua lại lần đầu 3× (`rules.v0_3.json`). Bù theo thứ tự đi đã thử nhưng **Game designer không chấp nhận** (giữ quyết định ban đầu: không bù tiền theo thứ tự đi); tham số `seat_bonus` giữ ở 0 chỉ để mô phỏng tham khảo. Xem `docs/balance/2026-11-29-v0.3-draft.md`.
> - 2026-11-29 (bản 7, Game designer duyệt): **luật v0.4 nháp** = v0.3 + bộ thẻ `cards.v0_2.json` (E9-8 đợt 1: 7 thẻ mới thay 7 thẻ chỉ nhận/trả tiền). Kiểm nhanh: `docs/balance/2026-11-29-v0.4-cards.md`. Nội dung chữ trên thẻ sẽ viết lại theo giọng riêng của game sau. **Tên tạm của game: Tư Bản** (tên chính thức chốt sau).
> - 2026-11-29 (bản 6, Game designer chốt cho v0.3): **đủ bộ màu thì mọi ô trong bộ thu thuê ×2, kể cả ô có nhà** (`monopoly_rent_all`); **thuế thu nhập tăng lên 50%** (lý do: lâu lâu mới dẫm vào). Phương án thay thế "20% tiền mặt" có sẵn qua `income_tax_base` = `cash` để so sánh.
> - 2026-11-29 (quyết định D-001, PO): **tạm hoãn Cổng 1**, ưu tiên MVP + triển khai cho người chơi thật; cân bằng tiếp bằng phản hồi người chơi và mở rộng cơ chế (thẻ Cơ hội/Khí vận, cơ chế mua đất). Xem `docs/decisions/D-001-mvp-before-balance-gate.md`.

## Tóm tắt

Cờ Tỷ Phú Địa Tô (tên tạm) là game cờ tỷ phú bản web, kết hợp luật Monopoly với luật Cờ tỷ phú Việt Nam. Bản v0.1 chỉ thêm đúng 3 thay đổi, nhằm giảm lợi thế đi trước và biến các quyết định mua, bán, đấu giá thành chiến thuật thật. Mô phỏng 288.000 ván trước đó cho thấy luật hiện tại để người đi đầu thắng gấp 2,3 lần người đi cuối ở bàn 6 người. Mục tiêu của v0.1 là kéo con số này về dưới 1,25 lần.

| Hạng mục | Quyết định v0.1 | Giải quyết vấn đề |
| --- | --- | --- |
| Nền luật | Bàn 40 ô, bộ màu và xây nhà theo Monopoly; mua lại bắt buộc theo Cờ tỷ phú VN | Kết hợp hai luật quen thuộc |
| Giá mua lại | 2 × giá gốc × (1 + 0,5 × k), k là số lần ô đã bị mua lại (lần đầu = 2 × giá gốc, rồi 3×, 4×…) | Mỗi lần giành lại đất đắt hơn lần trước, vòng mua đi mua lại tự tắt |
| Từ chối mua đất | Đấu giá úp: mọi người ghi giá kín, lật cùng lúc, giá cao nhất thắng và trả đúng giá mình ghi | Người đi sau có cơ hội có đất, người muốn mua phải tính toán |
| Vỡ nợ | Bỏ cầm cố. Đem đất ra đấu giá úp, giá sàn = giá cầm cố cố định (50% giá gốc). Không ai mua thì ngân hàng mua ở giá sàn | Có cơ chế bán tháo, tái hiện bong bóng vỡ |
| Tiền mặt | Công khai | Giữ đơn giản cho v0.1 |
| Đã bỏ | Thuế chuyển nhượng, quỹ chung, bù tiền theo thứ tự đi, Harberger tax, cầm cố tự nguyện | Làm ít để thử trước |

Giả định về nền tảng: web (TypeScript), MVP chơi chung một máy (pass-and-play) và có bot, sau đó mới làm chơi online. Những điểm cần xác nhận nằm ở phần cuối tài liệu.

## Mục tiêu sản phẩm và nguyên tắc thiết kế

Game phải vui vì chiến thuật trước, và dạy về địa tô, tư bản, bong bóng tài sản thông qua chính cơ chế chơi, không qua lời giảng.

**Người chơi mục tiêu:** sinh viên và người lớn 18–35 tuổi, chơi nhóm 3–6 người, mỗi ván 45–90 phút.

**5 nguyên tắc thiết kế**, dùng để quyết khi có tranh cãi về tính năng:

1. **Quyết định có trọng lượng.** Mỗi lượt đều có ít nhất một lựa chọn mà câu trả lời đúng phụ thuộc vào đối thủ. Luật nào chỉ có một cách chơi hiển nhiên thì bỏ hoặc sửa.
2. **Thứ tự đi không quyết định kết cục.** Kiểm bằng mô phỏng, không kiểm bằng cảm giác (xem phần cổng nghiệm thu).
3. **Kinh tế học nằm trong cơ chế.** Bong bóng vỡ vì giá mua lại tăng mà giá cầm cố đứng yên; người bán sớm chốt lời, người mua ở đỉnh gánh lỗ. Người chơi tự cảm nhận, báo cáo cuối ván chỉ gọi tên hiện tượng.
4. **Luật nằm trong cấu hình, không nằm trong code.** Mọi con số (thuế, hệ số mua lại, giá sàn) đều là tham số, đổi được mà không phải sửa logic.
5. **Ít luật, sâu chiến thuật.** Thêm luật mới chỉ khi số liệu hoặc playtest cho thấy cần.

**Ngoài phạm vi v0.1:** tiền mặt ẩn, trao đổi đất tự do, thắng nhanh kiểu "tam độc quyền", thẻ kỹ năng/nhân vật, mua bán trong app, xếp hạng.

## Luật chơi v0.1

Mỗi luật có mã R-xx để dev, QA và ticket tham chiếu. Từ viết dạng `tên_tham_số` là con số cấu hình được, giá trị mặc định nằm ở phần Bảng tham số. "Giá gốc" luôn là giá in trên ô đất.

### R-01. Thiết lập ván

- 3–6 người chơi (người hoặc bot). Mỗi người nhận `starting_cash` tiền mặt.
- Không bù tiền theo thứ tự đi (Game designer chốt). Tham số `seat_bonus` (ghế thứ i nhận thêm i × `seat_bonus`) chỉ dùng để mô phỏng tham khảo, luôn = 0 trong luật chơi.
- Thứ tự đi bốc thăm ngẫu nhiên và giữ nguyên cả ván.
- Ngân hàng có tiền không giới hạn.
- Tiền mặt, đất, nhà của mọi người đều công khai.

### R-02. Bàn cờ

- 40 ô theo bố cục Monopoly: 22 ô đất chia 8 nhóm màu, 4 bến xe, 2 công ty (điện, nước), 3 ô Cơ hội, 3 ô Khí vận, 2 ô thuế, Xuất phát, Nhà tù/Thăm tù, Bãi đỗ xe miễn phí, Vào tù.
- Giá đất, bảng tiền thuê và giá xây nhà lấy theo Monopoly bản Mỹ, để so được với số liệu Monopoly quen thuộc. Dữ liệu nằm trong file `board.json`, không viết cứng.
- Tên ô dùng tên tỉnh/thành Việt Nam làm chỗ tạm; nhóm nội dung đổi sau mà không ảnh hưởng luật.

### R-03. Trình tự một lượt

1. **Gieo và đi:** gieo 2 xúc xắc, đi theo tổng. Đi qua hoặc dừng ở Xuất phát nhận `pass_go_bonus`.
2. **Xử lý ô dừng chân:** theo R-04 đến R-11.
3. **Giai đoạn xây dựng (tuỳ chọn):** xây hoặc bán nhà theo R-10.
4. **Kết thúc lượt.** Gieo ra đôi thì được thêm một lượt (lặp lại từ bước 1). Ra đôi 3 lần liền thì vào tù ngay, không xử lý ô.

Xử lý vỡ nợ (R-12) có thể chèn vào bất kỳ lúc nào người chơi phải trả tiền mà không đủ.

### R-04. Dừng ở ô đất chưa có chủ

Người chơi chọn một trong hai:

- **Mua** với giá gốc (phải đủ tiền mặt).
- **Từ chối**: ô đất đi vào đấu giá úp (R-05). Người vừa từ chối vẫn được tham gia đấu giá, nên có thể cố ý từ chối để mua rẻ hơn, chấp nhận rủi ro bị người khác hớt.

### R-05. Đấu giá úp (khi đất bị từ chối)

- **Người tham gia:** mọi người còn trong ván.
- **Ra giá:** mỗi người ghi một con số nguyên, kín, đồng thời. Giá 0 nghĩa là bỏ qua. Giá hợp lệ phải từ `auction_min_bid_ratio` × giá gốc trở lên và không vượt tiền mặt của người đó.
- **Lật giá:** khi mọi người đã nộp, hoặc hết `bid_timeout_sec` (chỉ khi chơi online; ai chưa nộp tính là 0). Tất cả giá được công bố và ghi vào nhật ký ván.
- **Người thắng:** giá hợp lệ cao nhất, trả đúng giá mình ghi cho ngân hàng.
- **Bật/tắt:** `auction_on_decline` = false thì đất bị từ chối vẫn chưa có chủ (chỉ dùng để mô phỏng mốc luật cũ).
- **Hòa:** những người hòa ra giá kín lại một lần (giá mới không thấp hơn giá cũ). Vẫn hòa thì người đứng gần nhất sau người đang đi (tính theo thứ tự lượt, bắt đầu từ chính họ) thắng.
- **Không ai ra giá hợp lệ:** ô đất vẫn chưa có chủ.

### R-06. Tiền thuê

- Đất: theo bảng tiền thuê Monopoly. Sở hữu cả nhóm màu mà ô đó chưa xây thì tiền thuê ×2.
- **v0.3 (`monopoly_rent_all` = true):** sở hữu đủ nhóm màu thì **mọi ô** trong nhóm thu thuê ×2, kể cả ô đã có nhà hoặc khách sạn.
- Bến xe: 25 / 50 / 100 / 200 theo số bến xe cùng chủ. Công ty: 4 × tổng xúc xắc (có 1 công ty) hoặc 10 × (có cả 2).
- **Tiền thuê luôn tính theo giá gốc, không theo giá mua lại.** Đây là thiết kế cố ý: giá đất tăng mà tiền thuê đứng yên chính là bong bóng.
- Chủ đất đang ở tù vẫn thu tiền thuê.

### R-07. Mua lại bắt buộc

Sau khi trả đủ tiền thuê ở ô của người khác, người chơi được quyền ép mua ô đó. Chủ đất bắt buộc phải bán.

- **Điều kiện:** ô chưa có khách sạn (khách sạn là công trình biểu tượng, không mua lại được). Người mua phải có đủ tiền mặt ngay lúc đó, không được bán nhà hay bán đất để gom tiền.
- **Áp dụng cho:** ô đất, bến xe và công ty.
- **Bộ đếm:** mỗi ô có bộ đếm `k` = số lần ô đó đã bị mua lại. Bắt đầu bằng 0, tăng 1 sau mỗi lần mua lại, về 0 khi ô trở về ngân hàng.
- **Giá mua lại** = giá gốc × `buyout_base` × (1 + `buyout_step` × k) + tổng giá xây của nhà trên ô (×1). Mặc định `buyout_base` = 2, `buyout_step` = 0,5: lần đầu (k = 0) = 2 × giá gốc; lần 2 = (giá gốc + 50%) × 2 = 3 × giá gốc; lần n+1 = (giá gốc + n × 50%) × 2. Kết quả làm tròn xuống số nguyên.
- **v0.2 (`buyout_houses_scaled` = true):** giá mua lại = (giá gốc + tổng giá xây nhà) × `buyout_base` × (1 + `buyout_step` × k). Ví dụ ô giá gốc 200 có 3 nhà (giá xây 100): lần đầu (200 + 300) × 2 = 1.000; lần 2 = 1.500.
- Nhà trên ô chuyển theo đất. Người bán nhận đủ giá mua lại (không có thuế).
- Mua mất một ô làm chủ cũ mất trọn nhóm màu: nhà trên các ô còn lại vẫn giữ và vẫn thu tiền thuê theo số nhà, nhưng mất tiền thuê ×2 của ô trống và không được xây thêm cho đến khi đủ bộ lại.

| Lần mua lại | k trước khi mua | Giá mua lại (ô giá gốc 200, chưa xây) | Ô giá gốc 200 có 2 nhà (giá xây 100/nhà) |
| --- | --- | --- | --- |
| 1 | 0 | 400 | 600 |
| 2 | 1 | 600 | 800 |
| 3 | 2 | 800 | 1.000 |
| 4 | 3 | 1.000 | 1.200 |

### R-08. Thuế chuyển nhượng — đã bỏ (bản 2)

Không áp dụng ở v0.1. Giữ mã R-08 để không đánh số lại.

### R-09. Quỹ chung — đã bỏ (bản 2)

Không áp dụng ở v0.1. Ô thuế (200 và 100) nộp cho ngân hàng. Ý tưởng trích một phần tiền ô thuế chia cho người chơi khác nằm ở backlog E9-7.

### R-10. Độc quyền và xây nhà

- Sở hữu đủ mọi ô của một nhóm màu = độc quyền nhóm đó.
- Trong giai đoạn xây dựng của lượt mình, người có độc quyền được xây nhà trên nhóm đó theo giá xây Monopoly. Xây đều: số nhà giữa các ô trong nhóm lệch nhau tối đa 1.
- 4 nhà rồi xây thêm một lần nữa thì thành khách sạn. Ô có khách sạn không bị mua lại (R-07).
- Bán nhà cho ngân hàng được `house_sell_ratio` × giá xây, cũng phải giữ quy tắc bán đều.
- v0.1 không giới hạn tổng số nhà trên bàn.

**v0.2 (`build_mode` = `on_landing`, mặc định từ bản 3):**

- Dừng chân ở ô đất của chính mình (đi tới bằng xúc xắc hoặc thẻ) thì trong giai đoạn xây dựng của lượt đó được xây **thêm 1 nhà** trên đúng ô đó, trả giá xây. Không cần đủ bộ màu, không cần xây đều.
- Bến xe và công ty không xây được.
- Bán nhà cho ngân hàng: ô nào có nhà cũng bán được, không cần bán đều.
- Đủ bộ màu vẫn có lợi: tiền thuê ×2 trên ô chưa xây (R-06).

### R-11. Ô đặc biệt

- **Cơ hội / Khí vận:** mỗi bộ 16 thẻ tương đương bộ thẻ Monopoly, xáo ngẫu nhiên, hết thì xáo lại. Dữ liệu thẻ nằm trong `cards.json`. Thẻ "Ra tù miễn phí" được giữ đến khi dùng.
- **Ô thuế (v0.1):** nộp 200 (ô số 4) hoặc 100 (ô số 38) cho ngân hàng.
- **Ô thuế (v0.2):**
  - **Thuế thu nhập (ô 4):** nộp `income_tax_rate` (v0.2: 20%; v0.3: 50%) × tổng tiền đã nhận kể từ lần qua Xuất phát gần nhất. "Tiền đã nhận" gồm: thưởng qua Xuất phát, tiền thuê, tiền từ thẻ, tiền bán nhà, tiền người khác mua lại đất của mình, tiền bán tháo. Mỗi lần qua Xuất phát, bộ đếm về 0 rồi cộng ngay tiền thưởng lần đó.
  - **Thuế tài sản (ô 38):** nộp `asset_tax_rate` (10%) × (tổng giá gốc đất + giá xây nhà đang sở hữu). Không tính tiền mặt.
  - Làm tròn xuống. Không đủ tiền thì vỡ nợ như R-12. Tỷ lệ = 0 thì nộp số cố định in trên ô như v0.1.
- **Vào tù:** khi dừng ô Vào tù, rút thẻ vào tù, hoặc ra đôi 3 lần. Không nhận tiền qua Xuất phát khi bị đưa vào tù.
- **Ra tù:** trước khi gieo, nộp `jail_fine` hoặc dùng thẻ. Nếu không, gieo tìm đôi, tối đa 3 lượt; lượt thứ 3 vẫn không ra đôi thì nộp phạt và đi theo số vừa gieo. Ra tù nhờ đôi thì không được gieo thêm.
- **Bãi đỗ xe miễn phí:** không có gì xảy ra.

### R-12. Vỡ nợ và đấu giá bán tháo

Khi người chơi phải trả X (cho người khác hoặc ngân hàng) mà tiền mặt nhỏ hơn X. v0.1 không có cầm cố; "giá cầm cố" chỉ dùng làm giá sàn.

1. **Bán nhà (tuỳ chọn):** người nợ bán nhà cho ngân hàng theo R-10, tự chọn thứ tự.
2. **Đấu giá bán tháo:** nếu vẫn thiếu, người nợ chọn một ô không có nhà để đấu giá. Nếu mọi ô còn lại đều có nhà thì phải bán nhà trước.
   - Đấu giá úp như R-05, nhưng **người nợ không được tham gia**.
   - Giá sàn = `mortgage_ratio` × giá gốc (mặc định 50%), cố định, không phụ thuộc giá mua lại hay bộ đếm k.
   - Giá sàn làm tròn xuống số nguyên. Giá hợp lệ: 0 (bỏ qua) hoặc từ giá sàn đến tiền mặt của người ra giá.
   - Có giá ≥ giá sàn: người cao nhất mua, người nợ nhận đủ số tiền đó. Bộ đếm k của ô giữ nguyên.
   - Không ai đạt giá sàn: ngân hàng mua đúng giá sàn. Ô trở thành đất trống, k về 0.
3. Lặp lại bước 1–2 cho đến khi đủ tiền, rồi trả X. Tiền thừa ở lại với người nợ.
4. Hết nhà và hết đất mà vẫn thiếu: phá sản (R-13).

Không được tự đem đất ra bán tháo khi không nợ.

### R-13. Phá sản

Người phá sản giao toàn bộ tiền mặt còn lại cho chủ nợ (hoặc ngân hàng) và rời ván. Thẻ "Ra tù miễn phí" đang giữ trả về cuối bộ thẻ. Theo R-12 họ đã bán hết đất nên không còn đất để chuyển.

### R-14. Kết thúc ván

- Người cuối cùng còn trong ván thắng.
- Hoặc khi đủ `max_rounds` vòng: xếp hạng theo tài sản ròng = tiền mặt + tổng giá gốc của đất + tổng giá xây của nhà. Tài sản ròng dùng giá gốc, không dùng giá mua lại: giá bong bóng không phải giá trị thật. Hòa thì ai nhiều tiền mặt hơn thắng.

### R-15. Thuế đất định kỳ (đã tắt từ bản 4)

> Bản 4 thay luật này bằng hai ô thuế theo phần trăm (R-11). Giữ mô tả và tham số để mô phỏng so sánh; mặc định `land_tax_go_passes` = 0.

- Mỗi người tự đếm số lần mình **đi qua hoặc dừng ở ô Xuất phát** (đi bằng xúc xắc hay bằng thẻ đều tính; bị đưa vào tù thì không tính).
- Cứ đủ `land_tax_go_passes` lần (mặc định 5: lần thứ 5, 10, 15…), người đó nhận thưởng qua Xuất phát như thường, rồi **nộp ngay** cho ngân hàng: `land_tax_rate` × (tổng giá gốc đất + tổng giá xây nhà đang sở hữu), làm tròn xuống. Mặc định 10%. Sau đó mới xử lý ô dừng chân.
- Không đủ tiền thì vỡ nợ như R-12.
- `land_tax_go_passes` = 0 thì tắt luật này (v0.1).
- Mục đích: giữ nhiều đất mà không sinh lời thì phải trả giá; người ít đất có cơ hội đuổi kịp.

### Ví dụ bong bóng vỡ (ô giá gốc 200)

1. A mua ô đất trống giá 200.
2. B dừng chân, trả thuê, mua lại 400. A lãi 200.
3. C mua lại của B với giá 600. B lãi 200.
4. D mua lại của C với giá 800 để chặn C gom đủ bộ. C lãi 200.
5. Vài lượt sau D vỡ nợ, phải bán tháo ô này. Không ai trả quá giá sàn 100. Ngân hàng mua 100, D mất 700 trên một ô mà tiền thuê chưa bao giờ vượt quá bảng giá gốc.

Người mua sớm và bán sớm có lãi, người mua ở đỉnh gánh lỗ.

## Bảng tham số cấu hình

Tất cả nằm trong một file `rules.v0_1.json`, được engine đọc lúc tạo ván và lưu kèm nhật ký ván. Game designer đổi số ở đây, dev không sửa code. Cột "Dải test" là khoảng simulator sẽ quét trong giai đoạn cân bằng.

| Tham số | Mặc định | Dải test | Luật |
| --- | --- | --- | --- |
| `players_min` / `players_max` | 3 / 6 | — | R-01 |
| `starting_cash` | 1.500 | 1.200–2.000 | R-01 |
| `seat_bonus` | 0 (không dùng trong luật) | chỉ mô phỏng | R-01 |
| `pass_go_bonus` | 200 | 150–250 | R-03 |
| `auction_min_bid_ratio` | 0,1 | 0–0,3 | R-05 |
| `bid_timeout_sec` | 30 (chỉ online) | 20–60 | R-05 |
| `auction_on_decline` | true | true / false (false = mốc luật cũ) | R-05 |
| `buyout_base` | 2 | 1,5–3 | R-07 |
| `buyout_step` | 0,5 | 0–1 (0 = luật cũ, luôn ×2) | R-07 |
| `hotel_blocks_buyout` | true | true / false | R-07 |
| `buyout_houses_scaled` | true (v0.2) · false (v0.1) | true / false | R-07 |
| `house_sell_ratio` | 0,5 | — | R-10 |
| `jail_fine` | 50 | — | R-11 |
| `mortgage_ratio` (giá sàn bán tháo) | 0,5 | 0,3–0,6 | R-12 |
| `max_rounds` | 60 (giao diện thử: 40) | 40–80 | R-14 |
| `build_mode` | `on_landing` (v0.2) · `monopoly` (v0.1) | — | R-10 |
| `land_tax_go_passes` | 0 = tắt (bản 4) | 0, 2, 3, 5, 8 | R-15 |
| `asset_tax_rate` | 0,1 (v0.2) · 0 = số cố định (v0.1) | 0,05–0,2 | R-11 |
| `income_tax_rate` | 0,5 (v0.3) · 0,2 (v0.2) · 0 = số cố định (v0.1) | 0,1–0,5 | R-11 |
| `income_tax_base` | `income` (tiền nhận từ lần qua Xuất phát) · `cash` (tiền mặt) | — | R-11 |
| `monopoly_rent_all` | true (v0.3) · false | true / false | R-06 |
| `land_tax_rate` | (chỉ dùng khi bật R-15) | 0,05–0,2 | R-15 |
| `board_file` / `cards_file` | `board.json` / `cards.json` | — | R-02, R-11 |

Mỗi bộ tham số có một `rules_version` (ví dụ `0.1.0`). Nhật ký ván và kết quả mô phỏng luôn ghi `rules_version` để so sánh được giữa các lần chỉnh.

## Chỉ số cân bằng và cổng nghiệm thu

Luật v0.1 chỉ được coi là cân bằng khi simulator đạt cả 6 chỉ số dưới đây, đo trên ít nhất 20.000 ván mỗi cấu hình. Mốc so sánh là luật Cờ tỷ phú hiện tại (mua lại ×2) trong lần mô phỏng trước.

> Lưu ý (bản 2): simulator cũ (`sim.py`) không còn, nên cột "Mốc hiện tại" là số cũ để tham khảo. Mốc mới được chạy lại trên engine TS với cấu hình `rules.baseline.json` (mua lại cố định ×2, không đấu giá khi từ chối) — xem `docs/balance/`. Tóm tắt ghi "gấp 2,3 lần" còn bảng ghi 1,48: hai con số cũ này không khớp nhau, từ nay chỉ dùng số chạy lại. Mốc chạy lại ra 1,48 (khớp số cũ). Kết quả Cổng 1 của v0.1.0: [`docs/balance/2026-11-28-gate1-v0.1.0.md`](../balance/2026-11-28-gate1-v0.1.0.md), **không qua**.

| # | Chỉ số | Cách đo | Mốc hiện tại (×2, 6 người) | Mục tiêu v0.1 |
| --- | --- | --- | --- | --- |
| 1 | Lệch thứ tự đi | Tỷ lệ thắng người đi đầu ÷ người đi cuối, bot giống nhau | 1,48 (4 người: 1,26) | ≤ 1,25 (4 người: ≤ 1,15) |
| 2 | May mắn đầu ván | Tỷ lệ thắng của người nhiều đất nhất sau vòng 10 | 28,1% (công bằng 16,7%) | ≤ 24% |
| 3 | Bộ màu đầu tiên | Tỷ lệ thắng của người đủ bộ màu đầu tiên | 56,0% | ≤ 40% |
| 4 | Vòng mua đi mua lại | Số lần đất bị giành ngược về chủ cũ mỗi ván, có bot trả đũa | 8,3 | ≤ 1,5 |
| 5 | Lật ngược (bản 3) | Tỷ lệ ván mà người dẫn tài sản ròng sau vòng 20 **không** thắng. Độ dài ván và % phá sản chỉ báo cáo | — | ≥ 30% (tạm, chờ PO duyệt) |
| 6 | Khoảng cách kỹ năng | Tỷ lệ thắng của chiến thuật tốt nhất trong phép quét trừ bot cơ bản, bàn 4 người | +0,9 điểm % (không có ý nghĩa thống kê) | ≥ +5 điểm % |

Chỉ số 6 là chỉ số quan trọng nhất với mục tiêu "chiến thuật": nếu chơi giỏi không thắng nhiều hơn, luật mới chưa đạt. Gini của tài sản ròng theo từng vòng được đo và báo cáo, chưa đặt ngưỡng ở v0.1.

**Cổng nghiệm thu:**

- **Cổng 1, cuối Giai đoạn 0 (luật):** simulator đạt chỉ số 1–5 với bot heuristic. Chưa đạt thì chỉnh tham số trong dải test, không thêm luật mới.
- **Cổng 2, cuối MVP:** `sim-cli` (engine TS) chạy lại báo cáo Cổng 1 trên engine đầy đủ, chỉ số lệch không quá ±1,5 điểm % so với báo cáo Cổng 1 (nếu lệch, phải giải thích bằng thay đổi luật đã ghi nhận). Playtest với người thật ít nhất 10 ván: thời gian trung bình ≤ 90 phút, ≥ 70% người chơi đánh giá quyết định đấu giá là "phải suy nghĩ" (4–5 trên thang 5).
- **Cổng 3, trước khi mở rộng tính năng:** chỉ số 6 đạt trên simulator, hoặc trong playtest người chơi quen thắng người mới rõ rệt (≥ 2 lần tỷ lệ công bằng sau 10 ván).

## Kiến trúc kỹ thuật

Toàn bộ luật nằm trong một engine TypeScript thuần, chạy giống hệt ở trình duyệt, server và công cụ mô phỏng. Giao diện chỉ hiển thị trạng thái và gửi action, không chứa luật.

&#91;embedded content: kiến trúc · 4 nơi dùng chung 1 engine\]

Ở MVP, web app gọi thẳng engine trong trình duyệt; từ Giai đoạn 2, web gửi action qua server và server chạy engine. Bot, simulator và ván thật đều ghi cùng một định dạng nhật ký, nên 6 chỉ số cân bằng tính được cho cả hai.

### Công nghệ và cấu trúc repo

| Thành phần | Công nghệ | Giai đoạn |
| --- | --- | --- |
| `packages/engine` | TypeScript, không phụ thuộc thư viện ngoài | MVP |
| `packages/bots` | TypeScript, dùng chung giao diện với người chơi | MVP |
| `packages/sim-cli` | Node, chạy hàng nghìn ván headless, xuất chỉ số | MVP |
| `apps/web` | React + Vite + Zustand, bàn cờ vẽ bằng SVG/CSS | MVP |
| `apps/server` | Node + WebSocket (Colyseus hoặc Socket.IO), server nắm quyền quyết định | Giai đoạn 2 |
| Cơ sở dữ liệu | PostgreSQL: tài khoản, lịch sử ván, nhật ký | Giai đoạn 2 |
| Monorepo | pnpm workspaces + Turborepo; CI trên GitHub Actions | Sprint 0 |
| Test | Vitest, fast-check (kiểm thử thuộc tính), Playwright (E2E) | Từ Sprint 1 |

### Engine

- **Hàm lõi:** `step(state, action) → { state, events }`. Hàm thuần, không đọc đồng hồ, không gọi mạng.
- **Ngẫu nhiên có hạt giống:** xúc xắc, xáo thẻ, bốc thăm thứ tự đều lấy từ một RNG có seed (ví dụ xoshiro128\*\*), trạng thái RNG nằm trong `GameState`.
- **Phát lại được:** cấu hình + seed + danh sách action theo thứ tự luôn cho ra đúng ván đó. Đây là cách lưu ván, tái hiện bug và xem lại ván.
- **Kiểm tra hợp lệ:** `legalActions(state, playerId)` trả về các action được phép. `step` từ chối action không hợp lệ bằng lỗi có mã, không đổi trạng thái.
- **Ẩn thông tin:** `viewFor(state, playerId)` xóa giá đấu giá của người khác cho đến lúc lật. Đây là thông tin ẩn duy nhất ở v0.1. Client và bot chỉ bao giờ nhận `viewFor`, không nhận `state` gốc.

### Mô hình dữ liệu

| Đối tượng | Trường chính |
| --- | --- |
| `GameState` | `rulesVersion`, `config`, `rngState`, `round`, `activeSeat`, `phase`, `players[]`, `tiles[]`, `decks`, `pending` (quyết định/đấu giá đang chờ), `winner` |
| `Player` | `id`, `seat`, `name`, `isBot`, `cash`, `position`, `inJail`, `jailTurns`, `jailCards`, `alive` |
| `TileState` | `tileId`, `ownerId` (null = ngân hàng), `houses` (0–4, 5 = khách sạn), `buyoutCount` (k), `prevOwnerId` (chủ trước, để hiển thị "bị giành từ" và đo chỉ số 4) |
| `Auction` | `kind` (`unowned` / `distress`), `tileId`, `eligible[]`, `floor`, `bids{playerId: amount}`, `round` (0 hoặc 1 khi đấu lại do hòa), `deadline` |
| `Debt` | `debtorId`, `creditorId` (null = ngân hàng), `amount`, `reason` |
| `GameEvent` | `type`, `round`, `seat`, `payload` (ví dụ `RENT_PAID`, `BUYOUT`, `AUCTION_REVEALED`, `BANKRUPT`, `ROUND_ENDED`) |

### Pha và action

| Pha (`phase`) | Ai được hành động | Action hợp lệ |
| --- | --- | --- |
| `AWAIT_ROLL` | Người đang đi | `ROLL`, `PAY_JAIL`, `USE_JAIL_CARD` |
| `AWAIT_BUY_DECISION` | Người đang đi | `BUY`, `DECLINE` |
| `AUCTION_BIDDING` | Mọi người trong `eligible` chưa nộp | `SUBMIT_BID { amount }` |
| `AWAIT_BUYOUT_DECISION` | Người đang đi | `BUYOUT`, `SKIP_BUYOUT` |
| `DEBT_RESOLUTION` | Người nợ | `SELL_HOUSE { tileId }`, `CHOOSE_DISTRESS_TILE { tileId }` |
| `BUILD_PHASE` | Người đang đi | `BUILD { tileId }`, `SELL_HOUSE { tileId }`, `END_TURN` |
| `GAME_OVER` | Không ai | — |

Các bước tự động (trả thuê, rút thẻ, lật giá, kết thúc vòng) do engine tự chạy và phát event, không cần action.

### Giao thức đấu giá úp

- **Chơi chung một máy (MVP):** màn hình chuyển tay. Mỗi người lần lượt thấy màn hình "Đưa máy cho \[tên\]", bấm xác nhận, nhập giá, màn hình tự che lại. Không ai thấy giá người khác cho đến khi lật.
- **Online (Giai đoạn 2):** server giữ giá. Client chỉ nhận "đã nộp / chưa nộp" của người khác. Hết `bid_timeout_sec` thì server tự nộp 0 thay người chưa nộp, rồi lật.
- Giá đã nộp không sửa được. Khi lật, tất cả giá được công bố và ghi event `AUCTION_REVEALED`.

### Kiểm thử

- **Theo mã luật:** mỗi luật R-xx có file test riêng (`R-07.buyout.test.ts`), bao gồm các ví dụ số trong tài liệu này.
- **Bất biến (fast-check, chạy trên ván ngẫu nhiên):** tổng tiền người chơi chỉ đổi qua giao dịch với ngân hàng (bảo toàn tiền); không ai có tiền âm sau khi một action xử lý xong; quy tắc xây đều luôn đúng; `buyoutCount` về 0 khi ô về ngân hàng; mọi ván đều kết thúc trước `max_rounds` + 1.
- **Phát lại:** 50 ván mẫu (seed + action) lưu làm "golden file"; mọi thay đổi engine phải cho ra đúng trạng thái cuối, trừ khi `rules_version` đổi.
- **Đối chiếu simulator:** `sim-cli` tính 6 chỉ số cân bằng từ nhật ký event; cùng một đoạn code tính chỉ số cho ván bot và ván người thật.

### Bot

Bot dùng giao diện `decide(view, legalActions) → action`, giống hệt người chơi. Ba mức: `random` (chọn ngẫu nhiên trong action hợp lệ, dùng cho test), `basic` (heuristic có tham số, mô tả trong `packages/bots`), `bidder` (định giá ô theo nhóm màu và hạ giá ghi xuống dưới giá trị thật khi đấu giá).

## Lộ trình theo giai đoạn

5 giai đoạn, khoảng 22 tuần đến hết Giai đoạn 3: luật được kiểm trước, rồi chơi được, rồi chơi online, rồi mới đẹp. Mỗi giai đoạn chỉ kết thúc khi qua cổng của nó. Giao diện ở Giai đoạn 1–2 là bản khối xám (grey-box): đủ rõ để chơi và test, không đầu tư hình ảnh.

&#91;embedded content: lộ trình · 5 giai đoạn, 3 cổng\]

Không qua cổng thì không sang giai đoạn sau; các giai đoạn không vẽ theo tỷ lệ thời gian.

**Giai đoạn 0 — Khởi động và kiểm luật (Sprint 0, 2 tuần).** Dựng repo, CI, quy ước code. Viết engine + simulator TS tối thiểu đủ luật v0.1, chạy quét tham số, chơi thử 3 ván bằng bàn giấy. Kết thúc: qua Cổng 1.

**Giai đoạn 1 — MVP chơi được (Sprint 1–4, 8 tuần).** Engine đủ R-01 đến R-14, giao diện web khối xám chơi chung một máy cho 3–6 người, bot `basic`, `sim-cli`, nhật ký ván, xem lại ván, bảng kết quả đơn giản. Kết thúc: qua Cổng 2.

**Giai đoạn 2 — Tính năng cốt lõi (Sprint 5–7, 6 tuần).** Phòng chơi online 3–6 người qua mã mời, server nắm quyền quyết định, kết nối lại khi rớt mạng, đồng hồ đấu giá, bot `bidder` thay người thoát, báo cáo kinh tế cuối ván (Gini, dòng tiền, bong bóng), hướng dẫn chơi lần đầu. Kết thúc: qua Cổng 3, và 10 ván online 6 người không lỗi nghiêm trọng.

**Giai đoạn 3 — Giao diện và trải nghiệm (Sprint 8–10, 6 tuần).** Nhận diện hình ảnh, hình minh họa bàn cờ, hiệu ứng động, âm thanh, giao diện điện thoại, khả năng tiếp cận. Kết thúc: 5 người chơi mới xong ván đầu mà mỗi người hỏi luật không quá 3 lần.

**Giai đoạn 4 — Mở rộng (từ Sprint 11, lặp lại).** Mỗi tính năng mới đi qua đúng một vòng: đề xuất → mô phỏng → playtest → làm → đánh bóng giao diện. Ứng viên xem trong backlog (nhóm Could). Hai nhịp xen kẽ: một sprint tính năng, một sprint giao diện, theo thứ tự bạn đặt ra.

## Product backlog

Backlog gồm 9 epic, sắp theo giai đoạn. Giả định là một đội 4–5 dev, ưu tiên xếp theo MoSCoW: Must là bắt buộc để qua cổng của giai đoạn, Should làm nếu còn sức, Could để sau. Product Owner cập nhật cột Ưu tiên trực tiếp trong bảng; khi có công cụ quản lý task (Jira, Linear, GitHub Projects) thì mỗi dòng thành một ticket cùng ID.

**Epic:** E1 Engine luật · E2 Giao diện chơi chung một máy · E3 Bot và mô phỏng · E4 Nhật ký và xem lại ván · E5 Chơi online · E6 Lớp giáo dục · E7 Giao diện hoàn thiện · E8 Hạ tầng và chất lượng · E9 Mở rộng.

| ID | User story | Tiêu chí nghiệm thu | Ưu tiên | GĐ |
| --- | --- | --- | --- | --- |
| E8-1 | Là dev, tôi có monorepo với CI chạy lint, typecheck và test cho mọi PR | PR có CI đỏ không merge được; CI chạy dưới 10 phút | Must | 0 |
| E3-1 | Là game designer, tôi chạy simulator (`pnpm sim`) với luật v0.1 và nhận 6 chỉ số cân bằng | Đọc tham số từ `rules.v0_1.json`; 20.000 ván mỗi cấu hình; xuất JSON và bảng tóm tắt | Must | 0 |
| E3-2 | Là game designer, tôi quét tham số trong dải test | Xuất 5 bộ tham số đạt nhiều chỉ số nhất, kèm số liệu từng chỉ số | Must | 0 |
| E1-1 | Khởi tạo ván và trình tự lượt (R-01, R-03) | Cùng seed thì cùng thứ tự đi và cùng xúc xắc; đôi được gieo lại; 3 đôi vào tù | Must | 1 |
| E1-2 | Mua đất và đấu giá úp (R-04, R-05) | Giá dưới mức tối thiểu bị từ chối; hòa xử lý đủ 2 bước; `viewFor` không lộ giá người khác trước khi lật | Must | 1 |
| E1-3 | Tiền thuê (R-06) | ×2 khi đủ bộ và chưa xây; bến xe và công ty đúng bảng; tiền thuê không đổi khi k > 0 | Must | 1 |
| E1-4 | Mua lại bắt buộc (R-07) | Bảng ví dụ 400 / 600 / 800 / 1.000 đúng; bến xe, công ty mua lại được; ô có khách sạn không có action `BUYOUT`; thiếu tiền mặt thì không có action | Must | 1 |
| E1-5 | ~~Thuế chuyển nhượng và quỹ chung (R-08, R-09)~~ | Đã bỏ ở bản 2 | — | — |
| E1-6 | Độc quyền và xây nhà (R-10) | Xây và bán đều; mất bộ thì không xây thêm nhưng nhà cũ vẫn thu thuê | Must | 1 |
| E1-7 | Ô đặc biệt, bộ thẻ và nhà tù (R-11) | 32 thẻ trong `cards.json` đều có test; ra tù đúng 3 cách | Must | 1 |
| E1-8 | Vỡ nợ, bán tháo, phá sản (R-12, R-13) | Người nợ không ra giá được; không ai đạt sàn thì ngân hàng mua và k về 0; ví dụ bong bóng cho đúng từng con số | Must | 1 |
| E1-9 | Kết thúc ván (R-14) | Tài sản ròng tính theo giá gốc; hòa xét tiền mặt | Must | 1 |
| E1-10 | Bất biến và ván mẫu (golden files) | 5 bất biến ở phần Kiểm thử qua 10.000 ván ngẫu nhiên; 50 ván mẫu phát lại đúng | Must | 1 |
| E2-1 | Là người chơi, tôi tạo ván chơi chung một máy cho 3–6 người và chọn ghế nào là bot | Tạo ván dưới 30 giây; đổi tên, chọn màu quân | Must | 1 |
| E2-2 | Là người chơi, tôi thấy bàn cờ với chủ đất, số nhà, số lần mua lại và giá mua lại kế tiếp của từng ô | Bấm ô mở thẻ chi tiết: giá gốc, bảng thuê, giá mua lại kế tiếp, giá sàn | Must | 1 |
| E2-3 | Là người chơi, tôi ra giá úp qua màn hình chuyển tay | Test E2E xác nhận không màn hình nào hiện giá người khác trước khi lật | Must | 1 |
| E2-4 | Là người chơi, tôi chỉ thấy các nút hợp lệ, và biết vì sao nút bị khóa | Nút khóa có dòng lý do (ví dụ "Thiếu 120 để mua lại") | Must | 1 |
| E2-5 | Là người chơi, tôi xem tiền mặt của mọi người và giao dịch gần nhất | Luôn hiển thị, cập nhật ngay sau mỗi event | Must | 1 |
| E2-6 | Là người vỡ nợ, tôi bán nhà và chọn ô đem bán tháo, luôn thấy còn thiếu bao nhiêu | Số còn thiếu cập nhật sau mỗi bước; không thoát được màn hình khi còn nợ | Must | 1 |
| E3-3 | Bot `basic` bằng TypeScript | 1.000 ván toàn bot không lỗi, không treo; mỗi quyết định dưới 50 ms | Must | 1 |
| E3-4 | `sim-cli` tính 6 chỉ số từ nhật ký ván | Khớp báo cáo Cổng 1 trong ±1,5 điểm % (Cổng 2) | Must | 1 |
| E4-1 | Là người chơi, tôi lưu ván và xem lại từng bước | Xem lại từ seed + danh sách action; tua tới, tua lui từng event | Must | 1 |
| E4-2 | Là người chơi, tôi thấy bảng kết quả cuối ván | Thứ hạng, tài sản ròng, số vòng, thời gian chơi | Should | 1 |
| E5-1 | Là chủ phòng, tôi tạo phòng online và mời bạn bằng mã | 3–6 người; chủ phòng chọn tham số trong dải cho phép | Must | 2 |
| E5-2 | Server nắm quyền quyết định, client chỉ nhận `viewFor` | Thử gửi action giả mạo từ client bị từ chối; không gói tin nào chứa giá người khác trước khi lật | Must | 2 |
| E5-3 | Là người chơi rớt mạng, tôi vào lại đúng ván | Vào lại trong 120 giây; quá hạn thì bot chơi thay, người về thì lấy lại ghế | Must | 2 |
| E5-4 | Đồng hồ đấu giá online | Hết `bid_timeout_sec` tự nộp 0; đồng hồ hiện cho mọi người | Must | 2 |
| E3-5 | Bot `bidder` | Thắng bot `basic` ở bàn 4 người với cách biệt có ý nghĩa thống kê | Should | 2 |
| E6-1 | Là người chơi, tôi xem báo cáo kinh tế cuối ván | Gini theo vòng; ô có giá mua lại cao nhất so với giá gốc; lãi/lỗ từ mua lại theo người; danh sách lần bán tháo | Should | 2 |
| E6-2 | Là người mới, tôi học luật qua hướng dẫn tương tác | Không quá 3 phút; có đấu giá úp, mua lại, bán tháo; bỏ qua được | Should | 2 |
| E6-3 | Là người chơi, tôi thấy thẻ giải thích khái niệm (địa tô, bong bóng, phân phối lại) khi sự kiện đó lần đầu xảy ra | Mỗi thẻ tối đa 2 câu; tắt được trong cài đặt | Could | 2 |
| E8-2 | Theo dõi lỗi và ghi số liệu ván thật | Mọi lỗi client/server có bản ghi kèm seed; nhật ký ván thật đưa vào cùng pipeline chỉ số | Should | 2 |
| E7-1 | Nhận diện hình ảnh và design system | Bảng màu, font, component; sáng/tối | Must | 3 |
| E7-2 | Hình minh họa bàn cờ, quân cờ, thẻ | Đủ 40 ô và 32 thẻ; tên ô chốt nội dung | Must | 3 |
| E7-3 | Hiệu ứng động: xúc xắc, di chuyển, lật giá | Tổng thời gian hiệu ứng mỗi lượt dưới 3 giây; tắt khi máy bật giảm chuyển động | Should | 3 |
| E7-4 | Âm thanh | Bật/tắt riêng nhạc và hiệu ứng | Could | 3 |
| E7-5 | Giao diện điện thoại | Chơi trọn ván trên màn hình rộng 375 px | Must | 3 |
| E7-6 | Khả năng tiếp cận | Tương phản WCAG AA; chơi được bằng bàn phím; chủ đất phân biệt được không chỉ bằng màu | Should | 3 |
| E9-7 | Ô thuế chia lại: trích `tax_square_share_ratio` % tiền nộp ở ô thuế (200 / 100), chia đều cho những người chơi còn lại | Qua đề xuất, mô phỏng và playtest; so 6 chỉ số với bản không chia | Could | 4 |
| E9-8 | Mở rộng thẻ Cơ hội / Khí vận: nhiều loại phần thưởng và sự kiện hơn, tạo tò mò, chờ đợi (ví dụ thẻ giữ lại dùng sau, sự kiện thị trường ảnh hưởng cả bàn) | Mỗi bộ thẻ mới kiểm nhanh bằng simulator (không làm tệ 6 chỉ số) rồi playtest | Should | 1–2 |
| E9-9 | Cơ chế khi mua đất (ví dụ ưu đãi, rủi ro, lựa chọn khi mua) để cân bằng gom đất sớm | Như E9-8 | Should | 1–2 |
| E9-x | Mở rộng: trao đổi đất có thuế, chế độ tiền ẩn, chế độ Harberger, thẻ sự kiện khủng hoảng, tài khoản và lịch sử, chế độ lớp học cho giáo viên | Mỗi mục phải qua đề xuất, mô phỏng và playtest trước khi vào sprint | Could | 4 |

## Mô hình Agile

Đội chạy Scrum với sprint 2 tuần, quản lý việc trên board Kanban. Mỗi sprint phải kết thúc bằng một bản chơi được trên staging và một buổi chơi thử. Thay đổi luật đi theo quy trình riêng, không sửa tuỳ ý trong code.

### Vai trò

| Vai trò | Người | Chịu trách nhiệm |
| --- | --- | --- |
| Product Owner | Khôi | Ưu tiên backlog, chốt phạm vi sprint, nghiệm thu story |
| Game designer | Khôi (hoặc một người được giao) | Luật, tham số, simulator, kế hoạch chơi thử, tài liệu này |
| Tech lead | 1 người | Kiến trúc, review code, sở hữu `packages/engine`, kiêm Scrum Master |
| Frontend dev | 2 người | `apps/web`, E2E test |
| Backend dev | 1 người (từ Giai đoạn 2; Giai đoạn 1 hỗ trợ engine và bot) | `apps/server`, cơ sở dữ liệu, hạ tầng |
| QA | Bán thời gian ở Giai đoạn 1, toàn thời gian từ Giai đoạn 2 | Kịch bản test theo mã luật, tổ chức chơi thử, phân loại bug |
| UI/UX designer | Wireframe từ Sprint 3, toàn thời gian ở Giai đoạn 3 | Luồng màn hình, design system, hình ảnh |

### Nghi thức

| Buổi | Khi nào | Thời lượng | Đầu ra |
| --- | --- | --- | --- |
| Sprint planning | Ngày đầu sprint | 2 giờ | Mục tiêu sprint một câu, danh sách story cam kết |
| Daily standup | Mỗi ngày làm việc | 15 phút (có thể viết trên chat) | Hôm qua, hôm nay, đang kẹt gì |
| Backlog refinement | Giữa sprint | 1 giờ | Story sprint sau đạt Definition of Ready |
| Chơi thử (playtest) | Cuối mỗi sprint, từ Sprint 1 | 1–2 giờ, ít nhất 4 người | Phiếu đánh giá + nhật ký ván đưa vào pipeline chỉ số |
| Sprint review | Ngày cuối sprint | 1 giờ | Demo trên staging, PO nghiệm thu |
| Retrospective | Sau review | 45 phút | Tối đa 3 việc cải tiến cho sprint sau |
| Balance review | Khi có đề xuất đổi luật | 30–60 phút | Chấp nhận hoặc từ chối, kèm số liệu mô phỏng |

### Board và ước lượng

- Cột: Backlog → Ready → Đang làm → Review → QA → Xong. Mỗi dev tối đa 2 việc ở cột Đang làm.
- Ước lượng bằng story point (1, 2, 3, 5, 8, 13). Story 13 điểm phải tách nhỏ trước khi vào sprint.
- Velocity đo sau Sprint 1–2; từ Sprint 3 chỉ cam kết 80% velocity trung bình, 20% còn lại cho bug và việc phát sinh từ chơi thử.

### Definition of Ready

- [ ] Có ID, user story và tiêu chí nghiệm thu kiểm tra được
- [ ] Ghi rõ mã luật liên quan (R-xx) nếu đụng tới luật
- [ ] Có wireframe nếu đụng tới giao diện
- [ ] Đã ước lượng, không quá 8 điểm
- [ ] Phụ thuộc đã xong hoặc nằm trong cùng sprint

### Definition of Done

- [ ] Merge vào `main` qua PR, ít nhất 1 người duyệt (thay đổi engine: tech lead duyệt)
- [ ] Mỗi tiêu chí nghiệm thu có test; engine giữ độ phủ dòng ≥ 90%
- [ ] Bất biến và ván mẫu (golden files) đều qua
- [ ] Chạy được trên staging, không lỗi console
- [ ] PO đã nghiệm thu
- [ ] Tài liệu này được cập nhật nếu hành vi luật thay đổi

### Quy trình code

- Trunk-based: nhánh ngắn đặt theo ID (`feat/E1-4-buyout`), commit theo Conventional Commits, mỗi PR dưới khoảng 400 dòng thay đổi.
- Tính năng chưa xong để sau feature flag, không giữ nhánh dài.
- Môi trường: bản xem trước cho mỗi PR, staging (tự deploy khi merge), production (deploy theo release cuối giai đoạn).

### Thay đổi luật

1. Ai cũng được đề xuất bằng một comment hoặc ticket loại "Rule change": luật nào, đổi gì, vì sao.
2. Game designer chạy simulator với thay đổi đó và đưa 6 chỉ số trước/sau vào ticket.
3. Balance review chấp nhận hoặc từ chối.
4. Chấp nhận thì tăng `rules_version`, cập nhật tài liệu này, test và ván mẫu trong cùng một PR.

### Phân loại bug

| Mức | Ví dụ | Xử lý |
| --- | --- | --- |
| S1 | Sai tiền, ván treo, lộ giá đấu giá úp, mất ván | Sửa ngay trong sprint, chặn release |
| S2 | Sai hiển thị, nút không hoạt động nhưng còn cách chơi tiếp | Sprint kế tiếp |
| S3 | Lỗi thẩm mỹ, chữ sai | Vào backlog |

## Kế hoạch sprint chi tiết

11 sprint đầu tiên, mỗi sprint 2 tuần, giả định đội 4–5 dev như phần Vai trò. Sau Sprint 2 có velocity thật thì PO xếp lại từ Sprint 3, nhưng thứ tự giữa các giai đoạn và các cổng giữ nguyên.

| Sprint | Tuần | Mục tiêu | Story | Demo cuối sprint |
| --- | --- | --- | --- | --- |
| S0 | 1–2 | Khởi động, kiểm luật v0.1 | E8-1, E3-1, E3-2 | Báo cáo 6 chỉ số; 3 ván chơi thử bằng bàn giấy. **Cổng 1** |
| S0+ | (đã làm sớm) | Luật v0.2 + **giao diện thử khối xám** để Game designer chơi thử thay cho bàn giấy | Bản thô của E2-1, E2-2, E2-3, E2-5, E2-6 | `pnpm dev` → chơi trên trình duyệt với bot. S3–S4 hoàn thiện thành MVP (wireframe, E2E test, xem lại ván) |
| S1 | 3–4 | Engine lõi: lượt, mua đất, đấu giá úp, tiền thuê | E1-1, E1-2, E1-3, khung E1-10 | Ván chạy trên console với bot `random` |
| S2 | 5–6 | Engine kinh tế: mua lại, xây nhà, ô đặc biệt | E1-4, E1-6, E1-7, E3-3 | 1.000 ván bot `basic` chạy headless không lỗi |
| S3 | 7–8 | Vỡ nợ và giao diện chơi được | E1-8, E1-9, E2-1, E2-2, E2-4, E2-5 | Chơi trọn một ván trên web với bot |
| S4 | 9–10 | Hoàn thiện MVP | E2-3, E2-6, E3-4, E4-1, E4-2, E1-10 hoàn chỉnh | 10 ván chơi thử với người thật. **Cổng 2** |
| S5 | 11–12 | Nền tảng online | E5-1, E5-2 | 3 máy cùng chơi một ván |
| S6 | 13–14 | Online ổn định | E5-3, E5-4, E3-5, E8-2 | Ván 6 người online, rớt mạng rồi vào lại |
| S7 | 15–16 | Lớp giáo dục và cân bằng | E6-1, E6-2, E6-3, chỉnh tham số theo số liệu ván thật | Báo cáo kinh tế cuối ván. **Cổng 3** |
| S8 | 17–18 | Nhận diện và design system | E7-1, bắt đầu E7-2 | Bàn cờ với giao diện mới |
| S9 | 19–20 | Hình ảnh và điện thoại | E7-2, E7-5, bắt đầu E7-3 | Chơi trọn ván trên điện thoại |
| S10 | 21–22 | Đánh bóng và beta | E7-3, E7-4, E7-6 | Test khả dụng với 5 người mới; phát hành beta 1.0 |
| S11+ | 23 trở đi | Mở rộng, xen kẽ tính năng và giao diện | Nhóm E9 theo thứ tự PO chọn | Theo từng tính năng |

Mỗi sprint từ S1 đều có buổi chơi thử. Nếu một cổng không qua, sprint kế tiếp dành cho việc sửa để qua cổng đó, lịch các sprint sau lùi lại.

## Rủi ro và câu hỏi mở

Rủi ro lớn nhất là luật v0.1 không qua Cổng 1. Vì vậy Sprint 0 kiểm luật trước khi viết dòng code giao diện nào.

| Rủi ro | Dấu hiệu | Cách giảm |
| --- | --- | --- |
| Luật v0.1 không đạt chỉ số cân bằng | Simulator trượt chỉ số 1–5 | Chỉnh tham số trong dải test trước; chỉ đổi luật qua quy trình Thay đổi luật |
| Bỏ thuế chuyển nhượng và quỹ chung làm mất cơ chế đuổi kịp duy nhất cho người đi sau | Chỉ số 1 không về được ≤ 1,25 dù đã quét tham số | Báo cáo Cổng 1 so sánh có/không; nếu trượt, mở Rule change (ví dụ E9-7) |
| Giá mua lại 2× lần đầu quá rẻ, vòng mua đi mua lại quay lại | Chỉ số 4 > 1,5 | Quét `buyout_base` 1,5–3 và `buyout_step` 0–1 ở Sprint 0 |
| Cả bàn hùa nhau trong đấu giá bán tháo, hoặc chọn ai thắng (kingmaking) ở bàn 6 người | Phiếu chơi thử ghi nhận; cùng một người bị bán tháo liên tục | Giá sàn đã chặn việc bóp chết; theo dõi qua playtest trước khi thêm luật |
| Đấu giá úp chuyền máy làm ván chậm | Mỗi lần đấu giá quá 60 giây ở bàn 6 người | Đo trong playtest S4; online dùng đồng hồ; cân nhắc `auction_min_bid_ratio` cao hơn để ít phiên đấu giá vô nghĩa |
| Bot không đo được giá trị của việc đoán ý đối thủ | Chỉ số 6 trên simulator thấp nhưng người chơi thấy có chiến thuật | Cổng 3 có nhánh đo bằng playtest; ghi nhật ký ván thật để phân tích |
| Phạm vi phình ra | Story ngoài v0.1 xuất hiện trong sprint | Mọi ý tưởng mới vào E9, chỉ PO đưa lên |
| Lộ giá đấu giá úp | Bug S1 | E2E test ở E2-3 và E5-2 chạy trong CI |
| Tên và hình ảnh trùng thương hiệu có sẵn | Dùng chữ "Monopoly", "Cờ tỷ phú" hay hình ảnh giống bản gốc trên sản phẩm | Dùng tên riêng, hình ảnh tự vẽ; hỏi ý kiến người có chuyên môn trước khi phát hành công khai |

### Câu hỏi mở cần chốt

- [x] **Công thức giá mua lại:** giá gốc × 2 × (1 + 0,5 × k). Chốt 2026-11-28.
- [x] Nhà trên ô bị mua lại tính ×1 giá xây. Chốt 2026-11-28.
- [x] Thuế chuyển nhượng và quỹ chung: bỏ. Chốt 2026-11-28.
- [x] Bến xe và công ty bị mua lại bắt buộc được. Chốt 2026-11-28.
- [ ] Nền tảng: làm web trước có đúng không, hay cần app di động ngay?
- [ ] Tên game và bối cảnh bàn cờ: tỉnh thành Việt Nam hay thành phố thế giới?
- [ ] Có đưa điều kiện thắng nhanh kiểu Cờ tỷ phú (ví dụ sở hữu 3 bộ màu) vào v0.2 không?
- [ ] Quy mô đội thật là bao nhiêu người, làm toàn thời gian hay bán thời gian? Kế hoạch sprint giả định 4–5 dev.
