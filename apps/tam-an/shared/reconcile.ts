// Đối soát tự động giao dịch chuyển khoản với phiếu thu của bệnh viện.
//
// Mỗi phiếu thu có một mã đối soát dạng TA + 7 ký tự + 1 ký tự kiểm tra, in sẵn trong
// mã QR động. Ngân hàng hay cắt dấu cách, đổi chữ hoa/thường hoặc dồn nội dung, nên ta
// bỏ hết ký tự không phải chữ/số rồi quét mọi vị trí có thể, chỉ nhận chuỗi có ký tự
// kiểm tra hợp lệ. Nhờ ký tự kiểm tra, cụm như "TAM AN..." không bị nhận nhầm.

import type { Invoice, InvoiceStatus, Payment } from './domain';

// Bảng chữ không có I, L, O, U để tránh đọc nhầm với 1, 0, V.
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const PREFIX = 'TA';
const BODY = 7;

// Trọng số lẻ (nguyên tố cùng nhau với 32) nên mọi lỗi sai một ký tự đều bị phát hiện.
function checkChar(body: string): string {
  let sum = 0;
  for (let i = 0; i < body.length; i++) {
    sum += ALPHABET.indexOf(body[i]) * (2 * i + 1);
  }
  return ALPHABET[sum % ALPHABET.length];
}

/** Sinh mã đối soát từ số thứ tự phiếu thu (duy nhất trong ngày hoặc toàn hệ thống). */
export function makeReference(seq: number): string {
  if (!Number.isInteger(seq) || seq < 0) throw new Error('seq phải là số nguyên không âm');
  let body = '';
  let n = seq;
  for (let i = 0; i < BODY; i++) {
    body = ALPHABET[n % ALPHABET.length] + body;
    n = Math.floor(n / ALPHABET.length);
  }
  if (n > 0) throw new Error('seq vượt quá dung lượng mã');
  return PREFIX + body + checkChar(body);
}

export function isValidReference(ref: string): boolean {
  if (ref.length !== PREFIX.length + BODY + 1 || !ref.startsWith(PREFIX)) return false;
  const body = ref.slice(PREFIX.length, PREFIX.length + BODY);
  if ([...body].some((c) => !ALPHABET.includes(c))) return false;
  return ref[ref.length - 1] === checkChar(body);
}

/** Tìm mọi mã đối soát hợp lệ trong nội dung chuyển khoản. */
export function extractReferences(content: string): string[] {
  const compact = content.toUpperCase().replace(/[^0-9A-Z]/g, '');
  const len = PREFIX.length + BODY + 1;
  const found = new Set<string>();
  for (let i = 0; i + len <= compact.length; i++) {
    const candidate = compact.slice(i, i + len);
    if (isValidReference(candidate)) found.add(candidate);
  }
  return [...found];
}

export type ReconcileResult =
  | { kind: 'khop'; invoiceId: string; status: InvoiceStatus; paid: number; overpaid: number }
  | { kind: 'can_xu_ly_tay'; reason: string; candidates: string[] };

/**
 * Ghép một giao dịch với phiếu thu. Hàm thuần — không ghi gì; nơi gọi tự lưu kết quả
 * và tự chống ghi trùng theo `payment.txnId`.
 */
export function reconcile(payment: Payment, invoices: Invoice[]): ReconcileResult {
  if (payment.amount <= 0) {
    return { kind: 'can_xu_ly_tay', reason: 'Số tiền không hợp lệ', candidates: [] };
  }
  const refs = extractReferences(payment.content);
  const matches = invoices.filter((inv) => refs.includes(inv.reference));

  if (matches.length === 0) {
    return {
      kind: 'can_xu_ly_tay',
      reason: refs.length ? 'Mã đối soát không thuộc phiếu thu nào' : 'Không tìm thấy mã đối soát trong nội dung',
      candidates: refs,
    };
  }
  if (matches.length > 1) {
    return { kind: 'can_xu_ly_tay', reason: 'Một giao dịch chứa nhiều mã phiếu thu', candidates: refs };
  }

  const inv = matches[0];
  if (inv.status === 'da_huy') {
    return { kind: 'can_xu_ly_tay', reason: 'Phiếu thu đã hủy', candidates: refs };
  }
  if (inv.status === 'da_thanh_toan') {
    return { kind: 'can_xu_ly_tay', reason: 'Phiếu thu đã thanh toán trước đó — cần hoàn tiền', candidates: refs };
  }

  const paid = inv.paid + payment.amount;
  const status: InvoiceStatus = paid >= inv.amount ? 'da_thanh_toan' : 'thanh_toan_mot_phan';
  return { kind: 'khop', invoiceId: inv.id, status, paid, overpaid: Math.max(0, paid - inv.amount) };
}
