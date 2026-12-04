import { Bell, Check, Pill as PillIcon, ShieldCheck, X } from 'lucide-react';
import { DAY_MS, daysBetween, vnAt, vnYmd } from '../../shared/time';
import { SLOT_LABEL, slotDue } from '../derive';
import { dateShort } from '../format';
import { useApp } from '../store';
import { Card, cx, Empty, IconBadge, Pill, Section, Sensitive, Skeleton, SubHeader } from '../ui';

export function Meds() {
  const { bundle, now, back, api, refresh, notify } = useApp();
  if (!bundle) return <Skeleton className="h-96" />;
  const today = vnYmd(now);
  const ward = bundle.meds.filter((m) => m.administeredInWard);
  const home = bundle.meds.filter((m) => !m.administeredInWard);
  const last7 = Array.from({ length: 7 }, (_, i) => vnYmd(vnAt(now, i - 6)));

  async function toggle(medId: string, slot: 'sang' | 'trua' | 'chieu' | 'toi', taken: boolean) {
    await api.logDose(medId, today, slot, taken);
    await refresh();
    if (taken) notify('Đã ghi nhận. Giữ đều liệu trình là bước quan trọng nhất.');
  }

  return (
    <>
      <SubHeader title="Thuốc, nhắc uống" subtitle={bundle.profile.patient.fullName} onBack={back} />
      {bundle.meds.length === 0 && <Empty icon={<PillIcon />} title="Chưa có đơn thuốc" />}

      {home.length > 0 && (
        <Section title="Thuốc dùng tại nhà">
          <div className="space-y-2">
            {home.map((m) => {
              const endsAt = Date.parse(m.startAt) + m.days * DAY_MS;
              const left = daysBetween(now, endsAt);
              return (
                <Card key={m.id}>
                  <div className="flex items-start gap-3">
                    <IconBadge tone="calm">
                      <PillIcon size={19} />
                    </IconBadge>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-slate-900">
                        <Sensitive>{m.drug}</Sensitive>
                      </p>
                      <p className="text-sm text-slate-600">
                        {m.dose}, {m.slots.map((s) => SLOT_LABEL[s].toLowerCase()).join(', ')} · {m.instructions}
                      </p>
                      <p className={cx('mt-1 text-xs', left <= 7 ? 'font-medium text-amber-700' : 'text-slate-500')}>
                        Còn {Math.max(0, left)} ngày thuốc (đến {dateShort(new Date(endsAt).toISOString())}) {left <= 7 && '· nhớ tái khám để lấy thuốc tiếp'}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 grid gap-2">
                    {m.slots.map((slot) => {
                      const log = bundle.doses.find((d) => d.medId === m.id && d.date === today && d.slot === slot);
                      const due = slotDue(slot, now);
                      return (
                        <div key={slot} className="flex items-center gap-3 rounded-2xl bg-sand-50 p-2.5">
                          <span className="w-16 text-sm font-medium text-slate-700">{SLOT_LABEL[slot]}</span>
                          <span className="flex-1 text-xs text-slate-500">{log?.taken ? 'Đã uống' : due ? 'Đến giờ uống' : 'Chưa đến giờ'}</span>
                          <button
                            type="button"
                            onClick={() => void toggle(m.id, slot, !log?.taken)}
                            aria-pressed={!!log?.taken}
                            className={cx('flex min-h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold transition', log?.taken ? 'bg-brand-600 text-white' : 'bg-white text-brand-700 ring-1 ring-brand-200')}
                          >
                            <Check size={16} /> {log?.taken ? 'Đã uống' : 'Đánh dấu'}
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  <p className="mb-1.5 mt-3 text-xs font-medium text-slate-500">7 ngày gần đây</p>
                  <div className="grid grid-cols-7 gap-1.5 text-center">
                    {last7.map((d) => {
                      const logs = bundle.doses.filter((x) => x.medId === m.id && x.date === d);
                      const taken = logs.length > 0 && logs.every((x) => x.taken) && logs.length >= m.slots.length;
                      const missed = logs.some((x) => !x.taken) || (d < today && logs.length < m.slots.length && d >= vnYmd(m.startAt));
                      return (
                        <div key={d}>
                          <span
                            className={cx(
                              'mx-auto flex h-8 w-8 items-center justify-center rounded-full',
                              taken ? 'bg-brand-600 text-white' : missed ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-400',
                            )}
                            aria-label={`${d}: ${taken ? 'đã uống đủ' : missed ? 'quên uống' : 'chưa ghi nhận'}`}
                          >
                            {taken ? <Check size={15} strokeWidth={3} /> : missed ? <X size={15} strokeWidth={3} /> : '·'}
                          </span>
                          <span className="mt-1 block text-[0.65rem] text-slate-400">{d.slice(8)}</span>
                        </div>
                      );
                    })}
                  </div>
                </Card>
              );
            })}
            <div className="flex gap-3 rounded-2xl bg-calm-50 p-3 text-sm text-calm-700 ring-1 ring-calm-200">
              <Bell size={18} className="mt-0.5 shrink-0" />
              App nhắc đúng giờ bằng thông báo kín đáo. Quên thuốc nhiều ngày liền, điều dưỡng phụ trách sẽ gọi hỏi thăm.
            </div>
          </div>
        </Section>
      )}

      {ward.length > 0 && (
        <Section title="Thuốc dùng trong viện" action={<Pill tone="brand">Điều dưỡng phát thuốc</Pill>}>
          <div className="space-y-2">
            {ward.map((m) => {
              const log = bundle.doses.filter((d) => d.medId === m.id).sort((a, b) => b.date.localeCompare(a.date))[0];
              return (
                <Card key={m.id} className="flex items-center gap-3 !p-3.5">
                  <IconBadge>
                    <PillIcon size={18} />
                  </IconBadge>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-slate-900">
                      <Sensitive>{m.drug}</Sensitive>
                    </p>
                    <p className="text-sm text-slate-500">
                      {m.dose}, buổi {m.slots.map((s) => SLOT_LABEL[s].toLowerCase()).join(', ')}
                    </p>
                  </div>
                  {log && (
                    <span className="text-right text-xs text-slate-500">
                      Lần gần nhất
                      <br />
                      <span className="font-medium text-slate-700">
                        {SLOT_LABEL[log.slot]} {log.date === today ? 'hôm nay' : dateShort(`${log.date}T12:00:00+07:00`)}
                      </span>
                    </span>
                  )}
                </Card>
              );
            })}
            <p className="flex gap-2 px-1 text-xs text-slate-500">
              <ShieldCheck size={15} className="shrink-0 text-brand-600" /> Mỗi lần phát thuốc được điều dưỡng quét mã vạch và xác nhận trên bệnh án điện tử.
            </p>
          </div>
        </Section>
      )}
    </>
  );
}
