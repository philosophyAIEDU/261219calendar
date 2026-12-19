import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Clock, CornerDownRight, GripVertical, Plus, Trash2 } from 'lucide-react';
import type { MonthKey, Priority, Todo } from '../../types';
import { usePlanner } from '../../state/PlannerContext';
import { useUi } from '../../state/UiContext';
import { useMonthNote } from './useMonthNote';
import { Section } from './Section';
import { Button, IconButton } from '../../components/Button';
import { newId } from '../../utils/id';
import { formatTimeRange, shortLabel, timeRangeError } from '../../utils/date';
import { ScheduleEditor, ScheduleFields, type Schedule } from '../../components/ScheduleEditor';

const PRIORITY_LABEL: Record<Priority, string> = { high: '높음', normal: '보통', low: '낮음' };
const PRIORITY_STYLE: Record<Priority, string> = {
  high: 'bg-holiday-bg text-holiday',
  normal: 'bg-accent-soft text-accent',
  low: 'bg-hover text-text-sub',
};
const HIDE_DONE_KEY = 'todos-hide-done';

export function TodoList({ month }: { month: MonthKey }) {
  const { data, dispatch } = usePlanner();
  const { toast } = useUi();
  const note = useMonthNote(month);
  const todos = useMemo(() => [...note.todos].sort((a, b) => a.order - b.order), [note.todos]);
  const hideDone = data.settings.collapsedSections.includes(HIDE_DONE_KEY);
  const visible = hideDone ? todos.filter((t) => !t.done) : todos;
  const [text, setText] = useState('');
  const [schedule, setSchedule] = useState<Schedule>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [priority, setPriority] = useState<Priority>('normal');
  const [dragId, setDragId] = useState<string | null>(null);
  const carryable = todos.filter((t) => !t.done && !t.carriedTo).length;

  const add = () => {
    if (!text.trim()) return;
    const err = timeRangeError(schedule.startTime, schedule.endTime);
    if (err) return setFormError(err);
    const todo: Todo = {
      id: newId('todo'),
      text: text.trim(),
      done: false,
      priority,
      order: todos.length,
      dueDate: schedule.date,
      startTime: schedule.date ? schedule.startTime : undefined,
      endTime: schedule.date ? schedule.endTime : undefined,
    };
    dispatch({ type: 'ADD_TODO', month, todo });
    setText('');
    setSchedule({});
    setFormError(null);
    setPriority('normal');
  };

  return (
    <Section id="todos" title="✅ 이달의 할 일" extra={<span className="tabular text-sm text-text-sub">{todos.filter((t) => t.done).length}/{todos.length}</span>}>
      <label className="mb-1 flex min-h-11 items-center gap-2 text-sm text-text-sub">
        <input type="checkbox" className="size-5" checked={hideDone} onChange={() => dispatch({ type: 'TOGGLE_SECTION', section: HIDE_DONE_KEY })} />
        완료 항목 숨기기
      </label>
      <ul className="space-y-1" aria-label="할 일 목록">
        {visible.map((t, i) => (
          <li
            key={t.id}
            draggable
            onDragStart={() => setDragId(t.id)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => {
              if (dragId && dragId !== t.id) dispatch({ type: 'REORDER_TODO', month, fromId: dragId, toId: t.id });
              setDragId(null);
            }}
            className={`flex flex-wrap items-center gap-1 rounded-[var(--radius-cell)] ${dragId === t.id ? 'opacity-50' : ''} hover:bg-hover`}
          >
            <GripVertical size={16} className="shrink-0 cursor-grab text-text-sub" aria-hidden />
            <input
              type="checkbox"
              className="size-5 shrink-0"
              checked={t.done}
              aria-label={`${t.text} 완료`}
              onChange={(e) => dispatch({ type: 'UPDATE_TODO', month, id: t.id, patch: { done: e.target.checked } })}
            />
            <div className="min-w-0 flex-1 py-1 pl-1">
              <span className={`block break-words ${t.done ? 'text-text-sub line-through' : ''}`}>{t.text}</span>
              <span className="flex flex-wrap items-center gap-1 text-xs">
                <span className={`rounded px-1 ${PRIORITY_STYLE[t.priority]}`}>{PRIORITY_LABEL[t.priority]}</span>
                {t.dueDate && (
                  <span className="tabular text-text-sub">
                    {shortLabel(t.dueDate)}
                    {(t.startTime || t.endTime) && <strong className="ml-1 font-semibold text-text">{formatTimeRange(t.startTime, t.endTime)}</strong>}
                  </span>
                )}
                {t.carriedTo && (
                  <span className="inline-flex items-center text-text-sub">
                    <CornerDownRight size={12} aria-hidden />→ 넘김
                  </span>
                )}
              </span>
            </div>
            <div className="flex shrink-0">
              <IconButton
                label={`${t.text} 날짜·시간 정하기`}
                active={editingId === t.id}
                className="size-9"
                onClick={() => setEditingId(editingId === t.id ? null : t.id)}
              >
                <Clock size={15} aria-hidden />
              </IconButton>
              <IconButton label={`${t.text} 위로`} disabled={i === 0} onClick={() => dispatch({ type: 'MOVE_TODO', month, id: t.id, direction: -1 })} className="size-9 disabled:opacity-30">
                <ArrowUp size={15} aria-hidden />
              </IconButton>
              <IconButton label={`${t.text} 아래로`} disabled={i === visible.length - 1} onClick={() => dispatch({ type: 'MOVE_TODO', month, id: t.id, direction: 1 })} className="size-9 disabled:opacity-30">
                <ArrowDown size={15} aria-hidden />
              </IconButton>
              <IconButton
                label={`${t.text} 삭제`}
                className="size-9"
                onClick={() => {
                  dispatch({ type: 'DELETE_TODO', month, id: t.id });
                  toast('할 일을 삭제했어요.', { onAction: () => dispatch({ type: 'ADD_TODO', month, todo: t }) });
                }}
              >
                <Trash2 size={15} className="text-text-sub" aria-hidden />
              </IconButton>
            </div>
            {editingId === t.id && (
                <div className="w-full pb-1 pl-6">
                <ScheduleEditor
                  label={t.text}
                  initial={{ date: t.dueDate, startTime: t.startTime, endTime: t.endTime }}
                  onCancel={() => setEditingId(null)}
                  onSave={(v) => {
                    dispatch({ type: 'UPDATE_TODO', month, id: t.id, patch: { dueDate: v.date, startTime: v.startTime, endTime: v.endTime } });
                    setEditingId(null);
                  }}
                />
              </div>
            )}
          </li>
        ))}
      </ul>
      <form
        className="mt-2 space-y-1"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <div className="flex gap-1">
          <input
            aria-label="새 할 일"
            placeholder="할 일 추가"
            className="min-h-11 min-w-0 flex-1 rounded-[var(--radius-cell)] border border-line bg-surface px-2"
            value={text}
            maxLength={100}
            onChange={(e) => setText(e.target.value)}
          />
          <IconButton label="할 일 추가" type="submit">
            <Plus size={18} aria-hidden />
          </IconButton>
        </div>
        <ScheduleFields value={schedule} label="새 할 일" onChange={(v) => { setSchedule(v); setFormError(null); }} />
        {formError && <p role="alert" className="text-xs text-holiday">{formError}</p>}
        <div className="flex items-center gap-1">
          <label htmlFor="todo-priority" className="text-xs text-text-sub">우선순위</label>
          <select id="todo-priority" aria-label="우선순위" className="min-h-11 rounded-[var(--radius-cell)] border border-line bg-surface px-2 text-sm" value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
            <option value="high">높음</option>
            <option value="normal">보통</option>
            <option value="low">낮음</option>
          </select>
        </div>
      </form>
      <Button
        className="mt-3 w-full no-print"
        disabled={carryable === 0}
        onClick={() => {
          dispatch({ type: 'CARRY_OVER_TODOS', month, makeId: () => newId('todo') });
          toast(`미완료 할 일 ${carryable}개를 다음 달로 넘겼어요.`);
        }}
      >
        미완료 할 일 다음 달로 넘기기 {carryable > 0 && `(${carryable})`}
      </Button>
    </Section>
  );
}
