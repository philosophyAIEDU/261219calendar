import { usePlanner } from '../../state/PlannerContext';
import { formatTimeRange, todayStr } from '../../utils/date';
import { compareByTime, type DayMarks } from './useDayMarks';

interface Row {
  key: string;
  text: string;
  sub?: string;
  start?: string;
  end?: string;
  done: boolean;
  toggle: () => void;
}

/** 그날의 할 일(이달의 할 일 + 프로젝트 할 일)을 시간순으로. 여기서 바로 체크할 수 있다. */
export function DayTaskList({ marks, hideDone = false, emptyText }: { marks?: DayMarks; hideDone?: boolean; emptyText?: string }) {
  const { dispatch } = usePlanner();
  const today = todayStr();
  const rows: Row[] = [
    ...(marks?.todos ?? []).map(({ todo, month }) => ({
      key: `todo-${todo.id}`,
      text: todo.text,
      sub: todo.place,
      start: todo.startTime,
      end: todo.endTime,
      done: todo.done,
      toggle: () => dispatch({ type: 'SET_TODO_DONE', month, id: todo.id, done: !todo.done, today }),
    })),
    ...(marks?.doneTodos ?? []).map(({ todo, month }) => ({
      key: `done-${todo.id}`,
      text: todo.text,
      sub: todo.place,
      start: undefined,
      end: undefined,
      done: true,
      toggle: () => dispatch({ type: 'SET_TODO_DONE', month, id: todo.id, done: false, today }),
    })),
    ...(marks?.projectTasksDue ?? []).map(({ project, stageId, task }) => ({
      key: `task-${task.id}`,
      text: task.text,
      sub: project.name,
      start: task.startTime,
      end: task.endTime,
      done: task.done,
      toggle: () => dispatch({ type: 'TOGGLE_TASK', projectId: project.id, stageId, taskId: task.id, today }),
    })),
  ]
    .filter((r) => !hideDone || !r.done)
    .sort((a, b) => compareByTime(a.start, b.start));

  if (rows.length === 0) return emptyText ? <p className="text-sm text-text-sub">{emptyText}</p> : null;
  return (
    <ul className="space-y-0.5">
      {rows.map((r) => (
        <li key={r.key}>
          <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded px-1 hover:bg-hover">
            <input type="checkbox" className="size-5 shrink-0" checked={r.done} onChange={r.toggle} aria-label={`${r.text} 완료`} />
            <span className="tabular w-[5.75rem] shrink-0 text-sm text-text-sub">{formatTimeRange(r.start, r.end) || '시간 미정'}</span>
            <span className={`min-w-0 flex-1 truncate ${r.done ? 'text-text-sub line-through' : ''}`}>
              {r.text}
              {r.sub && <span className="text-xs text-text-sub"> · {r.sub}</span>}
            </span>
          </label>
        </li>
      ))}
    </ul>
  );
}
