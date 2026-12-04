// Lõi nghiệp vụ của cổng tích hợp, dùng chung cho:
//  - server/ (cổng thật, nhận dữ liệu HIS và webhook ngân hàng),
//  - src/his/mock.ts (chế độ demo chạy hoàn toàn trong trình duyệt).
// Lưu trong bộ nhớ; bản triển khai thật thay bằng cơ sở dữ liệu nhưng giữ nguyên quy tắc.

import { buildJourney } from './journey';
import type {
  Appointment,
  AppointmentKind,
  ClinicalEvent,
  DiagnosticReport,
  Invoice,
  Iso,
  MedSlot,
  PatientBundle,
  Payment,
  PaymentIntent,
  Profile,
} from './domain';
import type { Seed } from './fixtures';
import { reconcile, type ReconcileResult } from './reconcile';
import { vnYmd } from './time';

export interface UnmatchedPayment {
  payment: Payment;
  reason: string;
  candidates: string[];
}

export interface AuditEntry {
  at: Iso;
  actor: string;
  action: string;
  target: string;
}

/** Ngân hàng có thể gửi lại cùng một webhook nhiều lần: lần sau chỉ báo trùng. */
export type ReceiveResult = { duplicate: true } | { duplicate: false; result: ReconcileResult };

export class HospitalStore {
  private s: Seed;
  private unmatched: UnmatchedPayment[] = [];
  private seenTxn = new Set<string>();
  private audit: AuditEntry[] = [];
  private einvoiceSeq = 19_400;
  private idSeq = 0;

  constructor(seed: Seed) {
    this.s = structuredClone(seed);
    for (const p of this.s.payments) this.seenTxn.add(p.txnId);
  }

  private nextId(prefix: string): string {
    this.idSeq += 1;
    return `${prefix}-${Date.now().toString(36)}-${this.idSeq}`;
  }

  private log(at: Iso, actor: string, action: string, target: string) {
    this.audit.unshift({ at, actor, action, target });
    if (this.audit.length > 500) this.audit.length = 500;
  }

  profiles(): Profile[] {
    return structuredClone(this.s.profiles);
  }

  invoice(id: string): Invoice | undefined {
    const inv = this.s.invoices.find((i) => i.id === id);
    return inv && structuredClone(inv);
  }

  hasPatient(patientId: string): boolean {
    return this.s.profiles.some((p) => p.patient.id === patientId);
  }

  bundle(patientId: string, now: Date): PatientBundle {
    const profile = this.s.profiles.find((p) => p.patient.id === patientId);
    if (!profile) throw new Error(`Không có hồ sơ ${patientId}`);
    const mine = <T extends { patientId: string }>(xs: T[]) => xs.filter((x) => x.patientId === patientId);
    const encounters = mine(this.s.encounters);
    const encIds = new Set(encounters.map((e) => e.id));
    const medIds = new Set(mine(this.s.meds).map((m) => m.id));
    const invoiceIds = new Set(mine(this.s.invoices).map((i) => i.id));
    return structuredClone({
      profile,
      encounters,
      reports: mine(this.s.reports),
      charges: this.s.charges.filter((c) => encIds.has(c.encounterId)),
      invoices: mine(this.s.invoices),
      payments: this.s.payments.filter((p) => p.invoiceId && invoiceIds.has(p.invoiceId)),
      meds: mine(this.s.meds),
      doses: this.s.doses.filter((d) => medIds.has(d.medId)),
      appointments: mine(this.s.appointments),
      notifications: mine(this.s.notifications).sort((a, b) => b.at.localeCompare(a.at)),
      syncedAt: now.toISOString(),
    });
  }

  createPaymentIntent(invoiceId: string, now: Date): PaymentIntent {
    const inv = this.s.invoices.find((i) => i.id === invoiceId);
    if (!inv) throw new Error('Không tìm thấy phiếu thu');
    if (inv.status === 'da_thanh_toan' || inv.status === 'da_huy') throw new Error('Phiếu thu không còn chờ thanh toán');
    const amount = inv.amount - inv.paid;
    return {
      invoiceId,
      reference: inv.reference,
      amount,
      // Bản mẫu: chuỗi minh họa, cố ý KHÔNG theo chuẩn EMVCo/VietQR để không ai chuyển tiền nhầm.
      // Bản thật: ghép chuỗi VietQR (mã BIN ngân hàng, số tài khoản, số tiền, nội dung = reference).
      qrPayload: `TAM-AN-DEMO|${inv.reference}|${amount}|KHONG-DUNG-DE-CHUYEN-TIEN`,
      bankName: 'Ngân hàng đối tác (minh họa)',
      accountName: 'BV SUC KHOE TAM THAN (DEMO)',
      expiresAt: new Date(now.getTime() + 15 * 60_000).toISOString(),
    };
  }

  /** Nhận một giao dịch báo có từ ngân hàng. Gọi lại với cùng txnId không ghi thêm gì. */
  receivePayment(payment: Payment, now: Date): ReceiveResult {
    if (this.seenTxn.has(payment.txnId)) return { duplicate: true };
    this.seenTxn.add(payment.txnId);

    const result = reconcile(payment, this.s.invoices);
    const at = now.toISOString();
    if (result.kind === 'can_xu_ly_tay') {
      this.unmatched.unshift({ payment, reason: result.reason, candidates: result.candidates });
      this.log(at, 'he_thong', `Chuyển xử lý tay: ${result.reason}`, payment.txnId);
      return { duplicate: false, result };
    }

    const inv = this.s.invoices.find((i) => i.id === result.invoiceId)!;
    inv.paid = result.paid;
    inv.status = result.status;
    if (result.status === 'da_thanh_toan') {
      inv.paidAt = at;
      this.einvoiceSeq += 1;
      inv.einvoiceCode = `HD26-0${this.einvoiceSeq}`;
    }
    this.s.payments.push({ ...payment, invoiceId: inv.id });

    const enc = this.s.encounters.find((e) => e.id === inv.encounterId);
    if (enc) {
      const current = buildJourney(enc).find((st) => st.state === 'dang')?.key ?? 'dieu_tri';
      const ev: ClinicalEvent = {
        id: this.nextId('ev'),
        at,
        stage: current,
        source: 'NGAN_HANG',
        title: `Đã nhận ${payment.amount.toLocaleString('vi-VN')} đ: ${inv.title.toLowerCase()}`,
        detail: 'Ngân hàng báo có, hệ thống tự đối soát và gửi dữ liệu về HIS. Hóa đơn điện tử đã phát hành.',
      };
      enc.events.push(ev);
    }
    this.s.notifications.push({
      id: this.nextId('n'),
      patientId: inv.patientId,
      at,
      kind: 'thanh_toan',
      title: 'Thanh toán thành công',
      body: `${inv.title}: đã nhận ${payment.amount.toLocaleString('vi-VN')} đ. Hóa đơn điện tử ${inv.einvoiceCode ?? 'sẽ phát hành khi nộp đủ'}.`,
      read: false,
    });
    this.log(at, 'he_thong', `Đối soát tự động ${payment.amount} đ`, `${payment.txnId} → ${inv.id}`);
    return { duplicate: false, result };
  }

  /** Bác sĩ cho phép người bệnh xem một kết quả nhạy cảm. */
  releaseReport(reportId: string, note: string, actor: string, now: Date): DiagnosticReport {
    const r = this.s.reports.find((x) => x.id === reportId);
    if (!r) throw new Error('Không tìm thấy kết quả');
    if (!r.resultAt) throw new Error('Chưa có kết quả để trả');
    r.releasedAt = now.toISOString();
    r.releaseNote = note;
    this.s.notifications.push({
      id: this.nextId('n'),
      patientId: r.patientId,
      at: r.releasedAt,
      kind: 'ket_qua',
      title: 'Có kết quả mới',
      body: 'Bác sĩ đã cho phép xem một kết quả. Bấm để xem.',
      read: false,
    });
    this.log(r.releasedAt, actor, 'Cho phép xem kết quả nhạy cảm', reportId);
    return structuredClone(r);
  }

  /** Nhận kết quả mới từ LIS/PACS/HIS (cổng đẩy về khi máy xét nghiệm trả kết quả đã ký). */
  upsertReport(report: DiagnosticReport, now: Date): void {
    const i = this.s.reports.findIndex((r) => r.id === report.id);
    const existed = i >= 0;
    if (existed) this.s.reports[i] = report;
    else this.s.reports.push(report);
    if (report.resultAt && !report.sensitive) {
      this.s.notifications.push({
        id: this.nextId('n'),
        patientId: report.patientId,
        at: now.toISOString(),
        kind: 'ket_qua',
        title: `Có kết quả ${report.title.toLowerCase()}`,
        body: 'Kết quả đã được ký số. Bấm để xem.',
        read: false,
      });
    }
    this.log(now.toISOString(), 'his', existed ? 'Cập nhật kết quả' : 'Nhận kết quả mới', report.id);
  }

  logDose(medId: string, date: string, slot: MedSlot, taken: boolean): void {
    const med = this.s.meds.find((m) => m.id === medId);
    if (!med) throw new Error('Không tìm thấy thuốc');
    if (med.administeredInWard) throw new Error('Thuốc trong viện do điều dưỡng xác nhận');
    const existing = this.s.doses.find((d) => d.medId === medId && d.date === date && d.slot === slot);
    if (existing) existing.taken = taken;
    else this.s.doses.push({ medId, date, slot, taken, by: 'nguoi_benh' });
  }

  bookAppointment(input: { patientId: string; at: Iso; kind: AppointmentKind; place: string; note?: string }, now: Date): Appointment {
    if (!this.hasPatient(input.patientId)) throw new Error('Không có hồ sơ');
    if (input.at <= now.toISOString()) throw new Error('Thời điểm hẹn phải ở tương lai');
    const sameDay = this.s.appointments.filter((a) => vnYmd(a.at) === vnYmd(input.at)).length;
    const appt: Appointment = {
      id: this.nextId('a'),
      ...input,
      status: 'da_dat',
      ticket: `A-${String(13 + sameDay).padStart(3, '0')}`,
    };
    this.s.appointments.push(appt);
    this.log(now.toISOString(), input.patientId, 'Đặt lịch', appt.id);
    return structuredClone(appt);
  }

  markNotificationsRead(patientId: string): void {
    for (const n of this.s.notifications) if (n.patientId === patientId) n.read = true;
  }

  unmatchedPayments(): UnmatchedPayment[] {
    return structuredClone(this.unmatched);
  }

  pendingReleases(): DiagnosticReport[] {
    return structuredClone(this.s.reports.filter((r) => r.sensitive && r.resultAt && !r.releasedAt));
  }

  todayPayments(now: Date): Payment[] {
    const day = vnYmd(now);
    return structuredClone(this.s.payments.filter((p) => vnYmd(p.at) === day));
  }

  auditLog(): AuditEntry[] {
    return structuredClone(this.audit);
  }
}
