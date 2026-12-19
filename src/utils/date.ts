import {
  addDays,
  addMonths,
  differenceInCalendarDays,
  format,
  getDaysInMonth,
  isValid,
  parse,
  parseISO,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import { ko } from 'date-fns/locale/ko';
import type { DateStr, MonthKey } from '../types';

/*
 * 날짜는 모두 'YYYY-MM-DD' 문자열로 다룬다.
 * new Date('2027-01-05')는 UTC 자정으로 해석되어 한국 시간에선 괜찮지만
 * 서쪽 시간대(미국 등)에서는 전날로 밀린다. parseISO는 날짜만 있는 문자열을
 * 로컬 자정으로 해석하므로 어느 시간대에서도 같은 날짜가 나온다.
 */
export const toDate = (s: DateStr): Date => parseISO(s);
export const toDateStr = (d: Date): DateStr => format(d, 'yyyy-MM-dd');
export const toMonthKey = (d: Date | DateStr): MonthKey =>
  typeof d === 'string' ? d.slice(0, 7) : format(d, 'yyyy-MM');
export const todayStr = (): DateStr => toDateStr(new Date());

export const WEEKDAY_KO = ['일', '월', '화', '수', '목', '금', '토'] as const;

export function isValidDateStr(s: unknown): s is DateStr {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = parse(s, 'yyyy-MM-dd', new Date());
  return isValid(d) && toDateStr(d) === s;
}

export function isValidTimeStr(s: unknown): s is string {
  return typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
}

export function makeDateStr(year: number, month: number, day: number): DateStr {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export const dayOfWeek = (s: DateStr): number => toDate(s).getDay();
export const addDaysStr = (s: DateStr, n: number): DateStr => toDateStr(addDays(toDate(s), n));
export const diffDays = (a: DateStr, b: DateStr): number =>
  differenceInCalendarDays(toDate(a), toDate(b));

/** 월 이동. 1월 31일 → 2월처럼 없는 날짜는 addMonths가 말일로 맞춰 준다. */
export const addMonthsStr = (s: DateStr, n: number): DateStr => toDateStr(addMonths(toDate(s), n));

export function daysInMonth(year: number, month: number): number {
  return getDaysInMonth(new Date(year, month - 1, 1));
}

// 월간 보기는 항상 6주(42칸)로 고정해 달마다 높이가 바뀌지 않게 한다.
export function buildMonthGrid(monthKey: MonthKey, weekStartsOn: 0 | 1): DateStr[] {
  const first = startOfWeek(startOfMonth(parseISO(`${monthKey}-01`)), { weekStartsOn });
  return Array.from({ length: 42 }, (_, i) => toDateStr(addDays(first, i)));
}

export const nextMonthKey = (m: MonthKey): MonthKey => toMonthKey(addMonths(parseISO(`${m}-01`), 1));

export function formatKo(s: DateStr, pattern: string): string {
  return format(toDate(s), pattern, { locale: ko });
}

/** '1/5(화)' */
export const shortLabel = (s: DateStr): string => formatKo(s, 'M/d(EEEEE)');

/** '2027년 1월 5일 화요일' */
export const longLabel = (s: DateStr): string => formatKo(s, 'yyyy년 M월 d일 EEEE');

/** 할 일 시간 표시: '10:00~11:30', 시작만 있으면 '10:00~' */
export function formatTimeRange(start?: string, end?: string): string {
  if (!start && !end) return '';
  if (start && end) return `${start}~${end}`;
  return start ? `${start}~` : `~${end}`;
}

/** 시간 범위 검사. 둘 다 있을 때 끝이 시작보다 앞서거나 같으면 오류 문구. */
export function timeRangeError(start?: string, end?: string): string | null {
  if (start && end && end <= start) return '끝나는 시간은 시작 시간보다 뒤여야 해요.';
  return null;
}

export const minDate = (a: DateStr, b: DateStr): DateStr => (a < b ? a : b);
export const maxDate = (a: DateStr, b: DateStr): DateStr => (a > b ? a : b);
