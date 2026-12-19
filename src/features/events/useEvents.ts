import { useMemo } from 'react';
import type { Category, DateStr, EventOccurrence } from '../../types';
import { usePlanner } from '../../state/PlannerContext';
import { buildDayMap, expandEvents } from './expandRecurring';

/**
 * 보이는 기간의 일정만 펼쳐서 날짜별 맵으로 만든다.
 * 연간 보기는 365일 × 일정 수를 반복하므로 여기서 한 번만 계산(useMemo)하고 칸들은 맵을 조회만 한다.
 */
export function useEventRange(start: DateStr, end: DateStr) {
  const { data } = usePlanner();
  const { events } = data;
  const hidden = data.settings.hiddenCategoryIds;
  return useMemo(() => {
    const hiddenSet = new Set(hidden);
    const occurrences = expandEvents(
      events.filter((e) => !hiddenSet.has(e.categoryId)),
      start,
      end,
    );
    return { occurrences, dayMap: buildDayMap(occurrences, start, end) };
  }, [events, hidden, start, end]);
}

export function useCategoryMap(): Map<string, Category> {
  const { data } = usePlanner();
  return useMemo(() => new Map(data.categories.map((c) => [c.id, c])), [data.categories]);
}

export const occurrenceKey = (o: EventOccurrence): string => `${o.event.id}@${o.occurrenceDate}`;
