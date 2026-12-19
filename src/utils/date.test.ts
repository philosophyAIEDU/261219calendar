import { describe, expect, it } from 'vitest';
import { formatTimeRange, timeRangeError, addMonthsStr, buildMonthGrid, daysInMonth, isValidDateStr, nextMonthKey, toDate, toDateStr } from './date';

describe('date utils', () => {
  it('월간 6주 그리드 — 일요일 시작', () => {
    const g = buildMonthGrid('2027-01', 0);
    expect(g).toHaveLength(42);
    expect(g[0]).toBe('2026-12-27'); // 2027-01-01은 금요일
    expect(g[41]).toBe('2027-02-06');
  });

  it('월간 6주 그리드 — 월요일 시작', () => {
    const g = buildMonthGrid('2027-01', 1);
    expect(g[0]).toBe('2026-12-28');
    expect(toDate(g[0]).getDay()).toBe(1);
  });

  it('윤년 2월', () => {
    expect(daysInMonth(2028, 2)).toBe(29);
    expect(daysInMonth(2027, 2)).toBe(28);
    expect(isValidDateStr('2028-02-29')).toBe(true);
    expect(isValidDateStr('2027-02-29')).toBe(false);
  });

  it('문자열 ↔ Date 변환에서 날짜가 밀리지 않는다', () => {
    for (const s of ['2027-01-01', '2027-01-05', '2026-12-31', '2028-02-29']) {
      expect(toDateStr(toDate(s))).toBe(s);
      expect(toDate(s).getDate()).toBe(Number(s.slice(8)));
      expect(toDate(s).getHours()).toBe(0);
    }
  });

  it('1월 31일 → 다음 달은 2월 말일', () => {
    expect(addMonthsStr('2027-01-31', 1)).toBe('2027-02-28');
    expect(addMonthsStr('2028-01-31', 1)).toBe('2028-02-29');
    expect(nextMonthKey('2027-12')).toBe('2028-01');
  });

  it('시간 범위 표시·검사', () => {
    expect(formatTimeRange('10:00', '11:30')).toBe('10:00~11:30');
    expect(formatTimeRange('10:00')).toBe('10:00~');
    expect(formatTimeRange()).toBe('');
    expect(timeRangeError('10:00', '09:00')).not.toBeNull();
    expect(timeRangeError('10:00', '10:00')).not.toBeNull();
    expect(timeRangeError('10:00', '10:30')).toBeNull();
    expect(timeRangeError('10:00')).toBeNull();
  });
});
