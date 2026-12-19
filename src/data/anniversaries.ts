import type { Holiday } from '../types';
import { makeDateStr } from '../utils/date';
import { lunarToSolar } from './lunar';
import { makeShortName } from './holidayNames';

/** 쉬지 않는 기념일. 회색 작은 글씨로만 표시하고 빨간색으로 칠하지 않는다(isOff: false). */
export function getAnniversaries(year: number): Holiday[] {
  const items: { date: string | undefined; name: string }[] = [
    { date: makeDateStr(year, 2, 14), name: '밸런타인데이' },
    { date: makeDateStr(year, 5, 8), name: '어버이날' },
    { date: makeDateStr(year, 5, 15), name: '스승의 날' },
    { date: lunarToSolar(year, 1, 15), name: '정월대보름' },
    { date: lunarToSolar(year, 5, 5), name: '단오' },
    { date: lunarToSolar(year, 7, 7), name: '칠석' },
  ];
  return items
    .filter((i): i is { date: string; name: string } => !!i.date && i.date.startsWith(String(year)))
    .map((i) => ({
      date: i.date,
      name: i.name,
      shortName: makeShortName(i.name),
      type: 'anniversary' as const,
      isOff: false,
      source: 'computed' as const,
    }));
}
