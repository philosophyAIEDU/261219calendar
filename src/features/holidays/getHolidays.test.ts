import { describe, expect, it } from 'vitest';
import { getHolidays, isComputedYear } from './getHolidays';
import { computeHolidays } from '../../data/holidayRules';
import { getAnniversaries } from '../../data/anniversaries';

// 사양서의 공식 표를 그대로 옮긴 기대값
const OFFICIAL_2026: [string, string][] = [
  ['2026-01-01', '신정'],
  ['2026-02-16', '설날 연휴'],
  ['2026-02-17', '설날'],
  ['2026-02-18', '설날 연휴'],
  ['2026-03-01', '삼일절'],
  ['2026-03-02', '대체공휴일(삼일절)'],
  ['2026-05-01', '노동절'],
  ['2026-05-05', '어린이날'],
  ['2026-05-24', '부처님오신날'],
  ['2026-05-25', '대체공휴일(부처님오신날)'],
  ['2026-06-03', '전국동시지방선거일'],
  ['2026-06-06', '현충일'],
  ['2026-07-17', '제헌절'],
  ['2026-08-15', '광복절'],
  ['2026-08-17', '대체공휴일(광복절)'],
  ['2026-09-24', '추석 연휴'],
  ['2026-09-25', '추석'],
  ['2026-09-26', '추석 연휴'],
  ['2026-10-03', '개천절'],
  ['2026-10-05', '대체공휴일(개천절)'],
  ['2026-10-09', '한글날'],
  ['2026-12-25', '성탄절'],
];

const OFFICIAL_2027: [string, string][] = [
  ['2027-01-01', '신정'],
  ['2027-02-06', '설날 연휴'],
  ['2027-02-07', '설날'],
  ['2027-02-08', '설날 연휴'],
  ['2027-02-09', '대체공휴일(설날)'],
  ['2027-03-01', '삼일절'],
  ['2027-05-01', '노동절'],
  ['2027-05-03', '대체공휴일(노동절)'],
  ['2027-05-05', '어린이날'],
  ['2027-05-13', '부처님오신날'],
  ['2027-06-06', '현충일'],
  ['2027-07-17', '제헌절'],
  ['2027-07-19', '대체공휴일(제헌절)'],
  ['2027-08-15', '광복절'],
  ['2027-08-16', '대체공휴일(광복절)'],
  ['2027-09-14', '추석 연휴'],
  ['2027-09-15', '추석'],
  ['2027-09-16', '추석 연휴'],
  ['2027-10-03', '개천절'],
  ['2027-10-04', '대체공휴일(개천절)'],
  ['2027-10-09', '한글날'],
  ['2027-10-11', '대체공휴일(한글날)'],
  ['2027-12-25', '성탄절'],
  ['2027-12-27', '대체공휴일(성탄절)'],
];

const offPairs = (year: number) =>
  getHolidays(year)
    .filter((h) => h.isOff)
    .map((h) => [h.date, h.name]);

describe('getHolidays — 공식 데이터 전수 비교', () => {
  it('2026년이 공식 표와 정확히 일치한다', () => {
    expect(offPairs(2026)).toEqual(OFFICIAL_2026);
    expect(isComputedYear(2026)).toBe(false);
  });

  it('2027년이 공식 표와 정확히 일치한다 (총 24일, 대체공휴일 7일)', () => {
    expect(offPairs(2027)).toEqual(OFFICIAL_2027);
    expect(OFFICIAL_2027).toHaveLength(24);
    expect(getHolidays(2027).filter((h) => h.type === 'substitute')).toHaveLength(7);
  });

  it('공식 데이터 출처 표시', () => {
    expect(getHolidays(2027).filter((h) => h.isOff).every((h) => h.source === 'official')).toBe(true);
  });
});

describe('holidayRules — 규칙 계산이 공식 데이터와 일치', () => {
  const computed = (y: number) => computeHolidays(y).map((h) => [h.date, h.name]);

  it('2026년 (임시공휴일 제외)', () => {
    expect(computed(2026)).toEqual(OFFICIAL_2026.filter(([, n]) => n !== '전국동시지방선거일'));
  });

  it('2027년', () => {
    expect(computed(2027)).toEqual(OFFICIAL_2027);
  });

  it('추석 연휴가 토요일과 겹치면 대체 없음 (2026-09-26)', () => {
    const list = computeHolidays(2026);
    expect(list.some((h) => h.name === '대체공휴일(추석)')).toBe(false);
  });

  it('광복절이 토요일이면 다음 월요일 (2026-08-17)', () => {
    expect(computeHolidays(2026).find((h) => h.name === '대체공휴일(광복절)')?.date).toBe('2026-08-17');
  });

  it('대체일이 다른 공휴일과 겹치면 그다음 비공휴일로 밀린다', () => {
    // 2027-10-09(토) 한글날 → 10/10(일) 건너뛰고 10/11(월)
    expect(computeHolidays(2027).find((h) => h.name === '대체공휴일(한글날)')?.date).toBe('2027-10-11');
    // 2025-05-05 어린이날 = 부처님오신날(월) → 겹침 대체 5/6(화)
    const y2025 = computeHolidays(2025);
    expect(y2025.filter((h) => h.type === 'substitute' && h.date === '2025-05-06')).toHaveLength(1);
    // 2028: 추석 연휴(10/2~10/4) 중 10/3 개천절과 겹침 → 10/5(목)
    const y2028 = computeHolidays(2028);
    expect(y2028.filter((h) => h.type === 'substitute' && h.date >= '2028-10-01' && h.date <= '2028-10-10').map((h) => h.date)).toEqual(['2028-10-05']);
  });

  it('대체공휴일끼리도 겹치지 않는다', () => {
    for (let y = 2026; y <= 2045; y++) {
      const dates = computeHolidays(y).filter((h) => h.type === 'substitute').map((h) => h.date);
      expect(new Set(dates).size).toBe(dates.length);
    }
  });

  it('현충일·신정은 주말이어도 대체공휴일이 없다', () => {
    // 2027-06-06 일요일, 2028-01-01 토요일, 2033-01-01 토요일
    expect(computeHolidays(2027).some((h) => h.name.includes('현충일') && h.type === 'substitute')).toBe(false);
    for (const y of [2028, 2033, 2034]) {
      expect(computeHolidays(y).some((h) => h.name === '대체공휴일(신정)' || h.name === '대체공휴일(현충일)')).toBe(false);
    }
  });

  it('공식 데이터가 없는 해는 계산값으로 표시', () => {
    expect(isComputedYear(2028)).toBe(true);
    expect(getHolidays(2028).filter((h) => h.isOff).every((h) => h.source === 'computed')).toBe(true);
  });
});

describe('기념일', () => {
  it('isOff: false 이며 쉬는 날로 칠하지 않는다', () => {
    const list = getAnniversaries(2027);
    expect(list.map((h) => h.name)).toEqual(
      expect.arrayContaining(['밸런타인데이', '어버이날', '스승의 날', '정월대보름', '단오', '칠석']),
    );
    expect(list.every((h) => h.isOff === false && h.type === 'anniversary')).toBe(true);
  });

  it('설정에서 끄면 제외된다', () => {
    expect(getHolidays(2027, { includeAnniversaries: false }).some((h) => h.type === 'anniversary')).toBe(false);
  });

  it('사용자 추가 쉬는 날 병합', () => {
    const list = getHolidays(2027, {
      customHolidays: [{ date: '2027-03-03', name: '임시공휴일', shortName: '임시', type: 'temporary', isOff: true, source: 'user' }],
    });
    expect(list.find((h) => h.date === '2027-03-03')?.source).toBe('user');
  });
});
