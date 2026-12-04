# Hợp đồng tích hợp: cổng Tâm An với HIS và ngân hàng

Tài liệu này dành cho nhà cung cấp HIS/LIS, ngân hàng đối tác và phòng CNTT bệnh viện. Phần đánh dấu **[đã có]** đã chạy trong bản mẫu (`server/app.ts`) và có kiểm thử. Phần đánh dấu **[đề xuất]** là thiết kế để thống nhất trước khi làm.

## 1. Quy ước chung

- Giao thức HTTPS, dữ liệu JSON mã hóa UTF-8.
- Thời điểm theo ISO 8601 có múi giờ, ví dụ `2026-12-04T16:20:00+07:00`. Ngày không có giờ dùng `yyyy-mm-dd` theo giờ Việt Nam.
- Số tiền là **số nguyên, đơn vị đồng**. Không dùng số thập phân.
- Mã định danh (người bệnh, đợt điều trị, kết quả, phiếu thu) do HIS cấp, duy nhất và không đổi theo thời gian.
- Lỗi trả về dạng `{ "error": "mô tả bằng tiếng Việt" }` với mã HTTP 400 (dữ liệu sai), 401 (sai xác thực), 404 (không có đối tượng).
- Mọi điểm nhận đều **an toàn khi gửi lặp**: gửi lại cùng một bản ghi không tạo bản ghi mới.

## 2. HIS/LIS đẩy kết quả sang cổng

### 2.1 Gửi kết quả đã ký số [đã có]

```
POST /internal/his/reports
Authorization: Bearer <HIS_TOKEN>
Content-Type: application/json
```

Chỉ gửi khi kết quả **đã được ký số**. Gửi lại cùng `id` thì cổng ghi đè bản cũ (dùng khi đính chính kết quả).

```json
{
  "id": "KQ-26-778120",
  "encounterId": "NT-26-001952",
  "patientId": "BN-26-003870",
  "kind": "xet_nghiem",
  "title": "Sinh hóa máu",
  "orderedAt": "2026-12-03T07:10:00+07:00",
  "resultAt": "2026-12-03T10:42:00+07:00",
  "performer": "Khoa Xét nghiệm",
  "observations": [
    { "code": "GLU", "name": "Glucose", "value": "6.4", "unit": "mmol/L", "refRange": "3.9–6.4" },
    { "code": "ALT", "name": "ALT", "value": "58", "unit": "U/L", "refRange": "< 40", "flag": "cao" }
  ],
  "conclusion": "Men gan tăng nhẹ.",
  "sensitive": false,
  "signedBy": "KTV. Nguyễn Văn A"
}
```

| Trường | Bắt buộc | Ghi chú |
| --- | --- | --- |
| `id`, `encounterId`, `patientId` | Có | Mã do HIS cấp |
| `kind` | Có | `xet_nghiem`, `cdha`, `tham_do_chuc_nang`, `trac_nghiem_tam_ly` |
| `title`, `performer` | Có | Hiển thị cho người bệnh |
| `orderedAt` | Có | Thời điểm chỉ định |
| `resultAt` | Khi đã có kết quả | Thiếu trường này thì app hiện "đang chờ kết quả" |
| `observations` | Có | Mảng, có thể rỗng với kết quả chỉ có kết luận |
| `observations[].flag` | Không | `cao`, `thap`, `bat_thuong` |
| `sensitive` | Có | **`true` với mọi kết quả trắc nghiệm tâm lý** và các loại khác do Hội đồng chuyên môn quy định |
| `signedBy` | Nên có | Người ký số |

Phản hồi: `202 { "accepted": "KQ-26-778120" }`.

Kết quả `sensitive: true` **không** được hiện cho người bệnh và **không** tạo thông báo cho đến khi bác sĩ cho phép xem (mục 2.2). Thông báo cho kết quả thường chỉ ghi "Có kết quả …", không chứa giá trị.

### 2.2 Bác sĩ cho phép xem kết quả nhạy cảm [đã có]

```
POST /api/reports/{id}/release
Authorization: Bearer <mã nhân viên>
Content-Type: application/json

{ "note": "Đã trao đổi kết quả với người bệnh và người nhà tại buổi khám 04/12." }
```

Bản mẫu dùng chung `HIS_TOKEN`. Bản thật phải dùng phiên đăng nhập của chính bác sĩ (đăng nhập một lần qua HIS) và ghi nhật ký ai cho phép.

### 2.3 Sự kiện hành trình điều trị [đề xuất]

```
POST /internal/his/encounter-events
Authorization: Bearer <HIS_TOKEN>
```

```json
{
  "eventId": "EV-26-551203",
  "encounterId": "NT-26-001952",
  "patientId": "BN-26-003870",
  "at": "2026-11-26T09:15:00+07:00",
  "type": "nhap_khoa",
  "department": "Khoa Tâm thần Nam",
  "room": "Buồng 3",
  "bed": "Giường 12",
  "expectedDischargeAt": "2026-12-10"
}
```

Các `type` cần thống nhất: `tiep_don`, `kham`, `chi_dinh`, `nhap_khoa`, `chuyen_khoa`, `doi_giuong`, `du_kien_ra_vien`, `ra_vien`, `huy_dot_dieu_tri`. Khóa chống lặp là `eventId`.

### 2.4 Phiếu thu [đề xuất]

```
POST /internal/his/invoices
Authorization: Bearer <HIS_TOKEN>
```

```json
{
  "id": "PT-26-090211",
  "encounterId": "NT-26-001952",
  "patientId": "BN-26-003870",
  "kind": "tam_ung",
  "title": "Tạm ứng bổ sung",
  "amount": 1500000,
  "issuedAt": "2026-12-04T08:00:00+07:00",
  "dueAt": "2026-12-05T17:00:00+07:00"
}
```

`kind`: `tam_ung`, `thanh_toan`, `cung_chi_tra_bhyt`. Cổng sinh mã đối soát và trả lại: `201 { "id": "PT-26-090211", "reference": "TA00RSJM6K" }`. HIS nên lưu mã này cạnh phiếu để thu ngân tra cứu được.

Hủy phiếu: gửi lại cùng `id` với `"status": "da_huy"`.

## 3. Cổng ghi thanh toán vào HIS

Đây là dữ liệu duy nhất cổng ghi vào HIS. Trong mã là `HisConnector.postPayment` (`server/his.ts`) **[đã có với HIS giả lập]**; nhà cung cấp HIS cần mở một điểm nhận tương ứng **[đề xuất]**:

```
POST {HIS}/api/payments
Authorization: Bearer <mã cổng Tâm An do HIS cấp>
```

```json
{
  "invoiceId": "PT-26-090211",
  "transactionId": "FT26338123456",
  "amount": 1500000,
  "paidAt": "2026-12-04T16:20:00+07:00",
  "channel": "vietqr",
  "reference": "TA00RSJM6K",
  "einvoiceCode": "HD26-019401"
}
```

Yêu cầu với HIS:

- **Chống lặp theo `transactionId`**: nhận lại cùng giao dịch thì trả thành công, không ghi thêm.
- Trả 2xx khi đã ghi. Mọi phản hồi khác hoặc mất kết nối, cổng giữ trong hàng đợi và gửi lại sau mỗi 30 giây.
- Thanh toán một phần thì HIS cập nhật số còn phải nộp của phiếu.

## 4. Ngân hàng báo có [đã có]

```
POST /webhooks/bank
Content-Type: application/json
x-timestamp: 1796381200
x-signature: <hex 64 ký tự>
```

```json
{
  "transactionId": "FT26338123456",
  "amount": 1500000,
  "content": "TA00RSJM6K CHUYEN TIEN TAM UNG",
  "transactionTime": "2026-12-04T16:20:00+07:00"
}
```

| Trường | Bắt buộc | Ghi chú |
| --- | --- | --- |
| `transactionId` | Có | Mã giao dịch của ngân hàng, dùng chống lặp |
| `amount` | Có | Số nguyên đồng, lớn hơn 0 |
| `content` | Có | Nội dung chuyển khoản nguyên văn; cổng lấy tối đa 500 ký tự |
| `transactionTime` | Không | Thiếu thì lấy giờ cổng nhận |

### 4.1 Chữ ký

```
x-signature = hex( HMAC-SHA256( BANK_WEBHOOK_SECRET, x-timestamp + "." + thân gói tin nguyên văn ) )
```

- `x-timestamp` là giây Unix. Lệch quá **300 giây** so với đồng hồ cổng thì bị từ chối (chặn phát lại gói tin cũ).
- Ký trên **thân gói tin nguyên văn** (byte gửi đi), không phải JSON đã định dạng lại.
- So sánh hằng thời gian.

Mỗi ngân hàng có định dạng chữ ký riêng. Khi ký Open API với ngân hàng nào, chỉ sửa `server/signature.ts` theo tài liệu của ngân hàng đó.

### 4.2 Phản hồi

| Tình huống | HTTP | Thân |
| --- | --- | --- |
| Chữ ký sai hoặc quá hạn | 401 | `{ "error": "Chữ ký không hợp lệ" }` |
| JSON hỏng hoặc thiếu trường | 400 | `{ "error": "…" }` |
| Khớp phiếu thu | 200 | `{ "status": "khop", "invoiceId": "inv-2" }` |
| Không khớp, chuyển xử lý tay | 200 | `{ "status": "can_xu_ly_tay", "reason": "…" }` |
| Giao dịch đã nhận trước đó | 200 | `{ "status": "trung_lap" }` |

Khi chữ ký đúng, cổng **luôn trả 200**, kể cả khi phải xử lý tay, để ngân hàng không gửi lại. Ngân hàng chỉ cần gửi lại khi nhận 401, 5xx hoặc mất kết nối.

### 4.3 Thử trên máy

Chạy cổng ở chế độ demo:

```bash
npm run server
```

Ở cửa sổ khác, gửi một giao dịch có chữ ký. Khóa demo là `demo-secret-chi-dung-thu-nghiem`, chỉ dùng thử nghiệm:

```bash
SECRET=demo-secret-chi-dung-thu-nghiem
TS=$(date +%s)
BODY='{"transactionId":"FT26338123456","amount":1500000,"content":"ta00 rsjm6k chuyen tien tam ung","transactionTime":"2026-12-04T16:20:00+07:00"}'
SIG=$(printf '%s.%s' "$TS" "$BODY" | openssl dgst -sha256 -hmac "$SECRET" -hex | sed 's/^.* //')
curl -s -X POST http://localhost:8787/webhooks/bank -H "x-timestamp: $TS" -H "x-signature: $SIG" -H 'content-type: application/json' --data "$BODY"
```

Kết quả: `{"status":"khop","invoiceId":"inv-2"}`. Chạy lại đúng lệnh trên sẽ nhận `{"status":"trung_lap"}`. Để ý nội dung viết thường và có dấu cách giữa mã, cổng vẫn khớp.

## 5. Mã đối soát

| | |
| --- | --- |
| Dạng | `TA` + 7 ký tự thân + 1 ký tự kiểm tra, tổng 10 ký tự |
| Bảng chữ | `0123456789ABCDEFGHJKMNPQRSTVWXYZ` (bỏ I, L, O, U) |
| Ký tự kiểm tra | `ALPHABET[ Σ index(thân[i]) × (2i + 1) mod 32 ]`, i tính từ 0 |
| Dung lượng | 32⁷ ≈ 34 tỉ mã |
| Nhận diện trong nội dung | Viết hoa, bỏ mọi ký tự không phải chữ hoặc số, quét mọi vị trí, chỉ nhận chuỗi có ký tự kiểm tra đúng |

Trọng số lẻ nguyên tố cùng nhau với 32 nên mọi lỗi sai một ký tự đều bị phát hiện. Cài đặt chuẩn: `shared/reconcile.ts`. Nhà cung cấp HIS hoặc ngân hàng muốn tự sinh mã thì dùng đúng công thức này.

## 6. Đấu nối theo kiểu đọc định kỳ [đề xuất]

Khi HIS chưa tự đẩy sự kiện được, nhà cung cấp tạo các view **chỉ đọc** trên bản sao cơ sở dữ liệu hoặc trên kho dữ liệu dùng chung. Mỗi view có cột `updated_at` để cổng đọc phần thay đổi từ lần trước.

| View | Cột tối thiểu |
| --- | --- |
| `v_tam_an_patients` | `patient_id`, `full_name`, `birth_date`, `sex`, `phone`, `cccd_hash`, `bhyt_number`, `updated_at` |
| `v_tam_an_encounters` | `encounter_id`, `patient_id`, `class` (nội trú/ngoại trú), `department`, `room`, `bed`, `attending_doctor`, `admitted_at`, `expected_discharge_at`, `discharged_at`, `status`, `updated_at` |
| `v_tam_an_reports` | các trường như mục 2.1, `observations` dạng JSON, `signed_at`, `updated_at` |
| `v_tam_an_charges` | `line_id`, `encounter_id`, `group`, `name`, `quantity`, `unit_price`, `bhyt_rate`, `updated_at` |
| `v_tam_an_invoices` | các trường như mục 2.4, `status`, `paid`, `updated_at` |
| `v_tam_an_appointments` | `appointment_id`, `patient_id`, `at`, `kind`, `place`, `status`, `updated_at` |

Tài khoản cơ sở dữ liệu của cổng chỉ có quyền đọc các view này, không đọc được bảng gốc.

## 7. API cho app người bệnh [đã có, chưa có đăng nhập]

| Phương thức | Đường dẫn | Việc |
| --- | --- | --- |
| GET | `/api/health` | Kiểm tra cổng, độ dài hàng đợi gửi HIS |
| GET | `/api/profiles` | Các hồ sơ người dùng được xem (bản thân, người nhà) |
| GET | `/api/patients/{id}/bundle` | Toàn bộ dữ liệu một hồ sơ: đợt điều trị, kết quả (đã lọc nhạy cảm), viện phí, thuốc, lịch hẹn, thông báo |
| POST | `/api/patients/{id}/notifications/read` | Đánh dấu đã đọc |
| POST | `/api/invoices/{id}/payment-intent` | Tạo yêu cầu thanh toán: số tiền còn lại, mã đối soát, dữ liệu QR, hạn 15 phút |
| POST | `/api/meds/{id}/doses` | Người bệnh ngoại trú ghi đã uống thuốc: `{ date, slot, taken }` |
| POST | `/api/appointments` | Đặt lịch: `{ patientId, at, kind, place, note }` |
| GET | `/api/ops/summary` | Số liệu Bảng điều hành |

Trước khi dùng thật, mọi route `/api/patients/*`, `/api/invoices/*`, `/api/meds/*` phải kiểm tra người gọi có quyền với hồ sơ đó theo phạm vi đã được đồng ý; `/api/ops/*` chỉ cho nhân viên.
