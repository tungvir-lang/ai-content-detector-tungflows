import { ChevronDown, Receipt, ShieldCheck, Wallet } from 'lucide-react';
import { useState } from 'react';
import { GROUP_LABEL } from '../../shared/billing';
import type { Encounter } from '../../shared/domain';
import { costFor } from '../derive';
import { dateShort, dayTime, money, time } from '../format';
import { useApp } from '../store';
import { Button, Card, cx, Empty, IconBadge, Meter, Pill, Row, Section, Sensitive, Skeleton } from '../ui';
import { PaySheet } from './PaySheet';

function EncounterCost({ enc, onPay }: { enc: Encounter; onPay: (id: string) => void }) {
  const { bundle, now } = useApp();
  const [open, setOpen] = useState(false);
  if (!bundle) return null;
  const cost = costFor(bundle, enc.id);
  const invoices = bundle.invoices.filter((i) => i.encounterId === enc.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const due = invoices.filter((i) => i.status === 'cho_thanh_toan' || i.status === 'thanh_toan_mot_phan');
  const paidPct = cost.patientShare ? (cost.paid / cost.patientShare) * 100 : 100;

  return (
    <Section title={`${enc.class === 'noi_tru' ? 'Đợt nội trú' : 'Lượt khám ngoại trú'} từ ${dateShort(enc.startedAt)}`} action={<span className="font-mono text-xs text-slate-400">{enc.id}</span>}>
      <div className="space-y-2">
        <Card>
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-sm text-slate-500">{cost.balance > 0 ? 'Còn phải nộp' : cost.balance < 0 ? 'Dự kiến được hoàn' : 'Đã thanh toán đủ'}</p>
              <p className={cx('sensitive text-[1.75rem] font-bold tracking-tight', cost.balance > 0 ? 'text-amber-700' : 'text-brand-700')}>
                {money(Math.abs(cost.balance))}
              </p>
            </div>
            {enc.status === 'dang_dieu_tri' && <Pill tone="calm">Đang phát sinh</Pill>}
          </div>
          <div className="mt-3">
            <Meter value={paidPct} label="Phần người bệnh chi trả đã nộp" tone={cost.balance > 0 ? 'amber' : 'brand'} />
            <p className="mt-1.5 text-xs text-slate-500">
              Đã nộp <Sensitive>{money(cost.paid)}</Sensitive> trên <Sensitive>{money(cost.patientShare)}</Sensitive> phần người bệnh chi trả
            </p>
          </div>
          <div className="mt-3 border-t border-slate-100 pt-2">
            <Row label="Tổng chi phí" value={<Sensitive>{money(cost.total)}</Sensitive>} />
            <Row label="BHYT chi trả" value={<Sensitive>{money(cost.bhyt)}</Sensitive>} />
            <Row label="Người bệnh chi trả" value={<Sensitive>{money(cost.patientShare)}</Sensitive>} strong />
          </div>
          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="mt-2 flex w-full items-center justify-between rounded-xl py-1.5 text-sm font-medium text-brand-700">
            Chi tiết theo nhóm dịch vụ <ChevronDown size={18} className={cx('transition', open && 'rotate-180')} />
          </button>
          {open && (
            <ul className="mt-1 space-y-1.5">
              {cost.byGroup.map((g) => (
                <li key={g.group} className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="text-slate-600">{GROUP_LABEL[g.group]}</span>
                  <span className="text-right">
                    <Sensitive className="font-medium text-slate-900">{money(g.patient)}</Sensitive>
                    <span className="block text-xs text-slate-400">
                      trên tổng <Sensitive>{money(g.total)}</Sensitive>
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-xs text-slate-400">Cập nhật theo y lệnh trên HIS lúc {time(bundle.syncedAt)}</p>
        </Card>

        {due.map((inv) => (
          <Card key={inv.id} className="flex items-center gap-3 ring-2 !ring-amber-200">
            <IconBadge tone="amber">
              <Wallet size={19} />
            </IconBadge>
            <div className="min-w-0 flex-1">
              <p className="font-medium text-slate-900">{inv.title}</p>
              <p className="sensitive text-sm font-semibold text-amber-700">{money(inv.amount - inv.paid)}</p>
              <p className="text-xs text-slate-400">Tạo {dayTime(inv.createdAt, now)}</p>
            </div>
            <Button onClick={() => onPay(inv.id)}>Thanh toán</Button>
          </Card>
        ))}

        {invoices
          .filter((i) => i.status === 'da_thanh_toan')
          .map((inv) => (
            <Card key={inv.id} className="flex items-center gap-3 !p-3.5">
              <IconBadge tone="green" size="sm">
                <Receipt size={16} />
              </IconBadge>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-slate-900">{inv.title}</p>
                <p className="text-xs text-slate-500">
                  {inv.paidAt && dayTime(inv.paidAt, now)} · Hóa đơn <span className="font-mono">{inv.einvoiceCode}</span>
                </p>
              </div>
              <Sensitive className="text-sm font-semibold text-slate-900">{money(inv.paid)}</Sensitive>
            </Card>
          ))}
      </div>
    </Section>
  );
}

export function Payments() {
  const { bundle } = useApp();
  const [payId, setPayId] = useState<string>();
  if (!bundle) return <Skeleton className="h-96" />;
  const encs = [...bundle.encounters].sort((a, b) => (a.status === 'dang_dieu_tri' ? -1 : 0) - (b.status === 'dang_dieu_tri' ? -1 : 0) || b.startedAt.localeCompare(a.startedAt));

  return (
    <>
      <div className="animate-rise px-1">
        <h1 className="text-[1.35rem] font-semibold text-slate-900">Viện phí, thanh toán</h1>
        <p className="text-sm text-slate-500">Chi phí theo thời gian thực, nộp bằng mã QR động, tự đối soát</p>
      </div>
      <div className="flex gap-3 rounded-2xl bg-brand-50 p-3 text-sm text-brand-800 ring-1 ring-brand-200">
        <ShieldCheck size={20} className="mt-0.5 shrink-0" />
        <p>Mỗi khoản có một mã đối soát riêng. Tiền về tài khoản bệnh viện là hệ thống tự ghi nhận, phát hành hóa đơn điện tử, không cần xếp hàng ở quầy thu ngân.</p>
      </div>
      {encs.length === 0 ? <Empty icon={<Wallet />} title="Chưa có chi phí nào" /> : encs.map((e) => <EncounterCost key={e.id} enc={e} onPay={setPayId} />)}
      <PaySheet invoiceId={payId} onClose={() => setPayId(undefined)} />
    </>
  );
}
