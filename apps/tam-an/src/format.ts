import type { AppointmentKind, Relationship } from '../shared/domain';
import { daysBetween } from '../shared/time';

const TZ = 'Asia/Ho_Chi_Minh';

export function money(n: number): string {
  return `${Math.round(n).toLocaleString('vi-VN')} đ`;
}

export function compactMoney(n: number): string {
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} tỷ`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} triệu`;
  return money(n);
}

export function time(iso: string): string {
  return new Intl.DateTimeFormat('vi-VN', { timeZone: TZ, hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
}

export function dateShort(iso: string): string {
  return new Intl.DateTimeFormat('vi-VN', { timeZone: TZ, day: '2-digit', month: '2-digit' }).format(new Date(iso));
}

export function dateLong(iso: string): string {
  const s = new Intl.DateTimeFormat('vi-VN', {
    timeZone: TZ,
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(iso));
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** "Hôm nay", "Hôm qua", "3 ngày trước", "Ngày mai", "Còn 6 ngày". */
export function relativeDay(iso: string, now: Date): string {
  const d = daysBetween(now, iso);
  if (d === 0) return 'Hôm nay';
  if (d === -1) return 'Hôm qua';
  if (d === 1) return 'Ngày mai';
  if (d < 0) return `${-d} ngày trước`;
  return `Còn ${d} ngày`;
}

export function dayTime(iso: string, now: Date): string {
  const d = daysBetween(now, iso);
  const day = d === 0 ? 'Hôm nay' : d === -1 ? 'Hôm qua' : d === 1 ? 'Ngày mai' : dateShort(iso);
  return `${day}, ${time(iso)}`;
}

export function age(birthDate: string, now: Date): number {
  const b = new Date(birthDate);
  let a = now.getFullYear() - b.getFullYear();
  if (now.getMonth() < b.getMonth() || (now.getMonth() === b.getMonth() && now.getDate() < b.getDate())) a--;
  return a;
}

export const RELATIONSHIP_LABEL: Record<Relationship, string> = {
  ban_than: 'Tôi',
  cha: 'Bố',
  me: 'Mẹ',
  con: 'Con',
  vo_chong: 'Vợ/chồng',
  anh_chi_em: 'Anh chị em',
  giam_ho: 'Người được giám hộ',
};

export const APPOINTMENT_LABEL: Record<AppointmentKind, string> = {
  tai_kham: 'Tái khám',
  kham_moi: 'Khám mới',
  tu_van_tu_xa: 'Tư vấn từ xa',
  cap_thuoc: 'Nhận thuốc định kỳ',
  hop_gia_dinh: 'Họp gia đình',
};

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return (parts.length > 1 ? parts[parts.length - 2][0] + parts[parts.length - 1][0] : parts[0].slice(0, 2)).toUpperCase();
}
