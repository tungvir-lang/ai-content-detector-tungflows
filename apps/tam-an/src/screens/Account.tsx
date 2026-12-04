import { BadgeCheck, ChevronRight, Download, Fingerprint, Gauge, Info, Lock, Trash2, Type, UserPlus } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import type { Scope } from '../../shared/domain';
import { lockScreenText } from '../../shared/notify';
import { APP_NAME } from '../config';
import { age, dateShort, initials, RELATIONSHIP_LABEL } from '../format';
import { useApp } from '../store';
import { Button, Card, cx, IconBadge, Pill, Section, Sheet } from '../ui';

const SCOPE_LABEL: Record<Scope, string> = {
  xem_ket_qua: 'Xem kết quả',
  thanh_toan: 'Thanh toán',
  nhan_thong_bao: 'Nhận thông báo',
  dat_lich: 'Đặt lịch',
  xem_hanh_trinh: 'Xem hành trình',
};

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cx('relative h-7 w-12 shrink-0 rounded-full transition', checked ? 'bg-brand-600' : 'bg-slate-300')}
    >
      <span className={cx('absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all', checked ? 'left-[1.375rem]' : 'left-0.5')} />
    </button>
  );
}

function SettingRow({ icon, title, text, control }: { icon: ReactNode; title: string; text: string; control: ReactNode }) {
  return (
    <div className="flex items-center gap-3 py-2.5">
      <IconBadge size="sm">{icon}</IconBadge>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-slate-900">{title}</p>
        <p className="text-xs text-slate-500">{text}</p>
      </div>
      {control}
    </div>
  );
}

export function Account() {
  const { profiles, now, privacy, setPrivacy, largeText, setLargeText, go, notify, bundle, api } = useApp();
  const [biometric, setBiometric] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const me = profiles.find((p) => p.relationship === 'ban_than');

  function exportData() {
    if (!bundle) return;
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `tam-an-${bundle.profile.patient.id}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    notify('Đã tải dữ liệu của hồ sơ đang xem');
  }

  return (
    <>
      {me && (
        <Card className="animate-rise flex items-center gap-4">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-100 text-lg font-semibold text-brand-700">{initials(me.patient.fullName)}</span>
          <div className="min-w-0 flex-1">
            <p className="text-lg font-semibold text-slate-900">{me.patient.fullName}</p>
            <p className="text-sm text-slate-500">
              {age(me.patient.birthDate, now)} tuổi · CCCD {me.patient.idMasked}
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              <Pill tone="green">
                <BadgeCheck size={13} /> Đã xác thực VNeID
              </Pill>
              {me.patient.bhyt && <Pill tone="brand">BHYT đến {dateShort(me.patient.bhyt.validTo)}/{me.patient.bhyt.validTo.slice(0, 4)}</Pill>}
            </div>
          </div>
        </Card>
      )}

      <Section title="Hồ sơ gia đình" action={<span className="text-xs text-slate-400">{profiles.length} hồ sơ</span>}>
        <div className="space-y-2">
          {profiles.map((p) => (
            <Card key={p.patient.id} className="!p-3.5">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-calm-50 text-sm font-semibold text-calm-700">{initials(p.patient.fullName)}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-slate-900">
                    {p.patient.fullName} <span className="font-normal text-slate-500">· {RELATIONSHIP_LABEL[p.relationship]}</span>
                  </p>
                  <p className="text-xs text-slate-500">
                    Mã người bệnh {p.patient.id} ·{' '}
                    {p.consent.method === 'otp'
                      ? `ủy quyền bằng OTP ngày ${dateShort(p.consent.at)}`
                      : p.consent.method === 'giay_giam_ho'
                        ? 'theo giấy tờ giám hộ'
                        : 'chủ tài khoản'}
                  </p>
                </div>
              </div>
              {p.relationship !== 'ban_than' && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {p.scopes.map((s) => (
                    <Pill key={s} tone="calm">
                      {SCOPE_LABEL[s]}
                    </Pill>
                  ))}
                </div>
              )}
            </Card>
          ))}
          <Button
            variant="soft"
            className="w-full"
            onClick={() => notify('Quét QR trên CCCD hoặc phiếu khám, chọn quan hệ, nhập OTP gửi tới số của người thân')}
          >
            <UserPlus size={18} /> Thêm người thân
          </Button>
          <p className="px-1 text-xs text-slate-500">
            Với người bệnh không đủ năng lực tự quyết định, người giám hộ hợp pháp xuất trình giấy tờ tại quầy để được cấp quyền. Người bệnh có thể thu hồi quyền bất cứ lúc nào.
          </p>
        </div>
      </Section>

      <Section title="Quyền riêng tư và bảo mật">
        <Card className="divide-y divide-slate-100 !py-1.5">
          <SettingRow icon={<Lock size={16} />} title="Che thông tin nhạy cảm" text="Làm mờ chẩn đoán, số tiền, chỉ số khi đưa máy cho người khác" control={<Toggle checked={privacy} onChange={setPrivacy} label="Che thông tin nhạy cảm" />} />
          <SettingRow icon={<Fingerprint size={16} />} title="Mở app bằng vân tay hoặc khuôn mặt" text="Bắt buộc xác thực lại sau 5 phút không dùng" control={<Toggle checked={biometric} onChange={setBiometric} label="Mở app bằng sinh trắc học" />} />
          <SettingRow icon={<Info size={16} />} title="Thông báo kín đáo" text={`Luôn bật. Màn hình khóa chỉ hiện: “${lockScreenText('thanh_toan')}”`} control={<Pill tone="green">Bật</Pill>} />
        </Card>
      </Section>

      <Section title="Hiển thị">
        <Card className="!py-1.5">
          <SettingRow icon={<Type size={16} />} title="Chữ lớn" text="Dễ đọc hơn cho người cao tuổi, giao diện tự xuống dòng, không cắt chữ" control={<Toggle checked={largeText} onChange={setLargeText} label="Chữ lớn" />} />
        </Card>
      </Section>

      <Section title="Dữ liệu của tôi">
        <Card className="divide-y divide-slate-100 !py-1.5">
          <button type="button" onClick={exportData} className="flex w-full items-center gap-3 py-2.5 text-left">
            <IconBadge size="sm">
              <Download size={16} />
            </IconBadge>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium text-slate-900">Tải dữ liệu của hồ sơ đang xem</span>
              <span className="block text-xs text-slate-500">Tệp JSON theo cấu trúc FHIR, để mang sang cơ sở khác</span>
            </span>
            <ChevronRight size={18} className="text-slate-300" />
          </button>
          <button type="button" onClick={() => setDeleting(true)} className="flex w-full items-center gap-3 py-2.5 text-left">
            <IconBadge size="sm" tone="rose">
              <Trash2 size={16} />
            </IconBadge>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium text-slate-900">Yêu cầu xóa tài khoản</span>
              <span className="block text-xs text-slate-500">Gửi ngay trong app, không phải gọi tổng đài</span>
            </span>
            <ChevronRight size={18} className="text-slate-300" />
          </button>
        </Card>
      </Section>

      <Section title="Dành cho bệnh viện">
        <Card onClick={() => go({ tab: 'account', sub: 'ops' })} className="flex items-center gap-3">
          <IconBadge tone="calm">
            <Gauge size={19} />
          </IconBadge>
          <span className="min-w-0 flex-1">
            <span className="block font-medium text-slate-900">Bảng điều hành</span>
            <span className="block text-sm text-slate-500">Luồng dữ liệu HIS, đối soát, kết quả chờ trả, nguy cơ bỏ tái khám</span>
          </span>
          <ChevronRight size={18} className="text-slate-300" />
        </Card>
      </Section>

      <p className="text-center text-xs text-slate-400">
        {APP_NAME} 0.1 · {api.mode === 'demo' ? 'Chế độ demo, dữ liệu giả lập trong máy' : 'Kết nối cổng tích hợp'}
      </p>

      <Sheet open={deleting} onClose={() => setDeleting(false)} title="Yêu cầu xóa tài khoản">
        <div className="space-y-3 text-sm text-slate-600">
          <p>Tài khoản app sẽ bị xóa khi:</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>Không còn lịch khám, dịch vụ đang chờ hoặc khoản chưa thanh toán.</li>
            <li>Không có khiếu nại, tranh chấp đang xử lý.</li>
          </ul>
          <p>
            Hồ sơ bệnh án vẫn được bệnh viện lưu trữ theo thời hạn luật định. Chỉ tài khoản app, quyền ủy quyền cho người thân và dữ liệu cá nhân ngoài bệnh án bị xóa.
          </p>
          <p>Bệnh viện xác nhận bằng OTP và phản hồi trong 72 giờ làm việc.</p>
          <Button
            className="w-full !bg-rose-600 hover:!bg-rose-700"
            onClick={() => {
              setDeleting(false);
              notify('Đã gửi yêu cầu. Mã OTP xác nhận sẽ gửi tới số điện thoại của bạn.');
            }}
          >
            Gửi yêu cầu xóa
          </Button>
        </div>
      </Sheet>
    </>
  );
}
