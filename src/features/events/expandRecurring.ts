import { addMonths, addWeeks, addYears } from 'date-fns';
import type { DateStr, EventOccurrence, PlannerEvent } from '../../types';
import { addDaysStr, diffDays, toDate, toDateStr } from '../../utils/date';

/*
 * 반복 일정은 원본 1건만 저장하고, 화면에 보이는 기간(rangeStart~rangeEnd)에 걸치는 회차만 계산한다.
 *
 * 규칙
 *  - n번째 회차 시작일 = 원본 시작일 + n주/n개월/n년 (항상 "원본"에서 계산한다.
 *    직전 회차에서 더해 나가면 31일 → 2월 28일 → 3월 28일처럼 날짜가 줄어드는 문제가 생긴다)
 *  - 매월 31일처럼 그 달에 없는 날짜는 addMonths가 그 달 말일로 맞춘다.
 *  - 2월 29일 매년 반복은 평년에 2월 28일로 표시된다(addYears 동작).
 *  - 여러 날 일정은 회차마다 같은 길이를 유지한다.
 *  - repeatUntil 이후 시작하는 회차는 만들지 않고, exceptions에 든 날짜(회차 시작일)는 건너뛴다.
 */
const MAX_OCCURRENCES = 5000;

function nthStart(event: PlannerEvent, n: number): DateStr {
  const base = toDate(event.startDate);
  switch (event.repeat) {
    case 'weekly':
      return toDateStr(addWeeks(base, n));
    case 'monthly':
      return toDateStr(addMonths(base, n));
    case 'yearly':
      return toDateStr(addYears(base, n));
    default:
      return event.startDate;
  }
}

/** 범위 시작에 가까운 회차 번호부터 시작해 불필요한 반복을 줄인다. */
function firstIndexNear(event: PlannerEvent, rangeStart: DateStr, length: number): number {
  const gap = diffDays(rangeStart, event.startDate) - length;
  if (gap <= 0) return 0;
  switch (event.repeat) {
    case 'weekly':
      return Math.max(0, Math.floor(gap / 7) - 1);
    case 'monthly':
      return Math.max(0, Math.floor(gap / 31) - 1);
    case 'yearly':
      return Math.max(0, Math.floor(gap / 366) - 1);
    default:
      return 0;
  }
}

export function expandEvent(event: PlannerEvent, rangeStart: DateStr, rangeEnd: DateStr): EventOccurrence[] {
  const length = diffDays(event.endDate, event.startDate);
  if (event.repeat === 'none') {
    if (event.endDate < rangeStart || event.startDate > rangeEnd) return [];
    return [{ event, start: event.startDate, end: event.endDate, occurrenceDate: event.startDate }];
  }
  const exceptions = new Set(event.exceptions ?? []);
  const out: EventOccurrence[] = [];
  for (let n = firstIndexNear(event, rangeStart, length); n < MAX_OCCURRENCES; n++) {
    const start = nthStart(event, n);
    if (start > rangeEnd) break;
    if (event.repeatUntil && start > event.repeatUntil) break;
    const end = addDaysStr(start, length);
    if (end < rangeStart || exceptions.has(start)) continue;
    out.push({ event, start, end, occurrenceDate: start });
  }
  return out;
}

export function expandEvents(events: PlannerEvent[], rangeStart: DateStr, rangeEnd: DateStr): EventOccurrence[] {
  return events
    .flatMap((e) => expandEvent(e, rangeStart, rangeEnd))
    .sort(compareOccurrences);
}

/** 정렬: 시작일 → 여러 날 일정 먼저 → 종일 먼저 → 시작 시각 → 제목 */
export function compareOccurrences(a: EventOccurrence, b: EventOccurrence): number {
  return (
    a.start.localeCompare(b.start) ||
    diffDays(b.end, b.start) - diffDays(a.end, a.start) ||
    Number(b.event.allDay) - Number(a.event.allDay) ||
    (a.event.startTime ?? '').localeCompare(b.event.startTime ?? '') ||
    a.event.title.localeCompare(b.event.title)
  );
}

/** 날짜별 일정 맵. 여러 날 일정은 걸치는 모든 날짜에 들어간다. */
export function buildDayMap(occs: EventOccurrence[], rangeStart: DateStr, rangeEnd: DateStr): Map<DateStr, EventOccurrence[]> {
  const map = new Map<DateStr, EventOccurrence[]>();
  for (const o of occs) {
    let d = o.start < rangeStart ? rangeStart : o.start;
    const last = o.end > rangeEnd ? rangeEnd : o.end;
    while (d <= last) {
      const list = map.get(d);
      if (list) list.push(o);
      else map.set(d, [o]);
      d = addDaysStr(d, 1);
    }
  }
  return map;
}
