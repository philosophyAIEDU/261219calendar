import { useMemo } from 'react';
import type { DateStr, Holiday } from '../../types';
import { usePlanner } from '../../state/PlannerContext';
import { buildHolidayMap, getHolidays, isComputedYear } from './getHolidays';

/** 여러 연도의 공휴일을 날짜별 맵으로. 월간 보기는 앞뒤 달 때문에 2개 연도가 필요할 수 있다. */
export function useHolidayMap(years: number[]): Map<DateStr, Holiday[]> {
  const { data } = usePlanner();
  const { customHolidays } = data;
  const show = data.settings.showAnniversaries;
  const key = years.join(',');
  return useMemo(
    () =>
      buildHolidayMap(
        key.split(',').map(Number).flatMap((y) => getHolidays(y, { customHolidays, includeAnniversaries: show })),
      ),
    [key, customHolidays, show],
  );
}

export function useYearHolidays(year: number): { list: Holiday[]; computed: boolean } {
  const { data } = usePlanner();
  const { customHolidays } = data;
  return useMemo(
    () => ({ list: getHolidays(year, { customHolidays, includeAnniversaries: false }), computed: isComputedYear(year) }),
    [year, customHolidays],
  );
}
