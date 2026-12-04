import { CalendarClock, Check, Circle, Clock3, Moon, Stethoscope, Users } from 'lucide-react';
import { useState } from 'react';
import type { Encounter, EventSource, PlanItem, StageKey, VitalSign } from '../../shared/domain';
import { buildJourney, dischargeChecklist, stayProgress } from '../../shared/journey';
import { costFor, primaryEncounter } from '../derive';
import { APPOINTMENT_LABEL, dateShort, dayTime, relativeDay, time } from '../format';
import { useApp } from '../store';
import { Card, cx, Empty, Meter, Pill, Section, Sensitive, Skeleton } from '../ui';

const SOURCE_LABEL: Record<EventSource, string> = {
  HIS: 'HIS',
  EMR: 'Bệnh án ĐT',
  LIS: 'Xét nghiệm',
  PACS: 'Hình ảnh',
  APP: 'App',
  NGAN_HANG: 'Ngân hàng',
};

const UPCOMING_HINT: Partial<Record<StageKey, string>> = {
  danh_gia_ra_vien: 'Bác sĩ đánh giá lại, họp gia đình, rà soát kế hoạch an toàn.',
  ra_vien: 'Giấy ra viện ký số, đơn thuốc điện tử, quyết toán và hoàn tạm ứng.',
  theo_doi: 'App nhắc tái khám, nhắc thuốc và nhận thuốc định kỳ.',
  ke_don: 'Bác sĩ kết luận, kê đơn điện tử.',
  nhan_thuoc: 'Thanh toán bằng QR, nhận thuốc tại quầy.',
};

function SleepChart({ vitals }: { vitals: VitalSign[] }) {
  const [hover, setHover] = useState<number>();
  const W = 300;
  const H = 120;
  const pad = { l: 22, r: 6, t: 14, b: 20 };
  const max = 9;
  const n = vitals.length;
  const slot = (W - pad.l - pad.r) / n;
  const bw = Math.min(20, slot - 6);
  const y = (h: number) => pad.t + (H - pad.t - pad.b) * (1 - h / max);
  const last = n - 1;
  const shown = hover ?? last;
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between">
        <p className="text-sm text-slate-500">
          Đêm {dateShort(vitals[shown].at)}: <span className="font-semibold text-slate-900">{vitals[shown].sleepHours.toLocaleString('vi-VN')} giờ</span>
        </p>
        <p className="text-xs text-slate-400">nét đứt: 7 giờ</p>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`Số giờ ngủ ${n} đêm qua, từ ${vitals[0].sleepHours} lên ${vitals[last].sleepHours} giờ`}>
        {[0, 3, 6, 9].map((g) => (
          <g key={g}>
            <line x1={pad.l} x2={W - pad.r} y1={y(g)} y2={y(g)} stroke="#e2e8f0" strokeWidth={g === 0 ? 1 : 0.6} />
            <text x={pad.l - 6} y={y(g) + 3} textAnchor="end" fontSize="9" fill="#94a3b8">
              {g}
            </text>
          </g>
        ))}
        <line x1={pad.l} x2={W - pad.r} y1={y(7)} y2={y(7)} stroke="#94a3b8" strokeDasharray="3 3" strokeWidth={1} />
        {vitals.map((v, i) => {
          const cx0 = pad.l + slot * i + slot / 2;
          const top = y(v.sleepHours);
          const h = y(0) - top;
          const r = Math.min(4, h);
          const x0 = cx0 - bw / 2;
          // Đầu cột bo 4px, chân cột vuông, bám đường gốc.
          const d = `M${x0},${y(0)} V${top + r} Q${x0},${top} ${x0 + r},${top} H${x0 + bw - r} Q${x0 + bw},${top} ${x0 + bw},${top + r} V${y(0)} Z`;
          const active = i === shown;
          return (
            <g key={v.at}>
              <path d={d} fill={i === last ? '#1d7a6b' : active ? '#4cb39f' : '#b0e4d6'} />
              <rect
                x={pad.l + slot * i}
                y={pad.t}
                width={slot}
                height={H - pad.t - pad.b}
                fill="transparent"
                tabIndex={0}
                aria-label={`Đêm ${dateShort(v.at)}: ${v.sleepHours} giờ`}
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(undefined)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(undefined)}
                onTouchStart={() => setHover(i)}
              />
            </g>
          );
        })}
        <text x={pad.l} y={H - 5} fontSize="9" fill="#94a3b8">
          {dateShort(vitals[0].at)}
        </text>
        <text x={W - pad.r} y={H - 5} fontSize="9" fill="#94a3b8" textAnchor="end">
          Đêm qua
        </text>
      </svg>
      <details className="mt-1 text-xs text-slate-500">
        <summary className="cursor-pointer">Xem dạng bảng</summary>
        <table className="mt-2 w-full">
          <tbody>
            {vitals.map((v) => (
              <tr key={v.at} className="border-t border-slate-100">
                <td className="py-1">{dateShort(v.at)}</td>
                <td className="py-1 text-right tabular-nums">{v.sleepHours.toLocaleString('vi-VN')} giờ</td>
                <td className="py-1 text-right tabular-nums">mạch {v.pulse}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}

function TodayPlan({ plan, now }: { plan: PlanItem[]; now: Date }) {
  const hm = time(now.toISOString());
  const nextIdx = plan.findIndex((p) => p.time > hm);
  return (
    <ol className="relative space-y-0.5">
      {plan.map((p, i) => {
        const done = nextIdx === -1 || i < nextIdx;
        const isNext = i === nextIdx;
        return (
          <li key={p.time + p.title} className={cx('flex gap-3 rounded-2xl px-2 py-2', isNext && 'bg-calm-50 ring-1 ring-calm-200')}>
            <span className={cx('w-11 shrink-0 pt-0.5 text-sm tabular-nums', done ? 'text-slate-400' : 'font-semibold text-slate-800')}>{p.time}</span>
            <span className={cx('mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full', done ? 'bg-brand-600 text-white' : isNext ? 'bg-calm-600' : 'ring-2 ring-slate-300')}>
              {done && <Check size={11} strokeWidth={3} />}
            </span>
            <span className="min-w-0 flex-1">
              <span className={cx('block text-sm', done ? 'text-slate-500' : 'font-medium text-slate-900')}>
                {p.title} {isNext && <Pill tone="calm" className="ml-1 !py-0">Tiếp theo</Pill>}
              </span>
              {p.note && <span className="block text-xs text-slate-500">{p.note}</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function Stages({ enc, now }: { enc: Encounter; now: Date }) {
  const stages = buildJourney(enc);
  return (
    <ol className="relative">
      {stages.map((st, i) => (
        <li key={st.key} className="relative flex gap-3 pb-5 last:pb-0">
          {i < stages.length - 1 && <span className={cx('absolute left-[13px] top-7 h-[calc(100%-1.5rem)] w-0.5', st.state === 'xong' ? 'bg-brand-300' : 'bg-slate-200')} />}
          <span
            className={cx(
              'relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full',
              st.state === 'xong' && 'bg-brand-600 text-white',
              st.state === 'dang' && 'bg-calm-600 text-white ring-4 ring-calm-100',
              st.state === 'sap_toi' && 'bg-white text-slate-300 ring-2 ring-slate-200',
            )}
          >
            {st.state === 'xong' ? <Check size={15} strokeWidth={3} /> : st.state === 'dang' ? <Clock3 size={14} /> : <Circle size={10} />}
          </span>
          <div className="min-w-0 flex-1 pt-0.5">
            <p className={cx('font-medium', st.state === 'sap_toi' ? 'text-slate-400' : 'text-slate-900')}>
              {st.label} {st.state === 'dang' && <Pill tone="calm" className="ml-1">Đang diễn ra</Pill>}
            </p>
            {st.events.length === 0 && UPCOMING_HINT[st.key] && st.state !== 'xong' && <p className="text-sm text-slate-400">{UPCOMING_HINT[st.key]}</p>}
            <ul className="mt-1 space-y-2">
              {st.events.map((e) => (
                <li key={e.id} className="rounded-2xl bg-white p-3 ring-1 ring-black/[0.04]">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-medium text-slate-800">{e.title}</p>
                    <span className="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-[0.65rem] font-medium text-slate-500">{SOURCE_LABEL[e.source]}</span>
                  </div>
                  {e.detail && <p className="mt-0.5 text-sm text-slate-500">{e.detail}</p>}
                  <p className="mt-1 text-xs text-slate-400">{dayTime(e.at, now)}</p>
                </li>
              ))}
            </ul>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function Journey() {
  const { bundle, now } = useApp();
  const [encId, setEncId] = useState<string>();
  if (!bundle) return <Skeleton className="h-96" />;
  if (!bundle.encounters.length) return <Empty icon={<Stethoscope />} title="Chưa có đợt khám, điều trị nào" />;

  const sorted = [...bundle.encounters].sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  const enc = sorted.find((e) => e.id === encId) ?? primaryEncounter(bundle)!;
  const progress = stayProgress(enc, now);
  const cost = costFor(bundle, enc.id);
  const checklist = enc.class === 'noi_tru' ? dischargeChecklist(enc, cost, bundle.appointments) : [];
  const doneCount = checklist.filter((c) => c.done).length;
  const latest = enc.vitals?.[enc.vitals.length - 1];
  const appts = bundle.appointments.filter((a) => a.status === 'da_dat' && a.at > now.toISOString()).sort((a, b) => a.at.localeCompare(b.at));

  return (
    <>
      <div className="animate-rise px-1">
        <h1 className="text-[1.35rem] font-semibold text-slate-900">Hành trình điều trị</h1>
        <p className="text-sm text-slate-500">Tự động cập nhật từ HIS, bệnh án điện tử, xét nghiệm và ngân hàng</p>
      </div>

      {sorted.length > 1 && (
        <div className="flex gap-2 overflow-x-auto">
          {sorted.map((e) => (
            <button
              key={e.id}
              type="button"
              onClick={() => setEncId(e.id)}
              className={cx('shrink-0 rounded-full px-3.5 py-1.5 text-sm ring-1', e.id === enc.id ? 'bg-brand-700 text-white ring-brand-700' : 'bg-white text-slate-600 ring-slate-200')}
            >
              {e.class === 'noi_tru' ? 'Nội trú' : 'Ngoại trú'} · {dateShort(e.startedAt)}
            </button>
          ))}
        </div>
      )}

      <Card className="animate-rise">
        <div className="flex flex-wrap items-center gap-2">
          <Pill tone={enc.status === 'dang_dieu_tri' ? 'calm' : 'brand'}>
            {enc.class === 'noi_tru' ? 'Nội trú' : 'Ngoại trú'} · {enc.status === 'dang_dieu_tri' ? 'đang điều trị' : enc.status === 'theo_doi' ? 'đang theo dõi' : 'đã ra viện'}
          </Pill>
          <span className="font-mono text-xs text-slate-400">{enc.id}</span>
        </div>
        <p className="mt-2 font-semibold text-slate-900">
          <Sensitive>
            {enc.diagnosis.label} ({enc.diagnosis.code})
          </Sensitive>
        </p>
        <p className="text-sm text-slate-600">
          {enc.department}
          {enc.room ? ` · ${enc.room}` : ''}
          {enc.bed ? ` · ${enc.bed}` : ''}
        </p>
        <p className="text-sm text-slate-600">{enc.attendingDoctor}</p>
        {enc.class === 'noi_tru' && progress.expectedDays && (
          <div className="mt-3">
            <div className="mb-1.5 flex justify-between text-sm">
              <span className="text-slate-800">Ngày thứ {progress.day}</span>
              <span className="text-slate-500">dự kiến ra viện {dateShort(enc.expectedDischargeAt!)}</span>
            </div>
            <Meter value={progress.percent ?? 0} label="Tiến độ đợt điều trị" tone="calm" />
          </div>
        )}
      </Card>

      {enc.todayPlan && enc.status === 'dang_dieu_tri' && (
        <Section title="Hôm nay tại khoa" action={<span className="text-xs text-slate-400">Theo kế hoạch chăm sóc trên EMR</span>}>
          <Card className="!p-2">
            <TodayPlan plan={enc.todayPlan} now={now} />
          </Card>
        </Section>
      )}

      {enc.vitals && latest && (
        <Section title="Theo dõi sức khỏe">
          <Card>
            <div className="mb-3 grid grid-cols-3 gap-2 text-center">
              {[
                ['Mạch', `${latest.pulse}`, 'lần/phút'],
                ['Huyết áp', `${latest.systolic}/${latest.diastolic}`, 'mmHg'],
                ['Nhiệt độ', latest.temperature.toLocaleString('vi-VN'), '°C'],
              ].map(([l, v, u]) => (
                <div key={l} className="rounded-2xl bg-sand-50 p-2.5">
                  <p className="text-xs text-slate-500">{l}</p>
                  <p className="sensitive text-lg font-semibold text-slate-900">{v}</p>
                  <p className="text-[0.65rem] text-slate-400">{u}</p>
                </div>
              ))}
            </div>
            <p className="mb-1 flex items-center gap-1.5 text-sm font-medium text-slate-800">
              <Moon size={16} className="text-calm-600" /> Giấc ngủ {enc.vitals.length} đêm qua
            </p>
            <SleepChart vitals={enc.vitals} />
          </Card>
        </Section>
      )}

      {checklist.length > 0 && (
        <Section title="Chuẩn bị ra viện" action={<span className="text-xs font-medium text-brand-700">{doneCount}/{checklist.length} đã xong</span>}>
          <Card>
            <Meter value={(doneCount / checklist.length) * 100} label="Mức sẵn sàng ra viện" />
            <ul className="mt-3 space-y-2.5">
              {checklist.map((c) => (
                <li key={c.key} className="flex gap-3">
                  <span className={cx('mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full', c.done ? 'bg-brand-600 text-white' : 'ring-2 ring-slate-300')}>
                    {c.done && <Check size={12} strokeWidth={3} />}
                  </span>
                  <span>
                    <span className={cx('block text-sm', c.done ? 'text-slate-500 line-through decoration-slate-300' : 'font-medium text-slate-900')}>{c.label}</span>
                    <span className="block text-xs text-slate-500">{c.hint}</span>
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        </Section>
      )}

      <Section title="Các bước điều trị">
        <Card>
          <Stages enc={enc} now={now} />
        </Card>
      </Section>

      <Section title="Lịch hẹn sắp tới">
        {appts.length === 0 ? (
          <Card className="text-sm text-slate-500">Chưa có lịch hẹn.</Card>
        ) : (
          <ul className="space-y-2">
            {appts.map((a) => (
              <li key={a.id}>
                <Card className="flex items-center gap-3 !p-3.5">
                  <span className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-2xl bg-brand-50 text-brand-700 ring-1 ring-brand-200">
                    {a.kind === 'hop_gia_dinh' ? <Users size={18} /> : <CalendarClock size={18} />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-slate-900">
                      {APPOINTMENT_LABEL[a.kind]} · {dateShort(a.at)} lúc {time(a.at)}
                    </p>
                    <p className="text-sm text-slate-500">
                      {relativeDay(a.at, now)} · {a.place}
                    </p>
                    {a.note && <p className="text-xs text-slate-400">{a.note}</p>}
                  </div>
                  {a.ticket && <Pill tone="brand">STT {a.ticket}</Pill>}
                </Card>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </>
  );
}
