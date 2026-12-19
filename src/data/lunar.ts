import KoreanLunarCalendar from 'korean-lunar-calendar';
import type { DateStr } from '../types';
import { makeDateStr } from '../utils/date';

/** 음력 날짜를 양력 'YYYY-MM-DD'로 변환. 지원 범위(1000~2050년) 밖이면 undefined. */
export function lunarToSolar(year: number, month: number, day: number): DateStr | undefined {
  const cal = new KoreanLunarCalendar();
  if (!cal.setLunarDate(year, month, day, false)) return undefined;
  const s = cal.getSolarCalendar();
  return makeDateStr(s.year, s.month, s.day);
}
