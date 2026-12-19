import { Repeat, Star } from 'lucide-react';
import type { Category, EventOccurrence } from '../../types';

interface EventBarProps {
  occ: EventOccurrence;
  category?: Category;
  /** 막대의 이 칸이 일정의 시작/끝인지 (여러 날 일정 이어 그리기) */
  isStart: boolean;
  isEnd: boolean;
  showTitle: boolean;
  onClick: () => void;
}

/** 카테고리 색 15% 배경 + 왼쪽 3px 진한 띠 + 진한 글자. 글자는 항상 --color-text라 잘 읽힌다. */
export function EventBar({ occ, category, isStart, isEnd, showTitle, onClick }: EventBarProps) {
  const color = category?.color ?? '#8A8F98';
  const { event } = occ;
  const time = !event.allDay && event.startTime && isStart ? `${event.startTime} ` : '';
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      onKeyDown={(e) => e.stopPropagation()}
      title={`${event.important ? '★ ' : ''}${event.title}${event.location ? ` · ${event.location}` : ''}`}
      aria-label={`${event.important ? '주요 일정 ' : ''}${event.title}${category ? `, ${category.name}` : ''}${time ? `, ${time.trim()}` : ''}, 수정`}
      className={`flex h-[1.375rem] w-full min-w-0 items-center gap-0.5 overflow-hidden text-left text-xs leading-none text-text hover:brightness-95 ${
        isStart ? 'ml-1 rounded-l-[3px]' : ''
      } ${isEnd ? 'mr-1 rounded-r-[3px]' : ''} ${event.important ? 'font-bold' : ''}`}
      style={{
        background: `color-mix(in srgb, ${color} 15%, var(--color-surface))`,
        borderLeft: isStart ? `3px solid ${color}` : undefined,
        width: `calc(100% - ${(isStart ? 4 : 0) + (isEnd ? 4 : 0)}px)`,
      }}
    >
      {showTitle && (
        <span className="flex min-w-0 items-center gap-0.5 truncate px-1">
          {event.important && <Star size={11} className="shrink-0 text-star" fill="currentColor" aria-hidden />}
          {event.repeat !== 'none' && <Repeat size={10} className="hidden shrink-0 text-text-sub sm:block" aria-hidden />}
          <span className="truncate">
            {time && <span className="hidden sm:inline">{time}</span>}
            {event.title}
          </span>
        </span>
      )}
    </button>
  );
}
