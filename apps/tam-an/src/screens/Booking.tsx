import { BadgeCheck, CalendarCheck2, Pill as PillIcon, QrCode, Stethoscope, Video } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { AppointmentKind } from '../../shared/domain';
import { vnAt, vnYmd } from '../../shared/time';
import { APPOINTMENT_LABEL, dateLong } from '../format';
import { useApp } from '../store';
import { Button, Card, cx, IconBadge, Section, SubHeader } from '../ui';

const KINDS: { kind: AppointmentKind; icon: typeof Video; text: string; place: string }[] = [
  { kind: 'tai_kham', icon: Stethoscope, text: 'Theo hẹn của bác sĩ, có BHYT', place: 'Khoa Khám bệnh' },
  { kind: 'cap_thuoc', icon: PillIcon, text: 'Bệnh nhân ổn định, lĩnh thuốc hằng tháng', place: 'Quầy cấp phát thuốc ngoại trú' },
  { kind: 'tu_van_tu_xa', icon: Video, text: 'Gọi video với bác sĩ, không cần đến viện', place: 'Trực tuyến qua app' },
  { kind: 'kham_moi', icon: CalendarCheck2, text: 'Lần đầu khám, theo yêu cầu', place: 'Khoa Khám bệnh' },
];

const SLOTS = ['07:30', '08:00', '08:30', '09:00', '09:30', '10:00', '13:30', '14:00', '14:30', '15:00', '15:30'];

export function Booking() {
  const { now, back, api, activeId, bundle, refresh, go } = useApp();
  const [kind, setKind] = useState<AppointmentKind>('tai_kham');
  const [dayOffset, setDayOffset] = useState(1);
  const [slot, setSlot] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string>();

  const days = useMemo(
    () =>
      Array.from({ length: 10 }, (_, i) => i + 1)
        .map((o) => ({ o, iso: vnAt(now, o, '12:00') }))
        .filter((d) => new Date(d.iso).getUTCDay() !== 0) // nghỉ Chủ nhật
        .slice(0, 7),
    [now],
  );
  // Giả lập khung giờ đã kín để giao diện giống thật.
  const full = (s: string) => (s.charCodeAt(1) + s.charCodeAt(3) + dayOffset) % 4 === 0;
  const k = KINDS.find((x) => x.kind === kind)!;

  async function submit() {
    if (!slot) return;
    setBusy(true);
    const at = vnAt(now, dayOffset, slot);
    await api.book({ patientId: activeId, at, kind, place: k.place, note: note || undefined });
    await refresh();
    setBusy(false);
    setDone(at);
  }

  if (done) {
    return (
      <>
        <SubHeader title="Đặt lịch thành công" onBack={back} />
        <Card className="animate-rise text-center">
          <div className="animate-pop mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <BadgeCheck size={36} />
          </div>
          <p className="text-lg font-semibold text-slate-900">{APPOINTMENT_LABEL[kind]}</p>
          <p className="text-slate-600">
            {dateLong(done)}, {slot}
          </p>
          <p className="text-sm text-slate-500">{k.place}</p>
          <div className="mt-4 flex gap-3 rounded-2xl bg-brand-50 p-3 text-left text-sm text-brand-800 ring-1 ring-brand-200">
            <QrCode size={20} className="mt-0.5 shrink-0" />
            {kind === 'tu_van_tu_xa'
              ? 'Đến giờ hẹn, app gửi đường dẫn gọi video. Hãy chọn nơi yên tĩnh, riêng tư.'
              : 'Đến viện, quét mã QR trong app hoặc CCCD gắn chip tại kiosk để lấy số, không cần xếp hàng đăng ký.'}
          </div>
          <Button className="mt-4 w-full" onClick={() => go({ tab: 'journey' })}>
            Xem trong lịch hẹn
          </Button>
        </Card>
      </>
    );
  }

  return (
    <>
      <SubHeader title="Đặt lịch" subtitle={`Cho ${bundle?.profile.patient.fullName ?? ''}`} onBack={back} />

      <Section title="Hình thức">
        <div className="grid grid-cols-2 gap-2">
          {KINDS.map((x) => (
            <button
              key={x.kind}
              type="button"
              onClick={() => setKind(x.kind)}
              aria-pressed={kind === x.kind}
              className={cx('rounded-2xl bg-white p-3 text-left ring-1 transition', kind === x.kind ? 'ring-2 ring-brand-600' : 'ring-slate-200')}
            >
              <IconBadge size="sm" tone={kind === x.kind ? 'brand' : 'slate'}>
                <x.icon size={16} />
              </IconBadge>
              <p className="mt-2 text-sm font-semibold text-slate-900">{APPOINTMENT_LABEL[x.kind]}</p>
              <p className="text-xs leading-snug text-slate-500">{x.text}</p>
            </button>
          ))}
        </div>
        {kind === 'tai_kham' && (
          <p className="mt-2 flex gap-2 px-1 text-xs text-slate-500">
            <BadgeCheck size={15} className="shrink-0 text-brand-600" /> Thẻ BHYT được kiểm tra tự động qua số CCCD, không cần chụp ảnh giấy tờ và chờ duyệt.
          </p>
        )}
      </Section>

      <Section title="Ngày">
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          {days.map((d) => {
            const date = new Date(d.iso);
            const active = d.o === dayOffset;
            return (
              <button
                key={d.o}
                type="button"
                onClick={() => {
                  setDayOffset(d.o);
                  setSlot('');
                }}
                className={cx('flex w-16 shrink-0 flex-col items-center rounded-2xl py-2.5 ring-1', active ? 'bg-brand-700 text-white ring-brand-700' : 'bg-white text-slate-700 ring-slate-200')}
              >
                <span className="text-xs opacity-80">{new Intl.DateTimeFormat('vi-VN', { weekday: 'short', timeZone: 'Asia/Ho_Chi_Minh' }).format(date)}</span>
                <span className="text-lg font-semibold">{vnYmd(date).slice(8)}</span>
                <span className="text-[0.65rem] opacity-70">th {vnYmd(date).slice(5, 7)}</span>
              </button>
            );
          })}
        </div>
      </Section>

      <Section title="Giờ">
        <div className="grid grid-cols-4 gap-2">
          {SLOTS.map((s) => {
            const isFull = full(s);
            return (
              <button
                key={s}
                type="button"
                disabled={isFull}
                onClick={() => setSlot(s)}
                className={cx(
                  'min-h-11 rounded-xl text-sm font-medium ring-1 transition',
                  isFull ? 'bg-slate-100 text-slate-300 line-through ring-slate-100' : slot === s ? 'bg-brand-700 text-white ring-brand-700' : 'bg-white text-slate-700 ring-slate-200',
                )}
              >
                {s}
              </button>
            );
          })}
        </div>
      </Section>

      <Section title="Điều muốn trao đổi với bác sĩ (không bắt buộc)">
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={3}
          maxLength={300}
          placeholder="Ví dụ: dạo này khó ngủ hơn, muốn hỏi về liều thuốc…"
          className="w-full rounded-2xl border-0 bg-white p-3 text-sm ring-1 ring-slate-200 focus:ring-2 focus:ring-brand-600 focus:outline-none"
        />
        <p className="mt-1 px-1 text-xs text-slate-400">Chỉ bác sĩ khám cho bạn đọc được nội dung này.</p>
      </Section>

      <Button className="w-full" disabled={!slot || busy} onClick={() => void submit()}>
        {slot ? `Xác nhận ${slot}, ngày ${vnYmd(vnAt(now, dayOffset)).slice(8)}/${vnYmd(vnAt(now, dayOffset)).slice(5, 7)}` : 'Chọn giờ khám'}
      </Button>
    </>
  );
}
