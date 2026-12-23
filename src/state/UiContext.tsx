import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { DateStr, EventOccurrence, ViewMode } from '../types';
import type { ToastItem } from '../components/Toast';
import type { ConfirmChoice } from '../components/ConfirmDialog';
import { usePlanner } from './PlannerContext';
import { addMonthsStr, todayStr } from '../utils/date';
import { addYears, format } from 'date-fns';
import { toDate } from '../utils/date';

export type EventFormState = { mode: 'new'; date: DateStr } | { mode: 'edit'; occurrence: EventOccurrence } | null;

interface ConfirmRequest {
  title: string;
  message: string;
  choices: ConfirmChoice<string>[];
  resolve: (v: string | null) => void;
}

interface UiContextValue {
  view: ViewMode;
  cursor: DateStr;
  setView: (v: ViewMode) => void;
  setCursor: (d: DateStr) => void;
  goPrev: () => void;
  goNext: () => void;
  goToday: () => void;
  /** 특정 날짜의 월간 보기로 이동 */
  goToMonth: (d: DateStr) => void;

  eventForm: EventFormState;
  openNewEvent: (date?: DateStr) => void;
  openEditEvent: (o: EventOccurrence) => void;
  closeEventForm: () => void;

  dayPopover: DateStr | null;
  openDay: (d: DateStr) => void;
  closeDay: () => void;

  dialog: 'search' | 'settings' | 'done' | null;
  openDialog: (d: 'search' | 'settings' | 'done') => void;
  closeDialog: () => void;

  focusProjectId: string | null;
  openProject: (id: string) => void;

  toasts: ToastItem[];
  toast: (message: string, opts?: { actionLabel?: string; onAction?: () => void; duration?: number }) => void;
  dismissToast: (id: number) => void;

  confirmRequest: ConfirmRequest | null;
  confirm: <T extends string>(title: string, message: string, choices: ConfirmChoice<T>[]) => Promise<T | null>;
  resolveConfirm: (v: string | null) => void;
}

const UiContext = createContext<UiContextValue | null>(null);

export function UiProvider({ children }: { children: ReactNode }) {
  const { data, dispatch } = usePlanner();
  const view = data.settings.lastView;
  const cursor = data.settings.lastDate;

  const setView = useCallback((v: ViewMode) => dispatch({ type: 'SET_SETTINGS', patch: { lastView: v } }), [dispatch]);
  const setCursor = useCallback((d: DateStr) => dispatch({ type: 'SET_SETTINGS', patch: { lastDate: d } }), [dispatch]);

  const step = useCallback(
    (dir: 1 | -1) => {
      const next = view === 'year' ? format(addYears(toDate(cursor), dir), 'yyyy-MM-dd') : addMonthsStr(cursor, dir);
      setCursor(next);
    },
    [view, cursor, setCursor],
  );

  const [eventForm, setEventForm] = useState<EventFormState>(null);
  const [dayPopover, setDayPopover] = useState<DateStr | null>(null);
  const [dialog, setDialog] = useState<'search' | 'settings' | 'done' | null>(null);
  const [focusProjectId, setFocusProjectId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmRequest, setConfirmRequest] = useState<ConfirmRequest | null>(null);
  const toastId = useRef(0);

  const toast = useCallback<UiContextValue['toast']>((message, opts = {}) => {
    toastId.current += 1;
    const item: ToastItem = { id: toastId.current, message, duration: opts.duration ?? 5000, ...opts };
    setToasts((t) => [...t.slice(-2), item]);
  }, []);
  const dismissToast = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  const confirm = useCallback(
    <T extends string>(title: string, message: string, choices: ConfirmChoice<T>[]) =>
      new Promise<T | null>((resolve) => {
        setConfirmRequest({ title, message, choices, resolve: resolve as (v: string | null) => void });
      }),
    [],
  );
  const resolveConfirm = useCallback(
    (v: string | null) => {
      confirmRequest?.resolve(v);
      setConfirmRequest(null);
    },
    [confirmRequest],
  );

  const value = useMemo<UiContextValue>(
    () => ({
      view,
      cursor,
      setView,
      setCursor,
      goPrev: () => step(-1),
      goNext: () => step(1),
      goToday: () => setCursor(todayStr()),
      goToMonth: (d) => dispatch({ type: 'SET_SETTINGS', patch: { lastView: 'month', lastDate: d } }),
      eventForm,
      openNewEvent: (date) => setEventForm({ mode: 'new', date: date ?? (view === 'month' && cursor.slice(0, 7) !== todayStr().slice(0, 7) ? cursor : todayStr()) }),
      openEditEvent: (occurrence) => setEventForm({ mode: 'edit', occurrence }),
      closeEventForm: () => setEventForm(null),
      dayPopover,
      openDay: setDayPopover,
      closeDay: () => setDayPopover(null),
      dialog,
      openDialog: setDialog,
      closeDialog: () => setDialog(null),
      focusProjectId,
      openProject: (id) => {
        setFocusProjectId(id);
        dispatch({ type: 'SET_SETTINGS', patch: { lastView: 'projects' } });
      },
      toasts,
      toast,
      dismissToast,
      confirmRequest,
      confirm,
      resolveConfirm,
    }),
    [view, cursor, setView, setCursor, step, dispatch, eventForm, dayPopover, dialog, focusProjectId, toasts, toast, dismissToast, confirmRequest, confirm, resolveConfirm],
  );
  return <UiContext.Provider value={value}>{children}</UiContext.Provider>;
}

export function useUi(): UiContextValue {
  const ctx = useContext(UiContext);
  if (!ctx) throw new Error('useUi는 UiProvider 안에서만 쓸 수 있습니다.');
  return ctx;
}
