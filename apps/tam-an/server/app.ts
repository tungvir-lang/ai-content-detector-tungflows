// Cổng tích hợp Tâm An: API cho app người bệnh, webhook ngân hàng, điểm nhận dữ liệu HIS.
//
// Bản mẫu chưa có đăng nhập. Bản triển khai bắt buộc thêm: xác thực người dùng (VNeID
// hoặc OTP), kiểm tra quyền theo hồ sơ (Profile.scopes) ở mọi route /api/patients/*,
// xác thực nhân viên (SSO của HIS) cho route trả kết quả, giới hạn tần suất, nhật ký truy cập.

import express, { type NextFunction, type Request, type Response } from 'express';
import type { AppointmentKind, DiagnosticReport, MedSlot } from '../shared/domain';
import { opsSnapshot } from '../shared/ops';
import type { HospitalStore } from '../shared/store';
import type { HisOutbox } from './his';
import { verify } from './signature';

export interface GatewayOptions {
  store: HospitalStore;
  outbox: HisOutbox;
  bankWebhookSecret: string;
  hisToken: string;
  demo: boolean;
  now?: () => Date;
}

class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

function need(cond: unknown, message: string, status = 400): asserts cond {
  if (!cond) throw new HttpError(status, message);
}

const SLOTS: MedSlot[] = ['sang', 'trua', 'chieu', 'toi'];
const KINDS: AppointmentKind[] = ['tai_kham', 'kham_moi', 'tu_van_tu_xa', 'cap_thuoc', 'hop_gia_dinh'];

function bearer(req: Request): string | undefined {
  const h = req.header('authorization');
  return h?.startsWith('Bearer ') ? h.slice(7) : undefined;
}

export function createGateway(opts: GatewayOptions): express.Express {
  const { store, outbox } = opts;
  const now = opts.now ?? (() => new Date());
  const app = express();
  app.disable('x-powered-by');

  // Webhook phải đọc thân gói tin gốc để kiểm tra chữ ký, nên khai báo trước express.json().
  app.post('/webhooks/bank', express.raw({ type: '*/*', limit: '32kb' }), async (req, res) => {
    const raw = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : '';
    const ok = verify(opts.bankWebhookSecret, req.header('x-timestamp'), raw, req.header('x-signature'), Math.floor(now().getTime() / 1000));
    if (!ok) {
      res.status(401).json({ error: 'Chữ ký không hợp lệ' });
      return;
    }
    let body: { transactionId?: unknown; amount?: unknown; content?: unknown; transactionTime?: unknown };
    try {
      body = JSON.parse(raw);
    } catch {
      res.status(400).json({ error: 'JSON không hợp lệ' });
      return;
    }
    if (typeof body.transactionId !== 'string' || !Number.isInteger(body.amount) || typeof body.content !== 'string') {
      res.status(400).json({ error: 'Thiếu transactionId, amount (số nguyên đồng) hoặc content' });
      return;
    }
    const payment = {
      txnId: body.transactionId,
      amount: body.amount as number,
      content: body.content.slice(0, 500),
      at: typeof body.transactionTime === 'string' && !Number.isNaN(Date.parse(body.transactionTime)) ? new Date(body.transactionTime).toISOString() : now().toISOString(),
      channel: 'vietqr' as const,
    };
    const r = store.receivePayment(payment, now());
    if (r.duplicate) {
      res.json({ status: 'trung_lap' });
      return;
    }
    if (r.result.kind === 'khop') {
      const inv = store.invoice(r.result.invoiceId);
      if (inv) await outbox.push(inv, { ...payment, invoiceId: inv.id });
    }
    // Luôn trả 200 khi chữ ký đúng, kể cả cần xử lý tay: ngân hàng không cần gửi lại.
    res.json({ status: r.result.kind, ...(r.result.kind === 'khop' ? { invoiceId: r.result.invoiceId } : { reason: r.result.reason }) });
  });

  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, demo: opts.demo, hisOutbox: outbox.size });
  });

  app.get('/api/profiles', (_req, res) => {
    res.json(store.profiles());
  });

  app.get('/api/patients/:id/bundle', (req, res) => {
    need(store.hasPatient(req.params.id), 'Không có hồ sơ', 404);
    res.json(store.bundle(req.params.id, now()));
  });

  app.post('/api/patients/:id/notifications/read', (req, res) => {
    need(store.hasPatient(req.params.id), 'Không có hồ sơ', 404);
    store.markNotificationsRead(req.params.id);
    res.status(204).end();
  });

  app.post('/api/invoices/:id/payment-intent', (req, res) => {
    need(store.invoice(req.params.id), 'Không tìm thấy phiếu thu', 404);
    res.json(store.createPaymentIntent(req.params.id, now()));
  });

  app.post('/api/meds/:id/doses', (req, res) => {
    const { date, slot, taken } = req.body ?? {};
    need(typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date), 'date phải dạng yyyy-mm-dd');
    need(SLOTS.includes(slot), 'slot không hợp lệ');
    need(typeof taken === 'boolean', 'taken phải là true/false');
    store.logDose(req.params.id, date, slot, taken);
    res.status(204).end();
  });

  app.post('/api/appointments', (req, res) => {
    const { patientId, at, kind, place, note } = req.body ?? {};
    need(typeof patientId === 'string' && store.hasPatient(patientId), 'Không có hồ sơ');
    need(typeof at === 'string' && !Number.isNaN(Date.parse(at)), 'at phải là thời điểm ISO');
    need(KINDS.includes(kind), 'kind không hợp lệ');
    need(typeof place === 'string' && place.length <= 200, 'place không hợp lệ');
    need(note === undefined || (typeof note === 'string' && note.length <= 300), 'note tối đa 300 ký tự');
    res.status(201).json(store.bookAppointment({ patientId, at: new Date(at).toISOString(), kind, place, note }, now()));
  });

  app.get('/api/ops/summary', (_req, res) => {
    res.json(opsSnapshot(store, now()));
  });

  app.post('/api/reports/:id/release', (req, res) => {
    need(opts.demo || bearer(req) === opts.hisToken, 'Cần xác thực nhân viên', 401);
    const note = typeof req.body?.note === 'string' ? req.body.note.slice(0, 300) : 'Bác sĩ đã trao đổi kết quả.';
    res.json(store.releaseReport(req.params.id, note, 'bac_si', now()));
  });

  // HIS/LIS đẩy kết quả sang khi đã ký số.
  app.post('/internal/his/reports', (req, res) => {
    need(bearer(req) === opts.hisToken, 'Sai mã truy cập HIS', 401);
    const r = req.body as DiagnosticReport;
    need(r && typeof r.id === 'string' && typeof r.patientId === 'string' && store.hasPatient(r.patientId), 'Kết quả không hợp lệ');
    need(Array.isArray(r.observations), 'Thiếu observations');
    store.upsertReport(r, now());
    res.status(202).json({ accepted: r.id });
  });

  if (opts.demo) {
    app.post('/api/demo/bank-credit', (req, res) => {
      const { content, amount } = req.body ?? {};
      need(typeof content === 'string' && Number.isInteger(amount) && amount > 0, 'Cần content và amount');
      res.json(store.receivePayment({ txnId: `DEMO-${Date.now()}`, amount, content, at: now().toISOString(), channel: 'vietqr' }, now()));
    });
  }

  app.use((_req, res) => {
    res.status(404).json({ error: 'Không tìm thấy' });
  });

  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    const status = err instanceof HttpError ? err.status : 400;
    if (!(err instanceof HttpError)) console.error('[gateway]', err.message);
    res.status(status).json({ error: err.message });
  });

  return app;
}
