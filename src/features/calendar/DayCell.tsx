import type { KeyboardEvent } from 'react';
import { CheckSquare, Flag, PlaySquare } from 'lucide-react';
import { VIDEO_COLOR } from '../lifemap/dayLines';
import type { Category, DateStr, EventOccurrence, Holiday } from '../../types';
import { EventBar } from './EventBar';
import type { DayMarks } from './useDayMarks';
import { formatTimeRange, longLabel, dayOfWeek } from '../../utils/date';

export const MAX_LANES = 3;

interface DayCellProps {
  date: DateStr;
  inMonth: boolean;
  isToday: boolean;
  isPast: boolean;
  isFirstOfWeek: boolean;
  isLastOfWeek: boolean;
  lanes: (EventOccurrence | null)[];
  total: number;
  holidays: Holiday[];
  marks?: DayMarks;
  categories: Map<string, Category>;
  tabIndex: number;
  onAdd: (d: DateStr) => void;
  onOpenDay: (d: DateStr) => void;
  onEdit: (o: EventOccurrence) => void;
  onKeyDown: (e: KeyboardEvent<HTMLDivElement>) => void;
}

export function DayCell(props: DayCellProps) {
  const { date, inMonth, isToday, isPast, lanes, total, holidays, marks, categories } = props;
  const dow = dayOfWeek(date);
  const off = holidays.filter((h) => h.isOff);
  const anniv = holidays.filter((h) => !h.isOff);
  const isRed = dow === 0 || off.length > 0;
  const numColor = isRed ? 'text-holiday' : dow === 6 ? 'text-saturday' : 'text-text';
  const shown = lanes.slice(0, MAX_LANES).filter(Boolean).length;
  const hiddenCount = total - shown;
  const day = Number(date.slice(8));

  // 마감 할 일: 칸에는 체크 아이콘과 개수만, 시간은 툴팁·스크린리더로 알려 준다.
  const tasks = [
    ...(marks?.todos.map((t) => ({ text: t.todo.text, start: t.todo.startTime, end: t.todo.endTime })) ?? []),
    ...(marks?.projectTasksDue.map((t) => ({ text: t.task.text, start: t.task.startTime, end: t.task.endTime })) ?? []),
  ];
  const taskCount = tasks.length;
  const taskTitle = tasks.map((t) => `${formatTimeRange(t.start, t.end) || '시간 미정'} ${t.text}`).join('\n');

  const labelParts = [longLabel(date)];
  if (isToday) labelParts.push('오늘');
  off.forEach((h) => labelParts.push(h.name));
  anniv.forEach((h) => labelParts.push(h.name));
  labelParts.push(total ? `일정 ${total}개` : '일정 없음');
  if (taskCount) labelParts.push(`할 일 ${taskCount}개`);
  if (marks?.deadlines.length) labelParts.push(`프로젝트 마감 ${marks.deadlines.map((p) => p.name).join(', ')}`);
  if (marks?.activity.length) labelParts.push('프로젝트 작업한 날');
  const videoTitle = marks?.videos.map((v) => `${v.status === 'uploaded' ? '업로드함' : '업로드 예정'}: ${v.title}`).join('\n') ?? '';
  if (marks?.videos.length) labelParts.push(`영상 ${marks.videos.length}편`);

  return (
    <div
      role="gridcell"
      data-date={date}
      aria-label={labelParts.join(', ')}
      aria-selected={isToday || undefined}
      tabIndex={props.tabIndex}
      onClick={() => props.onAdd(date)}
      onKeyDown={props.onKeyDown}
      className={`month-cell group relative flex min-h-[5.5rem] min-w-0 cursor-pointer flex-col border-r border-b border-line pb-1 transition-colors hover:bg-hover sm:min-h-[7.25rem] ${
        off.length ? 'bg-holiday-bg/60' : 'bg-surface'
      } ${isToday ? 'z-[1] outline-2 -outline-offset-2 outline-accent' : ''} ${props.isLastOfWeek ? 'border-r-0' : ''}`}
    >
      <div className={`flex min-w-0 flex-wrap items-start gap-x-1 px-1 pt-1 ${!inMonth ? 'opacity-40' : isPast ? 'opacity-60' : ''}`}>
        <span
          className={`tabular inline-flex size-6 shrink-0 items-center justify-center rounded-full text-sm ${
            isToday ? 'bg-accent font-bold text-on-accent' : `font-semibold ${numColor}`
          }`}
        >
          {day}
        </span>
        <span className="ml-auto flex shrink-0 items-center gap-0.5 pt-0.5 sm:order-last">
          {taskCount > 0 && (
            <span className="flex items-center gap-px text-[11px] text-text-sub" title={taskTitle}>
              <CheckSquare size={13} aria-hidden />
              {taskCount > 1 && <span className="tabular">{taskCount}</span>}
            </span>
          )}
          {marks && marks.videos.length > 0 && (
            <span className="flex items-center gap-px text-[11px]" style={{ color: VIDEO_COLOR }} title={videoTitle}>
              <PlaySquare size={13} aria-hidden fill={marks.videos.some((v) => v.status === 'uploaded') ? 'currentColor' : 'none'} />
              {marks.videos.length > 1 && <span className="tabular">{marks.videos.length}</span>}
            </span>
          )}
          {marks?.deadlines.map((p) => (
            <Flag key={p.id} size={14} style={{ color: p.color }} fill="currentColor" aria-hidden>
              <title>{p.name} 마감</title>
            </Flag>
          ))}
        </span>
        {/* 휴대폰에서는 이름을 날짜 아래 줄로 내리고 약칭을 쓴다 */}
        <div className="order-last w-full min-w-0 leading-tight sm:order-none sm:w-auto sm:flex-1 sm:pt-0.5">
          {off.map((h) => (
            <span key={h.name} className="block truncate text-[10px] font-medium text-holiday sm:text-xs" title={h.name}>
              <span className="sm:hidden">{h.shortName}</span>
              <span className="hidden sm:inline">{h.name}</span>
            </span>
          ))}
          {anniv.map((h) => (
            <span key={h.name} className="hidden truncate text-[11px] text-text-sub sm:block" title={h.name}>
              {h.name}
            </span>
          ))}
        </div>
      </div>
      <div className={`mt-0.5 flex flex-col gap-[2px] ${!inMonth ? 'opacity-50' : isPast ? 'opacity-60' : ''}`}>
        {Array.from({ length: MAX_LANES }, (_, lane) => {
          const o = lanes[lane];
          if (!o) return <div key={lane} className="h-[1.375rem]" aria-hidden />;
          const isStart = o.start === date || props.isFirstOfWeek;
          const isEnd = o.end === date || props.isLastOfWeek;
          return (
            <EventBar
              key={lane}
              occ={o}
              category={categories.get(o.event.categoryId)}
              isStart={isStart}
              isEnd={isEnd}
              showTitle={isStart}
              onClick={() => props.onEdit(o)}
            />
          );
        })}
      </div>
      <div className="mt-auto flex items-end justify-between px-1">
        {hiddenCount > 0 ? (
          <button
            type="button"
            className="min-h-6 rounded px-1 text-xs font-medium text-accent hover:underline"
            onClick={(e) => {
              e.stopPropagation();
              props.onOpenDay(date);
            }}
            onKeyDown={(e) => e.stopPropagation()}
            aria-label={`${longLabel(date)} 일정 ${hiddenCount}개 더 보기`}
          >
            +{hiddenCount}개
          </button>
        ) : (
          <span />
        )}
        {marks && marks.activity.length > 0 && (
          <span className="flex gap-0.5" title="프로젝트 작업한 날">
            {marks.activity.slice(0, 3).map((a) => (
              <span
                key={a.project.id}
                className="inline-flex size-4 items-center justify-center rounded-full text-[9px] font-bold text-white"
                style={{ background: a.project.color }}
                aria-hidden
              >
                ✓
              </span>
            ))}
          </span>
        )}
      </div>
    </div>
  );
}
