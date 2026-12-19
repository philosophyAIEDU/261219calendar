import type { DateStr, Holiday } from '../types';
import { addDaysStr, dayOfWeek, makeDateStr } from '../utils/date';
import { lunarToSolar } from './lunar';
import { makeShortName } from './holidayNames';

/*
 * 「관공서의 공휴일에 관한 규정」(2026년 개정 반영)으로 공휴일을 계산한다.
 * 공식 월력요항이 아직 없는 연도에만 쓰이며, 선거일·임시공휴일은 계산할 수 없어 포함하지 않는다.
 *
 * 대체공휴일 종류
 *  - 'lunarGroup' : 설날·추석 연휴. 일요일 또는 다른 공휴일과 겹치면 연휴 다음 첫 비공휴일.
 *                   (토요일과 겹치는 것은 대체 없음)
 *  - 'weekend'    : 삼일절·노동절·어린이날·부처님오신날·제헌절·광복절·개천절·한글날·성탄절.
 *                   토·일 또는 다른 공휴일과 겹치면 다음 첫 비공휴일.
 *  - 'none'       : 신정·현충일. 대체공휴일 없음.
 */
type SubRule = 'lunarGroup' | 'weekend' | 'none';

interface BaseHoliday {
  date: DateStr;
  name: string;
  /** 대체공휴일 이름 괄호 안에 들어갈 이름 (설날 연휴 → 설날) */
  groupName: string;
  rule: SubRule;
  /** 설날·추석은 연휴 3일 중 마지막 날 다음부터 대체일을 찾는다 */
  groupEnd: DateStr;
}

const FIXED: { m: number; d: number; name: string; rule: SubRule; since?: number }[] = [
  { m: 1, d: 1, name: '신정', rule: 'none' },
  { m: 3, d: 1, name: '삼일절', rule: 'weekend' },
  { m: 5, d: 1, name: '노동절', rule: 'weekend', since: 2026 },
  { m: 5, d: 5, name: '어린이날', rule: 'weekend' },
  { m: 6, d: 6, name: '현충일', rule: 'none' },
  { m: 7, d: 17, name: '제헌절', rule: 'weekend', since: 2026 },
  { m: 8, d: 15, name: '광복절', rule: 'weekend' },
  { m: 10, d: 3, name: '개천절', rule: 'weekend' },
  { m: 10, d: 9, name: '한글날', rule: 'weekend' },
  { m: 12, d: 25, name: '성탄절', rule: 'weekend' },
];

function lunarGroup(center: DateStr | undefined, name: string): BaseHoliday[] {
  if (!center) return [];
  const before = addDaysStr(center, -1);
  const after = addDaysStr(center, 1);
  const base = { groupName: name, rule: 'lunarGroup' as const, groupEnd: after };
  return [
    { ...base, date: before, name: `${name} 연휴` },
    { ...base, date: center, name },
    { ...base, date: after, name: `${name} 연휴` },
  ];
}

function baseHolidays(year: number): BaseHoliday[] {
  const list: BaseHoliday[] = [];
  for (const f of FIXED) {
    if (f.since && year < f.since) continue;
    const date = makeDateStr(year, f.m, f.d);
    list.push({ date, name: f.name, groupName: f.name, rule: f.rule, groupEnd: date });
  }
  // 설날: 음력 12월 말일~1월 2일 → 음력 1월 1일을 가운데로 앞뒤 하루
  list.push(...lunarGroup(lunarToSolar(year, 1, 1), '설날'));
  const buddha = lunarToSolar(year, 4, 8);
  if (buddha) {
    list.push({ date: buddha, name: '부처님오신날', groupName: '부처님오신날', rule: 'weekend', groupEnd: buddha });
  }
  // 추석: 음력 8월 14~16일
  list.push(...lunarGroup(lunarToSolar(year, 8, 15), '추석'));
  return list.sort((a, b) => a.date.localeCompare(b.date));
}

const isWeekend = (d: DateStr): boolean => {
  const w = dayOfWeek(d);
  return w === 0 || w === 6;
};

/** 규칙으로 계산한 해당 연도 공휴일(대체공휴일 포함). */
export function computeHolidays(year: number): Holiday[] {
  const base = baseHolidays(year);
  const occupied = new Set(base.map((b) => b.date));
  const byDate = new Map<DateStr, BaseHoliday[]>();
  for (const b of base) byDate.set(b.date, [...(byDate.get(b.date) ?? []), b]);

  // 대체일이 필요한 경우를 (기준일, 원래 이름) 목록으로 모은다.
  const triggers: { after: DateStr; name: string }[] = [];
  for (const [date, hs] of [...byDate.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    const w = dayOfWeek(date);
    const weekendTriggered = hs.filter(
      (h) => (h.rule === 'weekend' && (w === 0 || w === 6)) || (h.rule === 'lunarGroup' && w === 0),
    );
    for (const h of weekendTriggered) triggers.push({ after: h.groupEnd, name: h.groupName });
    // 주말이 아닌데 공휴일끼리 겹치면 겹친 수만큼(n-1) 대체일. 대체 대상인 공휴일만 센다.
    if (weekendTriggered.length === 0 && hs.length >= 2) {
      const subs = hs.filter((h) => h.rule !== 'none');
      // 겹친 공휴일 중 뒤쪽(대체 가능한) 공휴일 이름으로 대체일을 만든다.
      const overlapCount = Math.min(hs.length - 1, subs.length);
      const ordered = [...subs].sort((a, b) => (a.rule === 'lunarGroup' ? -1 : 0) - (b.rule === 'lunarGroup' ? -1 : 0));
      for (let i = 0; i < overlapCount; i++) {
        const h = ordered[i];
        triggers.push({ after: h.groupEnd, name: h.groupName });
      }
    }
  }

  const result: Holiday[] = base.map((b) => ({
    date: b.date,
    name: b.name,
    shortName: makeShortName(b.name),
    type: 'holiday',
    isOff: true,
    source: 'computed',
  }));

  triggers.sort((a, b) => a.after.localeCompare(b.after));
  for (const t of triggers) {
    // 다음 첫 번째 비공휴일: 이미 공휴일·대체공휴일인 날과 토·일은 건너뛴다.
    let d = addDaysStr(t.after, 1);
    while (occupied.has(d) || isWeekend(d)) d = addDaysStr(d, 1);
    occupied.add(d);
    const name = `대체공휴일(${t.name})`;
    result.push({ date: d, name, shortName: makeShortName(name), type: 'substitute', isOff: true, source: 'computed' });
  }
  return result.sort((a, b) => a.date.localeCompare(b.date));
}
