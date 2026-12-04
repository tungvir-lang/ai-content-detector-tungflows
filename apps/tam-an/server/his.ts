// Đấu nối HIS của bệnh viện. Cổng Tâm An không thay HIS: HIS vẫn là nơi ghi chép gốc,
// cổng chỉ đọc ra cho người bệnh và ghi ngược lại những gì phát sinh ngoài viện (tiền về).
//
// Ba cách đấu nối, chọn theo những gì nhà cung cấp HIS cho phép:
//  1. API của HIS (REST/FHIR) — tốt nhất, thời gian thực.
//  2. View chỉ đọc trên bản sao cơ sở dữ liệu HIS — khi chưa có API.
//  3. Bộ XML theo QĐ 130/QĐ-BYT (sửa đổi bởi QĐ 4750/QĐ-BYT) mà HIS đã phải xuất cho
//     BHXH — có sẵn ở mọi HIS, nhưng thường chỉ đủ khi kết thúc đợt điều trị.
// Mỗi cách là một lớp cài đặt interface dưới đây; phần còn lại của cổng không đổi.

import type { DiagnosticReport, Invoice, Payment } from '../shared/domain';

export interface HisChanges {
  reports: DiagnosticReport[];
  cursor: string;
}

export interface HisConnector {
  readonly name: string;
  /** Lấy các thay đổi kể từ con trỏ lần trước (dùng khi HIS không tự đẩy sang được). */
  pullChanges(cursor: string): Promise<HisChanges>;
  /** Ghi phiếu thu đã thanh toán vào HIS để kế toán viện phí khóa sổ. */
  postPayment(invoice: Invoice, payment: Payment): Promise<void>;
}

/** Bản giả lập: không có HIS thật phía sau, chỉ ghi nhật ký ra stderr. */
export class MockHisConnector implements HisConnector {
  readonly name = 'his-gia-lap';
  failNext = 0; // để kiểm thử cơ chế gửi lại

  async pullChanges(cursor: string): Promise<HisChanges> {
    return { reports: [], cursor };
  }

  async postPayment(invoice: Invoice, payment: Payment): Promise<void> {
    if (this.failNext > 0) {
      this.failNext -= 1;
      throw new Error('HIS tạm thời không phản hồi');
    }
    console.error(`[his] ghi phiếu thu ${invoice.id} ← ${payment.txnId} (${payment.amount} đ)`);
  }
}

/**
 * Hàng đợi gửi lại: thanh toán đã đối soát nhưng chưa ghi được vào HIS (mạng, HIS bảo trì)
 * không bị mất. Bản thật lưu hàng đợi trong cơ sở dữ liệu cùng giao dịch đối soát.
 */
export class HisOutbox {
  private queue: { invoice: Invoice; payment: Payment; attempts: number }[] = [];

  constructor(private his: HisConnector) {}

  async push(invoice: Invoice, payment: Payment): Promise<void> {
    this.queue.push({ invoice, payment, attempts: 0 });
    await this.flush();
  }

  async flush(): Promise<void> {
    const pending = this.queue;
    this.queue = [];
    for (const item of pending) {
      try {
        await this.his.postPayment(item.invoice, item.payment);
      } catch (e) {
        item.attempts += 1;
        this.queue.push(item);
        console.error(`[his] chưa ghi được ${item.payment.txnId} (lần ${item.attempts}): ${(e as Error).message}`);
      }
    }
  }

  get size(): number {
    return this.queue.length;
  }
}
