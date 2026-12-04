# Tâm An: app người bệnh cho bệnh viện sức khỏe tâm thần

Bản mẫu nghiên cứu cho công tác chuyển đổi số tại Bệnh viện Sức khỏe Tâm thần Thái Bình. Tâm An **không thay HIS**. HIS vẫn là nơi ghi chép gốc; Tâm An đọc dữ liệu ra cho người bệnh, người nhà và Ban Giám đốc, rồi ghi ngược vào HIS những gì phát sinh ngoài viện, chủ yếu là tiền chuyển khoản về.

> Mọi người bệnh, bác sĩ, số tiền và số liệu trong app là **giả lập**. Mã QR trong app cố ý không theo chuẩn VietQR nên không dùng để chuyển tiền được.

## App làm được gì

| Nhu cầu | Trong app |
| --- | --- |
| Trả kết quả từ HIS về cho người bệnh | Tab **Kết quả**: xét nghiệm, chẩn đoán hình ảnh, thăm dò chức năng, trắc nghiệm tâm lý. Kết quả nhạy cảm chỉ hiện sau khi bác sĩ cho phép xem. |
| Nộp tiền, thanh toán, đối soát tự động | Tab **Thanh toán**: mỗi phiếu thu có mã QR động mang mã đối soát `TA…`. Ngân hàng báo có → cổng tự khớp phiếu → ghi vào HIS → phát hành hóa đơn điện tử → báo về app. Chuyển khoản ghi sai nội dung thì vào hàng đợi xử lý tay. |
| Theo dõi nội trú và ngoại trú đến khi ra viện | Tab **Hành trình**: các chặng từ tiếp đón đến theo dõi sau ra viện, kế hoạch trong ngày, giấc ngủ 7 đêm, danh mục sẵn sàng ra viện tự tính từ dữ liệu. |
| Đấu nối phiếu chỉ định, phiếu kết quả từ HIS | `server/his.ts`: một interface, ba cách đấu nối (API, view chỉ đọc, XML QĐ 130). |
| Đặc thù sức khỏe tâm thần | Thông báo trung tính trên màn hình khóa, chế độ riêng tư làm mờ thông tin, hồ sơ người nhà có phạm vi quyền và OTP đồng ý, tự đánh giá PHQ-9 kèm luồng an toàn, nút **Hỗ trợ ngay**, chế độ chữ lớn. |
| Bảng điều hành | Tab **Tài khoản → Bảng điều hành**: luồng dữ liệu HIS/EMR/LIS/PACS/ngân hàng/BHYT, tỉ lệ tự đối soát, hàng đợi xử lý tay, kết quả chờ bác sĩ, danh sách nguy cơ bỏ tái khám. |

## Chạy thử

Cần Node.js 20 trở lên.

```bash
cd apps/tam-an
npm install
```

**Chế độ demo** (không cần máy chủ, dữ liệu nằm trong trình duyệt):

```bash
npm run dev
```

Mở http://localhost:5174 (giao diện thiết kế cho điện thoại; trên máy tính hãy thu hẹp cửa sổ hoặc bật chế độ thiết bị di động trong DevTools).

**Bản một file** để gửi qua Zalo/email, mở thẳng bằng trình duyệt, không cần cài gì:

```bash
npm run build:single
```

Kết quả nằm ở `dist-single/index.html`.

**Chế độ có cổng tích hợp** (app gọi API thật của cổng, cổng giữ dữ liệu):

```bash
npm run server
```

Mở một cửa sổ dòng lệnh khác:

```bash
VITE_API_BASE=/ npm run dev
```

Vite chuyển tiếp `/api` sang cổng ở cổng 8787.

## Biến môi trường

| Biến | Dùng ở | Ý nghĩa |
| --- | --- | --- |
| `VITE_HOSPITAL_NAME` | app | Tên bệnh viện hiện trên đầu trang. Mặc định: Bệnh viện Sức khỏe Tâm thần Thái Bình. |
| `VITE_HOSPITAL_HOTLINE` | app | Số đường dây nóng trong màn hình **Hỗ trợ ngay**. Để trống thì app chỉ hiện 115 kèm ghi chú. Chỉ điền số do bệnh viện công bố chính thức. |
| `VITE_API_BASE` | app | Để trống: chạy demo trong trình duyệt. `/`: gọi cổng cùng địa chỉ với app. Hoặc địa chỉ đầy đủ của cổng, ví dụ `https://tam-an.example.vn`. |
| `TAM_AN_DEMO` | cổng | `0` để tắt các route giả lập. |
| `BANK_WEBHOOK_SECRET` | cổng | Khóa bí mật ngân hàng cấp khi ký Open API. Bắt buộc khi `TAM_AN_DEMO=0`. |
| `HIS_TOKEN` | cổng | Mã truy cập để HIS/LIS đẩy kết quả sang. Bắt buộc khi `TAM_AN_DEMO=0`. |
| `PORT` | cổng | Mặc định 8787. |

Đặt biến cho app trong file `.env.local` (đã nằm trong `.gitignore`), ví dụ:

```
VITE_HOSPITAL_HOTLINE=0227 xxx xxxx
```

Không commit khóa bí mật, mã truy cập hay dữ liệu người bệnh thật vào kho mã.

## Kiểm tra

```bash
npm run lint
```

```bash
npm test
```

```bash
npm run build
```

19 bài kiểm thử phủ: mã đối soát (mọi lỗi sai một ký tự đều bị phát hiện), các tình huống đối soát cần xử lý tay, chữ ký webhook (sai chữ ký, gói tin quá hạn, gửi lặp), hàng đợi gửi lại vào HIS, chặn kết quả nhạy cảm, chấm điểm PHQ-9, danh mục ra viện.

## Bố cục

```
apps/tam-an/
├── shared/      Lõi nghiệp vụ, chạy được cả trình duyệt lẫn Node
│   ├── domain.ts      Mô hình dữ liệu (theo tinh thần HL7 FHIR)
│   ├── reconcile.ts   Mã đối soát và đối soát tự động
│   ├── store.ts       HospitalStore: dùng chung cho demo và cổng
│   ├── journey.ts     Hành trình điều trị, danh mục ra viện
│   ├── results.ts     Quy tắc hiển thị kết quả nhạy cảm
│   ├── phq9.ts        Chấm điểm PHQ-9, cờ an toàn câu 9
│   └── ops.ts         Số liệu bảng điều hành
├── server/      Cổng tích hợp (Express)
│   ├── app.ts         API cho app, webhook ngân hàng, điểm nhận dữ liệu HIS
│   ├── his.ts         Đấu nối HIS và hàng đợi gửi lại
│   └── signature.ts   Chữ ký HMAC webhook
├── src/         Giao diện React
├── tests/       Kiểm thử (node:test)
└── docs/
    ├── BAO-CAO-NGHIEN-CUU.md   Báo cáo nghiên cứu, kiến trúc, lộ trình
    └── HOP-DONG-TICH-HOP.md    Hợp đồng API cho nhà cung cấp HIS và ngân hàng
```

## Trước khi dùng thật

Bản mẫu chưa có đăng nhập. Bắt buộc bổ sung trước khi chạy với dữ liệu thật: xác thực người dùng (VNeID hoặc OTP), kiểm tra quyền theo hồ sơ ở mọi route `/api/patients/*`, đăng nhập nhân viên qua SSO của HIS, cơ sở dữ liệu thay cho bộ nhớ, giới hạn tần suất, nhật ký truy cập lưu bền, đánh giá an toàn thông tin theo cấp độ, và đánh giá tác động xử lý dữ liệu cá nhân. Chi tiết ở `docs/BAO-CAO-NGHIEN-CUU.md`.
