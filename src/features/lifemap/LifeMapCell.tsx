import type { KeyboardEvent } from 'react';
import { Flag, Star } from 'lucide-react';
import type { Category, DateStr, EventOccurrence, Holiday, Project } from '../../types';
import { WEEKDAY_KO, longLabel } from '../../utils/date';

export interface LifeMapCellProps {
  date: DateStr | null; // null이면 그 달에 없는 날짜
  dow: number;
  isToday: boolean;
  isPast: boolean;
  holidays: Holiday[];
  occurrences: EventOccurrence[];
  deadlines: Project[];
  worked: boolean;
  categories: Map<string, Category>;
  tabIndex: number;
  onOpen: (d: DateStr) => void;
  onKeyDown: (e: KeyboardEvent<HTMLDivElement>) => void;
  label: string; // 없는 날짜용 라벨 "2월 30일 없음"
}

export function LifeMapCell(p: LifeMapCellProps) {
  if (!p.date) {
    return <div role="gridcell" aria-disabled="true" aria-label={p.label} className="cell-disabled border-r border-b border-line" />;
  }
  const date = p.date;
  const off = p.holidays.filter((h) => h.isOff);
  const isHoliday = off.length > 0;
  const red = p.dow === 0 || isHoliday;
  const color = red ? 'text-holiday' : p.dow === 6 ? 'text-saturday' : 'text-text';
  const important = p.occurrences.some((o) => o.event.important);
  const dotColors = [...new Set(p.occurrences.map((o) => p.categories.get(o.event.categoryId)?.color ?? '#8A8F98'))].slice(0, 3);
  const fullNames = off.map((h) => h.name).join(', ');
  const label = [
    longLabel(date),
    p.isToday ? '오늘' : '',
    fullNames,
    p.occurrences.length ? `일정 ${p.occurrences.length}개` : '',
    important ? '주요 일정 있음' : '',
    p.deadlines.length ? `${p.deadlines.map((d) => d.name).join(', ')} 마감` : '',
    p.worked ? '프로젝트 작업함' : '',
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <div
      role="gridcell"
      data-date={date}
      tabIndex={p.tabIndex}
      aria-label={label}
      title={fullNames || undefined}
      onClick={() => p.onOpen(date)}
      onKeyDown={p.onKeyDown}
      className={`relative flex min-w-0 cursor-pointer flex-col items-center overflow-hidden border-r border-b border-line px-px pt-0.5 pb-0.5 leading-none transition-colors hover:bg-hover ${
        isHoliday ? 'bg-holiday-bg' : 'bg-surface'
      } ${p.isToday ? 'z-[1] outline-2 -outline-offset-2 outline-accent' : ''}`}
    >
      <span className={`flex items-baseline gap-px ${p.isPast && !p.isToday ? 'opacity-60' : ''}`}>
        <span className={`tabular text-[13px] ${p.isToday ? 'font-extrabold' : 'font-semibold'} ${color}`}>{Number(date.slice(8))}</span>
        <span className={`text-[11px] ${red ? 'text-holiday' : p.dow === 6 ? 'text-saturday' : 'text-text-sub'}`}>{WEEKDAY_KO[p.dow]}</span>
      </span>
      {isHoliday && (
        <span className="mt-px w-full truncate text-center text-[10px] font-medium text-holiday" aria-hidden>
          {off[0].shortName}
        </span>
      )}
      <span className="mt-auto flex h-2.5 items-center gap-px" aria-hidden>
        {important && <Star size={9} className="text-star" fill="currentColor" />}
        {dotColors.map((c) => (
          <span key={c} className="size-1.5 rounded-full" style={{ background: c }} />
        ))}
        {p.deadlines.slice(0, 1).map((d) => (
          <Flag key={d.id} size={9} style={{ color: d.color }} fill="currentColor" />
        ))}
        {p.worked && <span className="size-1.5 rotate-45 bg-done" title="프로젝트 작업" />}
      </span>
    </div>
  );
}
