import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronDown, ClipboardList, CornerDownRight, GripVertical, History, MapPin, NotebookPen, Package, Pencil, Plus, Trash2, Undo2 } from 'lucide-react';
import type { MonthKey, Priority, Todo } from '../../types';
import { usePlanner } from '../../state/PlannerContext';
import { useUi } from '../../state/UiContext';
import { useMonthNote } from './useMonthNote';
import { Section } from './Section';
import { Button, IconButton } from '../../components/Button';
import { newId } from '../../utils/id';
import { formatKo, formatTimeRange, shortLabel, timeRangeError, todayStr } from '../../utils/date';
import { ScheduleFields, type Schedule } from '../../components/ScheduleEditor';
import { TodoForm } from './TodoForm';

export const PRIORITY_LABEL: Record<Priority, string> = { high: '높음', normal: '보통', low: '낮음' };
const PRIORITY_STYLE: Record<Priority, string> = {
  high: 'bg-holiday-bg text-holiday',
  normal: 'bg-accent-soft text-accent',
  low: 'bg-hover text-text-sub',
};
const HIDE_DONE_KEY = 'todos-hide-done';

const monthLabel = (m: MonthKey) => `${Number(m.slice(5))}월`;
export const hasDetails = (t: Todo) => !!(t.place || t.plan || t.memo || t.prep?.length);

export function TodoList({ month }: { month: MonthKey }) {
  const { data, dispatch } = usePlanner();
  const { toast, openDialog } = useUi();
  const note = useMonthNote(month);
  const todos = useMemo(() => [...note.todos].sort((a, b) => a.order - b.order), [note.todos]);
  const hideDone = data.settings.collapsedSections.includes(HIDE_DONE_KEY);
  const visible = hideDone ? todos.filter((t) => !t.done) : todos;
  const [text, setText] = useState('');
  const [schedule, setSchedule] = useState<Schedule>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [form, setForm] = useState<{ mode: 'edit'; todo: Todo } | { mode: 'new'; draft: string } | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [priority, setPriority] = useState<Priority>('normal');
  const [dragId, setDragId] = useState<string | null>(null);
  const carryable = todos.filter((t) => !t.done && !t.carriedTo).length;
  const today = todayStr();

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

  const remove = (t: Todo) => {
    dispatch({ type: 'DELETE_TODO', month, id: t.id });
    setForm(null);
    toast('할 일을 삭제했어요.', { actionLabel: '되돌리기', onAction: () => dispatch({ type: 'ADD_TODO', month, todo: t }) });
  };

  return (
    <Section id="todos" title="✅ 이달의 할 일" extra={<span className="tabular text-sm text-text-sub">{todos.filter((t) => t.done).length}/{todos.length}</span>}>
      <div className="mb-1 flex flex-wrap items-center justify-between gap-1">
        <label className="flex min-h-11 items-center gap-2 text-sm text-text-sub">
          <input type="checkbox" className="size-5" checked={hideDone} onChange={() => dispatch({ type: 'TOGGLE_SECTION', section: HIDE_DONE_KEY })} />
          완료 항목 숨기기
        </label>
        <Button variant="ghost" className="no-print text-accent" onClick={() => openDialog('done')}>
          <History size={16} aria-hidden /> 한 일 모아보기
        </Button>
      </div>
      <ul className="space-y-1" aria-label="할 일 목록">
        {visible.map((t, i) => {
          const prepDone = t.prep?.filter((p) => p.done).length ?? 0;
          const open = openId === t.id;
          return (
            <li
              key={t.id}
              draggable
              onDragStart={() => setDragId(t.id)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragId && dragId !== t.id) dispatch({ type: 'REORDER_TODO', month, fromId: dragId, toId: t.id });
                setDragId(null);
              }}
              className={`flex flex-wrap items-center gap-1 rounded-[var(--radius-cell)] ${dragId === t.id ? 'opacity-50' : ''} ${t.carriedTo ? 'opacity-60' : ''} hover:bg-hover`}
            >
              <GripVertical size={16} className="shrink-0 cursor-grab text-text-sub" aria-hidden />
              <input
                type="checkbox"
                className="size-5 shrink-0"
                checked={t.done}
                disabled={!!t.carriedTo}
                aria-label={`${t.text} 완료`}
                onChange={(e) => dispatch({ type: 'SET_TODO_DONE', month, id: t.id, done: e.target.checked, today })}
              />
              <div className="min-w-0 flex-1 py-1 pl-1">
                <button
                  type="button"
                  onClick={() => setForm({ mode: 'edit', todo: t })}
                  className={`block w-full text-left break-words hover:underline ${t.done ? 'text-text-sub line-through' : ''}`}
                  title="눌러서 고치기"
                >
                  {t.text}
                </button>
              </div>
              <div className="flex shrink-0">
                <IconButton label={`${t.text} 고치기`} className="size-9" onClick={() => setForm({ mode: 'edit', todo: t })}>
                  <Pencil size={15} aria-hidden />
                </IconButton>
                <IconButton label={`${t.text} 삭제`} className="size-9" onClick={() => remove(t)}>
                  <Trash2 size={15} className="text-text-sub" aria-hidden />
                </IconButton>
              </div>
              <div className="flex w-full items-center gap-1 pl-12">
                <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs">
                  <span className={`rounded px-1 ${PRIORITY_STYLE[t.priority]}`}>{PRIORITY_LABEL[t.priority]}</span>
                  {t.dueDate && (
                    <span className={`tabular whitespace-nowrap ${!t.done && !t.carriedTo && t.dueDate < today ? 'font-semibold text-warn' : 'text-text-sub'}`}>
                      {shortLabel(t.dueDate)}
                      {(t.startTime || t.endTime) && <strong className="ml-1 font-semibold text-text">{formatTimeRange(t.startTime, t.endTime)}</strong>}
                    </span>
                  )}
                  {t.place && (
                    <span className="inline-flex items-center gap-0.5 text-text-sub">
                      <MapPin size={12} aria-hidden />
                      {t.place}
                    </span>
                  )}
                  {t.prep && t.prep.length > 0 && (
                    <span className={`inline-flex items-center gap-0.5 ${prepDone === t.prep.length ? 'text-done' : 'text-text-sub'}`}>
                      <Package size={12} aria-hidden />
                      준비 {prepDone}/{t.prep.length}
                    </span>
                  )}
                  {t.done && t.doneAt && <span className="text-done">{formatKo(t.doneAt, 'M/d')} 완료</span>}
                  {t.carriedFrom && (
                    <span className="inline-flex items-center gap-0.5 text-text-sub" title="지난달에 끝내지 못해 넘어온 할 일">
                      <Undo2 size={12} aria-hidden />
                      {monthLabel(t.carriedFrom)}부터
                    </span>
                  )}
                  {t.carriedTo && (
                    <span className="inline-flex items-center text-text-sub">
                      <CornerDownRight size={12} aria-hidden />
                      {monthLabel(t.carriedTo)}로 넘어감
                    </span>
                  )}
                </span>
                <span className="flex shrink-0">
                {hasDetails(t) && (
                  <IconButton label={`${t.text} 자세히 ${open ? '접기' : '보기'}`} active={open} className="size-9" aria-expanded={open} onClick={() => setOpenId(open ? null : t.id)}>
                    <ChevronDown size={15} className={open ? 'rotate-180' : ''} aria-hidden />
                  </IconButton>
                )}
                <IconButton label={`${t.text} 위로`} disabled={i === 0} onClick={() => dispatch({ type: 'MOVE_TODO', month, id: t.id, direction: -1 })} className="size-9 disabled:opacity-30">
                  <ArrowUp size={15} aria-hidden />
                </IconButton>
                <IconButton label={`${t.text} 아래로`} disabled={i === visible.length - 1} onClick={() => dispatch({ type: 'MOVE_TODO', month, id: t.id, direction: 1 })} className="size-9 disabled:opacity-30">
                  <ArrowDown size={15} aria-hidden />
                </IconButton>
                </span>
              </div>
              {open && (
                <div className="w-full pb-2 pl-7">
                  <TodoDetails
                    todo={t}
                    onTogglePrep={(prepId) =>
                      dispatch({
                        type: 'UPDATE_TODO',
                        month,
                        id: t.id,
                        patch: { prep: t.prep?.map((p) => (p.id === prepId ? { ...p, done: !p.done } : p)) },
                      })
                    }
                  />
                </div>
              )}
            </li>
          );
        })}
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
        <div className="flex flex-wrap items-center gap-1">
          <label htmlFor="todo-priority" className="text-xs text-text-sub">우선순위</label>
          <select id="todo-priority" aria-label="우선순위" className="min-h-11 rounded-[var(--radius-cell)] border border-line bg-surface px-2 text-sm" value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
            <option value="high">높음</option>
            <option value="normal">보통</option>
            <option value="low">낮음</option>
          </select>
          <Button variant="ghost" className="ml-auto text-accent" onClick={() => setForm({ mode: 'new', draft: text })}>
            <ClipboardList size={16} aria-hidden /> 장소·준비물까지 자세히 적기
          </Button>
        </div>
      </form>
      <p className="mt-3 text-xs text-text-sub no-print">끝내지 못한 할 일은 다음 달이 되면 저절로 다음 달로 넘어가요.</p>
      <Button
        className="mt-1 w-full no-print"
        disabled={carryable === 0}
        onClick={() => {
          dispatch({ type: 'CARRY_OVER_TODOS', month, makeId: () => newId('todo') });
          toast(`미완료 할 일 ${carryable}개를 다음 달로 넘겼어요.`);
        }}
      >
        지금 다음 달로 넘기기 {carryable > 0 && `(${carryable})`}
      </Button>

      {form && (
        <TodoForm
          initial={form.mode === 'edit' ? form.todo : undefined}
          draftText={form.mode === 'new' ? form.draft : undefined}
          onClose={() => setForm(null)}
          onDelete={form.mode === 'edit' ? () => remove(form.todo) : undefined}
          onSave={(t) => {
            if (form.mode === 'edit') dispatch({ type: 'UPDATE_TODO', month, id: t.id, patch: t });
            else {
              dispatch({ type: 'ADD_TODO', month, todo: t });
              setText('');
            }
            setForm(null);
          }}
        />
      )}
    </Section>
  );
}

/** 할 일의 장소·할 내용·준비할 것·메모. 준비물은 여기서 바로 체크할 수 있다(onTogglePrep이 없으면 읽기 전용). */
export function TodoDetails({ todo: t, onTogglePrep }: { todo: Todo; onTogglePrep?: (prepId: string) => void }) {
  return (
    <div className="space-y-2 rounded-[var(--radius-cell)] border border-line bg-surface p-2 text-sm">
      {t.place && (
        <p className="flex items-start gap-1">
          <MapPin size={14} className="mt-0.5 shrink-0 text-text-sub" aria-hidden />
          <span><span className="sr-only">장소: </span>{t.place}</span>
        </p>
      )}
      {t.plan && (
        <div>
          <p className="text-xs font-semibold text-text-sub">할 내용 · 커리큘럼</p>
          <p className="whitespace-pre-wrap">{t.plan}</p>
        </div>
      )}
      {t.prep && t.prep.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-text-sub">준비할 것</p>
          <ul>
            {t.prep.map((p) => (
              <li key={p.id}>
                {onTogglePrep ? (
                  <label className="flex min-h-9 cursor-pointer items-center gap-2">
                    <input type="checkbox" className="size-4" checked={p.done} onChange={() => onTogglePrep(p.id)} aria-label={`${p.text} 준비됨`} />
                    <span className={p.done ? 'text-text-sub line-through' : ''}>{p.text}</span>
                  </label>
                ) : (
                  <span className={`flex items-center gap-2 ${p.done ? 'text-text-sub' : ''}`}>
                    {p.done ? '☑' : '☐'} {p.text}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
      {t.memo && (
        <p className="flex items-start gap-1 text-text-sub">
          <NotebookPen size={14} className="mt-0.5 shrink-0" aria-hidden />
          <span className="whitespace-pre-wrap">{t.memo}</span>
        </p>
      )}
    </div>
  );
}
