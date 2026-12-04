// Chính sách trả kết quả về app.
//
// Xét nghiệm, chẩn đoán hình ảnh, thăm dò chức năng: hiện ngay khi HIS/LIS/PACS có kết quả
// đã ký số. Trắc nghiệm tâm lý và các kết quả gắn cờ nhạy cảm: chỉ hiện sau khi bác sĩ
// điều trị bấm "cho phép xem", vì một con số thang điểm đọc một mình, không có người
// giải thích, có thể làm người bệnh hoảng sợ hoặc hiểu sai.

import type { DiagnosticReport, ResultKind } from './domain';

export type Visibility = 'cho_ket_qua' | 'cho_bac_si' | 'xem_duoc';

export function visibility(r: DiagnosticReport): Visibility {
  if (!r.resultAt) return 'cho_ket_qua';
  if (r.sensitive && !r.releasedAt) return 'cho_bac_si';
  return 'xem_duoc';
}

export const KIND_LABEL: Record<ResultKind, string> = {
  xet_nghiem: 'Xét nghiệm',
  cdha: 'Chẩn đoán hình ảnh',
  tham_do_chuc_nang: 'Thăm dò chức năng',
  trac_nghiem_tam_ly: 'Trắc nghiệm tâm lý',
};

export const VISIBILITY_LABEL: Record<Visibility, string> = {
  cho_ket_qua: 'Đang thực hiện',
  cho_bac_si: 'Bác sĩ sẽ trao đổi trực tiếp',
  xem_duoc: 'Đã có kết quả',
};

export function abnormalCount(r: DiagnosticReport): number {
  return r.observations.filter((o) => o.flag).length;
}
