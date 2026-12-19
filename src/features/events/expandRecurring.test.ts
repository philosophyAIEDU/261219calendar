import { describe, expect, it } from 'vitest';
import type { PlannerEvent } from '../../types';
import { buildDayMap, expandEvent, expandEvents } from './expandRecurring';

const ev = (p: Partial<PlannerEvent>): PlannerEvent => ({
  id: 'e1',
  title: '테스트',
  startDate: '2027-01-05',
  endDate: '2027-01-05',
  allDay: true,
  categoryId: 'work',
  important: false,
  showDday: false,
  repeat: 'none',
  createdAt: '',
  updatedAt: '',
  ...p,
});

const starts = (e: PlannerEvent, a: string, b: string) => expandEvent(e, a, b).map((o) => o.start);

describe('expandRecurring', () => {
  it('반복 없음: 범위에 걸치면 1건', () => {
    expect(starts(ev({}), '2027-01-01', '2027-01-31')).toEqual(['2027-01-05']);
    expect(starts(ev({}), '2027-02-01', '2027-02-28')).toEqual([]);
  });

  it('매주', () => {
    expect(starts(ev({ repeat: 'weekly' }), '2027-01-01', '2027-01-31')).toEqual([
      '2027-01-05', '2027-01-12', '2027-01-19', '2027-01-26',
    ]);
  });

  it('매주 — 먼 미래 범위도 정확히 계산', () => {
    expect(starts(ev({ repeat: 'weekly' }), '2030-01-01', '2030-01-10')).toEqual(['2030-01-01', '2030-01-08']);
  });

  it('매월 31일은 없는 달에 말일로 표시', () => {
    const e = ev({ repeat: 'monthly', startDate: '2027-01-31', endDate: '2027-01-31' });
    expect(starts(e, '2027-01-01', '2027-06-30')).toEqual([
      '2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30', '2027-05-31', '2027-06-30',
    ]);
  });

  it('2월 29일 매년 반복: 평년은 2월 28일', () => {
    const e = ev({ repeat: 'yearly', startDate: '2028-02-29', endDate: '2028-02-29' });
    expect(starts(e, '2028-01-01', '2032-12-31')).toEqual([
      '2028-02-29', '2029-02-28', '2030-02-28', '2031-02-28', '2032-02-29',
    ]);
  });

  it('매년 (생일)', () => {
    const e = ev({ repeat: 'yearly', startDate: '1990-01-09', endDate: '1990-01-09' });
    expect(starts(e, '2027-01-01', '2027-12-31')).toEqual(['2027-01-09']);
  });

  it('repeatUntil·exceptions 반영', () => {
    const e = ev({ repeat: 'weekly', repeatUntil: '2027-01-20', exceptions: ['2027-01-12'] });
    expect(starts(e, '2027-01-01', '2027-02-28')).toEqual(['2027-01-05', '2027-01-19']);
  });

  it('여러 날 반복 일정은 길이를 유지하고 범위 앞에서 걸치는 회차도 포함', () => {
    const e = ev({ repeat: 'monthly', startDate: '2027-01-30', endDate: '2027-02-02' });
    const occ = expandEvent(e, '2027-03-01', '2027-03-31');
    expect(occ.map((o) => [o.start, o.end])).toEqual([
      ['2027-02-28', '2027-03-03'],
      ['2027-03-30', '2027-04-02'],
    ]);
  });

  it('날짜별 맵: 여러 날 일정은 걸치는 날마다 들어간다', () => {
    const occs = expandEvents([ev({ endDate: '2027-01-07' })], '2027-01-01', '2027-01-31');
    const map = buildDayMap(occs, '2027-01-01', '2027-01-31');
    expect([...map.keys()]).toEqual(['2027-01-05', '2027-01-06', '2027-01-07']);
  });
});
