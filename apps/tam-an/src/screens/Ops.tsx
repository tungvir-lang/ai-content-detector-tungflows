import { AlertTriangle, CheckCircle2, Loader2, PhoneCall, RefreshCw, Stethoscope, WifiOff, Zap } from 'lucide-react';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import type { FeedStatus, OpsSnapshot } from '../../shared/ops';
import { compactMoney, money, time } from '../format';
import { useApp } from '../store';
import { Button, Card, cx, Empty, Meter, Pill, Section, Skeleton, SubHeader } from '../ui';

const FEED: Record<FeedStatus, { label: string; icon: typeof CheckCircle2; cls: string }> = {
  tot: { label: 'Bình thường', icon: CheckCircle2, cls: 'text-emerald-700' },
  cham: { label: 'Chậm', icon: AlertTriangle, cls: 'text-amber-700' },
  mat_ket_noi: { label: 'Mất kết nối', icon: WifiOff, cls: 'text-rose-700' },
};

function ago(s: number): string {
  return s < 60 ? `${s} giây trước` : `${Math.round(s / 60)} phút trước`;
}

function Tile({ label, value, sub, children }: { label: string; value: string; sub?: string; children?: ReactNode }) {
  return (
    <Card className="!p-3.5">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-0.5 text-2xl font-semibold text-slate-900">{value}</p>
      {sub && <p className="text-xs text-slate-500">{sub}</p>}
      {children && <div className="mt-2">{children}</div>}
    </Card>
  );
}

export function Ops() {
  const { api, back, refresh: refreshBundle, notify } = useApp();
  const [snap, setSnap] = useState<OpsSnapshot>();
  const [busy, setBusy] = useState('');

  const load = useCallback(() => api.ops().then(setSnap), [api]);
  useEffect(() => {
    void load();
  }, [load]);

  async function badTransfer() {
    setBusy('ck');
    const res = await api.simulateBankCredit('CHUYEN TIEN VIEN PHI CHO BO NAM VIEN', 500_000);
    await load();
    setBusy('');
    if (!res.duplicate && res.result.kind === 'can_xu_ly_tay') notify(`Đã đưa vào hàng đợi xử lý tay: ${res.result.reason}`);
  }

  if (!snap) return <Skeleton className="h-96" />;
  const autoRate = snap.payments.count ? (snap.payments.autoMatched / snap.payments.count) * 100 : 100;

  return (
    <>
      <SubHeader title="Bảng điều hành" subtitle={`Cập nhật ${time(snap.generatedAt)} · số liệu toàn viện là minh họa`} onBack={back} />

      <div className="grid grid-cols-2 gap-2">
        <Tile label="Người bệnh nội trú" value={`${snap.census.inpatients}`} sub={`trên ${snap.census.beds} giường`}>
          <Meter value={(snap.census.inpatients / snap.census.beds) * 100} label="Công suất giường" />
        </Tile>
        <Tile label="Lượt khám hôm nay" value={`${snap.census.outpatientsToday}`} sub={`${snap.census.dischargesNext3Days} người dự kiến ra viện trong 3 ngày`} />
        <Tile label="Thu qua QR hôm nay" value={compactMoney(snap.payments.amount)} sub={`${snap.payments.count} giao dịch`} />
        <Tile label="Tự đối soát" value={`${autoRate.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%`} sub={`${snap.payments.manual} giao dịch cần xử lý tay`}>
          <Meter value={autoRate} label="Tỉ lệ tự đối soát" />
        </Tile>
        <Tile label="Kết quả đã trả về app" value={`${snap.results.releasedToday}`} sub="hôm nay" />
        <Tile label="Chờ bác sĩ cho xem" value={`${snap.results.awaitingClinician}`} sub="kết quả nhạy cảm" />
      </div>

      <Section title="Luồng dữ liệu" action={<button type="button" onClick={() => void load()} className="inline-flex items-center gap-1 text-xs font-medium text-brand-700"><RefreshCw size={13} /> Làm mới</button>}>
        <Card className="divide-y divide-slate-100 !py-1">
          {snap.feeds.map((f) => {
            const s = FEED[f.status];
            return (
              <div key={f.system} className="flex items-center gap-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-slate-900">{f.system}</p>
                  <p className="text-xs text-slate-500">{f.role}</p>
                </div>
                <div className="text-right">
                  <p className={cx('flex items-center justify-end gap-1 text-sm font-medium', s.cls)}>
                    <s.icon size={15} /> {s.label}
                  </p>
                  <p className="text-xs text-slate-400">{ago(f.lastSyncSeconds)}</p>
                </div>
              </div>
            );
          })}
        </Card>
      </Section>

      <Section title="Giao dịch cần xử lý tay" action={<Pill tone={snap.unmatched.length ? 'amber' : 'green'}>{snap.unmatched.length}</Pill>}>
        <div className="space-y-2">
          {snap.unmatched.length === 0 ? (
            <Card className="flex items-center gap-2 text-sm text-slate-600">
              <CheckCircle2 size={18} className="text-emerald-600" /> Mọi giao dịch đều đã tự khớp với phiếu thu.
            </Card>
          ) : (
            snap.unmatched.map((u) => (
              <Card key={u.payment.txnId} className="!p-3.5">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="font-mono text-xs text-slate-500">{u.payment.txnId}</p>
                  <p className="font-semibold text-slate-900">{money(u.payment.amount)}</p>
                </div>
                <p className="mt-1 text-sm text-slate-700">“{u.payment.content}”</p>
                <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-amber-700">
                  <AlertTriangle size={14} /> {u.reason}
                </p>
              </Card>
            ))
          )}
          <Button variant="soft" className="w-full" onClick={() => void badTransfer()} disabled={busy === 'ck'}>
            {busy === 'ck' ? <Loader2 size={17} className="animate-spin" /> : <Zap size={17} />} Thử: chuyển khoản ghi sai nội dung
          </Button>
        </div>
      </Section>

      <Section title="Nguy cơ bỏ tái khám" action={<span className="text-xs text-slate-400">Quá hẹn trên 3 ngày</span>}>
        <Card className="!p-0">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-slate-500">
                <th className="px-4 pb-1 pt-3 font-medium">Người bệnh</th>
                <th className="px-2 pb-1 pt-3 text-right font-medium">Quá hẹn</th>
                <th className="px-3 pb-1 pt-3" />
              </tr>
            </thead>
            <tbody>
              {snap.followUp.map((f) => (
                <tr key={f.pid} className="border-t border-slate-100 align-top">
                  <td className="px-4 py-2.5">
                    <p className="font-medium text-slate-900">
                      {f.initials} <span className="font-mono text-xs font-normal text-slate-400">{f.pid}</span>
                    </p>
                    <p className="text-xs text-slate-500">{f.program}</p>
                  </td>
                  <td className={cx('px-2 py-2.5 text-right tabular-nums', f.overdueDays >= 7 ? 'font-semibold text-amber-700' : 'text-slate-700')}>{f.overdueDays} ngày</td>
                  <td className="px-3 py-2">
                    <button type="button" onClick={() => notify(`Đã giao điều dưỡng gọi nhắc ${f.initials}`)} aria-label={`Gọi nhắc ${f.initials}`} className="rounded-xl p-2 text-brand-700 hover:bg-brand-50">
                      <PhoneCall size={17} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        <p className="mt-2 px-1 text-xs text-slate-500">
          Với người bệnh tâm thần mạn tính, bỏ tái khám, bỏ thuốc là dấu hiệu sớm của tái phát. Danh sách lấy từ lịch hẹn và lịch cấp thuốc trên HIS, cập nhật hằng ngày.
        </p>
      </Section>

      <PendingReleases
        onChanged={async () => {
          await load();
          await refreshBundle();
        }}
      />
    </>
  );
}

function PendingReleases({ onChanged }: { onChanged: () => Promise<void> }) {
  const { api, profiles, notify } = useApp();
  const [items, setItems] = useState<{ id: string; title: string; patientId: string }[]>();
  const [busy, setBusy] = useState('');
  // Bản demo lấy danh sách chờ từ hồ sơ trong máy; bản thật do cổng trả về theo khoa của bác sĩ.
  useEffect(() => {
    void Promise.all(profiles.map((p) => api.bundle(p.patient.id))).then((bs) =>
      setItems(bs.flatMap((b) => b.reports.filter((r) => r.sensitive && r.resultAt && !r.releasedAt).map((r) => ({ id: r.id, title: r.title, patientId: r.patientId })))),
    );
  }, [api, profiles, busy]);

  if (!items) return null;
  return (
    <Section title="Kết quả nhạy cảm chờ bác sĩ cho xem">
      {items.length === 0 ? (
        <Empty icon={<Stethoscope />} title="Không còn kết quả nào chờ" />
      ) : (
        <div className="space-y-2">
          {items.map((r) => (
            <Card key={r.id} className="flex items-center gap-3 !p-3.5">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-slate-900">{r.title}</p>
                <p className="font-mono text-xs text-slate-400">{r.patientId}</p>
              </div>
              <Button
                variant="soft"
                className="!min-h-9 !px-3"
                disabled={busy === r.id}
                onClick={async () => {
                  setBusy(r.id);
                  await api.releaseReport(r.id, 'Bác sĩ đã trao đổi kết quả với người bệnh và gia đình.');
                  await onChanged();
                  setBusy('');
                  notify('Đã cho phép người bệnh xem kết quả');
                }}
              >
                Cho phép xem
              </Button>
            </Card>
          ))}
        </div>
      )}
    </Section>
  );
}
