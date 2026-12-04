import { buildSeed } from '../../shared/fixtures';
import { opsSnapshot } from '../../shared/ops';
import { HospitalStore } from '../../shared/store';
import type { AppApi } from './api';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const latency = () => wait(180 + Math.random() * 220);

/** Toàn bộ "bệnh viện" chạy trong trình duyệt. Tải lại trang là về dữ liệu ban đầu. */
export function createDemoApi(): AppApi {
  const store = new HospitalStore(buildSeed(new Date()));
  let txn = 0;

  return {
    mode: 'demo',
    async profiles() {
      await latency();
      return store.profiles();
    },
    async bundle(patientId) {
      await latency();
      return store.bundle(patientId, new Date());
    },
    async paymentIntent(invoiceId) {
      await latency();
      return store.createPaymentIntent(invoiceId, new Date());
    },
    async logDose(medId, date, slot, taken) {
      await wait(120);
      store.logDose(medId, date, slot, taken);
    },
    async book(input) {
      await latency();
      store.bookAppointment(input, new Date());
    },
    async markRead(patientId) {
      store.markNotificationsRead(patientId);
    },
    async ops() {
      await latency();
      return opsSnapshot(store, new Date());
    },
    async releaseReport(reportId, note) {
      await latency();
      store.releaseReport(reportId, note, 'bac_si_demo', new Date());
    },
    async simulateBankCredit(content, amount) {
      await wait(1200); // thời gian ngân hàng xử lý và đẩy webhook
      txn += 1;
      return store.receivePayment(
        { txnId: `DEMO-${Date.now()}-${txn}`, amount, at: new Date().toISOString(), channel: 'vietqr', content },
        new Date(),
      );
    },
  };
}
