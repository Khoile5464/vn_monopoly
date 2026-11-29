# Sổ tay kiến thức: hệ thống, deploy và các lỗi đã gặp

Ghi lại những điều đáng nhớ trong quá trình làm dự án, để áp dụng cho sản phẩm sau (kể cả khi dùng AI để làm sản phẩm). Mỗi mục gồm: **chuyện gì xảy ra**, **vì sao**, **bài học**.

---

## 1. Bức tranh tổng thể: code đi từ máy bạn tới người chơi như thế nào

```
Máy bạn ──git push──► GitHub (repo) ──tự động──► GitHub Actions (CI) ──xanh──► Deploy ──► GitHub Pages (web công khai)
                                                   │
                                                   └─ đỏ: dừng, không deploy, báo lỗi
```

- **Repo (kho mã):** nơi lưu toàn bộ code và lịch sử thay đổi. Mỗi lần lưu một nhóm thay đổi là một **commit**. `git push` là gửi các commit từ máy lên GitHub.
- **CI (Continuous Integration, tích hợp liên tục):** mỗi lần có code mới, một máy chủ tự chạy kiểm tra: lint (kiểm lỗi cú pháp và quy ước), typecheck (kiểm kiểu dữ liệu), test, build. Mục đích là **bắt lỗi trước khi người chơi gặp**.
- **CD / Deploy (triển khai):** CI xanh thì tự đưa bản mới lên web. Dự án này dùng **GitHub Pages**: web tĩnh, miễn phí cho repo công khai.
- **Vì sao web tĩnh là đủ cho MVP:** toàn bộ luật (engine) chạy ngay trong trình duyệt người chơi. Chưa cần máy chủ, chưa cần cơ sở dữ liệu, nên không tốn tiền và không phải vận hành gì. Chỉ khi làm chơi online qua mạng mới cần máy chủ (`apps/server`).

## 2. Monorepo: một repo chứa nhiều phần

- Repo này chứa giao diện (`apps/web`), engine luật, bot, simulator (`packages/*`); sau này thêm máy chủ (`apps/server`).
- **Lợi ích:** engine dùng chung cho giao diện, máy chủ và simulator. Sửa luật một lần thì mọi nơi cùng đổi, test cùng chạy. Không có chuyện hai bản luật lệch nhau.
- **Khi nào nên tách repo:** khi có nhiều đội độc lập, mỗi đội tự phát hành. Một đội nhỏ thì monorepo gần như luôn tốt hơn.

## 3. Lỗi: "account is locked due to a billing issue"

- **Chuyện gì:** CI không chạy được, dù tài khoản là gói Free và thực trả $0.
- **Vì sao:** tài khoản có lưu thẻ ngân hàng. GitHub định kỳ **xin ngân hàng tạm giữ một khoản nhỏ** (payment authorization, khoảng $1) để kiểm tra thẻ còn dùng được không. Số dư không đủ nên ngân hàng từ chối, và GitHub khoá các tính năng tính theo lượng dùng, trong đó có Actions.
- **Bài học:**
  - "Authorization" (tạm giữ) **không phải** khoản phí. Tiền được nhả lại sau vài ngày.
  - Trang Billing có phần **Payment history** và dải cảnh báo ở đầu trang. Xem ở đó trước khi hoảng hoặc trả tiền.
  - Dịch vụ miễn phí mà có lưu thẻ vẫn có thể bị khoá vì thẻ. Không dùng dịch vụ trả phí thì có thể gỡ thẻ ra.
  - Actions và Pages **miễn phí cho repo công khai**. Repo riêng tư có 2.000 phút Actions miễn phí mỗi tháng, và GitHub Pages cho repo riêng tư cần gói trả phí.

## 4. Lỗi: "Playwright does not support chromium on ubuntu26.04"

- **Chuyện gì:** bước cài trình duyệt cho test giao diện (E2E) thất bại trên CI, dù trên máy cá nhân chạy tốt.
- **Vì sao:** workflow dùng `runs-on: ubuntu-latest`. Chữ "latest" nghĩa là GitHub **tự nâng** lên hệ điều hành mới nhất (Ubuntu 26.04), trong khi công cụ test (Playwright 1.56) chưa hỗ trợ bản đó.
- **Cách sửa:** ghim cứng phiên bản: `runs-on: ubuntu-24.04`.
- **Bài học: "latest" là một quả bom hẹn giờ.** Hôm nay chạy, mai hỏng mà code không đổi dòng nào. Trong CI và hạ tầng, **ghim phiên bản cụ thể** (hệ điều hành, Node, thư viện) và nâng cấp có chủ đích. Dự án đã làm vậy với Node (`.nvmrc`), thư viện (`pnpm-lock.yaml`), và giờ là máy chạy CI.

## 5. "Chạy trên máy tôi được" khác "chạy trên CI"

- Máy cá nhân là Windows, CI là Linux. Khác hệ điều hành thì khác đường dẫn, khác cách cài phần mềm.
- Ví dụ trong dự án: trên Windows, Git Bash tự đổi `/test-repo/` thành `C:/Program Files/Git/test-repo/`, khiến build sai đường dẫn. Trên Linux (CI) thì không bị.
- **Bài học:** CI là "máy sạch" để kiểm chứng. Lỗi chỉ xuất hiện trên một máy thường do **môi trường**, không phải do code. Đọc kỹ thông báo lỗi để biết nó thuộc loại nào.

## 6. Đọc thông báo lỗi trên CI

- Trang Actions hiện **Annotations** (tóm tắt) mà không cần đăng nhập. Nhật ký chi tiết (logs) phải đăng nhập mới xem được.
- Thời gian chạy cho manh mối:
  - **3 giây:** job không được khởi động (lỗi tài khoản hoặc quyền).
  - **11 giây:** lỗi ở bước cài đặt.
  - **Vài phút:** lỗi trong lúc test.
- **"No files were found… test-results"** nghĩa là test chưa hề chạy. Lỗi nằm ở bước trước đó.
- Đọc từ dòng **ERROR** gần cuối, bỏ qua các dòng cảnh báo (warning) phía trên.

## 7. Base path khi deploy dưới thư mục con

- GitHub Pages đặt web tại `https://<tài-khoản>.github.io/<tên-repo>/`, tức là trong một **thư mục con**, không phải gốc tên miền.
- Nếu build với đường dẫn gốc `/`, trình duyệt sẽ tìm file ở `github.io/assets/...` thay vì `github.io/vn_monopoly/assets/...`, và ra trang trắng.
- Cách xử lý: biến `BASE_PATH` khi build (`vite.config.ts`). Workflow deploy tự đặt biến này bằng tên repo.

## 8. Cache và đóng gói: dữ liệu cũ nằm lẫn trong bản build

- **Chuyện gì:** sửa file luật `rules.v0_3.json` rồi chạy mô phỏng, nhưng kết quả vẫn ra số của luật cũ.
- **Vì sao:** simulator được **đóng gói (bundle)** thành một file duy nhất, và dữ liệu luật nằm sẵn trong đó lúc build. Sửa file gốc mà không build lại thì bản đóng gói vẫn dùng dữ liệu cũ.
- **Bài học:** khi "sửa rồi mà không ăn", hỏi ngay: chương trình đang đọc **file gốc**, hay một **bản sao, bản đóng gói, bộ nhớ đệm** (cache)?

## 9. Chỉ số đẹp chưa chắc game hay: "đạt giả"

- Khi quét tham số, máy tìm ra bộ luật đạt 5/5 chỉ số cân bằng. Nhưng xem kỹ thì do thuế quá nặng, **không ai muốn giữ đất**. Game "công bằng" vì mất luôn chiến thuật.
- **Bài học cho làm sản phẩm với AI và tối ưu tự động:** máy tối ưu **đúng thứ mình đo**, không phải thứ mình muốn. Luôn có thêm **chỉ số sức khoẻ** (guardrail) và nhìn tận mắt vài kết quả, đừng chỉ tin con số tổng.
- Tương tự: bot đo kỹ năng chỉ phản ánh **cách bot chơi**. Cuối cùng vẫn cần người chơi thật. Đây là lý do của quyết định D-001.

## 10. Lưu ván bằng "hạt giống + danh sách nước đi"

- Ván được lưu dưới dạng: bộ luật + **seed** (hạt giống ngẫu nhiên) + danh sách nước đi. Phát lại là ra **đúng y** ván đó, vì xúc xắc dùng bộ sinh số ngẫu nhiên có seed.
- **Lợi ích:** file lưu rất nhỏ. Báo lỗi kèm dữ liệu này là đội kỹ thuật tái hiện được chính xác. Cũng dùng để làm tính năng xem lại ván.
- **Bài học:** thiết kế để mọi thứ **tất định** (cùng đầu vào thì cùng đầu ra) giúp test, gỡ lỗi và chơi online dễ hơn rất nhiều.

## 11. Giới hạn gọi API (rate limit)

- Gọi API công khai của GitHub mà không đăng nhập thì bị giới hạn khoảng 60 lần/giờ cho mỗi địa chỉ IP, và IP có thể dùng chung với người khác. Dự án đã bị chặn ngay khi theo dõi CI.
- **Bài học:** dịch vụ bên ngoài luôn có giới hạn. Công cụ tự động phải xử lý được trường hợp bị từ chối, và nên dùng xác thực nếu cần gọi nhiều.

## 12. Giao diện điện thoại (responsive): một giao diện, nhiều cỡ màn hình

- **Chuyện gì:** bàn cờ 11×11 ô làm cho máy tính. Trên điện thoại rộng 375 px, mỗi ô chỉ còn khoảng 30 px, và bảng hành động nằm giữa bàn cờ thì quá chật để bấm.
- **Cách làm:**
  - **Media query** trong CSS (`@media (max-width: 760px)`): màn hình hẹp thì đổi cỡ ô theo bề ngang (`100vw`), ẩn giá tiền, chữ nhỏ lại, nút cao ít nhất 40 px cho dễ bấm bằng ngón tay.
  - Phần **bố cục thay đổi hẳn** thì CSS không làm được, nên React đọc cùng điều kiện đó (`matchMedia`) để đưa bảng hành động ra dưới bàn cờ. Giữa bàn cờ chỉ còn tóm tắt lượt.
  - Hai nơi cùng dùng **một con số 760 px** (`useNarrow.ts` và `styles.css`). Lệch nhau là ra lỗi kiểu "CSS nghĩ là điện thoại, React nghĩ là máy tính".
- **Kiểm chứng:** trình duyệt giả lập màn hình 375×812, và test E2E đo `scrollWidth`: trang **không được tràn ngang**. Tràn ngang là lỗi phổ biến nhất trên điện thoại, và mắt thường hay bỏ sót.
- **Bài học:** responsive không chỉ là "co nhỏ lại". Trên màn hình nhỏ cần **ưu tiên lại**: thứ người chơi cần bấm ngay (nút hành động) lên trước, thứ tham khảo (nhật ký ván) thu gọn lại.

## 13. Thêm nội dung mới mà không làm hỏng số liệu cũ: đánh phiên bản cho dữ liệu

- **Chuyện gì:** thêm 7 thẻ mới. Cách nhanh nhất là sửa thẳng `cards.json`. Nhưng mọi báo cáo cân bằng cũ (v0.1, v0.2, v0.3) đều chạy với bộ thẻ cũ. Sửa file đó thì chạy lại sẽ ra số khác, và không còn so sánh được.
- **Cách làm:** tạo file mới `cards.v0_2.json` và bộ luật mới v0.4 trỏ tới nó (`cards_file`). Các bộ luật cũ vẫn trỏ về `cards.json` như trước. Engine đọc bộ thẻ theo cấu hình luật, không viết cứng.
- **Bài học:**
  - Dữ liệu ảnh hưởng tới kết quả (luật, thẻ, cấu hình) nên **có phiên bản, thêm bản mới chứ không sửa đè bản cũ**. Giống như mỗi bản build của app có số phiên bản riêng.
  - Nhờ vậy, ván lưu và báo lỗi cũ (seed + nước đi) vẫn **phát lại đúng**, và luôn đặt được hai phiên bản cạnh nhau để so sánh trước/sau.
- **Kiểm chứng:** mỗi thẻ mới có test riêng. Thêm vào đó, 200 ván ngẫu nhiên với bộ thẻ mới kiểm **bảo toàn tiền**: tổng tiền người chơi chỉ thay đổi đúng bằng tiền ra vào ngân hàng. Kiểu test "bất biến" này bắt được những lỗi mà test từng trường hợp hay bỏ sót, ví dụ chia tiền bị lệch vài đồng.
