import { BadgeCheck, Copy, Landmark, Loader2, ShieldCheck, Smartphone, Zap } from 'lucide-react';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import type { PaymentIntent } from '../../shared/domain';
import { money } from '../format';
import { useApp } from '../store';
import { Button, Card, Row, Sheet } from '../ui';

type Phase = 'dang_tao' | 'cho_tien' | 'xong' | 'loi';

export function PaySheet({ invoiceId, onClose }: { invoiceId?: string; onClose: () => void }) {
  const { api, bundle, refresh, notify } = useApp();
  const [intent, setIntent] = useState<PaymentIntent>();
  const [qr, setQr] = useState('');
  const [phase, setPhase] = useState<Phase>('dang_tao');
  const [simulating, setSimulating] = useState(false);
  const [left, setLeft] = useState(0);
  const [error, setError] = useState('');

  const invoice = bundle?.invoices.find((i) => i.id === invoiceId);

  useEffect(() => {
    if (!invoiceId) return;
    setPhase('dang_tao');
    setIntent(undefined);
    setError('');
    api
      .paymentIntent(invoiceId)
      .then(async (it) => {
        setIntent(it);
        setQr(
          await QRCode.toString(it.qrPayload, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#15413b', light: '#ffffff' } }),
        );
        setPhase('cho_tien');
      })
      .catch((e: Error) => {
        setError(e.message);
        setPhase('loi');
      });
  }, [invoiceId, api]);

  // Đếm ngược hạn mã QR.
  useEffect(() => {
    if (!intent || phase !== 'cho_tien') return;
    const tick = () => setLeft(Math.max(0, Math.round((Date.parse(intent.expiresAt) - Date.now()) / 1000)));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [intent, phase]);

  // Chờ cổng báo đã đối soát. Bản thật: tiền về qua webhook ngân hàng, app chỉ cần hỏi lại.
  useEffect(() => {
    if (phase !== 'cho_tien') return;
    const t = setInterval(() => void refresh(), 3000);
    return () => clearInterval(t);
  }, [phase, refresh]);

  useEffect(() => {
    if (phase === 'cho_tien' && invoice?.status === 'da_thanh_toan') setPhase('xong');
  }, [invoice?.status, phase]);

  async function simulate() {
    if (!intent) return;
    setSimulating(true);
    try {
      // Ngân hàng thường cắt dấu cách, đổi hoa thường: cố ý chèn khoảng trắng vào giữa mã
      // để thấy bộ đối soát vẫn nhận ra.
      const ref = intent.reference;
      const content = `TRAN THU HA chuyen tien ${ref.slice(0, 5)} ${ref.slice(5).toLowerCase()} vien phi`;
      const res = await api.simulateBankCredit(content, intent.amount);
      if (!res.duplicate && res.result.kind === 'can_xu_ly_tay') notify(`Chuyển xử lý tay: ${res.result.reason}`);
      await refresh();
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setSimulating(false);
    }
  }

  const mm = String(Math.floor(left / 60)).padStart(2, '0');
  const ss = String(left % 60).padStart(2, '0');

  return (
    <Sheet open={!!invoiceId} onClose={onClose} title={phase === 'xong' ? 'Thanh toán thành công' : 'Thanh toán bằng mã QR'}>
      {phase === 'dang_tao' && (
        <div className="flex flex-col items-center py-12 text-slate-500">
          <Loader2 className="animate-spin" />
          <p className="mt-2 text-sm">Đang tạo mã QR động theo y lệnh…</p>
        </div>
      )}
      {phase === 'loi' && <Card className="text-sm text-rose-700">{error}</Card>}

      {phase === 'cho_tien' && intent && (
        <div className="space-y-3">
          <Card className="flex flex-col items-center text-center">
            <p className="text-sm text-slate-500">{invoice?.title}</p>
            <p className="sensitive mt-0.5 text-3xl font-bold tracking-tight text-slate-900">{money(intent.amount)}</p>
            <img
              src={`data:image/svg+xml;utf8,${encodeURIComponent(qr)}`}
              alt={`Mã QR thanh toán ${money(intent.amount)}, mã đối soát ${intent.reference}`}
              className="mt-3 h-52 w-52 rounded-2xl ring-1 ring-slate-200"
            />
            <p className="mt-2 rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800 ring-1 ring-amber-200">
              Mã QR minh họa, không dùng để chuyển tiền
            </p>
            <p className="mt-3 text-xs text-slate-500">
              Mã hết hạn sau{' '}
              <span className="font-semibold tabular-nums text-slate-800">
                {mm}:{ss}
              </span>
            </p>
          </Card>
          <Card>
            <Row label="Ngân hàng" value={intent.bankName} />
            <Row label="Chủ tài khoản" value={intent.accountName} />
            <Row
              label="Nội dung (mã đối soát)"
              value={
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(intent.reference);
                    notify('Đã chép mã đối soát');
                  }}
                  className="inline-flex items-center gap-1.5 font-mono font-semibold text-brand-700"
                >
                  {intent.reference} <Copy size={14} />
                </button>
              }
            />
          </Card>
          <ol className="grid grid-cols-3 gap-2 text-center text-xs text-slate-600">
            {[
              [Smartphone, 'Mở app ngân hàng bất kỳ'],
              [Landmark, 'Quét mã, giữ nguyên nội dung'],
              [Zap, 'Hệ thống tự xác nhận trong vài giây'],
            ].map(([Icon, t], i) => {
              const I = Icon as typeof Zap;
              return (
                <li key={i} className="rounded-2xl bg-white p-2.5 ring-1 ring-black/[0.04]">
                  <I size={18} className="mx-auto mb-1 text-brand-600" />
                  {t as string}
                </li>
              );
            })}
          </ol>
          <div className="flex items-center justify-center gap-2 py-1 text-sm text-slate-500">
            <Loader2 size={16} className="animate-spin" /> Đang chờ ngân hàng báo có…
          </div>
          <Button variant="calm" className="w-full" onClick={simulate} disabled={simulating}>
            {simulating ? <Loader2 size={18} className="animate-spin" /> : <Zap size={18} />}
            Mô phỏng: ngân hàng báo có
          </Button>
        </div>
      )}

      {phase === 'xong' && invoice && (
        <div className="space-y-3 text-center">
          <div className="animate-pop mx-auto mt-2 flex h-20 w-20 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 ring-8 ring-emerald-50/60">
            <BadgeCheck size={44} />
          </div>
          <p className="sensitive text-2xl font-bold text-slate-900">{money(invoice.paid)}</p>
          <p className="text-sm text-slate-600">{invoice.title} đã được ghi nhận vào hồ sơ viện phí.</p>
          <Card className="text-left">
            <Row label="Đối soát" value="Tự động, không cần thu ngân xác nhận" />
            <Row label="Hóa đơn điện tử" value={<span className="font-mono">{invoice.einvoiceCode}</span>} />
            <Row label="Hành trình điều trị" value="Đã cập nhật" />
          </Card>
          <div className="flex gap-2 rounded-2xl bg-brand-50 p-3 text-left text-xs text-brand-800 ring-1 ring-brand-200">
            <ShieldCheck size={18} className="shrink-0" />
            Luồng thật: ngân hàng gửi webhook có chữ ký, cổng Tâm An đối chiếu mã, ghi vào HIS, phát hành hóa đơn điện tử, rồi báo về app.
          </div>
          <Button className="w-full" onClick={onClose}>
            Xong
          </Button>
        </div>
      )}
    </Sheet>
  );
}
