import { useMemo, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import type { DateStr, MonthKey } from '../../types';
import { buildMonthGrid, addDaysStr, todayStr, WEEKDAY_KO } from '../../utils/date';
import { useEventRange, useCategoryMap } from '../events/useEvents';
import { useHolidayMap } from '../holidays/useHolidays';
import { useUi } from '../../state/UiContext';
import { DayCell } from './DayCell';
import { layoutWeek } from './layoutWeek';
import { useDayMarks } from './useDayMarks';

interface MonthViewProps {
  monthKey: MonthKey;
  weekStartsOn: 0 | 1;
}

export function MonthView({ monthKey, weekStartsOn }: MonthViewProps) {
  const { openNewEvent, openDay, openEditEvent, setCursor } = useUi();
  const grid = useMemo(() => buildMonthGrid(monthKey, weekStartsOn), [monthKey, weekStartsOn]);
  const start = grid[0];
  const end = grid[grid.length - 1];
  const { dayMap } = useEventRange(start, end);
  const years = useMemo(() => [...new Set([Number(start.slice(0, 4)), Number(end.slice(0, 4))])], [start, end]);
  const holidayMap = useHolidayMap(years);
  const categories = useCategoryMap();
  const marks = useDayMarks();
  const today = todayStr();
  const weeks = useMemo(() => Array.from({ length: 6 }, (_, i) => grid.slice(i * 7, i * 7 + 7)), [grid]);
  const layouts = useMemo(() => weeks.map((w) => layoutWeek(w, dayMap)), [weeks, dayMap]);

  // 키보드 이동(roving tabindex): 포커스된 칸 하나만 tabIndex=0
  const initialFocus = grid.includes(today) && today.startsWith(monthKey) ? today : `${monthKey}-01`;
  const [focused, setFocused] = useState<DateStr>(initialFocus);
  const activeFocus = grid.includes(focused) ? focused : initialFocus;
  const gridRef = useRef<HTMLDivElement>(null);

  const moveFocus = (to: DateStr) => {
    if (!grid.includes(to)) {
      setCursor(to);
      setFocused(to);
      requestAnimationFrame(() => gridRef.current?.querySelector<HTMLElement>(`[data-date="${to}"]`)?.focus());
      return;
    }
    setFocused(to);
    gridRef.current?.querySelector<HTMLElement>(`[data-date="${to}"]`)?.focus();
  };

  const onKeyDown = (date: DateStr) => (e: KeyboardEvent<HTMLDivElement>) => {
    const delta: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (e.key in delta) {
      e.preventDefault();
      e.stopPropagation();
      moveFocus(addDaysStr(date, delta[e.key]));
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openDay(date);
    }
  };

  const headers = Array.from({ length: 7 }, (_, i) => (i + weekStartsOn) % 7);

  return (
    <div
      ref={gridRef}
      role="grid"
      aria-label={`${Number(monthKey.slice(0, 4))}년 ${Number(monthKey.slice(5))}월 달력`}
      className="overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface shadow-[var(--shadow-card)]"
    >
      <div role="row" className="grid grid-cols-7 border-b border-line bg-bg">
        {headers.map((d) => (
          <div
            key={d}
            role="columnheader"
            className={`py-1.5 text-center text-sm font-semibold ${d === 0 ? 'text-holiday' : d === 6 ? 'text-saturday' : 'text-text-sub'}`}
          >
            {WEEKDAY_KO[d]}
          </div>
        ))}
      </div>
      {weeks.map((week, wi) => (
        <div role="row" key={week[0]} className="grid grid-cols-7">
          {week.map((date, di) => (
            <DayCell
              key={date}
              date={date}
              inMonth={date.startsWith(monthKey)}
              isToday={date === today}
              isPast={date < today}
              isFirstOfWeek={di === 0}
              isLastOfWeek={di === 6}
              lanes={layouts[wi].lanes[di]}
              total={layouts[wi].counts[di]}
              holidays={holidayMap.get(date) ?? []}
              marks={marks.get(date)}
              categories={categories}
              tabIndex={date === activeFocus ? 0 : -1}
              onAdd={openNewEvent}
              onOpenDay={openDay}
              onEdit={openEditEvent}
              onKeyDown={onKeyDown(date)}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
