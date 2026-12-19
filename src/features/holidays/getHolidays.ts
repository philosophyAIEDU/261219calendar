import type { DateStr, Holiday } from '../../types';
import { getOfficialHolidays } from '../../data/holidaysOfficial';
import { computeHolidays } from '../../data/holidayRules';
import { getAnniversaries } from '../../data/anniversaries';

export interface HolidayOptions {
  customHolidays?: Holiday[];
  includeAnniversaries?: boolean;
}

/** 공식 데이터가 없어 규칙으로 계산한 해인지 */
export const isComputedYear = (year: number): boolean => !getOfficialHolidays(year);

/*
 * 우선순위: 공식 월력요항 → (없으면) 규칙 계산 → 사용자가 직접 추가한 쉬는 날 병합.
 * 월간·연간 보기, 팝오버, 오늘 요약이 모두 이 함수 결과를 쓴다.
 */
export function getHolidays(year: number, opts: HolidayOptions = {}): Holiday[] {
  const { customHolidays = [], includeAnniversaries = true } = opts;
  const off = getOfficialHolidays(year) ?? computeHolidays(year);
  const custom = customHolidays.filter((h) => h.date.startsWith(`${year}-`));
  const list = [...off, ...custom, ...(includeAnniversaries ? getAnniversaries(year) : [])];
  return list.sort((a, b) => a.date.localeCompare(b.date) || Number(b.isOff) - Number(a.isOff));
}

export function buildHolidayMap(holidays: Holiday[]): Map<DateStr, Holiday[]> {
  const map = new Map<DateStr, Holiday[]>();
  for (const h of holidays) map.set(h.date, [...(map.get(h.date) ?? []), h]);
  return map;
}
