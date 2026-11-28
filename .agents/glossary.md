# Thuật ngữ — tiếng Việt ↔ tên trong code

Code, tên biến, event dùng tiếng Anh; UI và tài liệu dùng tiếng Việt. Dùng đúng cột "Code" để mọi người tìm được nhau.

| Tiếng Việt | Code | Ghi chú |
| --- | --- | --- |
| Giá gốc | `basePrice` | Giá in trên ô |
| Ô đất / ô | `tile`, `tileId` | 40 ô, `board.json` |
| Nhóm màu | `colorGroup` | 8 nhóm |
| Độc quyền (đủ bộ) | `monopoly` | R-10 |
| Bến xe | `station` | |
| Công ty (điện, nước) | `utility` | |
| Tiền thuê | `rent` | Luôn theo giá gốc (R-06) |
| Mua lại bắt buộc | `buyout` | R-07 |
| Bộ đếm mua lại k | `buyoutCount` | Về 0 khi ô về ngân hàng |
| Giá mua lại | `buyoutPrice` | `giá gốc × buyout_base × (1 + buyout_step × k) + giá xây nhà` |
| Đấu giá úp | `sealedAuction` / `Auction` | `kind: "unowned" \| "distress"` |
| Ra giá | `bid`, `SUBMIT_BID` | |
| Lật giá | `AUCTION_REVEALED` | |
| Giá sàn | `floor` | Bán tháo = `mortgageRatio × basePrice` |
| Vỡ nợ | `debt`, `DEBT_RESOLUTION` | R-12 |
| Bán tháo | `distress sale` | Người nợ không được ra giá |
| Phá sản | `bankrupt`, `BANKRUPT` | R-13 |
| Vòng | `round` | Mọi người đi xong một lượt |
| Lượt | `turn` | |
| Ghế / thứ tự đi | `seat` | Bốc thăm, giữ cả ván |
| Xuất phát | `go`, `passGoBonus` | |
| Nhà / khách sạn | `houses` (0–4), 5 = hotel | Khách sạn chặn mua lại |
| Cơ hội / Khí vận | `chance` / `community` | `cards.json` |
| Tài sản ròng | `netWorth` | tiền + giá gốc đất + giá xây nhà |
| Chơi chung một máy / chuyển tay | `hotseat` / pass-and-play | MVP |
| Góc nhìn của người chơi | `PlayerView`, `viewFor` | Client & bot chỉ nhận cái này |
| Phiên bản luật | `rulesVersion` | semver |
| Ván mẫu | golden file | `packages/test-fixtures` |
| Cổng nghiệm thu | gate | 1, 2, 3 |
| Ngân hàng | `ownerId: null` / `creditorId: null` | |
