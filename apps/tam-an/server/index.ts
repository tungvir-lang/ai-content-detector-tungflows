// Chạy cổng tích hợp: `npm run server` (mặc định cổng 8787, chế độ demo).
// Biến môi trường:
//   TAM_AN_DEMO=0             tắt các route giả lập
//   BANK_WEBHOOK_SECRET=...   khóa bí mật ngân hàng cấp khi ký Open API (bắt buộc khi TAM_AN_DEMO=0)
//   HIS_TOKEN=...             mã truy cập để HIS/LIS đẩy kết quả sang (bắt buộc khi TAM_AN_DEMO=0)

import { buildSeed } from '../shared/fixtures';
import { HospitalStore } from '../shared/store';
import { createGateway } from './app';
import { HisOutbox, MockHisConnector } from './his';

const demo = process.env.TAM_AN_DEMO !== '0';
const bankWebhookSecret = process.env.BANK_WEBHOOK_SECRET ?? (demo ? 'demo-secret-chi-dung-thu-nghiem' : '');
const hisToken = process.env.HIS_TOKEN ?? (demo ? 'demo-his-token' : '');

if (!bankWebhookSecret || !hisToken) {
  console.error('Thiếu BANK_WEBHOOK_SECRET hoặc HIS_TOKEN. Đặt biến môi trường hoặc chạy với TAM_AN_DEMO=1.');
  process.exitCode = 1;
} else {
  const store = new HospitalStore(buildSeed(new Date()));
  const outbox = new HisOutbox(new MockHisConnector());
  setInterval(() => void outbox.flush(), 30_000).unref();

  const port = Number(process.env.PORT ?? 8787);
  createGateway({ store, outbox, bankWebhookSecret, hisToken, demo }).listen(port, () => {
    console.error(`Cổng Tâm An chạy tại http://localhost:${port} (${demo ? 'demo' : 'thật'})`);
  });
}
