import type { DateStr, Holiday, HolidayType } from '../types';
import { makeShortName } from './holidayNames';

/*
 * 우주항공청 「월력요항」 공식 발표 데이터.
 * 아래 표는 발표 내용을 글자 그대로 옮긴 것이다. 추측해서 날짜·이름을 넣지 말 것.
 * 새 연도는 매년 6월경 월력요항 발표 후 같은 형식으로 추가한다.
 *   [날짜, 이름, 종류]  종류: holiday(공휴일·명절) | substitute(대체공휴일) | temporary(임시공휴일·선거일)
 */
type Row = [DateStr, string, Exclude<HolidayType, 'anniversary'>];

const OFFICIAL: Record<number, Row[]> = {
  2026: [
    ['2026-01-01', '신정', 'holiday'],
    ['2026-02-16', '설날 연휴', 'holiday'],
    ['2026-02-17', '설날', 'holiday'],
    ['2026-02-18', '설날 연휴', 'holiday'],
    ['2026-03-01', '삼일절', 'holiday'],
    ['2026-03-02', '대체공휴일(삼일절)', 'substitute'],
    ['2026-05-01', '노동절', 'holiday'],
    ['2026-05-05', '어린이날', 'holiday'],
    ['2026-05-24', '부처님오신날', 'holiday'],
    ['2026-05-25', '대체공휴일(부처님오신날)', 'substitute'],
    ['2026-06-03', '전국동시지방선거일', 'temporary'],
    ['2026-06-06', '현충일', 'holiday'],
    ['2026-07-17', '제헌절', 'holiday'],
    ['2026-08-15', '광복절', 'holiday'],
    ['2026-08-17', '대체공휴일(광복절)', 'substitute'],
    ['2026-09-24', '추석 연휴', 'holiday'],
    ['2026-09-25', '추석', 'holiday'],
    ['2026-09-26', '추석 연휴', 'holiday'],
    ['2026-10-03', '개천절', 'holiday'],
    ['2026-10-05', '대체공휴일(개천절)', 'substitute'],
    ['2026-10-09', '한글날', 'holiday'],
    ['2026-12-25', '성탄절', 'holiday'],
  ],
  2027: [
    ['2027-01-01', '신정', 'holiday'],
    ['2027-02-06', '설날 연휴', 'holiday'],
    ['2027-02-07', '설날', 'holiday'],
    ['2027-02-08', '설날 연휴', 'holiday'],
    ['2027-02-09', '대체공휴일(설날)', 'substitute'],
    ['2027-03-01', '삼일절', 'holiday'],
    ['2027-05-01', '노동절', 'holiday'],
    ['2027-05-03', '대체공휴일(노동절)', 'substitute'],
    ['2027-05-05', '어린이날', 'holiday'],
    ['2027-05-13', '부처님오신날', 'holiday'],
    ['2027-06-06', '현충일', 'holiday'],
    ['2027-07-17', '제헌절', 'holiday'],
    ['2027-07-19', '대체공휴일(제헌절)', 'substitute'],
    ['2027-08-15', '광복절', 'holiday'],
    ['2027-08-16', '대체공휴일(광복절)', 'substitute'],
    ['2027-09-14', '추석 연휴', 'holiday'],
    ['2027-09-15', '추석', 'holiday'],
    ['2027-09-16', '추석 연휴', 'holiday'],
    ['2027-10-03', '개천절', 'holiday'],
    ['2027-10-04', '대체공휴일(개천절)', 'substitute'],
    ['2027-10-09', '한글날', 'holiday'],
    ['2027-10-11', '대체공휴일(한글날)', 'substitute'],
    ['2027-12-25', '성탄절', 'holiday'],
    ['2027-12-27', '대체공휴일(성탄절)', 'substitute'],
  ],
};

export const OFFICIAL_YEARS: number[] = Object.keys(OFFICIAL).map(Number);

export function getOfficialHolidays(year: number): Holiday[] | undefined {
  const rows = OFFICIAL[year];
  if (!rows) return undefined;
  return rows.map(([date, name, type]) => ({
    date,
    name,
    shortName: makeShortName(name),
    type,
    isOff: true,
    source: 'official',
  }));
}
