import { useMemo } from 'react';
import type { DateStr, Project } from '../../types';
import { usePlanner } from '../../state/PlannerContext';
import { useUi } from '../../state/UiContext';
import { useEventRange, useCategoryMap } from '../events/useEvents';
import { useHolidayMap, useYearHolidays } from '../holidays/useHolidays';
import { activityCounts } from '../projects/projectStats';
import { LifeMapHeader } from './LifeMapHeader';
import { LifeMapGrid } from './LifeMapGrid';
import { HolidayListStrip } from './HolidayListStrip';
import { buildDayLines } from './dayLines';
import { useDayMarks } from '../calendar/useDayMarks';

export function LifeMapView({ year }: { year: number }) {
  const { data, dispatch } = usePlanner();
  const { openDay, goToMonth } = useUi();
  const { dayMap } = useEventRange(`${year}-01-01`, `${year}-12-31`);
  const years = useMemo(() => [year], [year]);
  const holidayMap = useHolidayMap(years);
  const { list, computed } = useYearHolidays(year);
  const categories = useCategoryMap();

  const { deadlines, worked } = useMemo(() => {
    const deadlines = new Map<DateStr, Project[]>();
    const worked = new Set<DateStr>();
    for (const p of data.projects) {
      if (p.targetDate && p.status !== 'done') deadlines.set(p.targetDate, [...(deadlines.get(p.targetDate) ?? []), p]);
      for (const d of activityCounts(p).keys()) worked.add(d);
    }
    return { deadlines, worked };
  }, [data.projects]);

  const detail = data.settings.lifemapDetail;
  const marks = useDayMarks();
  const dayLines = useMemo(
    () => (detail ? buildDayLines(dayMap, marks, data.projects, categories) : undefined),
    [detail, dayMap, marks, data.projects, categories],
  );

  return (
    <div className="space-y-4 print:space-y-2">
      <LifeMapHeader
        year={year}
        note={data.yearNotes[String(year)]}
        open={data.settings.lifemapHeaderOpen}
        onToggle={() => dispatch({ type: 'SET_SETTINGS', patch: { lifemapHeaderOpen: !data.settings.lifemapHeaderOpen } })}
        onChange={(patch) => dispatch({ type: 'SET_YEAR_NOTE', year: String(year), patch })}
        extra={
          <div className="no-print flex items-center gap-2">
        <span className="text-sm text-text-sub">칸 보기</span>
        <div role="group" aria-label="연력 칸 보기" className="inline-flex rounded-[var(--radius-card)] border border-line bg-surface p-0.5">
          {([false, true] as const).map((v) => (
            <button
              key={String(v)}
              type="button"
              aria-pressed={detail === v}
              onClick={() => dispatch({ type: 'SET_SETTINGS', patch: { lifemapDetail: v } })}
              className={`min-h-10 rounded-[6px] px-3 text-sm font-medium whitespace-nowrap ${detail === v ? 'bg-accent text-on-accent' : 'text-text hover:bg-hover'}`}
            >
              {v ? '자세히 (제목)' : '간단히 (점)'}
            </button>
          ))}
        </div>
      </div>
        }
      />
      <LifeMapGrid
        year={year}
        dayMap={dayMap}
        holidayMap={holidayMap}
        categories={categories}
        monthNotes={data.monthNotes}
        deadlines={deadlines}
        workedDays={worked}
        dayLines={dayLines}
        detail={detail}
        onOpenDay={openDay}
        onOpenMonth={goToMonth}
        onMemoChange={(month, value) => dispatch({ type: 'SET_MONTH_TEXT', month, field: 'lifemapMemo', value })}
      />
      <p className="no-print flex flex-wrap gap-x-4 gap-y-1 text-xs text-text-sub">
        <span><span className="mr-1 inline-block size-3 rounded-sm bg-holiday-bg align-middle ring-1 ring-holiday/40" />빨간 글씨·배경 = 쉬는 날</span>
        <span><span className="cell-disabled mr-1 inline-block size-3 align-middle" />없는 날짜</span>
        <span>● 일정 · ★ 주요 일정 · ⚑ 프로젝트 마감 · ◆ 프로젝트 작업한 날</span>
      </p>
      <HolidayListStrip holidays={list} computed={computed} year={year} />
    </div>
  );
}
