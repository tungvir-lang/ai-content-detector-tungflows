import type { AppApi } from './api';

async function call<T>(base: string, path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${base}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    credentials: 'include',
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `Lỗi ${res.status}`);
  }
  return res.status === 204 ? (undefined as T) : res.json();
}

/** Gọi cổng tích hợp thật. Xác thực người dùng (VNeID/OTP) do cổng xử lý bằng cookie phiên. */
export function createHttpApi(baseUrl: string): AppApi {
  // "/" nghĩa là cùng địa chỉ với app; bỏ dấu / cuối để không thành "//api".
  const base = baseUrl.replace(/\/+$/, '');
  const post = <T>(path: string, body: unknown) => call<T>(base, path, { method: 'POST', body: JSON.stringify(body) });
  return {
    mode: 'cong_tich_hop',
    profiles: () => call(base, '/api/profiles'),
    bundle: (id) => call(base, `/api/patients/${encodeURIComponent(id)}/bundle`),
    paymentIntent: (invoiceId) => post(`/api/invoices/${encodeURIComponent(invoiceId)}/payment-intent`, {}),
    logDose: (medId, date, slot, taken) => post(`/api/meds/${encodeURIComponent(medId)}/doses`, { date, slot, taken }),
    book: (input) => post('/api/appointments', input),
    markRead: (id) => post(`/api/patients/${encodeURIComponent(id)}/notifications/read`, {}),
    ops: () => call(base, '/api/ops/summary'),
    releaseReport: (id, note) => post(`/api/reports/${encodeURIComponent(id)}/release`, { note }),
    simulateBankCredit: (content, amount) => post('/api/demo/bank-credit', { content, amount }),
  };
}
