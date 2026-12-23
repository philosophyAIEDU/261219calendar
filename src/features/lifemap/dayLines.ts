import type { Category, DateStr, EventOccurrence, Project } from '../../types';
import type { DayMarks } from '../calendar/useDayMarks';
import { compareByTime } from '../calendar/useDayMarks';

/** 연력 칸 한 줄: 그날의 일정·할 일·한 일을 짧게 */
export interface CellLine {
  key: string;
  text: string;
  color: string;
  kind: 'event' | 'todo' | 'done';
  important?: boolean;
  done?: boolean;
  time?: string;
}

const ETC = '#8A8F98';
/** 영상 줄 색 (연력·달력 공통) */
export const VIDEO_COLOR = '#7B5EA7';

/*
 * 연력 "자세히" 보기에서 칸에 보여 줄 줄 목록을 날짜별로 만든다.
 * 순서: ★ 주요 일정 → 일정(시간순) → 그날로 정한 할 일 → 그날 해낸 일(프로젝트 할 일 완료·작업 기록).
 * 프로젝트 할 일을 마감일에 끝낸 경우 두 번 나오지 않도록, 끝난 프로젝트 할 일은 "해낸 일"에만 넣는다.
 */
export function buildDayLines(
  dayMap: Map<DateStr, EventOccurrence[]>,
  marks: Map<DateStr, DayMarks>,
  projects: Project[],
  categories: Map<string, Category>,
): Map<DateStr, CellLine[]> {
  const out = new Map<DateStr, CellLine[]>();
  const push = (d: DateStr, line: CellLine) => {
    const list = out.get(d);
    if (list) list.push(line);
    else out.set(d, [line]);
  };

  for (const [d, occs] of dayMap) {
    const sorted = [...occs].sort(
      (a, b) => Number(b.event.important) - Number(a.event.important) || compareByTime(a.event.startTime, b.event.startTime),
    );
    for (const o of sorted) {
      push(d, {
        key: `e-${o.event.id}@${o.occurrenceDate}`,
        text: o.event.title,
        color: categories.get(o.event.categoryId)?.color ?? ETC,
        kind: 'event',
        important: o.event.important,
        time: o.event.allDay || o.start !== d ? undefined : o.event.startTime,
      });
    }
  }

  for (const [d, m] of marks) {
    for (const { todo } of m.todos) {
      push(d, { key: `t-${todo.id}`, text: todo.text, color: ETC, kind: 'todo', done: todo.done, time: todo.startTime });
    }
    for (const { todo } of m.doneTodos) {
      push(d, { key: `td-${todo.id}`, text: todo.text, color: ETC, kind: 'done', done: true });
    }
    for (const { project, task } of m.projectTasksDue) {
      if (task.done) continue;
      push(d, { key: `pt-${task.id}`, text: task.text, color: project.color, kind: 'todo', time: task.startTime });
    }
    for (const v of m.videos) {
      const up = v.status === 'uploaded';
      push(d, { key: `v-${v.id}`, text: `${up ? '▶ 업로드 ' : '▶ '}${v.title}`, color: VIDEO_COLOR, kind: up ? 'done' : 'todo', done: up });
    }
  }

  for (const p of projects) {
    for (const s of p.stages) {
      for (const t of s.tasks) {
        if (t.done && t.doneAt) push(t.doneAt, { key: `d-${t.id}`, text: t.text, color: p.color, kind: 'done', done: true });
      }
    }
    for (const l of p.logs) push(l.date, { key: `l-${l.id}`, text: l.text, color: p.color, kind: 'done', done: true });
  }
  return out;
}
