import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, before, test } from 'node:test';
import { buildSeed, DEMO_PATIENT_FATHER } from '../shared/fixtures';
import { HospitalStore } from '../shared/store';
import type { PatientBundle } from '../shared/domain';
import { createGateway } from '../server/app';
import { HisOutbox, MockHisConnector } from '../server/his';
import { sign } from '../server/signature';

const SECRET = 'khoa-thu-nghiem';
const HIS_TOKEN = 'his-thu-nghiem';
let base = '';
let close: () => void;
const his = new MockHisConnector();
const outbox = new HisOutbox(his);

before(async () => {
  const store = new HospitalStore(buildSeed(new Date()));
  const app = createGateway({ store, outbox, bankWebhookSecret: SECRET, hisToken: HIS_TOKEN, demo: false });
  await new Promise<void>((resolve) => {
    const server = app.listen(0, () => {
      base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
      close = () => server.close();
      resolve();
    });
  });
});
after(() => close());

async function webhook(body: object, opts: { secret?: string; ts?: number } = {}) {
  const raw = JSON.stringify(body);
  const ts = String(opts.ts ?? Math.floor(Date.now() / 1000));
  return fetch(`${base}/webhooks/bank`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-timestamp': ts, 'x-signature': sign(opts.secret ?? SECRET, ts, raw) },
    body: raw,
  });
}

async function bundle(): Promise<PatientBundle> {
  return (await fetch(`${base}/api/patients/${DEMO_PATIENT_FATHER}/bundle`)).json();
}

test('webhook sai chữ ký hoặc quá hạn bị từ chối', async () => {
  assert.equal((await webhook({ transactionId: 'x', amount: 1, content: 'a' }, { secret: 'sai' })).status, 401);
  assert.equal((await webhook({ transactionId: 'x', amount: 1, content: 'a' }, { ts: Math.floor(Date.now() / 1000) - 3600 })).status, 401);
  const noSig = await fetch(`${base}/webhooks/bank`, { method: 'POST', body: '{}' });
  assert.equal(noSig.status, 401);
});

test('webhook đúng: tự đối soát, ghi sang HIS, gửi lại không ghi trùng', async () => {
  const inv = (await bundle()).invoices.find((i) => i.status === 'cho_thanh_toan')!;
  his.failNext = 1; // HIS lỗi lần đầu: giao dịch phải nằm trong hàng đợi, không mất
  const res = await webhook({ transactionId: 'FT26-0001', amount: inv.amount, content: `TRAN THU HA ${inv.reference}`, transactionTime: new Date().toISOString() });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { status: 'khop', invoiceId: inv.id });
  assert.equal(outbox.size, 1);
  await outbox.flush();
  assert.equal(outbox.size, 0);

  const again = await webhook({ transactionId: 'FT26-0001', amount: inv.amount, content: inv.reference });
  assert.deepEqual(await again.json(), { status: 'trung_lap' });

  const b = await bundle();
  assert.equal(b.invoices.find((i) => i.id === inv.id)!.status, 'da_thanh_toan');
});

test('giao dịch không rõ mã vào hàng đợi xử lý tay, ngân hàng vẫn nhận 200', async () => {
  const res = await webhook({ transactionId: 'FT26-0002', amount: 300_000, content: 'chuyen tien vien phi cho bo' });
  assert.equal(res.status, 200);
  assert.equal((await res.json()).status, 'can_xu_ly_tay');
  const ops = await (await fetch(`${base}/api/ops/summary`)).json();
  assert.equal(ops.unmatched.length, 1);
});

test('HIS đẩy kết quả cần đúng mã truy cập; route demo tắt khi không ở chế độ demo', async () => {
  const report = { id: 'r-new', encounterId: 'NT-26-001952', patientId: DEMO_PATIENT_FATHER, kind: 'xet_nghiem', title: 'Natri máu', orderedAt: new Date().toISOString(), resultAt: new Date().toISOString(), performer: 'Khoa Xét nghiệm', sensitive: false, observations: [{ code: 'NA', name: 'Natri', value: '138' }] };
  const denied = await fetch(`${base}/internal/his/reports`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(report) });
  assert.equal(denied.status, 401);
  const ok = await fetch(`${base}/internal/his/reports`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${HIS_TOKEN}` }, body: JSON.stringify(report) });
  assert.equal(ok.status, 202);
  assert.ok((await bundle()).reports.some((r) => r.id === 'r-new'));

  const demo = await fetch(`${base}/api/demo/bank-credit`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"content":"x","amount":1}' });
  assert.equal(demo.status, 404);
  const release = await fetch(`${base}/api/reports/r6/release`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
  assert.equal(release.status, 401);
});

test('kiểm tra dữ liệu đầu vào', async () => {
  const bad = await fetch(`${base}/api/appointments`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ patientId: DEMO_PATIENT_FATHER, at: 'mai', kind: 'tai_kham', place: 'x' }) });
  assert.equal(bad.status, 400);
  assert.equal((await fetch(`${base}/api/patients/khong-co/bundle`)).status, 404);
});
