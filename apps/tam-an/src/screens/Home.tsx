import {
  BedDouble,
  BookOpen,
  CalendarClock,
  CalendarPlus,
  ChevronRight,
  ClipboardCheck,
  FlaskConical,
  HeartPulse,
  LifeBuoy,
  Pill as PillIcon,
  Route as RouteIcon,
  Smile,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { useState } from 'react';
import { stayProgress } from '../../shared/journey';
import { vnYmd } from '../../shared/time';
import { primaryEncounter, todos, type Todo } from '../derive';
import { dateLong, dateShort, relativeDay, time } from '../format';
import { useApp, type Route } from '../store';
import { Button, Card, cx, IconBadge, Meter, Pill, Section, Sensitive, Skeleton } from '../ui';
import { PaySheet } from './PaySheet';

export function Home() {
  const { bundle, now, go, openSheet, api, refresh, notify } = useApp();
  const [payId, setPayId] = useState<string>();

  if (!bundle) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-40" />
        <Skeleton className="h-28" />
        <Skeleton className="h-48" />
      </div>
    );
  }

  const enc = primaryEncounter(bundle);
  const list = todos(bundle, now);
  const next = bundle.appointments.filter((a) => a.status === 'da_dat' && a.at > now.toISOString()).sort((a, b) => a.at.localeCompare(b.at))[0];
  const isSelf = bundle.profile.relationship === 'ban_than';
  const name = bundle.profile.patient.fullName;

  async function markTaken(t: Todo) {
    if (!t.medId || !t.slot) return;
    await api.logDose(t.medId, vnYmd(now), t.slot, true);
    await refresh();
    notify('Đã ghi nhận. Cảm ơn bạn đã giữ đúng liệu trình.');
  }

  const actions: { label: string; icon: typeof Wallet; route?: Route; onClick?: () => void; tone: 'brand' | 'calm' | 'amber' | 'rose' }[] = [
    { label: 'Đặt lịch khám', icon: CalendarPlus, route: { tab: 'home', sub: 'booking' }, tone: 'brand' },
    { label: 'Kết quả', icon: FlaskConical, route: { tab: 'results' }, tone: 'brand' },
    { label: 'Thanh toán', icon: Wallet, route: { tab: 'pay' }, tone: 'amber' },
    { label: 'Thuốc, nhắc uống', icon: PillIcon, route: { tab: 'home', sub: 'meds' }, tone: 'brand' },
    { label: 'Hành trình điều trị', icon: RouteIcon, route: { tab: 'journey' }, tone: 'calm' },
    { label: 'Tự đánh giá cảm xúc', icon: Smile, route: { tab: 'home', sub: 'checkin' }, tone: 'calm' },
    { label: 'Lịch hẹn', icon: CalendarClock, route: { tab: 'journey' }, tone: 'brand' },
    { label: 'Hỗ trợ ngay', icon: LifeBuoy, onClick: () => openSheet('support'), tone: 'rose' },
  ];

  return (
    <>
      <div className="animate-rise">
        <p className="px-1 text-sm text-slate-500">{dateLong(now.toISOString())}</p>
        <h1 className="px-1 text-[1.35rem] font-semibold leading-tight text-slate-900">
          {isSelf ? `Chào ${name.split(' ').slice(-1)[0]}, hôm nay bạn thấy thế nào?` : `Hồ sơ của ${name}`}
        </h1>
      </div>

      {enc && enc.class === 'noi_tru' && enc.status === 'dang_dieu_tri' && (() => {
        const p = stayProgress(enc, now);
        return (
          <Card className="animate-rise overflow-hidden !p-0" onClick={() => go({ tab: 'journey' })}>
            <div className="bg-gradient-to-br from-calm-50 to-brand-50 p-4">
              <div className="flex items-start gap-3">
                <IconBadge tone="calm" size="lg">
                  <BedDouble size={22} />
                </IconBadge>
                <div className="min-w-0 flex-1">
                  <Pill tone="calm">Đang điều trị nội trú</Pill>
                  <p className="mt-1.5 font-semibold text-slate-900">
                    <Sensitive>{enc.department}</Sensitive>
                  </p>
                  <p className="text-sm text-slate-600">
                    {enc.room} · {enc.bed} · {enc.attendingDoctor}
                  </p>
                </div>
                <ChevronRight className="mt-1 text-slate-400" size={20} />
              </div>
              <div className="mt-4">
                <div className="mb-1.5 flex items-baseline justify-between text-sm">
                  <span className="font-medium text-slate-800">Ngày điều trị thứ {p.day}</span>
                  <span className="text-slate-500">dự kiến {p.expectedDays} ngày</span>
                </div>
                <Meter value={p.percent ?? 0} label="Tiến độ đợt điều trị" tone="calm" />
                <p className="mt-2 text-sm text-slate-600">
                  Dự kiến ra viện <span className="font-medium text-slate-800">{dateShort(enc.expectedDischargeAt!)}</span> (còn {p.daysLeft} ngày)
                </p>
              </div>
            </div>
            {enc.todayPlan && (
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 border-t border-black/5 px-4 py-3 text-sm">
                <HeartPulse size={18} className="shrink-0 text-brand-600" />
                <span className="text-slate-600">Tiếp theo hôm nay:</span>
                <span className="min-w-0 flex-1 font-medium text-slate-800">
                  {(() => {
                    const hm = time(now.toISOString());
                    const n = enc.todayPlan.find((x) => x.time > hm);
                    return n ? `${n.time} ${n.title}` : 'Nghỉ ngơi buổi tối';
                  })()}
                </span>
              </div>
            )}
          </Card>
        );
      })()}

      {enc && enc.class === 'ngoai_tru' && (
        <Card className="animate-rise bg-gradient-to-br from-brand-50 to-white" onClick={() => go({ tab: 'journey' })}>
          <div className="flex items-start gap-3">
            <IconBadge tone="brand" size="lg">
              <ClipboardCheck size={22} />
            </IconBadge>
            <div className="min-w-0 flex-1">
              <Pill tone="brand">Theo dõi ngoại trú</Pill>
              <p className="mt-1.5 font-semibold text-slate-900">
                {next ? `Tái khám ${dateShort(next.at)} lúc ${time(next.at)}` : 'Chưa có lịch tái khám'}
              </p>
              <p className="text-sm text-slate-600">{next ? `${relativeDay(next.at, now)} · ${next.place}` : 'Đặt lịch để bác sĩ theo dõi đều đặn'}</p>
            </div>
            <ChevronRight className="mt-1 text-slate-400" size={20} />
          </div>
        </Card>
      )}

      <Section title="Việc cần làm" action={<span className="text-xs text-slate-400">Tự cập nhật từ bệnh viện</span>}>
        {list.length === 0 ? (
          <Card className="flex items-center gap-3 text-sm text-slate-600">
            <Sparkles className="text-brand-500" size={20} /> Không có việc nào cần làm lúc này.
          </Card>
        ) : (
          <ul className="space-y-2">
            {list.map((t, i) => (
              <li key={i}>
                <Card className="flex items-center gap-3 !p-3.5">
                  <IconBadge tone={t.kind === 'thanh_toan' ? 'amber' : t.kind === 'thuoc' ? 'calm' : 'brand'}>
                    {t.kind === 'thanh_toan' ? <Wallet size={19} /> : t.kind === 'ket_qua' ? <FlaskConical size={19} /> : t.kind === 'thuoc' ? <PillIcon size={19} /> : <CalendarClock size={19} />}
                  </IconBadge>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-slate-900">{t.title}</p>
                    <p className={cx('text-sm text-slate-500', (t.kind === 'thanh_toan' || t.kind === 'thuoc') && 'sensitive')}>
                      {t.at ? `${relativeDay(t.at, now)}, ${time(t.at)} · ` : ''}
                      {t.detail}
                    </p>
                  </div>
                  {t.kind === 'thanh_toan' && (
                    <Button className="!min-h-9 !px-3" onClick={() => setPayId(t.invoiceId)}>
                      Nộp
                    </Button>
                  )}
                  {t.kind === 'ket_qua' && (
                    <Button variant="soft" className="!min-h-9 !px-3" onClick={() => go({ tab: 'results' })}>
                      Xem
                    </Button>
                  )}
                  {t.kind === 'thuoc' && (
                    <Button variant="calm" className="!min-h-9 !px-3" onClick={() => void markTaken(t)}>
                      Đã uống
                    </Button>
                  )}
                </Card>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Tiện ích">
        <div className="grid grid-cols-4 gap-2">
          {actions.map((a) => (
            <button
              key={a.label}
              type="button"
              onClick={() => (a.onClick ? a.onClick() : a.route && go(a.route))}
              className="flex flex-col items-center gap-1.5 rounded-2xl p-1.5 py-2.5 text-center transition hover:bg-white active:scale-95"
            >
              <IconBadge tone={a.tone} size="lg">
                <a.icon size={22} />
              </IconBadge>
              <span className="text-[0.72rem] font-medium leading-tight text-slate-700">{a.label}</span>
            </button>
          ))}
        </div>
      </Section>

      <Section title="Góc an tâm" action={<span className="text-xs text-slate-400">Từ phòng Công tác xã hội</span>}>
        <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1">
          {[
            { tag: 'Giấc ngủ', title: 'Mất ngủ kéo dài: khi nào cần gặp bác sĩ?', tone: 'from-calm-100 to-calm-50' },
            { tag: 'Người nhà', title: 'Đồng hành cùng người thân bị trầm cảm: nói gì và tránh gì', tone: 'from-brand-100 to-brand-50' },
            { tag: 'Dùng thuốc', title: 'Vì sao không nên tự ý ngừng thuốc khi thấy đỡ?', tone: 'from-amber-100 to-amber-50' },
          ].map((a) => (
            <article key={a.title} className={cx('w-60 shrink-0 snap-start rounded-3xl bg-gradient-to-br p-4 ring-1 ring-black/[0.04]', a.tone)}>
              <p className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
                <BookOpen size={14} /> {a.tag}
              </p>
              <p className="mt-2 font-semibold leading-snug text-slate-900">{a.title}</p>
              <p className="mt-3 text-xs text-slate-500">3 phút đọc</p>
            </article>
          ))}
        </div>
      </Section>

      <PaySheet invoiceId={payId} onClose={() => setPayId(undefined)} />
    </>
  );
}
