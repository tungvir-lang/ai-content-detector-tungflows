import assert from 'node:assert/strict';
import { test } from 'node:test';
import { summarize } from '../shared/billing';
import { buildSeed, DEMO_PATIENT_FATHER } from '../shared/fixtures';
import { buildJourney, dischargeChecklist, stayProgress } from '../shared/journey';
import { scorePhq9 } from '../shared/phq9';
import { visibility } from '../shared/results';
import { HospitalStore } from '../shared/store';

const NOW = new Date('2026-12-04T03:00:00.000Z'); // 10:00 giờ Việt Nam

test('PHQ-9: ngưỡng mức độ đúng chuẩn', () => {
  const cases: [number, string][] = [
    [0, 'toi_thieu'], [4, 'toi_thieu'], [5, 'nhe'], [9, 'nhe'], [10, 'trung_binh'],
    [14, 'trung_binh'], [15, 'trung_binh_nang'], [19, 'trung_binh_nang'], [20, 'nang'], [27, 'nang'],
  ];
  for (const [score, band] of cases) {
    const answers = Array(9).fill(0);
    let left = score;
    for (let i = 0; i < 8 && left > 0; i++) {
      answers[i] = Math.min(3, left);
      left -= answers[i];
    }
    answers[8] = left; // phần còn lại (0..3) dồn vào câu 9
    assert.equal(scorePhq9(answers).band, band, `điểm ${score}`);
  }
});

test('PHQ-9: câu 9 khác 0 luôn bật luồng an toàn, kể cả tổng điểm thấp', () => {
  const r = scorePhq9([0, 0, 0, 0, 0, 0, 0, 0, 1]);
  assert.equal(r.score, 1);
  assert.equal(r.safetyFlag, true);
  assert.equal(scorePhq9(Array(9).fill(1)).safetyFlag, true);
  assert.equal(scorePhq9([3, 3, 3, 3, 3, 3, 3, 3, 0]).safetyFlag, false);
  assert.throws(() => scorePhq9([1, 2]));
  assert.throws(() => scorePhq9(Array(9).fill(4)));
});

test('hành trình nội trú: đang ở bước điều trị, các bước trước đã xong', () => {
  const seed = buildSeed(NOW);
  const enc = seed.encounters.find((e) => e.class === 'noi_tru')!;
  const states = Object.fromEntries(buildJourney(enc).map((s) => [s.key, s.state]));
  assert.deepEqual(states, {
    tiep_don: 'xong', kham: 'xong', can_lam_sang: 'xong', nhap_vien: 'xong',
    dieu_tri: 'dang', danh_gia_ra_vien: 'sap_toi', ra_vien: 'sap_toi', theo_doi: 'sap_toi',
  });
  const p = stayProgress(enc, NOW);
  assert.equal(p.day, 9);
  assert.equal(p.expectedDays, 15);
  assert.equal(p.daysLeft, 6);
});

test('hành trình ngoại trú đã nhận thuốc: chuyển sang theo dõi', () => {
  const enc = buildSeed(NOW).encounters.find((e) => e.class === 'ngoai_tru')!;
  const j = buildJourney(enc);
  assert.equal(j.find((s) => s.state === 'dang')?.key, 'theo_doi');
  assert.ok(j.filter((s) => s.key !== 'theo_doi').every((s) => s.state === 'xong'));
});

test('viện phí: BHYT, cùng chi trả, ngoài BHYT và số còn phải nộp', () => {
  const seed = buildSeed(NOW);
  const nt = seed.encounters.find((e) => e.class === 'noi_tru')!.id;
  const s = summarize(seed.charges.filter((c) => c.encounterId === nt), seed.invoices.filter((i) => i.encounterId === nt));
  assert.equal(s.total, 5_784_300);
  assert.equal(s.bhyt, 2_503_440);
  assert.equal(s.patientShare, 3_280_860);
  assert.equal(s.paid, 2_000_000);
  assert.equal(s.balance, 1_280_860);
});

test('nộp tạm ứng bổ sung qua QR: tự đối soát, cập nhật hành trình và danh mục ra viện', () => {
  const store = new HospitalStore(buildSeed(NOW));
  const before = store.bundle(DEMO_PATIENT_FATHER, NOW);
  const inv = before.invoices.find((i) => i.status === 'cho_thanh_toan')!;
  const enc = before.encounters[0];
  const costOf = (b: typeof before) => summarize(b.charges, b.invoices);
  assert.equal(dischargeChecklist(enc, costOf(before), before.appointments).find((c) => c.key === 'chi_phi')!.done, false);

  const r = store.receivePayment({ txnId: 'FT1', amount: inv.amount, content: `ck ${inv.reference.toLowerCase()}`, at: NOW.toISOString(), channel: 'vietqr' }, NOW);
  assert.equal(r.duplicate, false);
  assert.equal(!r.duplicate && r.result.kind, 'khop');
  assert.deepEqual(store.receivePayment({ txnId: 'FT1', amount: inv.amount, content: inv.reference, at: NOW.toISOString(), channel: 'vietqr' }, NOW), { duplicate: true });

  const after = store.bundle(DEMO_PATIENT_FATHER, NOW);
  const paid = after.invoices.find((i) => i.id === inv.id)!;
  assert.equal(paid.status, 'da_thanh_toan');
  assert.ok(paid.einvoiceCode);
  assert.ok(after.encounters[0].events.some((e) => e.source === 'NGAN_HANG' && e.at === NOW.toISOString()));
  assert.equal(dischargeChecklist(after.encounters[0], costOf(after), after.appointments).find((c) => c.key === 'chi_phi')!.done, true);
  assert.equal(after.payments.length, before.payments.length + 1);
});

test('kết quả trắc nghiệm tâm lý chỉ hiện sau khi bác sĩ cho phép', () => {
  const store = new HospitalStore(buildSeed(NOW));
  const hamd = store.bundle(DEMO_PATIENT_FATHER, NOW).reports.find((r) => r.id === 'r6')!;
  assert.equal(visibility(hamd), 'cho_bac_si');
  assert.equal(store.pendingReleases().length, 1);
  store.releaseReport('r6', 'Đã trao đổi', 'bs', NOW);
  assert.equal(visibility(store.bundle(DEMO_PATIENT_FATHER, NOW).reports.find((r) => r.id === 'r6')!), 'xem_duoc');
  assert.equal(store.pendingReleases().length, 0);
  const pending = store.bundle(DEMO_PATIENT_FATHER, NOW).reports.find((r) => r.id === 'r7')!;
  assert.equal(visibility(pending), 'cho_ket_qua');
});

test('không cho người bệnh tự đánh dấu thuốc điều dưỡng phát trong viện', () => {
  const store = new HospitalStore(buildSeed(NOW));
  assert.throws(() => store.logDose('m1', '2026-12-04', 'sang', true));
  store.logDose('m3', '2026-12-04', 'sang', true);
});
