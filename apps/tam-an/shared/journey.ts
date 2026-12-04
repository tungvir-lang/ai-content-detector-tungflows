// Suy ra hành trình điều trị từ các sự kiện HIS/EMR/LIS đẩy về. Người bệnh không phải
// hỏi "tôi đang ở bước nào": app tự tính từ dữ liệu, không ai phải cập nhật tay.

import type { CostSummary } from './billing';
import type { Appointment, Encounter, EncounterClass, StageKey } from './domain';
import { daysBetween } from './time';

export const STAGES: Record<EncounterClass, StageKey[]> = {
  noi_tru: ['tiep_don', 'kham', 'can_lam_sang', 'nhap_vien', 'dieu_tri', 'danh_gia_ra_vien', 'ra_vien', 'theo_doi'],
  ngoai_tru: ['tiep_don', 'kham', 'can_lam_sang', 'ke_don', 'nhan_thuoc', 'theo_doi'],
};

export const STAGE_LABEL: Record<StageKey, string> = {
  tiep_don: 'Tiếp đón',
  kham: 'Khám chuyên khoa',
  can_lam_sang: 'Cận lâm sàng',
  nhap_vien: 'Nhập viện',
  dieu_tri: 'Điều trị',
  danh_gia_ra_vien: 'Đánh giá trước ra viện',
  ra_vien: 'Ra viện',
  ke_don: 'Kết luận và kê đơn',
  nhan_thuoc: 'Nhận thuốc',
  theo_doi: 'Theo dõi, tái khám',
};

export type StageState = 'xong' | 'dang' | 'sap_toi';

export interface StageView {
  key: StageKey;
  label: string;
  state: StageState;
  events: Encounter['events'];
}

export function buildJourney(enc: Encounter): StageView[] {
  const order = STAGES[enc.class];
  const byStage = new Map<StageKey, Encounter['events']>();
  for (const e of [...enc.events].sort((a, b) => a.at.localeCompare(b.at))) {
    byStage.set(e.stage, [...(byStage.get(e.stage) ?? []), e]);
  }

  let current = -1;
  order.forEach((k, i) => {
    if (byStage.has(k)) current = i;
  });
  // Đã ra viện / đã nhận thuốc: chuyển sang giai đoạn theo dõi.
  const finishedAt = enc.class === 'noi_tru' ? order.indexOf('ra_vien') : order.indexOf('nhan_thuoc');
  if (enc.status !== 'dang_dieu_tri' && current <= finishedAt) current = finishedAt + 1;

  return order.map((key, i) => ({
    key,
    label: STAGE_LABEL[key],
    state: i < current ? 'xong' : i === current ? 'dang' : 'sap_toi',
    events: byStage.get(key) ?? [],
  }));
}

export interface StayProgress {
  day: number; // ngày điều trị thứ mấy (tính cả ngày vào)
  expectedDays?: number;
  daysLeft?: number;
  percent?: number;
}

export function stayProgress(enc: Encounter, now: Date): StayProgress {
  const day = daysBetween(enc.startedAt, enc.endedAt ?? now) + 1;
  if (!enc.expectedDischargeAt) return { day };
  const expectedDays = daysBetween(enc.startedAt, enc.expectedDischargeAt) + 1;
  const daysLeft = Math.max(0, daysBetween(now, enc.expectedDischargeAt));
  return { day, expectedDays, daysLeft, percent: Math.min(100, Math.round((day / expectedDays) * 100)) };
}

export interface ChecklistItem {
  key: string;
  label: string;
  done: boolean;
  hint: string;
}

/** Danh mục sẵn sàng ra viện — mỗi mục lấy từ một nguồn dữ liệu thật, không đánh dấu tay. */
export function dischargeChecklist(enc: Encounter, cost: CostSummary, appointments: Appointment[]): ChecklistItem[] {
  const d = enc.discharge ?? {
    summarySigned: false,
    prescriptionReady: false,
    familyMeetingDone: false,
    safetyPlanReviewed: false,
  };
  const followUp = appointments.some(
    (a) => a.patientId === enc.patientId && a.kind === 'tai_kham' && a.status === 'da_dat' && a.at > (enc.expectedDischargeAt ?? enc.startedAt),
  );
  return [
    {
      key: 'chi_phi',
      label: 'Chi phí đã thanh toán đủ',
      done: cost.balance <= 0,
      hint: cost.balance > 0 ? 'Còn khoản cần nộp — xem mục Thanh toán' : 'Phần dư tạm ứng được hoàn khi ra viện',
    },
    {
      key: 'hop_gia_dinh',
      label: 'Họp gia đình, hướng dẫn chăm sóc tại nhà',
      done: d.familyMeetingDone,
      hint: 'Bác sĩ và điều dưỡng hướng dẫn người nhà nhận biết dấu hiệu tái phát',
    },
    {
      key: 'ke_hoach_an_toan',
      label: 'Kế hoạch an toàn đã được rà soát',
      done: d.safetyPlanReviewed,
      hint: 'Ai cần gọi, làm gì khi có dấu hiệu khủng hoảng',
    },
    {
      key: 'don_thuoc',
      label: 'Đơn thuốc ra viện',
      done: d.prescriptionReady,
      hint: 'Đơn điện tử được gửi vào app và liên thông Đơn thuốc quốc gia',
    },
    {
      key: 'giay_ra_vien',
      label: 'Giấy ra viện, tóm tắt bệnh án (ký số)',
      done: d.summarySigned,
      hint: 'Bản điện tử có chữ ký số, tải về được',
    },
    {
      key: 'tai_kham',
      label: 'Đã có lịch tái khám sau ra viện',
      done: followUp,
      hint: 'Tái khám đúng hẹn giúp giảm nguy cơ tái phát',
    },
  ];
}

