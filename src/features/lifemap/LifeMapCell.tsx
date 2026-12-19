import type { KeyboardEvent } from 'react';
import { Flag, Star } from 'lucide-react';
import type { Category, DateStr, EventOccurrence, Holiday, Project } from '../../types';
import { WEEKDAY_KO, longLabel } from '../../utils/date';
import type { CellLine } from './dayLines';

/** 자세히 보기에서 한 칸에 보여 줄 최대 줄 수 */
export const MAX_LINES = 3;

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
  /** 자세히 보기: 일정·할 일·한 일 제목 줄 */
  lines?: CellLine[];
  detail?: boolean;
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
    ...(p.lines?.length ? [p.lines.map((l) => `${l.kind === 'done' ? '한 일 ' : l.kind === 'todo' ? '할 일 ' : ''}${l.time ? `${l.time} ` : ''}${l.text}`).join(', ')] : []),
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
        p.detail ? 'lifemap-detail-cell min-h-[5.5rem]' : ''
      } ${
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
      {p.detail ? (
        <DetailLines lines={p.lines ?? []} deadlines={p.deadlines} />
      ) : (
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
      )}
    </div>
  );
}

/** 칸 안의 제목 줄들. 일정은 카테고리 색을 옅게 깔고, 해낸 일은 ✓, 정해 둔 할 일은 ☐로 구분한다. */
function DetailLines({ lines, deadlines }: { lines: CellLine[]; deadlines: Project[] }) {
  const shown = lines.slice(0, MAX_LINES);
  const more = lines.length - shown.length;
  // 칸이 좁으므로 말줄임표(…)로 글자를 버리지 않는다. 항목이 1~2개면 두 줄까지 줄바꿈해 더 많이 보여 준다.
  const wrap = shown.length <= 2;
  return (
    <span className="mt-0.5 flex w-full min-w-0 flex-col gap-px text-left" aria-hidden>
      {deadlines.slice(0, 1).map((d) => (
        <span key={d.id} className="flex min-w-0 items-center gap-px text-[10px] leading-tight font-semibold" style={{ color: d.color }}>
          <Flag size={9} className="shrink-0" fill="currentColor" />
          <span className="truncate">마감</span>
        </span>
      ))}
      {shown.map((l) => (
        <span
          key={l.key}
          title={l.text}
          className={`rounded-[2px] px-0.5 text-[10px] leading-[1.3] ${wrap ? 'line-clamp-2 break-all' : 'block overflow-hidden whitespace-nowrap'} ${l.important ? 'font-bold' : ''} ${l.done && l.kind === 'todo' ? 'text-text-sub line-through' : 'text-text'}`}
          style={
            l.kind === 'event'
              ? { background: `color-mix(in srgb, ${l.color} 16%, transparent)`, boxShadow: `inset 2px 0 0 ${l.color}` }
              : l.kind === 'done'
                ? { color: 'var(--color-text)', boxShadow: `inset 2px 0 0 ${l.color}` }
                : undefined
          }
        >
          {l.important && <span className="text-star">★</span>}
          {l.kind === 'done' && <span className="text-done">✓</span>}
          {l.kind === 'todo' && <span className="text-text-sub">{l.done ? '✓' : '☐'}</span>}
          {l.text}
        </span>
      ))}
      {more > 0 && <span className="text-[10px] leading-tight font-medium text-accent">+{more}</span>}
    </span>
  );
}
