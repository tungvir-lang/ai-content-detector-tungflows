import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Invoice, Payment } from '../shared/domain';
import { extractReferences, isValidReference, makeReference, reconcile } from '../shared/reconcile';

const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

test('mã đối soát sinh ra luôn hợp lệ và không trùng', () => {
  const seen = new Set<string>();
  for (let i = 0; i < 5000; i++) {
    const r = makeReference(26_000_000 + i);
    assert.ok(isValidReference(r), r);
    assert.equal(r.length, 10);
    seen.add(r);
  }
  assert.equal(seen.size, 5000);
});

test('mọi lỗi sai một ký tự đều bị phát hiện', () => {
  const ref = makeReference(26_004_102);
  for (let pos = 2; pos < 9; pos++) {
    for (const c of ALPHABET) {
      if (c === ref[pos]) continue;
      const bad = ref.slice(0, pos) + c + ref.slice(pos + 1);
      assert.equal(isValidReference(bad), false, `${bad} lẽ ra phải sai`);
    }
  }
});

test('nhận ra mã khi ngân hàng chèn dấu cách, đổi chữ thường, dồn nội dung', () => {
  const ref = makeReference(123_456);
  assert.deepEqual(extractReferences(`tran thu ha ck ${ref.slice(0, 4)} ${ref.slice(4).toLowerCase()} vien phi`), [ref]);
  assert.deepEqual(extractReferences(`TRANTHUHA${ref}VIENPHI`), [ref]);
  assert.deepEqual(extractReferences('CHUYEN TIEN TAM AN CHO BO'), []);
});

const inv = (over: Partial<Invoice> = {}): Invoice => ({
  id: 'inv-x',
  encounterId: 'e',
  patientId: 'p',
  kind: 'tam_ung',
  title: 'Tạm ứng',
  reference: makeReference(777),
  amount: 1_500_000,
  paid: 0,
  status: 'cho_thanh_toan',
  createdAt: '2026-12-04T01:00:00.000Z',
  ...over,
});
const pay = (content: string, amount = 1_500_000): Payment => ({ txnId: 't1', amount, content, at: '2026-12-04T02:00:00.000Z', channel: 'vietqr' });

test('khớp đủ tiền: đã thanh toán', () => {
  const r = reconcile(pay(`ND ${makeReference(777)}`), [inv()]);
  assert.deepEqual(r, { kind: 'khop', invoiceId: 'inv-x', status: 'da_thanh_toan', paid: 1_500_000, overpaid: 0 });
});

test('thiếu tiền: thanh toán một phần; thừa tiền: ghi nhận phần thừa', () => {
  const ref = makeReference(777);
  const part = reconcile(pay(ref, 500_000), [inv()]);
  assert.equal(part.kind === 'khop' && part.status, 'thanh_toan_mot_phan');
  const over = reconcile(pay(ref, 2_000_000), [inv()]);
  assert.equal(over.kind === 'khop' && over.overpaid, 500_000);
});

test('các trường hợp phải chuyển xử lý tay', () => {
  const ref = makeReference(777);
  const other = makeReference(778);
  assert.equal(reconcile(pay('khong co ma'), [inv()]).kind, 'can_xu_ly_tay');
  assert.equal(reconcile(pay(other), [inv()]).kind, 'can_xu_ly_tay');
  assert.equal(reconcile(pay(ref), [inv({ status: 'da_huy' })]).kind, 'can_xu_ly_tay');
  assert.equal(reconcile(pay(ref), [inv({ status: 'da_thanh_toan', paid: 1_500_000 })]).kind, 'can_xu_ly_tay');
  assert.equal(reconcile(pay(`${ref} ${other}`), [inv(), inv({ id: 'inv-y', reference: other })]).kind, 'can_xu_ly_tay');
  assert.equal(reconcile(pay(ref, 0), [inv()]).kind, 'can_xu_ly_tay');
});
