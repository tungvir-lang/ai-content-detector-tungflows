// Tổng hợp chi phí một đợt điều trị: tổng, BHYT chi trả, người bệnh chi trả,
// đã nộp, còn phải nộp hoặc được hoàn.

import type { ChargeGroup, ChargeLine, Invoice } from './domain';

export const GROUP_LABEL: Record<ChargeGroup, string> = {
  kham: 'Khám bệnh',
  giuong: 'Ngày giường',
  thuoc: 'Thuốc',
  xet_nghiem: 'Xét nghiệm',
  cdha: 'Chẩn đoán hình ảnh, thăm dò',
  tri_lieu: 'Trắc nghiệm, trị liệu tâm lý',
  dich_vu: 'Dịch vụ theo yêu cầu (ngoài BHYT)',
};

export interface CostSummary {
  total: number;
  bhyt: number;
  patientShare: number;
  paid: number;
  /** Dương: còn phải nộp. Âm: bệnh viện hoàn lại khi ra viện. */
  balance: number;
  byGroup: { group: ChargeGroup; total: number; patient: number }[];
}

export function lineTotal(line: ChargeLine): number {
  return line.qty * line.unitPrice;
}

export function lineBhyt(line: ChargeLine): number {
  return Math.round(lineTotal(line) * line.bhytRate);
}

export function summarize(lines: ChargeLine[], invoices: Invoice[]): CostSummary {
  const groups = new Map<ChargeGroup, { total: number; patient: number }>();
  let total = 0;
  let bhyt = 0;
  for (const line of lines) {
    const t = lineTotal(line);
    const b = lineBhyt(line);
    total += t;
    bhyt += b;
    const g = groups.get(line.group) ?? { total: 0, patient: 0 };
    g.total += t;
    g.patient += t - b;
    groups.set(line.group, g);
  }
  const paid = invoices.filter((i) => i.status !== 'da_huy').reduce((s, i) => s + i.paid, 0);
  const patientShare = total - bhyt;
  return {
    total,
    bhyt,
    patientShare,
    paid,
    balance: patientShare - paid,
    byGroup: [...groups.entries()]
      .map(([group, v]) => ({ group, ...v }))
      .sort((a, b) => b.patient - a.patient),
  };
}
