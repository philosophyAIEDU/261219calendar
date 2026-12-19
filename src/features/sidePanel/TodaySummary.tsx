import { Star } from 'lucide-react';
import { useEventRange, useCategoryMap } from '../events/useEvents';
import { useHolidayMap } from '../holidays/useHolidays';
import { useUi } from '../../state/UiContext';
import { addDaysStr, formatKo, shortLabel, todayStr } from '../../utils/date';
import { Section } from './Section';
import { useDayMarks } from '../calendar/useDayMarks';
import { DayTaskList } from '../calendar/DayTaskList';
import { useMemo } from 'react';

/** 오늘 일정 + 앞으로 7일 요약(시간순) */
export function TodaySummary() {
  const today = todayStr();
  const end = addDaysStr(today, 7);
  const { occurrences } = useEventRange(today, end);
  const categories = useCategoryMap();
  const { openEditEvent } = useUi();
  const years = useMemo(() => [...new Set([Number(today.slice(0, 4)), Number(end.slice(0, 4))])], [today, end]);
  const holidays = useHolidayMap(years).get(today)?.filter((h) => h.isOff) ?? [];
  const marks = useDayMarks().get(today);
  const todays = occurrences.filter((o) => o.start <= today && o.end >= today);
  const upcoming = occurrences.filter((o) => o.start > today);

  return (
    <Section id="today" title={<>오늘 · {formatKo(today, 'M월 d일 (EEE)')}</>}>
      {holidays.length > 0 && <p className="mb-1 font-semibold text-holiday">{holidays.map((h) => h.name).join(', ')}</p>}
      {todays.length === 0 ? (
        <p className="text-sm text-text-sub">오늘 일정이 없어요.</p>
      ) : (
        <ul>
          {todays.map((o) => (
            <li key={`${o.event.id}@${o.occurrenceDate}`}>
              <button type="button" onClick={() => openEditEvent(o)} className="flex min-h-11 w-full items-center gap-2 rounded px-1 text-left hover:bg-hover">
                <span className="h-4 w-1 rounded" style={{ background: categories.get(o.event.categoryId)?.color }} aria-hidden />
                <span className="tabular w-11 shrink-0 text-sm text-text-sub">{o.event.allDay ? '종일' : o.event.startTime}</span>
                {o.event.important && <Star size={14} className="text-star" fill="currentColor" aria-label="주요 일정" />}
                <span className={`truncate ${o.event.important ? 'font-bold' : ''}`}>{o.event.title}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <h3 className="mt-3 mb-1 text-sm font-semibold text-text-sub">오늘 할 일</h3>
      <DayTaskList marks={marks} emptyText="오늘로 정한 할 일이 없어요." />
      <h3 className="mt-3 mb-1 text-sm font-semibold text-text-sub">다가오는 7일</h3>
      {upcoming.length === 0 ? (
        <p className="text-sm text-text-sub">예정된 일정이 없어요.</p>
      ) : (
        <ul>
          {upcoming.slice(0, 8).map((o) => (
            <li key={`${o.event.id}@${o.occurrenceDate}`}>
              <button type="button" onClick={() => openEditEvent(o)} className="flex min-h-11 w-full items-center gap-2 rounded px-1 text-left text-sm hover:bg-hover">
                <span className="tabular w-16 shrink-0 text-text-sub">{shortLabel(o.start)}</span>
                {o.event.important && <Star size={13} className="text-star" fill="currentColor" aria-label="주요 일정" />}
                <span className={`truncate ${o.event.important ? 'font-bold' : ''}`}>{o.event.title}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}
