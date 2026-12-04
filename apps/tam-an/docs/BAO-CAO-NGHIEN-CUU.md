# Báo cáo nghiên cứu: App người bệnh Tâm An cho Bệnh viện Sức khỏe Tâm thần Thái Bình

*Bản nghiên cứu, tháng 12/2026. Đi kèm bản mẫu chạy được trong thư mục `apps/tam-an`.*

## 1. Tóm tắt

Bệnh viện Đa khoa Thái Bình đã đi trước một bước: bỏ bệnh án giấy từ tháng 9/2026, trả kết quả qua app Thái Bình Care, thu tiền bằng QR động theo y lệnh. Đây là mốc tham chiếu gần nhất và cùng địa bàn cho Bệnh viện Sức khỏe Tâm thần Thái Bình.

Nhưng bê nguyên mô hình bệnh viện đa khoa sang bệnh viện tâm thần là chưa đủ. Người bệnh tâm thần cần ba điều mà app đa khoa thường bỏ qua:

1. **Riêng tư ở mức cao hơn.** Một thông báo "Có kết quả trắc nghiệm trầm cảm" hiện trên màn hình khóa có thể gây hại thật. Kết quả trắc nghiệm tâm lý cần bác sĩ giải thích trước khi người bệnh tự đọc.
2. **Người nhà là người dùng chính.** Với người bệnh nội trú, người nộp tiền, xem tiến triển và đón về thường là người thân, nên quyền xem phải chia theo từng phạm vi và có sự đồng ý.
3. **Rủi ro lớn nhất nằm sau khi ra viện.** Bỏ tái khám, tự ngừng thuốc là nguyên nhân tái phát. App phải theo người bệnh qua giai đoạn này, không dừng ở giấy ra viện.

Bản mẫu **Tâm An** hiện thực cả ba yêu cầu trên cùng ba việc bệnh viện đặt ra: trả kết quả từ HIS về app, thanh toán và đối soát tự động, theo dõi nội trú và ngoại trú đến khi ra viện. Tâm An **không thay HIS**: nó là một lớp cổng mỏng đọc dữ liệu từ HIS ra cho người bệnh, và chỉ ghi ngược vào HIS những gì phát sinh ngoài viện (tiền chuyển khoản về).

Việc cần làm ngay: phòng CNTT và nhà cung cấp HIS trả lời bộ câu hỏi ở mục 13. Câu trả lời quyết định chọn cách đấu nối nào trong ba cách ở mục 7, và từ đó quyết định tiến độ.

## 2. Phạm vi và giới hạn của nghiên cứu này

| Nguồn | Đã làm |
| --- | --- |
| Website bvdkthaibinh.vn (trang tag "phần mềm quản lý", Thái Bình Care, tra cứu hóa đơn, quy định xóa tài khoản, đặt khám, khám nội trú và các bài về bệnh án điện tử) | Đọc và trích dẫn ở mục 3 và 16. |
| 7 ảnh chụp app Thái Bình Care do người yêu cầu cung cấp | Đánh giá giao diện ở mục 4. Ảnh không được đưa vào kho mã. |
| Báo chí, văn bản pháp quy, tài liệu công khai của các sở y tế | Tổng hợp ở mục 3, 10, 16. |
| **Phần mềm quản lý tổng thể (HIS) của Bệnh viện Sức khỏe Tâm thần Thái Bình** | **Chưa phân tích được.** Phiên làm việc này chạy trên máy chủ đám mây, không nhìn thấy màn hình máy tính của người yêu cầu. Kể cả khi kết nối được, chụp màn hình HIS đang chạy sẽ đưa dữ liệu bệnh án tâm thần thật ra ngoài bệnh viện, nên không nên làm. |

Để bổ sung phần HIS, đề nghị cung cấp một trong các tài liệu sau, **đã che hết thông tin người bệnh**: ảnh chụp các màn hình chính (tiếp đón, chỉ định, kết quả, viện phí, ra viện) trên dữ liệu thử; tài liệu API hoặc danh mục bảng dữ liệu của nhà cung cấp; tên nhà cung cấp và phiên bản HIS. Các nội dung về HIS trong báo cáo này vì vậy là thiết kế mở, áp dụng được cho các HIS phổ biến ở Việt Nam.

Văn bản pháp quy ở mục 10 được tổng hợp từ nguồn thứ cấp; cần đối chiếu văn bản gốc trên Công báo hoặc Cổng thông tin điện tử Chính phủ trước khi dùng làm căn cứ.

## 3. Bài học từ Bệnh viện Đa khoa Thái Bình

### 3.1 Những gì họ đã làm được

Theo bài viết của bệnh viện về Hội nghị khoa học kỹ thuật các bệnh viện vùng duyên hải Bắc Bộ mở rộng lần thứ VIII (2026):

- Dừng hoàn toàn in ấn, lưu trữ bệnh án giấy từ tháng 9/2026; 100% bệnh án điện tử, 100% bác sĩ ký số.
- Hạ tầng mạng trục đáp ứng an toàn thông tin cấp độ 2; dùng giải pháp mã nguồn mở để tiết kiệm ngân sách.
- Xây **kho dữ liệu dùng chung (Data Warehouse) độc lập** để làm chủ dữ liệu, không phụ thuộc nhà cung cấp phần mềm.
- Kiosk đón tiếp bằng CCCD/VNeID, đăng ký khám khoảng 10 giây.
- Trả kết quả qua app Thái Bình Care và cổng tra cứu Web/QR.
- Thanh toán bằng **mã QR động chính xác theo y lệnh**.

Bài học quan trọng nhất cho Bệnh viện Sức khỏe Tâm thần: **kho dữ liệu độc lập**. Khi dữ liệu nằm trong một kho do bệnh viện làm chủ, app người bệnh chỉ cần đọc từ kho đó, không phải đàm phán quyền truy cập với nhà cung cấp HIS mỗi lần thêm tính năng. Tâm An được thiết kế để đọc từ một kho như vậy (mục 7).

### 3.2 Những khó khăn họ đã gặp

Hội thảo Điều dưỡng tháng 10/2026 của bệnh viện nêu thẳng các khó khăn: kỹ năng công nghệ, hạ tầng thiết bị, đường truyền mạng, thao tác trên phần mềm, ký xác nhận điện tử, một số biểu mẫu chưa phù hợp. Đề xuất gồm chuẩn hóa biểu mẫu điện tử, bổ sung thiết bị ký số tại giường bệnh, **ứng dụng mã vạch bảo đảm an toàn dùng thuốc** và đào tạo kỹ năng số.

Bài học: phần khó nhất không nằm ở app người bệnh mà ở **quy trình của điều dưỡng**. Nếu điều dưỡng chưa nhập y lệnh, chưa ký kết quả trên HIS thì app không có gì để hiện. Lộ trình ở mục 11 vì vậy đặt việc rà quy trình nhập liệu lên trước.

### 3.3 Những dấu hiệu cần lưu ý

- **Đổi nhà cung cấp hóa đơn điện tử ba lần**: VNPT (trước 2024), CyberLotus (trước 7/2026), VISNAM (hiện tại). Người bệnh phải biết tra hóa đơn ở trang nào theo mốc thời gian. Tâm An tách phần phát hành hóa đơn thành một lớp riêng để đổi nhà cung cấp không ảnh hưởng app.
- **Xóa tài khoản chỉ qua gọi điện hotline** trong giờ hành chính, xử lý trong 24 đến 72 giờ làm việc. Đó là cách làm thận trọng, nhưng người bệnh nên tự yêu cầu được ngay trong app (có xác thực lại).
- **Địa chỉ trên website nay ghi "tỉnh Hưng Yên"** sau sắp xếp đơn vị hành chính. Tên bệnh viện có thể đổi tiếp; Tâm An đọc tên bệnh viện từ cấu hình (`VITE_HOSPITAL_NAME`), không viết cứng.

## 4. Đánh giá giao diện app Thái Bình Care

Dựa trên 7 ảnh chụp app sau khi cài đặt.

### 4.1 Điểm tốt nên học

- **Hồ sơ người thân có OTP gửi đến chính người thân** trước khi liên kết: đúng tinh thần đồng ý của chủ thể dữ liệu.
- **Đăng nhập kiosk bằng mã QR từ app**: giảm thao tác tại quầy.
- Có đủ các mảng chính: đặt khám, kết quả, thanh toán, hồ sơ.

### 4.2 Điểm cần tránh

| Vấn đề quan sát được | Hậu quả | Cách Tâm An xử lý |
| --- | --- | --- |
| Nhãn thanh điều hướng bị cắt chữ hoặc chồng lên nhau | Người lớn tuổi không đọc được, bấm nhầm | 5 tab, nhãn ngắn, kiểm tra ở màn hình 360 px với chữ phóng to 112,5% |
| Lời chào bị cắt | Cảm giác app làm vội | Tiêu đề xuống dòng thay vì cắt |
| Chữ đè lên ảnh banner | Khó đọc, nhất là ngoài trời | Không dùng chữ đè ảnh; thẻ màu nhạt, chữ đậm |
| Nội dung tràn vào vùng tai thỏ/thanh trạng thái ở màn hình Kiosk | Mất nút bấm trên máy có tai thỏ | Xử lý vùng an toàn (`safe-area-inset`) ở đầu và cuối màn hình |
| Khối chữ in hoa dài | Đọc chậm, cảm giác bị quát | Viết thường, câu ngắn |
| Màn hình hướng dẫn quy trình nói không đặt khám BHYT trong app, nhưng app lại có luồng đặt khám BHYT | Người bệnh không biết tin vào đâu | Một nguồn quy trình duy nhất |
| Thẻ BHYT phải chụp ảnh tải lên, chờ duyệt tay | Chậm, tốn công nhân viên, lộ ảnh thẻ | Tra thẻ BHYT tự động qua số CCCD trên cổng giám định; không cần ảnh |

## 5. Vì sao bệnh viện tâm thần cần thiết kế khác

| Yêu cầu | Lý do | Trong Tâm An |
| --- | --- | --- |
| Kết quả nhạy cảm chờ bác sĩ cho phép xem | Điểm trắc nghiệm trầm cảm, lo âu, nhân cách đọc một mình dễ hiểu sai, gây hoảng sợ hoặc tự kỳ thị | Kết quả loại trắc nghiệm tâm lý gắn cờ `sensitive`; app hiện "đang chờ bác sĩ trao đổi" cho đến khi bác sĩ bấm cho phép trên hệ thống (`shared/results.ts`) |
| Thông báo trung tính | Màn hình khóa có thể bị người khác nhìn thấy | Màn hình khóa chỉ hiện "Bạn có thông tin mới từ bệnh viện" (`shared/notify.ts`) |
| Chế độ riêng tư | Người bệnh mở app nơi đông người | Nút con mắt làm mờ tên khoa, số tiền, tên thuốc |
| Người nhà xem theo phạm vi | Người nhà cần biết tiền và lịch hẹn, không nhất thiết đọc kết quả trắc nghiệm | Hồ sơ người nhà có danh sách quyền (kết quả, viện phí, thuốc, lịch hẹn) và mốc đồng ý |
| Hỗ trợ khủng hoảng | Người bệnh hoặc người nhà có thể đang ở tình huống nguy hiểm | Nút **Hỗ trợ ngay** ở mọi màn hình: gọi 115, đường dây nóng bệnh viện, hướng dẫn trong lúc chờ |
| Tự đánh giá có luồng an toàn | Câu 9 PHQ-9 hỏi về ý nghĩ tự hại | Trả lời khác "không" ở câu 9 thì hiện ngay thẻ hỗ trợ, bất kể tổng điểm (`shared/phq9.ts`). Bản dịch câu hỏi trong bản mẫu là bản làm việc; bản dùng thật phải là bản tiếng Việt đã được thẩm định và được Hội đồng chuyên môn bệnh viện duyệt |
| Theo dõi sau ra viện | Bỏ tái khám, ngừng thuốc dẫn đến tái phát | Nhắc thuốc, lịch tái khám, danh sách nguy cơ bỏ tái khám cho bệnh viện |
| Thuốc trong khoa do điều dưỡng phát | Người bệnh nội trú không tự uống thuốc | Thuốc nội trú hiện trạng thái điều dưỡng ghi nhận, người bệnh không tự đánh dấu được |
| Quy định thăm nuôi | Khoa tâm thần có giờ thăm và danh sách đồ không được mang vào | Hiện trong kế hoạch trong ngày của người bệnh nội trú |
| Chữ lớn, câu ngắn | Nhiều người bệnh lớn tuổi, đang dùng thuốc an thần | Chế độ chữ lớn; mỗi màn hình một việc chính |

## 6. Giải pháp: kiến trúc Tâm An

```
  Người bệnh, người nhà               Ban Giám đốc, CNTT, Viện phí
   (app Tâm An, web)                      (Bảng điều hành)
          │ HTTPS                               │
          ▼                                     ▼
 ┌──────────────────────── Cổng tích hợp Tâm An ─────────────────────────┐
 │ API cho app · Phân quyền theo hồ sơ · Đối soát tự động                  │
 │ Hàng đợi gửi lại vào HIS · Nhật ký truy cập · Chặn kết quả nhạy cảm     │
 └──────┬───────────────┬────────────────┬────────────────┬───────────────┘
        │               │                │                │
     HIS / EMR      LIS / PACS       Ngân hàng       Hóa đơn điện tử
  (tiếp đón, y lệnh, (kết quả đã    (webhook báo    (phát hành khi
   viện phí, ra viện)  ký số)          có, có ký)      đủ tiền)
```

Nguyên tắc:

- **HIS là nguồn gốc duy nhất** của dữ liệu lâm sàng và viện phí. Cổng không sửa bệnh án.
- **Cổng chỉ ghi vào HIS một loại dữ liệu**: phiếu thu đã được thanh toán. Ghi qua hàng đợi, HIS bảo trì thì giữ lại gửi sau, không mất tiền của người bệnh.
- **Lõi nghiệp vụ dùng chung** (`shared/`): cùng một mã chạy trong trình duyệt (bản demo) và trên máy chủ (cổng), nên bản demo hành xử đúng như bản thật.
- **Đổi nhà cung cấp không đổi app**: HIS, ngân hàng, hóa đơn điện tử mỗi thứ là một lớp cài đặt riêng sau một interface.

## 7. Đấu nối với HIS

### 7.1 Ba cách đấu nối

| | Cách 1: API của HIS | Cách 2: View chỉ đọc | Cách 3: Bộ XML theo QĐ 130 |
| --- | --- | --- | --- |
| Mô tả | HIS đẩy sự kiện (kết quả, phiếu thu, ra viện) sang cổng, hoặc cổng gọi API của HIS | Nhà cung cấp tạo các view chỉ đọc trên bản sao cơ sở dữ liệu (hoặc trên kho dữ liệu dùng chung); cổng đọc định kỳ | Dùng bộ XML mà HIS đã phải xuất để gửi cổng giám định BHYT |
| Độ trễ | Vài giây | 1 đến 5 phút | Thường chỉ có khi kết thúc đợt điều trị |
| Phụ thuộc nhà cung cấp | Cao: cần họ viết API | Trung bình: cần họ tạo view | Thấp: HIS nào cũng có |
| Đủ cho | Mọi tính năng | Mọi tính năng, trừ thông báo tức thời | Tổng hợp chi phí sau ra viện; **không** đủ cho kết quả trong ngày hay theo dõi nội trú |
| Khuyến nghị | Đích đến | Bắt đầu từ đây nếu chưa có API | Dự phòng, đối chiếu |

Trong mã, ba cách là ba lớp cài đặt cùng interface `HisConnector` (`server/his.ts`). Đổi cách đấu nối không phải sửa phần còn lại của cổng.

### 7.2 Ánh xạ dữ liệu

Mô hình dữ liệu của Tâm An đi theo tinh thần HL7 FHIR R4 để sau này nối được với các hệ thống khác (hồ sơ sức khỏe điện tử, VNeID) mà không phải thiết kế lại.

| Tâm An | FHIR R4 | Lấy từ HIS | Bảng XML (QĐ 130, đối chiếu với nhà cung cấp) |
| --- | --- | --- | --- |
| `Patient` | Patient | Hồ sơ hành chính, thẻ BHYT | XML1 (tổng hợp) |
| `Profile` (người nhà, phạm vi quyền) | RelatedPerson, Consent | Không có trong HIS; cổng tự quản | |
| `Encounter` (đợt khám, đợt nội trú) | Encounter | Tiếp đón, nhập khoa, chuyển khoa, ra viện | XML1 |
| `DiagnosticReport`, `Observation` | DiagnosticReport, Observation | Kết quả cận lâm sàng đã ký số | XML4 (cận lâm sàng) |
| `MedicationRequest` | MedicationRequest | Y lệnh thuốc, đơn ra viện | XML2 (thuốc) |
| `DoseLog` | MedicationAdministration (trong khoa), MedicationStatement (tự báo) | Phiếu công khai thuốc; người bệnh tự ghi | |
| `ChargeLine` | ChargeItem | Dòng viện phí | XML2, XML3 (dịch vụ kỹ thuật, vật tư) |
| `Invoice` | Invoice | Phiếu thu, phiếu tạm ứng | Không có; lấy từ phân hệ viện phí |
| `Payment` | PaymentReconciliation | Giao dịch ngân hàng | |
| `Appointment` | Appointment | Lịch hẹn, giấy hẹn tái khám | |
| `AppNotification` | Communication | Cổng tạo | |
| Kết quả PHQ-9 | QuestionnaireResponse | Người bệnh tự làm; gửi bác sĩ xem | |

Hợp đồng API chi tiết cho nhà cung cấp HIS và ngân hàng: `docs/HOP-DONG-TICH-HOP.md`.

## 8. Thanh toán và đối soát tự động

### 8.1 Luồng

1. HIS tạo phiếu thu (tạm ứng nội trú, viện phí ngoại trú, phần cùng chi trả BHYT).
2. Cổng gán cho phiếu một **mã đối soát** dạng `TA` + 7 ký tự + 1 ký tự kiểm tra, ví dụ `TA00RSJM6K`.
3. App hiện mã QR động (chuẩn VietQR khi triển khai) chứa số tài khoản bệnh viện, số tiền và nội dung là mã đối soát. Người bệnh quét bằng app ngân hàng bất kỳ.
4. Ngân hàng gửi webhook báo có, **có chữ ký HMAC và dấu thời gian**.
5. Cổng kiểm tra chữ ký, bỏ qua giao dịch đã nhận (theo mã giao dịch ngân hàng), tìm mã đối soát trong nội dung chuyển khoản, khớp phiếu thu.
6. Khớp thì: cập nhật phiếu, ghi phiếu thu vào HIS qua hàng đợi, phát hành hóa đơn điện tử, ghi sự kiện vào hành trình điều trị, gửi thông báo về app. Toàn bộ trong vài giây, không cần thu ngân xác nhận.
7. Không khớp thì: giao dịch vào **hàng đợi xử lý tay** trên Bảng điều hành, kèm lý do và các phiếu có thể liên quan.

### 8.2 Vì sao cần mã đối soát có ký tự kiểm tra

Ngân hàng thường cắt dấu cách, đổi chữ hoa thường, ghép thêm chữ vào nội dung. Người bệnh có khi gõ tay lại. Cổng bỏ mọi ký tự không phải chữ hoặc số rồi quét mọi vị trí; chỉ chuỗi có ký tự kiểm tra đúng mới được nhận. Bảng chữ bỏ I, L, O, U để không nhầm với 1, 0, V. Trọng số lẻ bảo đảm **mọi lỗi sai một ký tự đều bị phát hiện**, nên không có chuyện tiền của người này khớp nhầm vào phiếu của người khác. Có bài kiểm thử cho việc này.

Không đối soát theo số tiền: hai người bệnh cùng tạm ứng 2.000.000 đ trong một buổi sáng là chuyện bình thường.

### 8.3 Các trường hợp phải xử lý tay

| Tình huống | Cổng làm gì |
| --- | --- |
| Không có mã đối soát trong nội dung | Vào hàng đợi; nhân viên viện phí gọi lại người chuyển |
| Mã đúng định dạng nhưng không có phiếu | Vào hàng đợi |
| Nhiều mã trong một lần chuyển | Vào hàng đợi; không tự chia tiền |
| Phiếu đã hủy hoặc đã thanh toán đủ | Vào hàng đợi; xem xét hoàn tiền |
| Số tiền không dương | Từ chối khớp |
| Chuyển thiếu | Khớp, phiếu chuyển sang "thanh toán một phần" |
| Chuyển thừa | Khớp, ghi nhận phần thừa để trừ vào lần sau hoặc hoàn khi ra viện |
| Ngân hàng gửi lặp cùng giao dịch | Trả "trùng lặp", không ghi thêm |

Webhook luôn trả HTTP 200 khi chữ ký đúng, kể cả khi phải xử lý tay, để ngân hàng không gửi lại.

### 8.4 Phương án nâng cấp

Nhiều ngân hàng có dịch vụ **tài khoản định danh (tài khoản ảo)**: mỗi người bệnh hoặc mỗi đợt điều trị có một số tài khoản riêng, tiền vào số nào là của người đó, không phụ thuộc nội dung chuyển khoản. Khi bệnh viện ký với ngân hàng, nên hỏi dịch vụ này; cổng chỉ cần thêm một cách đối soát theo số tài khoản nhận.

## 9. Theo dõi nội trú và ngoại trú đến khi ra viện

**Nội trú:** Tiếp đón → Khám chuyên khoa → Nhập viện → Điều trị → Đánh giá trước ra viện → Ra viện → Theo dõi, tái khám.

**Ngoại trú:** Tiếp đón → Khám chuyên khoa → Cận lâm sàng → Kết luận và kê đơn → Nhận thuốc → Theo dõi, tái khám.

Mỗi chặng ghi nguồn (HIS, LIS, ngân hàng, người bệnh) để người xem biết thông tin đến từ đâu. Người nhà thấy: đang ở ngày điều trị thứ mấy trên tổng số ngày dự kiến, kế hoạch trong ngày, giấc ngủ 7 đêm gần nhất do điều dưỡng ghi, các chỉ số sinh tồn.

**Danh mục sẵn sàng ra viện** tự tính từ dữ liệu, không ai phải đánh dấu tay:

1. Chi phí đã thanh toán đủ
2. Họp gia đình, hướng dẫn chăm sóc tại nhà
3. Kế hoạch an toàn đã được rà soát
4. Đơn thuốc ra viện
5. Giấy ra viện, tóm tắt bệnh án (ký số)
6. Đã có lịch tái khám sau ra viện

**Sau ra viện:** nhắc thuốc theo buổi, nhắc tái khám, tự đánh giá cảm xúc định kỳ. Phía bệnh viện có danh sách người bệnh quá hẹn tái khám, xếp theo số ngày quá hẹn, để phòng Công tác xã hội hoặc trạm y tế xã gọi điện. Đây là chỗ app tạo khác biệt lớn nhất về chất lượng điều trị.

## 10. Bảo mật, quyền riêng tư và căn cứ pháp lý

### 10.1 Căn cứ cần đối chiếu

| Văn bản | Liên quan |
| --- | --- |
| Luật Khám bệnh, chữa bệnh 2023 | Quyền được giữ bí mật thông tin trong hồ sơ bệnh án; quyền được cung cấp thông tin |
| Thông tư 13/2025/TT-BYT (hiệu lực 21/7/2025, thay Thông tư 46/2018/TT-BYT) | Hồ sơ bệnh án điện tử; mốc bệnh viện hoàn thành trước 30/9/2025 |
| Quyết định 586/QĐ-BYT ngày 9/3/2026 | Triển khai hồ sơ bệnh án điện tử năm 2026 (cần đọc văn bản gốc) |
| Thông tư 54/2017/TT-BYT | Bộ tiêu chí ứng dụng công nghệ thông tin tại cơ sở khám chữa bệnh |
| Quyết định 130/QĐ-BYT, sửa đổi bởi Quyết định 4750/QĐ-BYT | Chuẩn dữ liệu đầu ra (XML) phục vụ giám định BHYT |
| Luật Bảo vệ dữ liệu cá nhân 2025 (hiệu lực 1/1/2026) | Dữ liệu sức khỏe là dữ liệu cá nhân nhạy cảm: cần sự đồng ý rõ ràng, đánh giá tác động xử lý, thông báo vi phạm |
| Nghị định 85/2016/NĐ-CP | Bảo đảm an toàn hệ thống thông tin theo cấp độ |
| Nghị định 123/2020/NĐ-CP và các văn bản sửa đổi | Hóa đơn điện tử |
| Đề án 06 (Quyết định 06/QĐ-TTg) | Định danh, xác thực bằng VNeID, CCCD |

### 10.2 Việc bắt buộc trước khi dùng dữ liệu thật

Bản mẫu cố ý chưa có những phần này để giữ gọn, nhưng **không được bỏ qua** khi triển khai:

- Xác thực người dùng bằng VNeID hoặc OTP; xác thực nhân viên qua đăng nhập một lần của HIS.
- Kiểm tra quyền theo hồ sơ ở mọi API: người nhà chỉ thấy phạm vi đã được đồng ý.
- Cơ sở dữ liệu đặt tại bệnh viện hoặc trung tâm dữ liệu trong nước; mã hóa khi lưu và khi truyền.
- Nhật ký truy cập lưu bền, ai xem hồ sơ nào lúc nào; người bệnh xem được nhật ký của chính mình.
- Hồ sơ đề xuất cấp độ an toàn thông tin cho hệ thống mới; kiểm thử xâm nhập trước khi mở cho người bệnh.
- Đánh giá tác động xử lý dữ liệu cá nhân; điều khoản đồng ý viết bằng tiếng Việt dễ hiểu.
- Người bệnh tự yêu cầu xóa tài khoản trong app (có xác thực lại), không bắt buộc gọi hotline.
- Hội đồng chuyên môn duyệt: danh sách loại kết quả nhạy cảm, bản dịch thang đo, nội dung luồng an toàn.

## 11. Lộ trình triển khai

| Giai đoạn | Thời gian | Việc chính | Đầu ra |
| --- | --- | --- | --- |
| 0. Khảo sát | 2 đến 4 tuần | Trả lời bộ câu hỏi mục 13; rà quy trình nhập y lệnh, ký kết quả của điều dưỡng và bác sĩ; chọn ngân hàng | Biên bản chọn cách đấu nối; danh sách loại kết quả nhạy cảm |
| 1. Thí điểm kết quả và thanh toán | 2 đến 3 tháng | Đấu nối HIS (cách 2 nếu chưa có API); kết quả xét nghiệm, chẩn đoán hình ảnh; QR động và đối soát tự động; thí điểm ở khoa khám bệnh | Người bệnh ngoại trú xem kết quả và nộp tiền trên app |
| 2. Nội trú và người nhà | 2 đến 3 tháng | Hành trình nội trú, tạm ứng, hồ sơ người nhà có phạm vi quyền, danh mục ra viện; thí điểm 1 đến 2 khoa nội trú | Người nhà theo dõi và tạm ứng từ xa |
| 3. Sau ra viện và cộng đồng | 3 tháng | Nhắc thuốc, tái khám, tự đánh giá, danh sách nguy cơ bỏ tái khám; nối với chương trình quản lý tâm thần phân liệt, động kinh tại cộng đồng | Giảm tỉ lệ bỏ tái khám |
| 4. Mở rộng | Liên tục | Tư vấn từ xa, kết nối hồ sơ sức khỏe điện tử, VNeID | |

## 12. Chỉ số đo lường

| Chỉ số | Cách đo | Gợi ý mục tiêu năm đầu |
| --- | --- | --- |
| Tỉ lệ giao dịch tự đối soát | Giao dịch khớp tự động / tổng giao dịch QR | Trên 95% |
| Thời gian từ khi ký kết quả đến khi người bệnh nhận | Mốc ký trên HIS đến mốc thông báo | Dưới 5 phút |
| Tỉ lệ người bệnh dùng app | Người bệnh có tài khoản / lượt khám | Đặt sau giai đoạn 1 |
| Thời gian chờ tại quầy thu ngân | Khảo sát trước và sau | Giảm rõ rệt |
| Tỉ lệ tái khám đúng hẹn sau ra viện | Lịch hẹn có lượt khám / lịch hẹn | Tăng so với năm trước |
| Số giao dịch phải xử lý tay mỗi ngày | Hàng đợi trên Bảng điều hành | Giảm dần |
| Sự cố lộ thông tin | Nhật ký, phản ánh | 0 |

**Đánh giá giá trị.** Với bệnh viện công, giá trị không nằm ở doanh thu app mà ở chi phí tránh được và chất lượng điều trị. Công thức gợi ý để phòng Tài chính kế toán tự điền số liệu thật:

- Tiết kiệm công thu ngân = số giao dịch chuyển sang QR mỗi năm × thời gian xử lý một giao dịch tại quầy × chi phí giờ công.
- Tiết kiệm in ấn = số phiếu kết quả, hóa đơn không còn in × đơn giá in.
- Giá trị giảm tái nhập viện = số ca tái nhập viện tránh được nhờ tái khám đúng hẹn × chi phí trung bình một đợt nội trú. Chỉ số này cần theo dõi ít nhất 12 tháng mới kết luận được.

## 13. Bộ câu hỏi cho phòng CNTT và nhà cung cấp HIS

**Về HIS**

1. Tên nhà cung cấp, tên và phiên bản HIS, EMR, LIS, PACS đang dùng?
2. HIS có API (REST, FHIR, SOAP) không? Có tài liệu không? Chi phí mở API?
3. Nếu chưa có API: nhà cung cấp có tạo được view chỉ đọc trên bản sao cơ sở dữ liệu không? Hệ quản trị cơ sở dữ liệu là gì?
4. Bệnh viện đã có kho dữ liệu dùng chung chưa, hay đang có kế hoạch?
5. HIS có đẩy được sự kiện (kết quả đã ký, phiếu thu mới, ra viện) sang hệ thống khác không?
6. Mã người bệnh, mã đợt điều trị, mã phiếu thu có duy nhất và ổn định không?
7. Kết quả trắc nghiệm tâm lý đang được nhập vào HIS hay lưu riêng? Ở dạng điểm số, văn bản hay tệp?
8. HIS có ghi nhận được phiếu thu từ hệ thống ngoài (chuyển khoản đã đối soát) không?
9. HIS đang xuất XML theo QĐ 130 ở bước nào, có lưu lại được để đối chiếu không?

**Về thanh toán**

10. Bệnh viện đang thu chuyển khoản qua ngân hàng nào? Đã có Open API, webhook báo có chưa?
11. Ngân hàng có dịch vụ tài khoản định danh không?
12. Đơn vị cung cấp hóa đơn điện tử hiện tại là ai? Có API phát hành không?
13. Quy trình hoàn tiền tạm ứng thừa khi ra viện hiện nay?

**Về vận hành và pháp lý**

14. Hệ thống thông tin hiện tại đã được phê duyệt cấp độ an toàn thông tin mấy?
15. Máy chủ đặt ở đâu? Có kết nối ra internet an toàn để nhận webhook không?
16. Ai là đầu mối bảo vệ dữ liệu cá nhân của bệnh viện?
17. Đường dây nóng chính thức của bệnh viện để hiện trong nút **Hỗ trợ ngay**?

## 14. Rủi ro và cách giảm

| Rủi ro | Cách giảm |
| --- | --- |
| Nhà cung cấp HIS không mở API hoặc báo giá cao | Bắt đầu bằng view chỉ đọc hoặc kho dữ liệu; đưa yêu cầu kết nối mở vào hợp đồng bảo trì kế tiếp |
| Dữ liệu trên HIS nhập muộn, thiếu | Rà quy trình nhập liệu trước (giai đoạn 0); Bảng điều hành hiện độ trễ từng luồng |
| Người bệnh đọc kết quả nhạy cảm khi chưa được giải thích | Chặn theo loại kết quả, bác sĩ cho phép xem; không gửi nội dung kết quả qua thông báo |
| Người nhà xem quá phạm vi | Phạm vi quyền theo hồ sơ, OTP đồng ý, nhật ký truy cập |
| Tiền vào nhưng không khớp phiếu | Mã đối soát có ký tự kiểm tra; hàng đợi xử lý tay; tài khoản định danh |
| HIS bảo trì lúc tiền về | Hàng đợi gửi lại; cổng vẫn báo người bệnh đã nhận tiền |
| Người bệnh lớn tuổi không dùng được app | Chế độ chữ lớn; người nhà dùng thay qua hồ sơ người nhà; vẫn giữ quầy truyền thống |
| Đổi tên bệnh viện, đổi nhà cung cấp hóa đơn | Tên và nhà cung cấp là cấu hình, không viết cứng |

## 15. Bản mẫu hiện có

| Phần | Trạng thái |
| --- | --- |
| Giao diện 5 tab, khoảng 13 màn hình và bảng trượt, thiết kế cho điện thoại | Xong, dữ liệu giả lập |
| Đối soát tự động, mã đối soát, hàng đợi xử lý tay | Xong, có kiểm thử |
| Webhook ngân hàng có chữ ký, chống phát lại, chống lặp | Xong, có kiểm thử; định dạng chữ ký phải chỉnh theo ngân hàng được chọn |
| Hàng đợi gửi lại vào HIS | Xong với HIS giả lập |
| Chặn kết quả nhạy cảm, bác sĩ cho phép xem | Xong |
| Hành trình, danh mục ra viện, PHQ-9, nhắc thuốc, đặt lịch | Xong |
| Bảng điều hành | Xong; số liệu toàn viện là minh họa, hàng đợi lấy thật từ dữ liệu |
| Đăng nhập, phân quyền, cơ sở dữ liệu, QR chuẩn VietQR | **Chưa có**, làm ở giai đoạn 1 |
| Đấu nối HIS thật | **Chưa có**, chờ câu trả lời mục 13 |

## 16. Nguồn tham khảo

**Bệnh viện Đa khoa Thái Bình**

- [Trang tag "phần mềm quản lý"](https://www.bvdkthaibinh.vn/tag/phan-mem-quan-ly/)
- [Tập huấn giám sát việc cung ứng, quản lý thuốc, vật tư trên phần mềm Quản lý Bệnh viện (12/11/2024)](https://www.bvdkthaibinh.vn/tap-huan-giam-sat-viec-cung-ung-quan-ly-thuoc-vat-tu-tren-phan-mem-quan-ly-benh-vien/)
- [Khẳng định vị thế khoa học và dấu ấn chuyển đổi số tại Hội nghị KHKT các bệnh viện vùng duyên hải Bắc Bộ mở rộng lần thứ VIII (2026)](https://www.bvdkthaibinh.vn/benh-vien-da-khoa-thai-binh-khang-dinh-vi-the-khoa-hoc-va-dau-an-chuyen-doi-so-tai-hoi-nghi-khoa-hoc-ky-thuat-cac-benh-vien-vung-duyen-hai-bac-bo-mo-rong-lan-thu-viii-nam-2026/)
- [Hội thảo Điều dưỡng về ứng dụng CNTT, bệnh viện không dùng hồ sơ bệnh án giấy](https://www.bvdkthaibinh.vn/hoi-thao-dieu-duong-ung-dung-cong-nghe-thong-tin-trong-kham-chua-benh-xay-dung-giai-phap-toan-dien-cua-dieu-duong-thuc-hien-benh-vien-khong-su-dung-ho-so-benh-an-giay-va-giao-tiep-lam-sang/)
- [Thái Bình Care](https://bvdkthaibinh.vn/thaibinhcare/)
- [Tra cứu hóa đơn](https://www.bvdkthaibinh.vn/tra-cuu-hoa-don/)
- [Quy định về xóa tài khoản](https://www.bvdkthaibinh.vn/quy-dinh-ve-xoa-tai-khoan/)
- [Đặt khám online](https://www.bvdkthaibinh.vn/dat-kham-online/)
- [Khám chữa bệnh nội trú](https://www.bvdkthaibinh.vn/kham-chua-benh/kham-chua-benh-noi-tru/)

Trang "Chính sách quyền riêng tư trên ứng dụng" và "Quy trình khám BHYT" có lớp chặn truy cập tự động nên chưa đọc được.

**Báo chí và tài liệu khác**

- [Nhân Dân: Các bệnh viện phía nam tỉnh Hưng Yên triển khai hệ thống bệnh án điện tử](https://nhandan.vn/post-891376.html)
- [Nhân Dân: Linh hoạt triển khai hiệu quả bệnh án điện tử](https://nhandan.vn/ocop/linh-hoat-trien-khai-hieu-qua-benh-an-dien-tu-post957379.html)
- [VietNamNet: Hiệu quả chuyển đổi số ở Bệnh viện Tâm thần tỉnh Vĩnh Phúc](https://vietnamnet.vn/hieu-qua-chuyen-doi-so-o-benh-vien-tam-than-tinh-vinh-phuc-2315549.html)
- [Báo Thái Bình (bản báo in điện tử)](https://media.baothaibinh.com.vn/upload/epaper/file/21bbc20d6321a2c65234e91233ef6b8e.pdf)
- [Kế hoạch 144/2025 (Thư viện Pháp luật)](https://cdn.thuvienphapluat.vn/uploads/tintuc/2025/05/21/KH-144-2025.pdf)
- [Sở Y tế Bắc Giang: danh mục HIS](https://syt.bacgiang.gov.vn/documents/21459/20977109/1714697525727_danh+m%E1%BB%A5c+His+D%C5%A9ng+2024.pdf/c60cad35-6c38-4bd0-98a7-f35e21590c22)

**Văn bản pháp quy (nguồn thứ cấp, cần đối chiếu văn bản gốc)**

- [LuatVietnam: Thông tư 13/2025/TT-BYT hướng dẫn triển khai hồ sơ bệnh án điện tử](https://luatvietnam.vn/y-te/thong-tu-13-2025-tt-byt-huong-dan-trien-khai-ho-so-benh-an-dien-tu-tu-bo-y-te-402396-d1.html)
- [Caselaw: Thông tư 13/2025/TT-BYT](https://caselaw.vn/van-ban-phap-luat/587211-thong-tu-so-13-2025-tt-byt-ngay-06-06-2025-cua-bo-truong-bo-y-te-huong-dan-trien-khai-ho-so-benh-an-dien-tu)
- [VnEconomy: Các bệnh viện triển khai hồ sơ bệnh án điện tử chậm nhất vào ngày 30/9/2025](https://vneconomy.vn/cac-benh-vien-trien-khai-ho-so-benh-an-dien-tu-cham-nhat-vao-ngay-30-9-2025.htm)
