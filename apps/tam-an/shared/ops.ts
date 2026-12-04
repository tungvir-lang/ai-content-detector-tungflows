// Ảnh chụp vận hành cho Ban Giám đốc và phòng CNTT: luồng dữ liệu có thông không,
// tiền về có tự khớp không, kết quả nào đang chờ bác sĩ, ai có nguy cơ bỏ điều trị.
// Phần "toàn viện" là số liệu minh họa cố định; phần hàng đợi lấy thật từ HospitalStore.

import type { Iso } from './domain';
import type { HospitalStore, UnmatchedPayment } from './store';

export type FeedStatus = 'tot' | 'cham' | 'mat_ket_noi';

export interface Feed {
  system: string;
  role: string;
  lastSyncSeconds: number;
  status: FeedStatus;
}

export interface FollowUpRisk {
  pid: string;
  initials: string;
  program: string;
  overdueDays: number;
  lastVisit: string;
}

export interface OpsSnapshot {
  generatedAt: Iso;
  illustrative: true;
  census: { inpatients: number; beds: number; outpatientsToday: number; dischargesNext3Days: number };
  payments: { count: number; amount: number; autoMatched: number; manual: number };
  results: { releasedToday: number; awaitingClinician: number };
  feeds: Feed[];
  unmatched: UnmatchedPayment[];
  followUp: FollowUpRisk[];
}

function feedStatus(seconds: number): FeedStatus {
  if (seconds <= 300) return 'tot';
  if (seconds <= 1800) return 'cham';
  return 'mat_ket_noi';
}

export function opsSnapshot(store: HospitalStore, now: Date): OpsSnapshot {
  // Giao dịch đã tự khớp trước đó trong ngày (minh họa). Hàng đợi xử lý tay lấy thật từ store.
  const base = { count: 84, amount: 196_420_000 };
  const today = store.todayPayments(now);
  const unmatched = store.unmatchedPayments();
  const pending = store.pendingReleases();

  const feeds: Feed[] = [
    { system: 'HIS', role: 'Tiếp đón, chỉ định, viện phí', lastSyncSeconds: 42 },
    { system: 'EMR', role: 'Bệnh án điện tử, ký số', lastSyncSeconds: 65 },
    { system: 'LIS', role: 'Kết quả xét nghiệm', lastSyncSeconds: 118 },
    { system: 'PACS', role: 'Thăm dò, hình ảnh', lastSyncSeconds: 410 },
    { system: 'Ngân hàng', role: 'Webhook báo có', lastSyncSeconds: 25 },
    { system: 'Cổng BHYT', role: 'Tra cứu thẻ, gửi XML', lastSyncSeconds: 240 },
  ].map((f) => ({ ...f, status: feedStatus(f.lastSyncSeconds) }));

  return {
    generatedAt: now.toISOString(),
    illustrative: true,
    census: { inpatients: 186, beds: 210, outpatientsToday: 142, dischargesNext3Days: 11 },
    payments: {
      count: base.count + today.length + unmatched.length,
      amount: base.amount + today.reduce((s, p) => s + p.amount, 0) + unmatched.reduce((s, u) => s + u.payment.amount, 0),
      autoMatched: base.count + today.length,
      manual: unmatched.length,
    },
    results: { releasedToday: 318, awaitingClinician: pending.length },
    feeds,
    unmatched,
    followUp: [
      { pid: 'BN-25-011873', initials: 'N.V.T', program: 'Quản lý tâm thần phân liệt tại cộng đồng', overdueDays: 12, lastVisit: '42 ngày trước' },
      { pid: 'BN-24-007410', initials: 'L.T.H', program: 'Cấp thuốc hằng tháng', overdueDays: 9, lastVisit: '39 ngày trước' },
      { pid: 'BN-26-002291', initials: 'P.Q.D', program: 'Theo dõi sau ra viện', overdueDays: 6, lastVisit: '20 ngày trước' },
      { pid: 'BN-23-015022', initials: 'Đ.T.M', program: 'Quản lý động kinh', overdueDays: 4, lastVisit: '34 ngày trước' },
    ],
  };
}
