// Giờ Việt Nam (UTC+7, không có giờ mùa hè) — tính bằng mili giây cho chính xác.

export const DAY_MS = 86_400_000;
const TZ = 'Asia/Ho_Chi_Minh';

/** yyyy-mm-dd theo giờ Việt Nam. */
export function vnYmd(d: Date | string | number): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(d));
}

/** HH:mm theo giờ Việt Nam. */
export function vnHm(d: Date | string | number): string {
  return new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false }).format(
    new Date(d),
  );
}

export function vnMidnight(now: Date | string | number): number {
  return Date.parse(`${vnYmd(now)}T00:00:00+07:00`);
}

/** Thời điểm ISO: lệch `offsetDays` ngày so với hôm nay, lúc `hhmm` giờ Việt Nam. */
export function vnAt(now: Date, offsetDays: number, hhmm = '08:00'): string {
  const [h, m] = hhmm.split(':').map(Number);
  return new Date(vnMidnight(now) + offsetDays * DAY_MS + (h * 60 + m) * 60_000).toISOString();
}

/** Số ngày lịch (giờ Việt Nam) từ `from` đến `to`. */
export function daysBetween(from: Date | string | number, to: Date | string | number): number {
  return Math.round((vnMidnight(to) - vnMidnight(from)) / DAY_MS);
}
