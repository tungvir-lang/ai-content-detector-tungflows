// Mô hình dữ liệu dùng chung cho app, cổng tích hợp (server) và kiểm thử.
// Tên trường bám theo tài nguyên HL7 FHIR R4 (Patient, Encounter, DiagnosticReport,
// Observation, MedicationRequest, Appointment, Invoice, PaymentReconciliation) để
// sau này ánh xạ sang HIS của bệnh viện không phải đổi cấu trúc.
// Thư mục shared/ không được import API của trình duyệt hay Node.

export type Iso = string; // thời điểm ISO 8601 (UTC)

export type Relationship = 'ban_than' | 'cha' | 'me' | 'con' | 'vo_chong' | 'anh_chi_em' | 'giam_ho';

/** Quyền mà chủ tài khoản được người bệnh (hoặc người giám hộ hợp pháp) ủy quyền. */
export type Scope = 'xem_ket_qua' | 'thanh_toan' | 'nhan_thong_bao' | 'dat_lich' | 'xem_hanh_trinh';

export interface Patient {
  id: string; // mã người bệnh (PID) trong HIS
  fullName: string;
  birthDate: string; // yyyy-mm-dd
  gender: 'nam' | 'nu';
  idMasked: string; // số CCCD đã che, ví dụ ***********123
  bhyt?: {
    number: string;
    validTo: string;
    coverage: number; // mức hưởng 0..1
  };
}

export interface Profile {
  patient: Patient;
  relationship: Relationship;
  scopes: Scope[];
  /** Căn cứ ủy quyền: OTP gửi tới số điện thoại người bệnh đã đăng ký, hoặc giấy tờ giám hộ. */
  consent: { method: 'otp' | 'giay_giam_ho' | 'chu_tai_khoan'; at: Iso };
}

export type EncounterClass = 'noi_tru' | 'ngoai_tru';
export type EncounterStatus = 'dang_dieu_tri' | 'da_ra_vien' | 'theo_doi';

export type StageKey =
  | 'tiep_don'
  | 'kham'
  | 'can_lam_sang'
  | 'nhap_vien'
  | 'dieu_tri'
  | 'danh_gia_ra_vien'
  | 'ra_vien'
  | 'ke_don'
  | 'nhan_thuoc'
  | 'theo_doi';

export type EventSource = 'HIS' | 'LIS' | 'PACS' | 'EMR' | 'APP' | 'NGAN_HANG';

export interface ClinicalEvent {
  id: string;
  at: Iso;
  stage: StageKey;
  title: string;
  detail?: string;
  source: EventSource;
}

export type PlanKind = 'thuoc' | 'kham' | 'tri_lieu' | 'sinh_hieu' | 'tham_nuoi' | 'an_uong';

export interface PlanItem {
  time: string; // HH:mm giờ Việt Nam
  title: string;
  kind: PlanKind;
  note?: string;
}

export interface VitalSign {
  at: Iso;
  pulse: number;
  systolic: number;
  diastolic: number;
  temperature: number;
  sleepHours: number; // giờ ngủ điều dưỡng ghi nhận đêm trước
}

export interface Encounter {
  id: string; // mã đợt điều trị (mã bệnh án / mã lượt khám)
  patientId: string;
  class: EncounterClass;
  status: EncounterStatus;
  department: string;
  room?: string;
  bed?: string;
  attendingDoctor: string;
  diagnosis: { code: string; label: string }; // ICD-10
  startedAt: Iso;
  expectedDischargeAt?: Iso;
  endedAt?: Iso;
  events: ClinicalEvent[];
  todayPlan?: PlanItem[];
  vitals?: VitalSign[];
  discharge?: {
    summarySigned: boolean;
    prescriptionReady: boolean;
    familyMeetingDone: boolean;
    safetyPlanReviewed: boolean;
  };
}

export type ResultKind = 'xet_nghiem' | 'cdha' | 'tham_do_chuc_nang' | 'trac_nghiem_tam_ly';

export interface Observation {
  code: string;
  name: string;
  value: string;
  unit?: string;
  refRange?: string;
  flag?: 'cao' | 'thap' | 'bat_thuong';
}

export interface DiagnosticReport {
  id: string;
  encounterId: string;
  patientId: string;
  kind: ResultKind;
  title: string;
  orderedAt: Iso;
  resultAt?: Iso;
  performer: string;
  observations: Observation[];
  conclusion?: string;
  /** Kết quả nhạy cảm (trắc nghiệm tâm lý...): chỉ hiện sau khi bác sĩ cho phép. */
  sensitive: boolean;
  releasedAt?: Iso;
  releaseNote?: string;
  signedBy?: string; // người ký số
}

export type ChargeGroup = 'kham' | 'giuong' | 'thuoc' | 'xet_nghiem' | 'cdha' | 'tri_lieu' | 'dich_vu';

export interface ChargeLine {
  id: string;
  encounterId: string;
  at: Iso;
  group: ChargeGroup;
  name: string;
  qty: number;
  unitPrice: number; // đồng
  /** Phần BHYT chi trả của dòng này (0..1), đã tính mức hưởng. 0 = ngoài BHYT. */
  bhytRate: number;
}

export type InvoiceKind = 'tam_ung' | 'thanh_toan' | 'ra_vien';
export type InvoiceStatus = 'cho_thanh_toan' | 'thanh_toan_mot_phan' | 'da_thanh_toan' | 'da_huy';

export interface Invoice {
  id: string;
  encounterId: string;
  patientId: string;
  kind: InvoiceKind;
  title: string;
  /** Mã đối soát in trong nội dung chuyển khoản. Xem shared/reconcile.ts. */
  reference: string;
  amount: number;
  paid: number;
  status: InvoiceStatus;
  createdAt: Iso;
  paidAt?: Iso;
  einvoiceCode?: string; // mã tra cứu hóa đơn điện tử
}

export type PaymentChannel = 'vietqr' | 'the' | 'tien_mat';

export interface Payment {
  txnId: string; // mã giao dịch phía ngân hàng — khóa chống ghi trùng
  amount: number;
  at: Iso;
  channel: PaymentChannel;
  content: string; // nội dung chuyển khoản gốc
  invoiceId?: string;
}

export type MedSlot = 'sang' | 'trua' | 'chieu' | 'toi';

export interface MedicationRequest {
  id: string;
  patientId: string;
  encounterId: string;
  drug: string;
  dose: string;
  slots: MedSlot[];
  instructions: string;
  startAt: Iso;
  days: number;
  /** Thuốc dùng trong viện do điều dưỡng phát; người nhà chỉ xem. */
  administeredInWard: boolean;
}

export interface DoseLog {
  medId: string;
  date: string; // yyyy-mm-dd giờ Việt Nam
  slot: MedSlot;
  taken: boolean;
  by: 'nguoi_benh' | 'dieu_duong';
}

export type AppointmentKind = 'tai_kham' | 'kham_moi' | 'tu_van_tu_xa' | 'cap_thuoc' | 'hop_gia_dinh';

export interface Appointment {
  id: string;
  patientId: string;
  at: Iso;
  kind: AppointmentKind;
  place: string;
  note?: string;
  status: 'da_dat' | 'da_den' | 'da_huy';
  ticket?: string; // số thứ tự
}

export type NotificationKind = 'ket_qua' | 'thanh_toan' | 'lich_hen' | 'thuoc' | 'hanh_trinh';

export interface AppNotification {
  id: string;
  patientId: string;
  at: Iso;
  kind: NotificationKind;
  title: string;
  body: string;
  read: boolean;
}

/** Toàn bộ dữ liệu của một hồ sơ mà app cần, do cổng tích hợp gom từ HIS/LIS/PACS/EMR. */
export interface PatientBundle {
  profile: Profile;
  encounters: Encounter[];
  reports: DiagnosticReport[];
  charges: ChargeLine[];
  invoices: Invoice[];
  payments: Payment[];
  meds: MedicationRequest[];
  doses: DoseLog[];
  appointments: Appointment[];
  notifications: AppNotification[];
  syncedAt: Iso;
}

export interface PaymentIntent {
  invoiceId: string;
  reference: string;
  amount: number;
  /** Chuỗi để vẽ mã QR. Bản mẫu dùng chuỗi minh họa, không chuyển tiền được. */
  qrPayload: string;
  bankName: string;
  accountName: string;
  expiresAt: Iso;
}
