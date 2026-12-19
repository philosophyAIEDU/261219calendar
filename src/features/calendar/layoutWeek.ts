import type { DateStr, EventOccurrence } from '../../types';
import { compareOccurrences } from '../events/expandRecurring';

export interface WeekLayout {
  /** 날짜별 줄(lane) 배치: lanes[dayIndex][lane] = 일정 또는 null */
  lanes: (EventOccurrence | null)[][];
  /** 날짜별 전체 일정 수 */
  counts: number[];
}

/**
 * 한 주(7일)의 일정을 줄에 배치한다. 여러 날 일정은 걸치는 모든 날에서 같은 줄을 써야
 * 날짜를 가로지르는 막대로 이어 보인다. 긴 일정·이른 일정부터 가장 낮은 빈 줄에 넣는다.
 */
export function layoutWeek(days: DateStr[], dayMap: Map<DateStr, EventOccurrence[]>): WeekLayout {
  const seen = new Map<string, EventOccurrence>();
  for (const d of days) for (const o of dayMap.get(d) ?? []) seen.set(`${o.event.id}@${o.occurrenceDate}`, o);
  const occs = [...seen.values()].sort(compareOccurrences);
  const lanes: (EventOccurrence | null)[][] = days.map(() => []);
  for (const o of occs) {
    const idx = days.map((d, i) => (d >= o.start && d <= o.end ? i : -1)).filter((i) => i >= 0);
    let lane = 0;
    while (idx.some((i) => lanes[i][lane])) lane++;
    for (const i of idx) {
      while (lanes[i].length <= lane) lanes[i].push(null);
      lanes[i][lane] = o;
    }
  }
  return { lanes, counts: days.map((d) => (dayMap.get(d) ?? []).length) };
}
