// Chữ ký webhook ngân hàng: HMAC-SHA256 trên chuỗi `${timestamp}.${rawBody}`.
// Có dấu thời gian để chặn phát lại (replay) gói tin cũ. So sánh hằng thời gian.
// Mỗi ngân hàng có định dạng chữ ký riêng — khi ký hợp đồng Open API, chỉ cần sửa file này.

import { createHmac, timingSafeEqual } from 'node:crypto';

export function sign(secret: string, timestamp: string, rawBody: string): string {
  return createHmac('sha256', secret).update(`${timestamp}.${rawBody}`).digest('hex');
}

export function verify(
  secret: string,
  timestamp: string | undefined,
  rawBody: string,
  signature: string | undefined,
  nowSeconds: number,
  toleranceSeconds = 300,
): boolean {
  if (!timestamp || !signature || !/^\d+$/.test(timestamp) || !/^[0-9a-f]{64}$/i.test(signature)) return false;
  if (Math.abs(nowSeconds - Number(timestamp)) > toleranceSeconds) return false;
  const expected = Buffer.from(sign(secret, timestamp, rawBody), 'hex');
  const given = Buffer.from(signature, 'hex');
  return expected.length === given.length && timingSafeEqual(expected, given);
}
