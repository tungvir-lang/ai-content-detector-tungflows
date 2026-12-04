import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { PatientBundle, Profile } from '../shared/domain';
import { API_BASE } from './config';
import type { AppApi } from './his/api';
import { createHttpApi } from './his/http';
import { createDemoApi } from './his/mock';

export type Tab = 'home' | 'journey' | 'results' | 'pay' | 'account';
export type Sub = 'meds' | 'checkin' | 'booking' | 'ops';
export interface Route {
  tab: Tab;
  sub?: Sub;
}

interface Ctx {
  api: AppApi;
  now: Date;
  profiles: Profile[];
  activeId: string;
  bundle?: PatientBundle;
  error?: string;
  route: Route;
  privacy: boolean;
  largeText: boolean;
  sheet?: 'notifications' | 'support';
  toast?: string;
  go: (r: Route) => void;
  back: () => void;
  setActive: (id: string) => void;
  refresh: () => Promise<void>;
  setPrivacy: (v: boolean) => void;
  setLargeText: (v: boolean) => void;
  openSheet: (s?: 'notifications' | 'support') => void;
  notify: (msg: string) => void;
}

const AppCtx = createContext<Ctx | null>(null);

function usePersistent(key: string, initial: boolean): [boolean, (v: boolean) => void] {
  const [v, setV] = useState<boolean>(() => {
    try {
      const s = localStorage.getItem(key);
      return s === null ? initial : s === '1';
    } catch {
      return initial;
    }
  });
  const set = useCallback(
    (x: boolean) => {
      setV(x);
      try {
        localStorage.setItem(key, x ? '1' : '0');
      } catch {
        /* chế độ ẩn danh: bỏ qua */
      }
    },
    [key],
  );
  return [v, set];
}

export function AppProvider({ children }: { children: ReactNode }) {
  const api = useMemo(() => (API_BASE ? createHttpApi(API_BASE) : createDemoApi()), []);
  const [now, setNow] = useState(() => new Date());
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [activeId, setActiveId] = useState('');
  const [bundle, setBundle] = useState<PatientBundle>();
  const [error, setError] = useState<string>();
  const [route, setRoute] = useState<Route>({ tab: 'home' });
  const [sheet, setSheet] = useState<'notifications' | 'support'>();
  const [toast, setToast] = useState<string>();
  const [privacy, setPrivacy] = usePersistent('taman.rieng-tu', false);
  const [largeText, setLargeText] = usePersistent('taman.chu-lon', false);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const activeRef = useRef(activeId);
  activeRef.current = activeId;

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('rieng-tu', privacy);
  }, [privacy]);
  useEffect(() => {
    document.documentElement.classList.toggle('chu-lon', largeText);
  }, [largeText]);

  useEffect(() => {
    api
      .profiles()
      .then((ps) => {
        setProfiles(ps);
        // Mặc định mở hồ sơ đang điều trị nội trú nếu có — đó là việc người nhà quan tâm nhất.
        setActiveId(ps.find((p) => p.relationship !== 'ban_than')?.patient.id ?? ps[0]?.patient.id ?? '');
      })
      .catch((e: Error) => setError(e.message));
  }, [api]);

  const refresh = useCallback(async () => {
    const id = activeRef.current;
    if (!id) return;
    try {
      const b = await api.bundle(id);
      if (activeRef.current === id) {
        setBundle(b);
        setError(undefined);
      }
    } catch (e) {
      setError((e as Error).message);
    }
  }, [api]);

  useEffect(() => {
    setBundle(undefined);
    void refresh();
  }, [activeId, refresh]);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(undefined), 2800);
  }, []);

  const go = useCallback((r: Route) => {
    setRoute(r);
    window.scrollTo({ top: 0 });
  }, []);
  const back = useCallback(() => go({ tab: route.tab }), [go, route.tab]);

  const value: Ctx = {
    api,
    now,
    profiles,
    activeId,
    bundle,
    error,
    route,
    privacy,
    largeText,
    sheet,
    toast,
    go,
    back,
    setActive: setActiveId,
    refresh,
    setPrivacy,
    setLargeText,
    openSheet: setSheet,
    notify,
  };
  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

export function useApp(): Ctx {
  const c = useContext(AppCtx);
  if (!c) throw new Error('useApp phải nằm trong AppProvider');
  return c;
}
