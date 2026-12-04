import { summarize } from '../shared/billing';
import type { Encounter, MedSlot, PatientBundle } from '../shared/domain';
import { visibility } from '../shared/results';
import { daysBetween, vnHm, vnYmd } from '../shared/time';

/** Đợt điều trị đang diễn ra; nếu không có, đợt gần nhất. */
export function primaryEncounter(b: PatientBundle): Encounter | undefined {
  return [...b.encounters].sort((a, c) => {
    const rank = (e: Encounter) => (e.status === 'dang_dieu_tri' ? 0 : 1);
    return rank(a) - rank(c) || c.startedAt.localeCompare(a.startedAt);
  })[0];
}

export function costFor(b: PatientBundle, encounterId: string) {
  return summarize(
    b.charges.filter((c) => c.encounterId === encounterId),
    b.invoices.filter((i) => i.encounterId === encounterId),
  );
}

export const SLOT_LABEL: Record<MedSlot, string> = { sang: 'Sáng', trua: 'Trưa', chieu: 'Chiều', toi: 'Tối' };
const SLOT_TIME: Record<MedSlot, string> = { sang: '07:30', trua: '11:30', chieu: '16:30', toi: '20:00' };

export function slotDue(slot: MedSlot, now: Date): boolean {
  return vnHm(now) >= SLOT_TIME[slot];
}

export type TodoKind = 'thanh_toan' | 'ket_qua' | 'thuoc' | 'lich_hen';
export interface Todo {
  kind: TodoKind;
  title: string;
  detail: string;
  invoiceId?: string;
  medId?: string;
  slot?: MedSlot;
  at?: string;
}

/** Việc cần làm, tính tự động từ dữ liệu — không ai phải nhập tay. */
export function todos(b: PatientBundle, now: Date): Todo[] {
  const out: Todo[] = [];
  for (const inv of b.invoices) {
    if (inv.status === 'cho_thanh_toan' || inv.status === 'thanh_toan_mot_phan') {
      out.push({ kind: 'thanh_toan', title: inv.title, detail: `${(inv.amount - inv.paid).toLocaleString('vi-VN')} đ`, invoiceId: inv.id });
    }
  }
  const fresh = b.reports.filter((r) => visibility(r) === 'xem_duoc' && daysBetween(r.releasedAt ?? r.resultAt!, now) <= 1);
  if (fresh.length) {
    out.push({ kind: 'ket_qua', title: `${fresh.length} kết quả mới`, detail: fresh.map((r) => r.title).join(', ') });
  }
  const today = vnYmd(now);
  for (const m of b.meds.filter((x) => !x.administeredInWard)) {
    for (const slot of m.slots) {
      const logged = b.doses.some((d) => d.medId === m.id && d.date === today && d.slot === slot);
      if (!logged && slotDue(slot, now)) {
        out.push({ kind: 'thuoc', title: `Thuốc buổi ${SLOT_LABEL[slot].toLowerCase()}`, detail: `${m.drug}, ${m.dose}`, medId: m.id, slot });
      }
    }
  }
  for (const a of b.appointments) {
    const d = daysBetween(now, a.at);
    if (a.status === 'da_dat' && d >= 0 && d <= 7) {
      out.push({ kind: 'lich_hen', title: a.kind === 'hop_gia_dinh' ? 'Họp gia đình' : 'Lịch tái khám', detail: a.place, at: a.at });
    }
  }
  return out;
}
