import { useMemo } from 'react';
import { Flag, PlaySquare, Plus, Star } from 'lucide-react';
import { VIDEO_COLOR } from '../lifemap/dayLines';
import type { DateStr } from '../../types';
import { Modal } from '../../components/Modal';
import { Button } from '../../components/Button';
import { useUi } from '../../state/UiContext';
import { useEventRange, useCategoryMap } from '../events/useEvents';
import { useHolidayMap } from '../holidays/useHolidays';
import { useDayMarks } from './useDayMarks';
import { DayTaskList } from './DayTaskList';
import { longLabel } from '../../utils/date';

/** 하루의 모든 것: 공휴일 이름, 일정, 마감 할 일, 프로젝트 마감·작업. 여기서 바로 일정 추가 가능. */
export function DayPopover({ date }: { date: DateStr }) {
  const { closeDay, openNewEvent, openEditEvent, openProject, setView } = useUi();
  const { occurrences } = useEventRange(date, date);
  const holidayMap = useHolidayMap(useMemo(() => [Number(date.slice(0, 4))], [date]));
  const holidays = holidayMap.get(date) ?? [];
  const categories = useCategoryMap();
  const marks = useDayMarks().get(date);

  return (
    <Modal
      title={longLabel(date)}
      onClose={closeDay}
      size="sm"
      footer={
        <Button
          variant="primary"
          data-autofocus
          onClick={() => {
            closeDay();
            openNewEvent(date);
          }}
        >
          <Plus size={16} aria-hidden /> 이 날 일정 추가
        </Button>
      }
    >
      {holidays.length > 0 && (
        <ul className="mb-3 space-y-0.5">
          {holidays.map((h) => (
            <li key={h.name} className={h.isOff ? 'font-semibold text-holiday' : 'text-sm text-text-sub'}>
              {h.name}
              {h.source === 'computed' && h.isOff && <span className="ml-1 text-xs font-normal text-text-sub">(계산값)</span>}
              {h.source === 'user' && <span className="ml-1 text-xs font-normal text-text-sub">(직접 추가)</span>}
            </li>
          ))}
        </ul>
      )}
      {occurrences.length === 0 ? (
        <p className="text-text-sub">일정이 없어요.</p>
      ) : (
        <ul className="space-y-1">
          {occurrences.map((o) => {
            const c = categories.get(o.event.categoryId);
            return (
              <li key={`${o.event.id}@${o.occurrenceDate}`}>
                <button
                  type="button"
                  className="flex min-h-11 w-full items-center gap-2 rounded-[var(--radius-cell)] px-2 text-left hover:bg-hover"
                  onClick={() => {
                    closeDay();
                    openEditEvent(o);
                  }}
                >
                  <span className="h-5 w-1 shrink-0 rounded" style={{ background: c?.color }} aria-hidden />
                  <span className="tabular w-12 shrink-0 text-sm text-text-sub">{o.event.allDay ? '종일' : o.event.startTime}</span>
                  {o.event.important && <Star size={14} className="shrink-0 text-star" fill="currentColor" aria-label="주요 일정" />}
                  <span className={`min-w-0 flex-1 truncate ${o.event.important ? 'font-bold' : ''}`}>{o.event.title}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {marks && (marks.todos.length > 0 || marks.projectTasksDue.length > 0) && (
        <section className="mt-4">
          <h3 className="mb-1 text-sm font-semibold text-text-sub">할 일</h3>
          <DayTaskList marks={marks} />
        </section>
      )}
      {marks && marks.videos.length > 0 && (
        <section className="mt-4">
          <h3 className="mb-1 text-sm font-semibold text-text-sub">영상</h3>
          <ul className="space-y-1">
            {marks.videos.map((v) => (
              <li key={v.id}>
                <button type="button" className="flex min-h-11 items-center gap-2 text-left hover:underline" onClick={() => { closeDay(); setView('videos'); }}>
                  <PlaySquare size={16} style={{ color: VIDEO_COLOR }} fill={v.status === 'uploaded' ? 'currentColor' : 'none'} aria-hidden />
                  <span>
                    <strong>{v.title}</strong> {v.status === 'uploaded' ? '— 업로드함' : '— 업로드 예정'}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {marks && (marks.deadlines.length > 0 || marks.activity.length > 0) && (
        <section className="mt-4">
          <h3 className="mb-1 text-sm font-semibold text-text-sub">프로젝트</h3>
          <ul className="space-y-1">
            {marks.deadlines.map((p) => (
              <li key={p.id}>
                <button type="button" className="flex min-h-11 items-center gap-2 hover:underline" onClick={() => { closeDay(); openProject(p.id); }}>
                  <Flag size={16} style={{ color: p.color }} fill="currentColor" aria-hidden />
                  <strong>{p.name}</strong> 마감일
                </button>
              </li>
            ))}
            {marks.activity.map((a) => (
              <li key={a.project.id}>
                <button type="button" className="flex min-h-11 items-center gap-2 hover:underline" onClick={() => { closeDay(); openProject(a.project.id); }}>
                  <span className="inline-flex size-5 items-center justify-center rounded-full text-[10px] font-bold text-white" style={{ background: a.project.color }} aria-hidden>✓</span>
                  {a.project.name} — {a.count}건 해냄
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </Modal>
  );
}
