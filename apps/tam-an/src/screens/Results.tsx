import { Activity, Brain, ChevronRight, Download, FileSignature, FlaskConical, Loader2, Lock, ScanLine, Stethoscope } from 'lucide-react';
import { useState } from 'react';
import type { DiagnosticReport, ResultKind } from '../../shared/domain';
import { abnormalCount, KIND_LABEL, visibility, VISIBILITY_LABEL } from '../../shared/results';
import { vnYmd } from '../../shared/time';
import { dateLong, dayTime } from '../format';
import { useApp } from '../store';
import { Button, Card, cx, Empty, IconBadge, Pill, Sensitive, Sheet, Skeleton } from '../ui';

const KIND_ICON: Record<ResultKind, typeof FlaskConical> = {
  xet_nghiem: FlaskConical,
  cdha: ScanLine,
  tham_do_chuc_nang: Activity,
  trac_nghiem_tam_ly: Brain,
};

type Filter = 'tat_ca' | ResultKind;
const FILTERS: { key: Filter; label: string }[] = [
  { key: 'tat_ca', label: 'Tất cả' },
  { key: 'xet_nghiem', label: 'Xét nghiệm' },
  { key: 'tham_do_chuc_nang', label: 'Thăm dò' },
  { key: 'trac_nghiem_tam_ly', label: 'Trắc nghiệm' },
];

function Detail({ report, onClose }: { report?: DiagnosticReport; onClose: () => void }) {
  const { api, refresh, notify, now } = useApp();
  const [busy, setBusy] = useState(false);
  if (!report) return null;
  const vis = visibility(report);

  async function release() {
    if (!report) return;
    setBusy(true);
    await api.releaseReport(report.id, 'Bác sĩ đã trao đổi kết quả với người bệnh và gia đình.');
    await refresh();
    setBusy(false);
    notify('Bác sĩ đã cho phép xem kết quả');
  }

  return (
    <Sheet open onClose={onClose} title={report.title}>
      <div className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <Pill tone={vis === 'xem_duoc' ? 'green' : vis === 'cho_bac_si' ? 'calm' : 'slate'}>{VISIBILITY_LABEL[vis]}</Pill>
          <Pill>{KIND_LABEL[report.kind]}</Pill>
        </div>
        <Card className="!p-3.5 text-sm">
          <p className="text-slate-500">
            Chỉ định: <span className="text-slate-800">{dayTime(report.orderedAt, now)}</span>
          </p>
          {report.resultAt && (
            <p className="text-slate-500">
              Có kết quả: <span className="text-slate-800">{dayTime(report.resultAt, now)}</span>
            </p>
          )}
          <p className="text-slate-500">
            Nơi thực hiện: <span className="text-slate-800">{report.performer}</span>
          </p>
        </Card>

        {vis === 'cho_ket_qua' && (
          <Card className="flex items-center gap-3 text-sm text-slate-600">
            <Loader2 className="animate-spin text-brand-600" size={20} />
            Mẫu đang được xử lý. App sẽ báo ngay khi có kết quả đã ký số.
          </Card>
        )}

        {vis === 'cho_bac_si' && (
          <>
            <Card className="text-center">
              <div className="mx-auto mb-2 flex h-14 w-14 items-center justify-center rounded-full bg-calm-50 text-calm-600">
                <Lock size={24} />
              </div>
              <p className="font-medium text-slate-900">Bác sĩ sẽ trao đổi kết quả này trực tiếp với bạn</p>
              <p className="mt-1 text-sm text-slate-500">
                Kết quả trắc nghiệm tâm lý cần được bác sĩ giải thích cùng với quá trình điều trị. Một con số thang điểm đọc riêng lẻ dễ gây lo lắng hoặc hiểu sai.
              </p>
            </Card>
            <Button variant="soft" className="w-full" onClick={() => void release()} disabled={busy}>
              {busy ? <Loader2 size={18} className="animate-spin" /> : <Stethoscope size={18} />}
              Mô phỏng: bác sĩ cho phép xem
            </Button>
          </>
        )}

        {vis === 'xem_duoc' && (
          <>
            {report.releaseNote && <div className="rounded-2xl bg-calm-50 p-3 text-sm text-calm-700 ring-1 ring-calm-200">{report.releaseNote}</div>}
            {report.observations.length > 0 && (
              <Card className="!p-0">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-slate-500">
                      <th className="px-4 pb-1 pt-3 font-medium">Chỉ số</th>
                      <th className="px-2 pb-1 pt-3 text-right font-medium">Kết quả</th>
                      <th className="px-4 pb-1 pt-3 text-right font-medium">Tham chiếu</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.observations.map((o) => (
                      <tr key={o.code} className="border-t border-slate-100">
                        <td className="px-4 py-2.5 text-slate-700">{o.name}</td>
                        <td className={cx('px-2 py-2.5 text-right tabular-nums', o.flag ? 'font-semibold text-amber-700' : 'text-slate-900')}>
                          <Sensitive>
                            {o.value} {o.unit && <span className="text-xs font-normal text-slate-400">{o.unit}</span>}
                            {o.flag === 'cao' && <span aria-label="cao hơn tham chiếu"> ↑</span>}
                            {o.flag === 'thap' && <span aria-label="thấp hơn tham chiếu"> ↓</span>}
                          </Sensitive>
                        </td>
                        <td className="px-4 py-2.5 text-right text-xs text-slate-500">{o.refRange ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>
            )}
            {report.conclusion && (
              <Card>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Kết luận</p>
                <p className="mt-1 text-slate-800">
                  <Sensitive>{report.conclusion}</Sensitive>
                </p>
              </Card>
            )}
            {report.signedBy && (
              <p className="flex items-center gap-2 px-1 text-sm text-slate-500">
                <FileSignature size={16} className="text-brand-600" /> Đã ký số bởi {report.signedBy}
              </p>
            )}
            <Button variant="soft" className="w-full" onClick={() => notify('Bản thật: tải PDF có chữ ký số từ EMR')}>
              <Download size={18} /> Tải bản PDF có chữ ký số
            </Button>
          </>
        )}
      </div>
    </Sheet>
  );
}

export function Results() {
  const { bundle, now } = useApp();
  const [filter, setFilter] = useState<Filter>('tat_ca');
  const [openId, setOpenId] = useState<string>();
  if (!bundle) return <Skeleton className="h-96" />;

  const items = bundle.reports
    .filter((r) => filter === 'tat_ca' || r.kind === filter || (filter === 'tham_do_chuc_nang' && r.kind === 'cdha'))
    .sort((a, b) => (b.resultAt ?? b.orderedAt).localeCompare(a.resultAt ?? a.orderedAt));
  const groups = new Map<string, DiagnosticReport[]>();
  for (const r of items) {
    const k = vnYmd(r.resultAt ?? r.orderedAt);
    groups.set(k, [...(groups.get(k) ?? []), r]);
  }
  const open = bundle.reports.find((r) => r.id === openId);

  return (
    <>
      <div className="animate-rise px-1">
        <h1 className="text-[1.35rem] font-semibold text-slate-900">Kết quả khám</h1>
        <p className="text-sm text-slate-500">Trả thẳng từ HIS, máy xét nghiệm và bệnh án điện tử khi đã ký số</p>
      </div>

      <div className="flex gap-2 overflow-x-auto" role="tablist">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            role="tab"
            aria-selected={filter === f.key}
            onClick={() => setFilter(f.key)}
            className={cx('shrink-0 rounded-full px-3.5 py-1.5 text-sm ring-1', filter === f.key ? 'bg-brand-700 text-white ring-brand-700' : 'bg-white text-slate-600 ring-slate-200')}
          >
            {f.label}
          </button>
        ))}
      </div>

      {items.length === 0 ? (
        <Empty icon={<FlaskConical />} title="Chưa có kết quả" text="Kết quả sẽ hiện ở đây ngay khi bệnh viện trả về." />
      ) : (
        [...groups.entries()].map(([day, rs]) => (
          <section key={day} className="animate-rise">
            <h2 className="mb-2 px-1 text-sm font-medium text-slate-500">{dateLong(`${day}T12:00:00+07:00`)}</h2>
            <ul className="space-y-2">
              {rs.map((r) => {
                const vis = visibility(r);
                const Icon = KIND_ICON[r.kind];
                const ab = abnormalCount(r);
                return (
                  <li key={r.id}>
                    <Card className="flex items-center gap-3 !p-3.5" onClick={() => setOpenId(r.id)}>
                      <IconBadge tone={r.kind === 'trac_nghiem_tam_ly' ? 'calm' : 'brand'}>{vis === 'cho_bac_si' ? <Lock size={18} /> : <Icon size={19} />}</IconBadge>
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-slate-900">{r.title}</p>
                        <p className="text-sm text-slate-500">
                          {r.performer} · {dayTime(r.resultAt ?? r.orderedAt, now)}
                        </p>
                        <div className="mt-1 flex flex-wrap gap-1.5">
                          <Pill tone={vis === 'xem_duoc' ? 'green' : vis === 'cho_bac_si' ? 'calm' : 'slate'}>{VISIBILITY_LABEL[vis]}</Pill>
                          {vis === 'xem_duoc' && ab > 0 && r.kind !== 'trac_nghiem_tam_ly' && <Pill tone="amber">{ab} chỉ số cần lưu ý</Pill>}
                        </div>
                      </div>
                      <ChevronRight size={18} className="text-slate-300" />
                    </Card>
                  </li>
                );
              })}
            </ul>
          </section>
        ))
      )}
      <Detail report={open} onClose={() => setOpenId(undefined)} />
    </>
  );
}
