// Hợp đồng giữa giao diện và cổng tích hợp. Có hai bản cài đặt:
//  - DemoApi (mock.ts): chạy trong trình duyệt, dữ liệu giả lập — để trình diễn, thử nghiệm UX.
//  - HttpApi (http.ts): gọi cổng thật (server/), cổng này kéo dữ liệu từ HIS của bệnh viện.

import type { AppointmentKind, Iso, MedSlot, PatientBundle, PaymentIntent, Profile } from '../../shared/domain';
import type { OpsSnapshot } from '../../shared/ops';
import type { ReceiveResult } from '../../shared/store';

export interface BookingInput {
  patientId: string;
  at: Iso;
  kind: AppointmentKind;
  place: string;
  note?: string;
}

export interface AppApi {
  readonly mode: 'demo' | 'cong_tich_hop';
  profiles(): Promise<Profile[]>;
  bundle(patientId: string): Promise<PatientBundle>;
  paymentIntent(invoiceId: string): Promise<PaymentIntent>;
  logDose(medId: string, date: string, slot: MedSlot, taken: boolean): Promise<void>;
  book(input: BookingInput): Promise<void>;
  markRead(patientId: string): Promise<void>;
  ops(): Promise<OpsSnapshot>;
  /** Bác sĩ cho phép xem kết quả nhạy cảm (bản thật làm trên HIS/EMR, có xác thực nhân viên). */
  releaseReport(reportId: string, note: string): Promise<void>;
  /** Chỉ dùng để trình diễn: giả lập ngân hàng gửi webhook báo có. */
  simulateBankCredit(content: string, amount: number): Promise<ReceiveResult>;
}
