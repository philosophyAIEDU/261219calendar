import { useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import type { Category, DateStr, EventOccurrence, Holiday, MonthNote, Project } from '../../types';
import { daysInMonth, makeDateStr, todayStr, dayOfWeek, addMonthsStr, addDaysStr } from '../../utils/date';
import { LifeMapCell } from './LifeMapCell';
import { MonthMemoCell } from './MonthMemoCell';
import type { CellLine } from './dayLines';

export interface LifeMapGridProps {
  year: number;
  dayMap: Map<DateStr, EventOccurrence[]>;
  holidayMap: Map<DateStr, Holiday[]>;
  categories: Map<string, Category>;
  monthNotes: Record<string, MonthNote>;
  deadlines?: Map<DateStr, Project[]>;
  workedDays?: Set<DateStr>;
  /** 날짜별 일정·할 일·한 일 줄 (자세히 보기) */
  dayLines?: Map<DateStr, CellLine[]>;
  detail?: boolean;
  onOpenDay: (d: DateStr) => void;
  onOpenMonth: (d: DateStr) => void;
  onMemoChange: (monthKey: string, value: string) => void;
}

const DAYS = Array.from({ length: 31 }, (_, i) => i + 1);
const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);

/**
 * 12행(월) × 31열(일) + 메모 열. 1280px 이상에서는 31열이 한 화면에 들어오고,
 * 더 좁으면 표만 가로 스크롤되며 월 숫자 열은 왼쪽에 고정(sticky)된다.
 */
export function LifeMapGrid(props: LifeMapGridProps) {
  const { year } = props;
  const today = todayStr();
  const scrollRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const initial = today.startsWith(`${year}-`) ? today : makeDateStr(year, 1, 1);
  const [focused, setFocused] = useState<DateStr>(initial);
  const active = focused.startsWith(`${year}-`) ? focused : initial;

  // 처음 열 때(좁은 화면) 오늘 날짜가 보이도록 가로 스크롤
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || el.scrollWidth <= el.clientWidth) return;
    const cell = el.querySelector<HTMLElement>(`[data-date="${today}"]`);
    if (!cell) return;
    el.scrollLeft = Math.max(0, cell.offsetLeft - el.clientWidth / 2);
  }, [year, today]);

  const focusCell = (d: DateStr) => {
    setFocused(d);
    gridRef.current?.querySelector<HTMLElement>(`[data-date="${d}"]`)?.focus();
  };

  const onKey = (date: DateStr) => (e: KeyboardEvent<HTMLDivElement>) => {
    let next: DateStr | null = null;
    if (e.key === 'ArrowLeft') next = addDaysStr(date, -1);
    else if (e.key === 'ArrowRight') next = addDaysStr(date, 1);
    else if (e.key === 'ArrowUp') next = addMonthsStr(date, -1);
    else if (e.key === 'ArrowDown') next = addMonthsStr(date, 1);
    else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      props.onOpenDay(date);
      return;
    } else return;
    e.preventDefault();
    e.stopPropagation();
    if (next && next.startsWith(`${year}-`)) focusCell(next);
  };

  const goalRates = useMemo(
    () =>
      MONTHS.map((m) => {
        const note = props.monthNotes[`${year}-${String(m).padStart(2, '0')}`];
        return { done: note?.goals.filter((g) => g.done).length ?? 0, total: note?.goals.length ?? 0, memo: note?.lifemapMemo ?? '' };
      }),
    [props.monthNotes, year],
  );

  return (
    <div ref={scrollRef} className="lifemap-scroll overflow-x-auto rounded-[var(--radius-card)] border border-line bg-surface shadow-[var(--shadow-card)] xl:overflow-x-visible">
      <div
        ref={gridRef}
        role="grid"
        aria-label={`${year}년 연력`}
        aria-rowcount={13}
        className={`lifemap-grid grid xl:min-w-0 ${
          props.detail
            ? 'min-w-[1280px] grid-cols-[2.5rem_repeat(31,minmax(0,1fr))_7rem]'
            : 'min-w-[1180px] grid-cols-[3rem_repeat(31,minmax(0,1fr))_8rem]'
        }`}
      >
        <div role="row" className="contents">
          <div role="columnheader" className="sticky left-0 z-[3] border-r border-b border-line bg-month-col" aria-label="월" />
          {DAYS.map((d) => (
            <div key={d} role="columnheader" className="tabular border-r border-b border-line bg-bg py-1 text-center text-xs font-semibold text-text-sub">
              {d}
            </div>
          ))}
          <div role="columnheader" className="border-b border-line bg-memo-col py-1 text-center text-xs font-semibold text-text">
            메모
          </div>
        </div>
        {MONTHS.map((m) => {
          const dim = daysInMonth(year, m);
          const mk = `${year}-${String(m).padStart(2, '0')}`;
          return (
            <div role="row" key={m} className="contents">
              <div role="rowheader" className="sticky left-0 z-[3] border-r border-b border-line bg-month-col">
                <button
                  type="button"
                  className="tabular flex h-full min-h-11 w-full items-center justify-center text-lg font-extrabold text-text hover:underline"
                  aria-label={`${m}월 월간 보기로 이동`}
                  onClick={() => props.onOpenMonth(`${mk}-01`)}
                >
                  {m}
                </button>
              </div>
              {DAYS.map((d) => {
                if (d > dim) {
                  return (
                    <LifeMapCell
                      key={d}
                      date={null}
                      dow={0}
                      isToday={false}
                      isPast={false}
                      holidays={[]}
                      occurrences={[]}
                      deadlines={[]}
                      worked={false}
                      categories={props.categories}
                      tabIndex={-1}
                      onOpen={() => {}}
                      onKeyDown={() => {}}
                      label={`${m}월 ${d}일 없음`}
                    />
                  );
                }
                const date = makeDateStr(year, m, d);
                return (
                  <LifeMapCell
                    key={d}
                    date={date}
                    dow={dayOfWeek(date)}
                    isToday={date === today}
                    isPast={date < today}
                    holidays={props.holidayMap.get(date) ?? []}
                    occurrences={props.dayMap.get(date) ?? []}
                    deadlines={props.deadlines?.get(date) ?? []}
                    worked={props.workedDays?.has(date) ?? false}
                    lines={props.dayLines?.get(date)}
                    detail={props.detail}
                    categories={props.categories}
                    tabIndex={date === active ? 0 : -1}
                    onOpen={props.onOpenDay}
                    onKeyDown={onKey(date)}
                    label=""
                  />
                );
              })}
              <MonthMemoCell
                month={m}
                value={goalRates[m - 1].memo}
                goalDone={goalRates[m - 1].done}
                goalTotal={goalRates[m - 1].total}
                onChange={(v) => props.onMemoChange(mk, v)}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
