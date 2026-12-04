import { Bell, Eye, EyeOff, FlaskConical, House, LifeBuoy, Phone, Route as RouteIcon, ShieldCheck, UserRound, Wallet } from 'lucide-react';
import { useEffect } from 'react';
import { lockScreenText } from '../shared/notify';
import { APP_NAME, HOSPITAL_HOTLINE, HOSPITAL_NAME } from './config';
import { dayTime, initials, RELATIONSHIP_LABEL } from './format';
import { Account } from './screens/Account';
import { Booking } from './screens/Booking';
import { Checkin } from './screens/Checkin';
import { Home } from './screens/Home';
import { Journey } from './screens/Journey';
import { Meds } from './screens/Meds';
import { Ops } from './screens/Ops';
import { Payments } from './screens/Payments';
import { Results } from './screens/Results';
import { useApp, type Tab } from './store';
import { Card, cx, Empty, Sheet } from './ui';

const NAV: { tab: Tab; label: string; icon: typeof House }[] = [
  { tab: 'home', label: 'Trang chủ', icon: House },
  { tab: 'journey', label: 'Hành trình', icon: RouteIcon },
  { tab: 'results', label: 'Kết quả', icon: FlaskConical },
  { tab: 'pay', label: 'Thanh toán', icon: Wallet },
  { tab: 'account', label: 'Tài khoản', icon: UserRound },
];

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="18" fill="currentColor" opacity="0.16" />
      <path d="M32 47c-9.5-4.2-15-11.4-15-20 6.3 0 11.6 3.1 15 8.3 3.4-5.2 8.7-8.3 15-8.3 0 8.6-5.5 15.8-15 20z" fill="currentColor" />
      <circle cx="32" cy="20" r="5" fill="currentColor" opacity="0.7" />
    </svg>
  );
}

function Header() {
  const { profiles, activeId, setActive, privacy, setPrivacy, bundle, openSheet } = useApp();
  const unread = bundle?.notifications.filter((n) => !n.read).length ?? 0;
  return (
    <header className="pt-safe relative overflow-hidden rounded-b-[2rem] bg-gradient-to-br from-brand-700 via-brand-700 to-brand-900 px-4 pb-5 text-white">
      <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-brand-400/25 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-10 h-48 w-48 rounded-full bg-calm-500/25 blur-2xl" />
      <div className="relative flex items-center gap-3">
        <LogoMark className="h-11 w-11 text-brand-100" />
        <p className="min-w-0 flex-1 text-xl font-semibold leading-tight">{APP_NAME}</p>
        <button
          type="button"
          onClick={() => setPrivacy(!privacy)}
          aria-pressed={privacy}
          aria-label={privacy ? 'Tắt chế độ riêng tư' : 'Bật chế độ riêng tư: che chẩn đoán và số tiền'}
          className="rounded-full p-2.5 hover:bg-white/10"
        >
          {privacy ? <EyeOff size={21} /> : <Eye size={21} />}
        </button>
        <button type="button" onClick={() => openSheet('support')} aria-label="Hỗ trợ khẩn cấp" className="rounded-full p-2.5 hover:bg-white/10">
          <LifeBuoy size={21} />
        </button>
        <button type="button" onClick={() => openSheet('notifications')} aria-label={`Thông báo, ${unread} chưa đọc`} className="relative rounded-full p-2.5 hover:bg-white/10">
          <Bell size={21} />
          {unread > 0 && (
            <span className="absolute right-1 top-1 flex h-[1.1rem] min-w-[1.1rem] items-center justify-center rounded-full bg-amber-400 px-1 text-[0.65rem] font-bold text-brand-900">
              {unread}
            </span>
          )}
        </button>
      </div>

      <p className="relative mt-1 text-xs leading-snug text-brand-100/90">{HOSPITAL_NAME}</p>

      {profiles.length > 1 && (
        <div className="relative mt-3 flex gap-2 overflow-x-auto pb-0.5" role="tablist" aria-label="Chọn hồ sơ đang xem">
          {profiles.map((p) => {
            const active = p.patient.id === activeId;
            return (
              <button
                key={p.patient.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActive(p.patient.id)}
                className={cx(
                  'flex shrink-0 items-center gap-2 rounded-full py-1.5 pl-1.5 pr-3.5 text-sm transition',
                  active ? 'bg-white text-brand-800 shadow' : 'bg-white/12 text-white ring-1 ring-white/20 hover:bg-white/20',
                )}
              >
                <span className={cx('flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold', active ? 'bg-brand-100 text-brand-700' : 'bg-white/20')}>
                  {initials(p.patient.fullName)}
                </span>
                <span className="font-medium">{p.relationship === 'ban_than' ? 'Tôi' : `${RELATIONSHIP_LABEL[p.relationship]} · ${p.patient.fullName.split(' ').slice(-1)[0]}`}</span>
              </button>
            );
          })}
        </div>
      )}
    </header>
  );
}

function BottomNav() {
  const { route, go } = useApp();
  return (
    <nav aria-label="Điều hướng chính" className="pb-safe fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-[440px] border-t border-slate-200/70 bg-white/95 backdrop-blur">
      <ul className="grid grid-cols-5">
        {NAV.map(({ tab, label, icon: Icon }) => {
          const active = route.tab === tab && !route.sub;
          return (
            <li key={tab}>
              <button
                type="button"
                onClick={() => go({ tab })}
                aria-current={active ? 'page' : undefined}
                className={cx('flex w-full flex-col items-center gap-1 px-1 pb-1 pt-2 text-center', active ? 'text-brand-700' : 'text-slate-500')}
              >
                <span className={cx('flex h-8 w-14 items-center justify-center rounded-full transition', active && 'bg-brand-100')}>
                  <Icon size={21} strokeWidth={active ? 2.4 : 2} />
                </span>
                <span className={cx('text-[0.7rem] leading-tight', active && 'font-semibold')}>{label}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function NotificationsSheet() {
  const { sheet, openSheet, bundle, now, api, activeId, refresh } = useApp();
  const open = sheet === 'notifications';
  useEffect(() => {
    if (open && bundle?.notifications.some((n) => !n.read)) {
      const t = setTimeout(() => void api.markRead(activeId).then(refresh), 1500);
      return () => clearTimeout(t);
    }
  }, [open, bundle, api, activeId, refresh]);
  return (
    <Sheet open={open} onClose={() => openSheet()} title="Thông báo">
      <div className="mb-3 flex gap-3 rounded-2xl bg-calm-50 p-3 text-sm text-calm-700 ring-1 ring-calm-200">
        <ShieldCheck size={20} className="mt-0.5 shrink-0" />
        <p>
          Thông báo kín đáo: trên màn hình khóa chỉ hiện câu chung như “{lockScreenText('ket_qua')}”, không bao giờ ghi chẩn đoán, tên thuốc hay số tiền.
        </p>
      </div>
      {!bundle?.notifications.length ? (
        <Empty icon={<Bell />} title="Chưa có thông báo" />
      ) : (
        <ul className="space-y-2">
          {bundle.notifications.map((n) => (
            <li key={n.id}>
              <Card className={cx('!p-3.5', !n.read && 'ring-2 !ring-brand-200')}>
                <div className="flex items-start justify-between gap-3">
                  <p className="font-medium text-slate-900">{n.title}</p>
                  {!n.read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-500" aria-label="Chưa đọc" />}
                </div>
                <p className="mt-0.5 text-sm text-slate-600">{n.body}</p>
                <p className="mt-1.5 text-xs text-slate-400">{dayTime(n.at, now)}</p>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </Sheet>
  );
}

export function SupportSheet() {
  const { sheet, openSheet } = useApp();
  return (
    <Sheet open={sheet === 'support'} onClose={() => openSheet()} title="Cần hỗ trợ ngay">
      <p className="mb-4 text-sm text-slate-600">
        Nếu bạn hoặc người thân đang gặp nguy hiểm, có ý định tự làm hại bản thân hoặc người khác, hãy liên hệ ngay. Bạn không phải một mình vượt qua lúc này.
      </p>
      <div className="space-y-2">
        <a href="tel:115" className="flex items-center gap-3 rounded-2xl bg-rose-600 p-4 text-white shadow-sm active:scale-[0.99]">
          <Phone size={22} />
          <span className="flex-1">
            <span className="block text-lg font-semibold">Gọi 115</span>
            <span className="text-sm text-rose-100">Cấp cứu y tế, 24/7</span>
          </span>
        </a>
        {HOSPITAL_HOTLINE ? (
          <a href={`tel:${HOSPITAL_HOTLINE.replace(/\s/g, '')}`} className="flex items-center gap-3 rounded-2xl bg-brand-700 p-4 text-white shadow-sm active:scale-[0.99]">
            <Phone size={22} />
            <span className="flex-1">
              <span className="block text-lg font-semibold">{HOSPITAL_HOTLINE}</span>
              <span className="text-sm text-brand-100">Đường dây nóng {HOSPITAL_NAME}</span>
            </span>
          </a>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 p-4 text-sm text-slate-500">
            Đường dây nóng của bệnh viện sẽ hiện ở đây khi triển khai (biến cấu hình VITE_HOSPITAL_HOTLINE).
          </div>
        )}
      </div>
      <Card className="mt-4">
        <p className="mb-2 font-medium text-slate-900">Trong lúc chờ hỗ trợ</p>
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-slate-600">
          <li>Ở bên cạnh người đó, nói chuyện bình tĩnh, không phán xét.</li>
          <li>Cất xa thuốc, dây, vật sắc nhọn và những vật có thể gây nguy hiểm.</li>
          <li>Không để người đó ở một mình. Gọi thêm người thân đến hỗ trợ.</li>
          <li>Đưa đến cơ sở y tế gần nhất nếu tình trạng không ổn định.</li>
        </ul>
      </Card>
    </Sheet>
  );
}

export function App() {
  const { route, toast, error, profiles } = useApp();
  let screen;
  if (route.sub === 'meds') screen = <Meds />;
  else if (route.sub === 'checkin') screen = <Checkin />;
  else if (route.sub === 'booking') screen = <Booking />;
  else if (route.sub === 'ops') screen = <Ops />;
  else if (route.tab === 'journey') screen = <Journey />;
  else if (route.tab === 'results') screen = <Results />;
  else if (route.tab === 'pay') screen = <Payments />;
  else if (route.tab === 'account') screen = <Account />;
  else screen = <Home />;

  return (
    <div className="relative mx-auto min-h-dvh w-full max-w-[440px] bg-sand-50 shadow-[0_0_60px_-20px_rgba(16,40,36,0.35)]">
      <Header />
      <main className="space-y-5 px-4 pb-32 pt-4">
        {error && !profiles.length ? (
          <Card className="text-sm text-rose-700">Không kết nối được cổng tích hợp: {error}</Card>
        ) : (
          screen
        )}
        <p className="px-2 text-center text-[0.7rem] leading-relaxed text-slate-400">
          Bản mẫu nghiên cứu. Mọi người bệnh, bác sĩ và số liệu trong app là giả lập, không phải chỉ định điều trị.
        </p>
      </main>
      {toast && (
        <div role="status" className="animate-rise fixed inset-x-0 bottom-24 z-50 mx-auto w-fit max-w-[90%] rounded-2xl bg-slate-900 px-4 py-2.5 text-sm text-white shadow-xl">
          {toast}
        </div>
      )}
      <BottomNav />
      <NotificationsSheet />
      <SupportSheet />
    </div>
  );
}
